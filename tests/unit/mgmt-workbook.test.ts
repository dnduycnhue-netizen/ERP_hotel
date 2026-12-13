import { describe, expect, it } from "vitest";
import { read, utils } from "xlsx";
import { buildChainWorkbook, buildGarbageWorkbook, buildIntercoMarginWorkbook, buildIntercoWorkbook, buildMrpWorkbook, buildUsaliWorkbook } from "@/features/export/mgmtWorkbook";
import type { GarbageList } from "@/features/garbage/types";
import type { IntercoLedgerReport, IntercoMarginReport } from "@/features/interco/types";
import type { ChainCompareReport } from "@/features/chain-compare/types";
import type { MrpPlan } from "@/features/mrp/types";
import type { UsaliReport } from "@/features/usali/types";

function rows(buffer: Buffer, index = 0): unknown[][] {
  const book = read(buffer, { type: "buffer" });
  return utils.sheet_to_json<unknown[]>(book.Sheets[book.SheetNames[index]], { header: 1, raw: true });
}

const plan: MrpPlan = {
  from: "2026-12-06", to: "2026-12-12", days: 7, safety_pct: 0, history_days: 28,
  items: [{ item_id: "i1", code: "BOT", name: "=1+1", uom: "kg", need: 5, safety: 0, on_hand: 2, expired: 0, incoming: 1, shortfall: 2, price: null, est_value: null }],
  recipes: [{ recipe_code: "BANH", recipe_name: "Bánh", banquet: 20, buffet: 10, sales: 70, total: 100 }],
  recipes_without_version: [], unconvertible: [], tentative_banquets: 1, est_shortfall_value: 0, unpriced_short_items: 1,
};

describe("buildMrpWorkbook (Q352)", () => {
  it("ghi số thành số Excel thật, tên đơn vị tiếng Việt, ô thiếu giá để trống, chuỗi không thành công thức", () => {
    const buffer = buildMrpWorkbook(plan, { kg: "Kilôgam" }, "06/12/2026");
    const data = rows(buffer).find((r) => r[0] === "BOT");
    expect(data).toBeDefined();
    expect(data?.[1]).toBe("=1+1");
    expect(data?.[2]).toBe("Kilôgam");
    expect(data?.[3]).toBe(5);
    expect(data?.[7]).toBe(2);
    expect(data?.[8] ?? null).toBeNull();
    const book = read(buffer, { type: "buffer", cellFormula: true });
    const sheet = book.Sheets[book.SheetNames[0]];
    expect(Object.values(sheet).some((c) => typeof c === "object" && c !== null && "f" in c)).toBe(false);
    expect(book.SheetNames).toHaveLength(3); // nguyên liệu, món, cảnh báo (có tiệc chưa xác nhận)
  });
});

describe("buildUsaliWorkbook (Q352)", () => {
  const report: UsaliReport = {
    month: "2026-12", prev_month: "2026-11", rooms_sold: 0, prev_rooms_sold: 0, has_allocation: false,
    rows: [{ department: "", total_cost: 100000, share_pct: 100, prev_cost: 0, change_pct: null, cpor: null, allocated_out: 0, allocated_in: 0, after_cost: 100000, after_cpor: null, categories: [] }],
    totals: { total_cost: 100000, prev_cost: 0, change_pct: null, cpor: null },
  };
  it("có dòng chưa gán bộ phận, dòng tổng, và chỉ thêm cột phân bổ khi có quy tắc", () => {
    const plain = rows(buildUsaliWorkbook(report, "x"));
    const header = plain.find((r) => r[0] === "Bộ phận");
    expect(header).toHaveLength(6);
    expect(plain.some((r) => r[0] === "Chưa gán bộ phận" && r[1] === 100000)).toBe(true);
    expect(plain.some((r) => r[0] === "Toàn khách sạn")).toBe(true);
    const withAlloc = rows(buildUsaliWorkbook({ ...report, has_allocation: true }, "x"));
    expect(withAlloc.find((r) => r[0] === "Bộ phận")).toHaveLength(10);
  });
});

describe("buildChainWorkbook (Q352)", () => {
  const base = { rooms_available: 100, rooms_sold: 70, occupancy_pct: 70, fnb_revenue: 0, fnb_cost: 0, fnb_cost_pct: null, fnb_est_actual_pct: null, purchase: 5000, waste: 0, waste_pct_of_fnb: null, purchase_per_room_sold: 71, red_alerts_unacked: 2 };
  const report: ChainCompareReport = {
    from: "2026-12-01", to: "2026-12-05",
    rows: [{ ...base, property_id: "p1", code: "KS1", name: "Khách sạn Một", avt_net: -100, fnb_unknown_lines: 0 }],
    totals: { ...base, properties: 1 },
  };
  it("mỗi khách sạn một dòng cộng dòng tổng, số âm giữ nguyên dấu", () => {
    const data = rows(buildChainWorkbook(report, "x"));
    const one = data.find((r) => r[0] === "Khách sạn Một (KS1)");
    expect(one?.[6]).toBe(-100);
    expect(data.some((r) => String(r[0]).startsWith("Toàn bộ (1"))).toBe(true);
  });
});

describe("buildGarbageWorkbook (Q353)", () => {
  const list: GarbageList = {
    can_record: true, can_see_all: false, can_void_any: false, me: "u1",
    rows: [{ id: "g1", business_date: "2026-12-06", category: "food", weight_kg: 12.5, fee_amount: 0, collector: null, note: null, status: "voided", void_reason: "Ghi nhầm", created_by: "u1", created_by_name: "A", created_at: "x" }],
  };
  it("người chỉ có quyền ghi: chỉ có sheet nhật ký; dòng hủy ghi rõ lý do", () => {
    const buffer = buildGarbageWorkbook(list, null, "x", "y");
    expect(read(buffer, { type: "buffer" }).SheetNames).toHaveLength(1);
    const row = rows(buffer).find((r) => r[0] === "2026-12-06");
    expect(row?.[2]).toBe(12.5);
    expect(row?.[6]).toBe("Đã hủy: Ghi nhầm");
  });
});

describe("buildIntercoWorkbook (Q360)", () => {
  const report: IntercoLedgerReport = {
    from: "2026-12-01", to: "2026-12-07",
    pairs: [{ counterparty_entity_id: "e2", counterparty: "Pháp nhân B", receivable: 1000000, payable: 0, collected: 400000, paid: 0, outstanding_receivable: 600000, outstanding_payable: 0, net: 600000 }],
    docs: [
      { transfer_id: "t1", doc_no: "ICT-1", direction: "receivable", amount: 1000000, entry_date: "2026-12-03", due_date: "2027-01-02", counterparty: "Pháp nhân B" },
      { transfer_id: "", doc_no: "CK-001", direction: "collected", amount: 400000, entry_date: "2026-12-05", due_date: "2026-12-05", counterparty: "Pháp nhân B" },
    ],
  };
  it("có dòng theo đối tác với số còn phải thu và chi tiết phân biệt chứng từ với thanh toán", () => {
    const buffer = buildIntercoWorkbook(report, "x");
    const pair = rows(buffer, 0).find((r) => r[0] === "Pháp nhân B");
    expect(pair?.[3]).toBe(600000);
    const docs = rows(buffer, 1);
    expect(docs.some((r) => r[0] === "ICT-1" && r[2] === "Phải thu")).toBe(true);
    expect(docs.some((r) => r[0] === "CK-001" && r[2] === "Đã thu" && r[3] === 400000)).toBe(true);
  });
});

describe("buildIntercoMarginWorkbook (Q376)", () => {
  const report: IntercoMarginReport = {
    from: "2026-12-01", to: "2026-12-07",
    pairs: [{ counterparty_entity_id: "e2", counterparty: "=Pháp nhân B", revenue: 1100000, cost: 1000000, margin: 100000, margin_pct: 9.1 }],
    docs: [{ transfer_id: "t1", doc_no: "ICT-1", received_date: "2026-12-03", counterparty: "Pháp nhân B", markup_pct: 10, revenue: 1100000, cost: 1000000, margin: 100000 }],
  };
  it("ghi doanh thu, giá vốn, lãi thành số thật; chuỗi không thành công thức; có sheet chi tiết", () => {
    const buffer = buildIntercoMarginWorkbook(report, "x");
    const pair = rows(buffer, 0).find((r) => r[0] === "=Pháp nhân B");
    expect(pair?.[1]).toBe(1100000);
    expect(pair?.[3]).toBe(100000);
    expect(pair?.[4]).toBe(9.1);
    const doc = rows(buffer, 1).find((r) => r[0] === "ICT-1");
    expect(doc?.[3]).toBe(10);
    expect(doc?.[6]).toBe(100000);
  });
  it("tỷ lệ lãi null thì để trống", () => {
    const buffer = buildIntercoMarginWorkbook({ ...report, pairs: [{ ...report.pairs[0], margin_pct: null }] }, "x");
    const pair = rows(buffer, 0).find((r) => r[0] === "=Pháp nhân B");
    expect(pair?.[4]).toBeUndefined();
  });
});
