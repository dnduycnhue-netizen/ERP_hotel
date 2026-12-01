/**
 * Hợp đồng dữ liệu phiếu sửa chữa (Q320) — đặc tả docs/modules/M11-maintenance.md.
 * Khớp jsonb của RPC `maintenance_list` / `maintenance_get` / `maintenance_assignees`.
 */

export const MAINT_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type MaintPriority = (typeof MAINT_PRIORITIES)[number];
export type MaintStatus = "open" | "in_progress" | "done" | "closed" | "cancelled";
export const MAINT_STATUSES: readonly MaintStatus[] = ["open", "in_progress", "done", "closed", "cancelled"];
export const MAINT_NOTE_MIN = 5;

export type MaintTicket = {
  id: string;
  docNo: string;
  title: string;
  priority: MaintPriority;
  status: MaintStatus;
  location: string;
  locationKind: "room" | "area";
  roomStatus: string | null;
  reportedByName: string | null;
  reportedAt: string;
  assignedToName: string | null;
  mineReported: boolean;
  mineAssigned: boolean;
};

export type MaintEvent = {
  from: MaintStatus | null;
  to: MaintStatus;
  note: string | null;
  byName: string | null;
  at: string;
};

export type MaintDetail = {
  id: string;
  propertyId: string;
  docNo: string;
  title: string;
  description: string | null;
  priority: MaintPriority;
  status: MaintStatus;
  location: string;
  roomStatus: string | null;
  reportedByName: string | null;
  reportedAt: string;
  assignedToName: string | null;
  doneByName: string | null;
  resolutionNote: string | null;
  cancelReason: string | null;
  mineReported: boolean;
  mineAssigned: boolean;
  mineDone: boolean;
  events: MaintEvent[];
};

export type MaintAssignee = { id: string; name: string };
export type MaintRoomOption = { id: string; roomNo: string };

export type MaintResult<T> = { ok: true; data: T } | { ok: false; error: string };
