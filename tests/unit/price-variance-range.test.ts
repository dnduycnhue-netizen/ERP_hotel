import { describe, expect, it } from "vitest";
import { resolvePriceVarianceRange } from "@/lib/price-variance/range";

/** Biến động giá nhập (Q335/W2-A): khoảng ngày sai/quá dài về mặc định 30 ngày gần nhất. */
describe("resolvePriceVarianceRange", () => {
  const today = "2026-12-03";
  const fallback = { from: "2026-11-04", to: "2026-12-03" };

  it("giữ nguyên khoảng hợp lệ", () => {
    expect(resolvePriceVarianceRange("2026-11-01", "2026-12-01", today)).toEqual({
      from: "2026-11-01",
      to: "2026-12-01",
    });
  });

  it("giữ nguyên khoảng dài đúng 365 ngày", () => {
    expect(resolvePriceVarianceRange("2025-12-03", "2026-12-03", today)).toEqual({
      from: "2025-12-03",
      to: "2026-12-03",
    });
  });

  it("thiếu tham số → mặc định 30 ngày gần nhất", () => {
    expect(resolvePriceVarianceRange(undefined, undefined, today)).toEqual(fallback);
    expect(resolvePriceVarianceRange("2026-11-01", undefined, today)).toEqual(fallback);
    expect(resolvePriceVarianceRange(undefined, "2026-12-01", today)).toEqual(fallback);
  });

  it("ngày sai định dạng hoặc không có thật → mặc định", () => {
    expect(resolvePriceVarianceRange("03/11/2026", "2026-12-01", today)).toEqual(fallback);
    expect(resolvePriceVarianceRange("2026-02-30", "2026-12-01", today)).toEqual(fallback);
    expect(resolvePriceVarianceRange("2026-11-01", "2026-13-01", today)).toEqual(fallback);
  });

  it("Từ > Đến → mặc định", () => {
    expect(resolvePriceVarianceRange("2026-12-03", "2026-11-01", today)).toEqual(fallback);
  });

  it("khoảng dài hơn 365 ngày → mặc định", () => {
    expect(resolvePriceVarianceRange("2025-12-02", "2026-12-03", today)).toEqual(fallback);
  });
});
