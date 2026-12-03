import { describe, expect, it } from "vitest";

import { formatBeoTime } from "@/components/restaurant/beo-sheet";

/**
 * W1-A — định dạng giờ trên phiếu BEO: "HH:mm:ss" -> "HH:mm" (bỏ giây
 * nếu có); "HH:mm" giữ nguyên; rỗng -> null (trang hiển thị "—");
 * chuỗi lạ giữ nguyên (cùng quy ước với `formatDateVn`).
 */
describe("formatBeoTime", () => {
  it("bỏ giây ở giờ dạng HH:mm:ss", () => {
    expect(formatBeoTime("14:30:00")).toBe("14:30");
    expect(formatBeoTime("09:00:00")).toBe("09:00");
  });

  it("giữ nguyên giờ đã ở dạng HH:mm", () => {
    expect(formatBeoTime("09:00")).toBe("09:00");
    expect(formatBeoTime("18:30")).toBe("18:30");
  });

  it("chuẩn hoá giờ 1 chữ số và bỏ phần thập phân của giây", () => {
    expect(formatBeoTime("7:05:00")).toBe("07:05");
    expect(formatBeoTime("18:30:00.000000")).toBe("18:30");
  });

  it("trả null cho giá trị rỗng", () => {
    expect(formatBeoTime(null)).toBeNull();
    expect(formatBeoTime(undefined)).toBeNull();
    expect(formatBeoTime("")).toBeNull();
    expect(formatBeoTime("   ")).toBeNull();
  });

  it("giữ nguyên chuỗi lạ", () => {
    expect(formatBeoTime("abc")).toBe("abc");
    expect(formatBeoTime("14h30")).toBe("14h30");
  });
});
