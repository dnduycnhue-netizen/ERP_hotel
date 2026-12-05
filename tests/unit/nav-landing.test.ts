import { describe, expect, it } from "vitest";
import {
  inventoryLandingPath,
  procurementLandingPath,
} from "@/components/shell/nav-items";

const P = "p1";

describe("procurementLandingPath", () => {
  it("có quyền PR/PO → yêu cầu mua", () => {
    expect(procurementLandingPath(P, new Set(["po.view"]))).toBe("/p1/procurement/pr");
  });
  it("chỉ có điểm NCC → chấm điểm NCC", () => {
    expect(procurementLandingPath(P, new Set(["supplier.score.view", "quote.view"]))).toBe(
      "/p1/procurement/supplier-scores",
    );
  });
  it("chỉ có báo giá → báo giá", () => {
    expect(procurementLandingPath(P, new Set(["quote.view"]))).toBe("/p1/procurement/quotes");
  });
  it("chỉ có xem giá → biến động giá", () => {
    expect(procurementLandingPath(P, new Set(["stock.view_value"]))).toBe(
      "/p1/procurement/price-variance",
    );
  });
  it("vừa xem điểm NCC vừa xem giá → vẫn chấm điểm NCC", () => {
    expect(
      procurementLandingPath(P, new Set(["supplier.score.view", "stock.view_value"])),
    ).toBe("/p1/procurement/supplier-scores");
  });
  it("vừa có quyền PR/PO vừa xem giá → vẫn yêu cầu mua", () => {
    expect(procurementLandingPath(P, new Set(["po.view", "stock.view_value"]))).toBe(
      "/p1/procurement/pr",
    );
  });
});

describe("inventoryLandingPath (menu Kho đi thẳng, bỏ hop /inventory)", () => {
  it("chỉ xem chênh lệch kiểm kê → kiểm kê", () => {
    expect(inventoryLandingPath(P, new Set(["count.view_variance"]))).toBe("/p1/inventory/counts");
  });
});
