"use client";

import { uploadCapturedPhoto } from "@/features/attachments/upload-client";
import {
  getIntercoStatusAction,
  receiveIntercoAction,
} from "@/features/interco/actions";
import { submitCheckAction } from "@/features/minibar/actions";
import { recordCountLineAction } from "@/features/count/actions";
import {
  getReceivingReceiptStatusAction,
  overrideReceivingLineAction,
  postReceivingAction,
  recordReceivingLineAction,
} from "@/features/receiving/actions";
import {
  closeTrolleyShiftAction,
  getTrolleyShiftAction,
  listOpenTrolleyShiftAction,
  openTrolleyShiftAction,
} from "@/features/trolley/actions";
import {
  countOfflineJobsByStatus,
  deleteOfflineJob,
  discardFailedOfflineJobs,
  getOfflineDb,
  listPendingJobs,
  retryFailedOfflineJobs,
  updateOfflineJob,
  type OfflineJob,
  type QueuedPhoto,
} from "./db";
import { vi } from "@/i18n/vi";

export type OfflineSyncState = {
  online: boolean;
  /** Job pending + đang gửi (chưa xong). */
  pendingCount: number;
  syncing: boolean;
  failedCount: number;
  lastError: string | null;
  lastSyncedAt: number | null;
};

export const initialSyncState: OfflineSyncState = {
  online: true,
  pendingCount: 0,
  syncing: false,
  failedCount: 0,
  lastError: null,
  lastSyncedAt: null,
};

export type SyncListener = {
  onRecordSynced?: (info: { grId: string; poLineId: string }) => void;
  onOverrideSynced?: (info: { grId: string; grLineId: string }) => void;
  onPostSynced?: (grId: string) => void;
  onCountRecordSynced?: (info: { countId: string; itemId: string }) => void;
  onTrolleyOpenSynced?: (info: { shiftId: string }) => void;
  onTrolleyCloseSynced?: (info: { shiftId: string }) => void;
  onMinibarSubmitSynced?: (info: { checkId: string }) => void;
  onIntercoReceiveSynced?: (info: { transferId: string }) => void;
};

let state: OfflineSyncState = initialSyncState;
const stateListeners = new Set<() => void>();
const syncListeners = new Set<SyncListener>();
let engineStarted = false;
let draining = false;

function setState(patch: Partial<OfflineSyncState>): void {
  state = { ...state, ...patch };
  for (const listener of stateListeners) {
    listener();
  }
}

export function subscribeSync(listener: () => void): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

export function getSyncSnapshot(): OfflineSyncState {
  return state;
}

export function addSyncListener(listener: SyncListener): () => void {
  syncListeners.add(listener);
  return () => {
    syncListeners.delete(listener);
  };
}

async function refreshCounts(): Promise<void> {
  const [pending, syncing, failed] = await Promise.all([
    countOfflineJobsByStatus("pending"),
    countOfflineJobsByStatus("syncing"),
    countOfflineJobsByStatus("failed"),
  ]);
  setState({ pendingCount: pending + syncing, failedCount: failed });
}

/**
 * Khởi động engine đồng bộ (T-025, gọi 1 lần duy nhất): nghe sự kiện
 * online/offline của trình duyệt, có mạng lại là tự bơm hàng đợi.
 * Chạy phía client — mọi hàm đều tự bảo vệ khi render phía server.
 */
export function ensureOfflineEngine(): void {
  if (typeof window === "undefined" || engineStarted) {
    return;
  }
  engineStarted = true;
  const handleOnlineChange = () => {
    setState({ online: navigator.onLine });
    if (navigator.onLine) {
      void pumpQueue();
    }
  };
  window.addEventListener("online", handleOnlineChange);
  window.addEventListener("offline", handleOnlineChange);
  setState({ online: navigator.onLine });
  void refreshCounts();
  if (navigator.onLine) {
    void pumpQueue();
  }
}

/** Bơm hàng đợi theo thứ tự tạo; gặp lỗi thì dừng để giữ thứ tự. */
export async function pumpQueue(): Promise<void> {
  if (typeof window === "undefined" || draining || !navigator.onLine) {
    return;
  }
  if (!getOfflineDb()) {
    return;
  }
  draining = true;
  setState({ syncing: true, lastError: null });
  let syncedAny = false;
  try {
    for (;;) {
      const pending = await listPendingJobs();
      const job = pending[0];
      if (!job || job.id === undefined) {
        break;
      }
      await updateOfflineJob(job.id, {
        status: "syncing",
        attempts: job.attempts + 1,
      });
      const result = await processJob(job);
      if (!result.ok) {
        await updateOfflineJob(job.id, {
          status: "failed",
          lastError: result.error,
        });
        setState({ lastError: result.error });
        break;
      }
      await deleteOfflineJob(job.id);
      syncedAny = true;
    }
  } finally {
    draining = false;
    await refreshCounts();
    setState({
      syncing: false,
      lastSyncedAt: syncedAny ? Date.now() : state.lastSyncedAt,
    });
  }
}

export async function retryFailedJobs(): Promise<void> {
  await retryFailedOfflineJobs();
  await refreshCounts();
  await pumpQueue();
}

export async function discardFailedJobs(): Promise<void> {
  await discardFailedOfflineJobs();
  await refreshCounts();
}

type JobResult = { ok: true } | { ok: false; error: string };

async function processJob(job: OfflineJob): Promise<JobResult> {
  // Job nhận hàng bắt buộc có grId; job kiểm kê bắt buộc có countId.
  // Job xe đẩy không dùng grId/countId (mở ca chưa có shiftId).
  const trolleyKind =
    job.payload.kind === "trolley_open" ||
    job.payload.kind === "trolley_close" ||
    job.payload.kind === "minibar_submit" ||
    job.payload.kind === "interco_receive";
  if (!trolleyKind && job.payload.kind !== "count_record" && !job.grId) {
    return { ok: false, error: vi.offline.missingReceivingId };
  }
  if (job.payload.kind === "count_record" && !job.countId) {
    return { ok: false, error: vi.offline.missingCountId };
  }
  switch (job.payload.kind) {
    case "record":
      return processRecordJob(job);
    case "count_record":
      return processCountRecordJob(job);
    case "trolley_open":
      return processTrolleyOpenJob(job);
    case "trolley_close":
      return processTrolleyCloseJob(job);
    case "minibar_submit":
      return processMinibarSubmitJob(job);
    case "interco_receive":
      return processIntercoReceiveJob(job);
    case "override": {
      const grId = job.grId;
      if (!grId) {
        return { ok: false, error: vi.offline.missingReceivingId };
      }
      const res = await overrideReceivingLineAction(job.payload.input);
      if (!res.ok) {
        return { ok: false, error: res.error };
      }
      for (const listener of syncListeners) {
        listener.onOverrideSynced?.({
          grId,
          grLineId: job.payload.input.grLineId,
        });
      }
      return { ok: true };
    }
    case "post": {
      const grId = job.grId;
      if (!grId) {
        return { ok: false, error: vi.offline.missingReceivingId };
      }
      const res = await postReceivingAction(job.payload.input);
      if (res.ok) {
        for (const listener of syncListeners) {
          listener.onPostSynced?.(grId);
        }
        return { ok: true };
      }
      // Ghi sổ có thể đã chạy xong nhưng mất phản hồi (rớt mạng giữa
      // chừng): kiểm tra trạng thái phiếu — đã posted thì coi như xong,
      // không đánh lỗi và không gửi lại.
      const statusRes = await getReceivingReceiptStatusAction(grId);
      if (statusRes.ok && statusRes.data.status === "posted") {
        for (const listener of syncListeners) {
          listener.onPostSynced?.(grId);
        }
        return { ok: true };
      }
      return { ok: false, error: res.error };
    }
  }
}

/**
 * Ghi 1 dòng đếm xếp hàng (T-033): gửi lại cùng clientUuid, server
 * (`count_record_line`, T-032) trả về dòng đã ghi thay vì tạo trùng.
 */
async function processCountRecordJob(job: OfflineJob): Promise<JobResult> {
  if (job.payload.kind !== "count_record") {
    return { ok: false, error: vi.offline.invalidJobKind };
  }
  const countId = job.countId;
  if (!countId) {
    return { ok: false, error: vi.offline.missingCountId };
  }
  const { input } = job.payload;
  const res = await recordCountLineAction({
    ...input,
    clientUuid: job.clientUuid,
  });
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  for (const listener of syncListeners) {
    listener.onCountRecordSynced?.({ countId, itemId: input.itemId });
  }
  return { ok: true };
}

/**
 * Mở ca xe đẩy xếp hàng (màn xe đẩy mobile): gửi lại toàn bộ số đếm
 * đầu ca. RPC `trolley_shift_open` không có clientUuid nên gửi lại sau
 * khi mất phản hồi sẽ gặp ERR_INVALID_STATUS ("đã có ca đang mở") —
 * khi đó tra lại ca đang mở của xe/ngày/tên ca, nếu đúng 1 ca thì coi
 * như đã đồng bộ (mẫu khôi phục của job `post`, T-025).
 */
async function processTrolleyOpenJob(job: OfflineJob): Promise<JobResult> {
  if (job.payload.kind !== "trolley_open") {
    return { ok: false, error: vi.offline.invalidJobKind };
  }
  const { input } = job.payload;
  const res = await openTrolleyShiftAction(input);
  if (res.ok) {
    for (const listener of syncListeners) {
      listener.onTrolleyOpenSynced?.({ shiftId: res.data.shift_id });
    }
    return { ok: true };
  }
  if (res.code === "ERR_INVALID_STATUS") {
    const found = await listOpenTrolleyShiftAction(
      input.propertyId,
      input.trolleyWh,
      input.businessDate,
      input.shift,
    );
    if (found.ok && found.data.length === 1) {
      const shift = found.data[0];
      if (shift) {
        for (const listener of syncListeners) {
          listener.onTrolleyOpenSynced?.({ shiftId: shift.id });
        }
        return { ok: true };
      }
    }
  }
  return { ok: false, error: res.error };
}

/**
 * Đóng ca xe đẩy xếp hàng: gửi lại toàn bộ số đếm cuối ca + phòng đã
 * dọn. Ghi sổ (purpose_issue) có thể đã chạy xong nhưng mất phản hồi —
 * khi đó kiểm tra trạng thái ca: đã 'closed' thì coi như xong, không
 * gửi lại (mẫu khôi phục của job `post`, T-025).
 */
async function processTrolleyCloseJob(job: OfflineJob): Promise<JobResult> {
  if (job.payload.kind !== "trolley_close") {
    return { ok: false, error: vi.offline.invalidJobKind };
  }
  const { input } = job.payload;
  const res = await closeTrolleyShiftAction(input);
  if (res.ok) {
    for (const listener of syncListeners) {
      listener.onTrolleyCloseSynced?.({ shiftId: res.data.shift_id });
    }
    return { ok: true };
  }
  if (res.code === "ERR_INVALID_STATUS") {
    const shiftRes = await getTrolleyShiftAction(input.shiftId);
    if (shiftRes.ok && shiftRes.data.shift.status === "closed") {
      for (const listener of syncListeners) {
        listener.onTrolleyCloseSynced?.({ shiftId: input.shiftId });
      }
      return { ok: true };
    }
  }
  return { ok: false, error: res.error };
}

/**
 * Nộp kiểm minibar xếp hàng (Q152): gửi lại cùng clientUuid, RPC
 * `minibar_submit_check` trả về kết quả cũ (`duplicate`) thay vì ghi
 * trùng — an toàn khi mất phản hồi rồi bơm lại.
 */
async function processMinibarSubmitJob(job: OfflineJob): Promise<JobResult> {
  if (job.payload.kind !== "minibar_submit") {
    return { ok: false, error: vi.offline.invalidJobKind };
  }
  const { input } = job.payload;
  const res = await submitCheckAction({
    ...input,
    clientUuid: input.clientUuid ?? job.clientUuid ?? undefined,
  });
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  for (const listener of syncListeners) {
    listener.onMinibarSubmitSynced?.({ checkId: input.checkId });
  }
  return { ok: true };
}

/**
 * Nhận hàng liên khách sạn xếp hàng (Q368). RPC `interco_receive` không
 * có clientUuid: gửi lại sau khi mất phản hồi sẽ gặp ERR_INVALID_STATUS.
 * Khi đó tra trạng thái phiếu — đã nhận (received / short_pending /
 * closed_short) thì coi như xong, không gửi lại (mẫu của job `post`).
 * Nếu người khác đã nhận phiếu trước thì số đếm của máy này không được
 * ghi; kết quả cuối vẫn là số đã ghi sổ trên máy chủ.
 */
async function processIntercoReceiveJob(job: OfflineJob): Promise<JobResult> {
  if (job.payload.kind !== "interco_receive") {
    return { ok: false, error: vi.offline.invalidJobKind };
  }
  const { input } = job.payload;
  const res = await receiveIntercoAction(input);
  if (res.ok) {
    for (const listener of syncListeners) {
      listener.onIntercoReceiveSynced?.({ transferId: input.id });
    }
    return { ok: true };
  }
  const statusRes = await getIntercoStatusAction(input.id);
  if (
    statusRes.ok &&
    ["received", "short_pending", "closed_short"].includes(statusRes.data.status)
  ) {
    for (const listener of syncListeners) {
      listener.onIntercoReceiveSynced?.({ transferId: input.id });
    }
    return { ok: true };
  }
  return { ok: false, error: res.error };
}

async function processRecordJob(job: OfflineJob): Promise<JobResult> {
  if (job.payload.kind !== "record") {
    return { ok: false, error: vi.offline.invalidJobKind };
  }
  const grId = job.grId;
  if (!grId) {
    return { ok: false, error: vi.offline.missingReceivingId };
  }
  const { input } = job.payload;
  // Bản sao để cập nhật tiến trình tải ảnh ngay trong job: gửi lại lần sau
  // chỉ tải những ảnh chưa có attachmentId, không tạo trùng ảnh.
  const photos: QueuedPhoto[] = job.payload.photos.map((photo) => ({
    ...photo,
  }));
  const photoIds: string[] = [];
  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    if (!photo) {
      continue;
    }
    if (photo.attachmentId) {
      photoIds.push(photo.attachmentId);
      continue;
    }
    if (!photo.blob) {
      return { ok: false, error: vi.offline.missingPendingPhoto };
    }
    const uploaded = await uploadCapturedPhoto({
      propertyId: job.propertyId,
      docType: "receiving",
      docId: grId,
      photo: {
        blob: photo.blob,
        sha256: photo.sha256,
        width: photo.width,
        height: photo.height,
        deviceTime: photo.deviceTime,
      },
    });
    if (!uploaded.ok) {
      return { ok: false, error: uploaded.error };
    }
    photoIds.push(uploaded.data.id);
    photos[i] = { ...photo, attachmentId: uploaded.data.id };
    if (job.id !== undefined) {
      await updateOfflineJob(job.id, {
        payload: { kind: "record", input, photos },
      });
    }
  }

  // Gửi lại cùng clientUuid: server (T-023) trả về dòng đã ghi thay vì
  // tạo dòng mới — không trùng dù job được bơm lại nhiều lần.
  const res = await recordReceivingLineAction({
    ...input,
    photoIds,
    clientUuid: job.clientUuid,
  });
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  for (const listener of syncListeners) {
    listener.onRecordSynced?.({ grId, poLineId: input.poLineId });
  }
  return { ok: true };
}
