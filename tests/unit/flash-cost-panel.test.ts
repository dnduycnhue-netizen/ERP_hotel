import { describe, expect, it } from "vitest";

import { flashGroupName, flashSourceRows, formatPct } from "@/components/restaurant/flash-cost-panel";
import type { FlashBucket } from "@/features/fnb-flash/types";

function bucket(over: Partial<FlashBucket> = {}): FlashBucket {
  return { revenue: 100000, cost: 30000, unknown_lines: 0, cost_pct: 30, ...over };
}

/** W2-B — hàm thuần của panel Flash cost: định dạng %, thứ tự nguồn, tên nhóm. */
describe("formatPct", () => {
  it("thêm % sau số, giữ định dạng vi-VN", () => {
    expect(formatPct(35.2)).toBe("35,2%");
    expect(formatPct(0)).toBe("0%");
  });

  it("null/undefined → '—'", () => {
    expect(formatPct(null)).toBe("—");
    expect(formatPct(undefined)).toBe("—");
  });
});

describe("flashSourceRows", () => {
  it("trả nguồn theo thứ tự Bán theo món → Buffet → Tiệc, bỏ nguồn không có", () => {
    const rows = flashSourceRows({ banquet: bucket(), manual: bucket({ revenue: 5 }) });
    expect(rows.map((r) => r.key)).toEqual(["manual", "banquet"]);
    expect(rows[0].bucket.revenue).toBe(5);
  });

  it("trả rỗng khi không có nguồn nào", () => {
    expect(flashSourceRows({})).toEqual([]);
  });
});

describe("flashGroupName", () => {
  it("tên rỗng → 'Chưa phân nhóm'", () => {
    expect(flashGroupName("")).toBe("Chưa phân nhóm");
  });

  it("giữ nguyên tên nhóm đã có", () => {
    expect(flashGroupName("Món chính")).toBe("Món chính");
  });
});
