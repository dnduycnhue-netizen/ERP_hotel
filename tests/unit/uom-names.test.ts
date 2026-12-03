import { describe, expect, it } from "vitest";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

/**
 * W1-C — map mã đơn vị → tên tiếng Việt.
 * - Mã có trong danh mục → tên (`name_vi`).
 * - Mã lạ / danh mục rỗng → giữ nguyên mã (không để trống).
 */
describe("resolveUomName", () => {
  const names: UomNames = { cai: "Cái", kg: "Kg", chai: "Chai", ml: "Ml" };

  it("trả tên tiếng Việt cho mã có trong danh mục", () => {
    expect(resolveUomName(names, "cai")).toBe("Cái");
    expect(resolveUomName(names, "kg")).toBe("Kg");
    expect(resolveUomName(names, "chai")).toBe("Chai");
  });

  it("giữ nguyên mã lạ không có trong danh mục", () => {
    expect(resolveUomName(names, "thung")).toBe("thung");
    expect(resolveUomName(names, "hop")).toBe("hop");
  });

  it("giữ nguyên mã khi danh mục rỗng", () => {
    expect(resolveUomName({}, "cai")).toBe("cai");
  });

  it("so khớp chính xác theo mã (không đổi chữ hoa/thường)", () => {
    expect(resolveUomName(names, "CAI")).toBe("CAI");
  });
});
