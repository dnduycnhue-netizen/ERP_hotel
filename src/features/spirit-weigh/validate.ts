import type { SpiritItem } from "./types";

/** Gram tối đa của một chai (chai đầy + 5% dung sai) — cùng giới hạn với RPC `spirit_weigh_save_line`. */
export function maxBottleGrams(item: Pick<SpiritItem, "tareG" | "bottleMl" | "densityGMl">): number {
  return item.tareG + item.bottleMl * item.densityGMl * 1.05;
}

export type DraftProblem =
  | { kind: "sealedMissing" }
  | { kind: "weightMissing" }
  | { kind: "weightOutOfRange"; weight: number; min: number; max: number };

/**
 * Kiểm bản nháp một mặt hàng TRƯỚC khi gửi (chỉ để báo lỗi dễ hiểu; RPC vẫn kiểm lại).
 * Số chai chưa mở bắt buộc nhập (gõ 0 nếu không còn) để không bỏ sót mặt hàng vì giá trị mặc định.
 */
export function validateSpiritDraft(
  item: Pick<SpiritItem, "tareG" | "bottleMl" | "densityGMl">,
  sealed: string,
  weights: readonly string[],
): DraftProblem | null {
  if (sealed.trim() === "" || !Number.isInteger(Number(sealed)) || Number(sealed) < 0) {
    return { kind: "sealedMissing" };
  }
  const max = maxBottleGrams(item);
  for (const raw of weights) {
    if (raw.trim() === "") return { kind: "weightMissing" };
    const weight = Number(raw);
    if (!Number.isFinite(weight) || weight < item.tareG || weight > max) {
      return {
        kind: "weightOutOfRange",
        weight: Number.isFinite(weight) ? weight : 0,
        min: item.tareG,
        max: Math.round(max * 10) / 10,
      };
    }
  }
  return null;
}
