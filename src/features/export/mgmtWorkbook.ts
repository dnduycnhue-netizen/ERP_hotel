import { utils, write, type WorkSheet } from "xlsx";
import type { ChainCompareReport } from "@/features/chain-compare/types";
import type { GarbageList, GarbageReport } from "@/features/garbage/types";
import type { IntercoLedgerReport, IntercoMarginReport } from "@/features/interco/types";
import type { LaundryList, LaundryReport } from "@/features/laundry-runs/types";
import type { MrpPlan } from "@/features/mrp/types";
import type { UniformList, UniformReport } from "@/features/uniform/types";
import type { UsaliReport } from "@/features/usali/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

/**
 * Workbook .xlsx cho ba báo cáo quản trị (Q352): nhu cầu vật tư, chi phí USALI, so sánh khách sạn.
 * Số lấy nguyên từ Postgres (không cộng trừ ở JS) và ghi thành số Excel thật; ô không có số để trống.
 * Chuỗi ghi dạng chữ (không bao giờ thành công thức).
 */

type Cell = string | number | null;
type Format = "text" | "money" | "qty" | "pct" | "int";
type Column = { label: string; format: Format };

const FORMATS: Record<Format, string | null> = {
  text: null,
  money: "#,##0",
  qty: "#,##0.####",
  pct: "#,##0.0",
  int: "#,##0",
};

function num(v: number | string | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function buildSheet(title: string, meta: string[], columns: Column[], rows: Cell[][]): WorkSheet {
  const head = [[title], ...meta.map((m) => [m]), [], columns.map((c) => c.label)];
  const sheet = utils.aoa_to_sheet([...head, ...rows]);
  const first = head.length;
  rows.forEach((row, r) => {
    row.forEach((value, c) => {
      const fmt = FORMATS[columns[c].format];
      if (fmt === null || typeof value !== "number") return;
      const cell = sheet[utils.encode_cell({ r: first + r, c })];
      if (cell) cell.z = fmt;
    });
  });
  sheet["!cols"] = columns.map((c) => ({ wch: c.format === "text" ? 28 : 16 }));
  return sheet;
}

function toBuffer(sheets: Array<[string, WorkSheet]>): Buffer {
  const book = utils.book_new();
  for (const [name, sheet] of sheets) utils.book_append_sheet(book, sheet, name.slice(0, 31));
  return write(book, { type: "buffer", bookType: "xlsx", cellStyles: false }) as Buffer;
}

export function buildMrpWorkbook(plan: MrpPlan, uomNames: UomNames, exportedAt: string): Buffer {
  const t = vi.mrp;
  const meta = [
    `${t.range}: ${plan.from} → ${plan.to}`,
    `${t.safety}: ${plan.safety_pct}`,
    `${vi.mgmtExport.exportedAt}: ${exportedAt}`,
  ];
  const warnings: Cell[][] = [
    ...(plan.tentative_banquets > 0 ? [[t.tentative.replace("{n}", String(plan.tentative_banquets))]] : []),
    ...plan.recipes_without_version.map((r) => [t.noRecipe.replace("{list}", `${r.recipe_name} (${r.portions})`)]),
    ...plan.unconvertible.map((u) => [t.unconvertible.replace("{list}", `${u.item_name} (${resolveUomName(uomNames, u.uom)})`)]),
  ];
  const sheets: Array<[string, WorkSheet]> = [
    [t.itemsTitle, buildSheet(t.title, meta, [
      { label: vi.mgmtExport.code, format: "text" },
      { label: t.colItem, format: "text" },
      { label: vi.mgmtExport.uom, format: "text" },
      { label: t.colNeed, format: "qty" },
      { label: t.colSafety, format: "qty" },
      { label: t.colOnHand, format: "qty" },
      { label: t.colIncoming, format: "qty" },
      { label: t.colShortfall, format: "qty" },
      { label: vi.mgmtExport.price, format: "money" },
      { label: t.colValue, format: "money" },
    ], plan.items.map((i) => [
      i.code, i.name, resolveUomName(uomNames, i.uom), num(i.need), num(i.safety), num(i.on_hand),
      num(i.incoming), num(i.shortfall), num(i.price), num(i.est_value),
    ]))],
    [t.recipesTitle, buildSheet(t.recipesTitle, meta, [
      { label: vi.mgmtExport.code, format: "text" },
      { label: t.colDish, format: "text" },
      { label: t.colBanquet, format: "qty" },
      { label: t.colBuffet, format: "qty" },
      { label: t.colSales, format: "qty" },
      { label: t.colTotal, format: "qty" },
    ], plan.recipes.map((r) => [r.recipe_code, r.recipe_name, num(r.banquet), num(r.buffet), num(r.sales), num(r.total)]))],
  ];
  if (warnings.length > 0) {
    sheets.push([vi.mgmtExport.warnings, buildSheet(vi.mgmtExport.warnings, meta, [{ label: vi.mgmtExport.warnings, format: "text" }], warnings)]);
  }
  return toBuffer(sheets);
}

export function buildUsaliWorkbook(report: UsaliReport, exportedAt: string): Buffer {
  const t = vi.usali;
  const meta = [`${t.month}: ${report.month}`, `${vi.mgmtExport.exportedAt}: ${exportedAt}`];
  const alloc = report.has_allocation;
  const columns: Column[] = [
    { label: t.colDepartment, format: "text" },
    { label: t.colCost, format: "money" },
    { label: `${t.colShare} (%)`, format: "pct" },
    { label: t.colPrev.replace("{month}", report.prev_month), format: "money" },
    { label: `${t.colChange} (%)`, format: "pct" },
    { label: t.colCpor, format: "money" },
    ...(alloc ? [
      { label: t.colAllocOut, format: "money" as const },
      { label: t.colAllocIn, format: "money" as const },
      { label: t.colAfter, format: "money" as const },
      { label: t.colAfterCpor, format: "money" as const },
    ] : []),
  ];
  const rows: Cell[][] = report.rows.map((r) => [
    r.department || t.noDepartment, num(r.total_cost), num(r.share_pct), num(r.prev_cost), num(r.change_pct), num(r.cpor),
    ...(alloc ? [num(r.allocated_out), num(r.allocated_in), num(r.after_cost), num(r.after_cpor)] : []),
  ]);
  rows.push([
    t.totalRow, num(report.totals.total_cost), null, num(report.totals.prev_cost), num(report.totals.change_pct), num(report.totals.cpor),
    ...(alloc ? [null, null, null, null] : []),
  ]);
  const categories: Cell[][] = report.rows.flatMap((r) =>
    r.categories.map((c) => [r.department || t.noDepartment, c.name || t.noCategory, num(c.total_cost)]),
  );
  return toBuffer([
    [vi.mgmtExport.usaliSheet, buildSheet(t.title, meta, columns, rows)],
    [t.colTopCategories, buildSheet(t.colTopCategories, meta, [
      { label: t.colDepartment, format: "text" },
      { label: t.colTopCategories, format: "text" },
      { label: t.colCost, format: "money" },
    ], categories)],
  ]);
}

export function buildChainWorkbook(report: ChainCompareReport, exportedAt: string): Buffer {
  const t = vi.chainCompare;
  const meta = [t.noteRange(report.from, report.to), `${vi.mgmtExport.exportedAt}: ${exportedAt}`];
  const columns: Column[] = [
    { label: t.colProperty, format: "text" },
    { label: `${t.colOccupancy} (%)`, format: "pct" },
    { label: t.colRoomsSold, format: "int" },
    { label: t.colFnbRevenue, format: "money" },
    { label: `${t.colCostPct} (%)`, format: "pct" },
    { label: `${t.colActualPct} (%)`, format: "pct" },
    { label: t.colAvt, format: "money" },
    { label: t.colPurchase, format: "money" },
    { label: t.colPurchasePerRoom, format: "money" },
    { label: t.colWaste, format: "money" },
    { label: `${t.colWastePct} (%)`, format: "pct" },
    { label: t.colRedAlerts, format: "int" },
  ];
  const rows: Cell[][] = report.rows.map((r) => [
    `${r.name} (${r.code})`, num(r.occupancy_pct), num(r.rooms_sold), num(r.fnb_revenue), num(r.fnb_cost_pct),
    num(r.fnb_est_actual_pct), num(r.avt_net), num(r.purchase), num(r.purchase_per_room_sold), num(r.waste),
    num(r.waste_pct_of_fnb), num(r.red_alerts_unacked),
  ]);
  const s = report.totals;
  rows.push([
    t.totalRow(s.properties), num(s.occupancy_pct), num(s.rooms_sold), num(s.fnb_revenue), num(s.fnb_cost_pct),
    num(s.fnb_est_actual_pct), null, num(s.purchase), num(s.purchase_per_room_sold), num(s.waste),
    num(s.waste_pct_of_fnb), num(s.red_alerts_unacked),
  ]);
  return toBuffer([[vi.mgmtExport.chainSheet, buildSheet(t.title, meta, columns, rows)]]);
}

/** Nhật ký rác thải: dòng nhật ký (người chỉ có quyền ghi: chỉ dòng của mình) + sheet theo loại khi có quyền xem báo cáo. */
export function buildGarbageWorkbook(list: GarbageList, report: GarbageReport | null, range: string, exportedAt: string): Buffer {
  const t = vi.garbage;
  const meta = [range, `${vi.mgmtExport.exportedAt}: ${exportedAt}`];
  const sheets: Array<[string, WorkSheet]> = [
    [t.listAll, buildSheet(t.title, meta, [
      { label: t.colDate, format: "text" },
      { label: t.category, format: "text" },
      { label: t.colWeight, format: "qty" },
      { label: t.colFee, format: "money" },
      { label: t.collector, format: "text" },
      { label: t.colBy, format: "text" },
      { label: t.colStatus, format: "text" },
      { label: t.note, format: "text" },
    ], list.rows.map((r) => [
      r.business_date, t.categories[r.category], num(r.weight_kg), num(r.fee_amount), r.collector ?? "", r.created_by_name ?? "",
      r.status === "voided" ? `${t.statusVoided}: ${r.void_reason ?? ""}` : t.statusActive, r.note ?? "",
    ]))],
  ];
  if (report) {
    sheets.push([t.reportTitle, buildSheet(t.reportTitle, meta, [
      { label: t.category, format: "text" },
      { label: t.colEntries, format: "int" },
      { label: t.colWeight, format: "qty" },
      { label: `${t.colShare} (%)`, format: "pct" },
      { label: t.colFee, format: "money" },
    ], [
      ...report.by_category.map((c) => [t.categories[c.category], num(c.entries), num(c.weight_kg), num(c.share_pct), num(c.fee_amount)]),
      [t.totalWeight, null, num(report.totals.weight_kg), null, num(report.totals.fee_amount)],
    ])]);
  }
  return toBuffer(sheets);
}

/** Giặt nội bộ: mẻ giặt + sheet theo loại khi có quyền xem báo cáo. Mẻ đã hủy ghi rõ trạng thái, không nằm trong tổng. */
export function buildLaundryWorkbook(list: LaundryList, report: LaundryReport | null, range: string, exportedAt: string): Buffer {
  const t = vi.laundry;
  const meta = [range, `${vi.mgmtExport.exportedAt}: ${exportedAt}`];
  const sheets: Array<[string, WorkSheet]> = [
    [t.listAll, buildSheet(t.title, meta, [
      { label: t.colDate, format: "text" },
      { label: t.loadType, format: "text" },
      { label: t.colWeight, format: "qty" },
      { label: t.cycles, format: "int" },
      { label: t.chemical, format: "money" },
      { label: t.energy, format: "money" },
      { label: t.colBy, format: "text" },
      { label: t.colStatus, format: "text" },
      { label: t.note, format: "text" },
    ], list.rows.map((r) => [
      r.business_date, t.types[r.load_type], num(r.weight_kg), num(r.cycles), num(r.chemical_cost), num(r.energy_cost),
      r.created_by_name ?? "", r.status === "voided" ? `${t.statusVoided}: ${r.void_reason ?? ""}` : t.statusActive, r.note ?? "",
    ]))],
  ];
  if (report) {
    sheets.push([t.reportTitle, buildSheet(t.reportTitle, [...meta, t.noteCost], [
      { label: t.loadType, format: "text" },
      { label: t.colRuns, format: "int" },
      { label: t.colWeight, format: "qty" },
      { label: t.colCost, format: "money" },
      { label: t.colCostPerKg, format: "money" },
    ], [
      ...report.by_type.map((c) => [t.types[c.load_type], num(c.runs), num(c.weight_kg), num(c.cost), num(c.cost_per_kg)]),
      [t.totalCost, null, num(report.totals.weight_kg), num(report.totals.cost), num(report.totals.cost_per_kg)],
    ])]);
  }
  return toBuffer(sheets);
}

/** Sổ đồng phục: phiếu cấp (tối đa 500 dòng mới nhất, như trên trang) + đang giữ theo nhân viên khi có quyền xem báo cáo. */
export function buildUniformWorkbook(list: UniformList, report: UniformReport | null, exportedAt: string): Buffer {
  const t = vi.uniform;
  const status = { issued: t.statusIssued, returned: t.statusReturned, lost: t.statusLost, voided: t.statusVoided };
  const meta = [`${vi.mgmtExport.exportedAt}: ${exportedAt}`, ...(list.rows.length >= 500 ? [vi.mgmtExport.truncated] : [])];
  const sheets: Array<[string, WorkSheet]> = [
    [t.listAll, buildSheet(t.title, meta, [
      { label: t.colIssued, format: "text" },
      { label: t.employeeCode, format: "text" },
      { label: t.employeeName, format: "text" },
      { label: t.department, format: "text" },
      { label: t.itemName, format: "text" },
      { label: t.size, format: "text" },
      { label: t.qty, format: "int" },
      { label: t.unitValue, format: "money" },
      { label: t.colStatus, format: "text" },
      { label: t.deduction, format: "money" },
      { label: t.note, format: "text" },
    ], list.rows.map((r) => [
      r.issued_date, r.employee_code, r.employee_name, r.department ?? "", r.item_name, r.size ?? "", num(r.qty), num(r.unit_value),
      status[r.status], num(r.deduction_amount), r.resolve_note ?? r.note ?? "",
    ]))],
  ];
  if (report) {
    sheets.push([t.holdingQty, buildSheet(t.holdingQty, meta, [
      { label: t.employeeCode, format: "text" },
      { label: t.employeeName, format: "text" },
      { label: t.department, format: "text" },
      { label: t.qty, format: "int" },
      { label: t.colValue, format: "money" },
      { label: t.colOldest, format: "text" },
      { label: t.colDaysHeld, format: "int" },
    ], report.holding.map((h) => [h.employee_code, h.employee_name, h.department ?? "", num(h.qty), num(h.value), h.oldest_issued, num(h.days_held)]))]);
  }
  return toBuffer(sheets);
}

/** Công nợ nội bộ giữa các pháp nhân (Q360): theo đối tác + chi tiết chứng từ. Số lấy nguyên từ Postgres. */
export function buildIntercoWorkbook(report: IntercoLedgerReport, exportedAt: string): Buffer {
  const t = vi.interco;
  const meta = [`${t.from}: ${report.from} · ${t.to}: ${report.to}`, `${vi.mgmtExport.exportedAt}: ${exportedAt}`];
  const dir = { receivable: t.receivable, payable: t.payable, collected: t.dirCollected, paid: t.dirPaid };
  return toBuffer([
    [t.counterparty, buildSheet(t.reportTitle, [...meta, t.reportNote], [
      { label: t.counterparty, format: "text" },
      { label: t.receivable, format: "money" },
      { label: t.collected, format: "money" },
      { label: t.outstandingReceivable, format: "money" },
      { label: t.payable, format: "money" },
      { label: t.paid, format: "money" },
      { label: t.outstandingPayable, format: "money" },
      { label: t.net, format: "money" },
    ], report.pairs.map((p) => [p.counterparty, num(p.receivable), num(p.collected), num(p.outstanding_receivable), num(p.payable), num(p.paid), num(p.outstanding_payable), num(p.net)]))],
    [t.colDoc, buildSheet(t.reportTitle, meta, [
      { label: t.colDoc, format: "text" },
      { label: t.counterparty, format: "text" },
      { label: t.direction, format: "text" },
      { label: t.amount, format: "money" },
      { label: t.entryDate, format: "text" },
      { label: t.dueDate, format: "text" },
    ], report.docs.map((g) => [g.doc_no, g.counterparty, dir[g.direction], num(g.amount), g.entry_date, g.due_date]))],
  ]);
}

/** Lãi/lỗ chuyển nội bộ phía pháp nhân gửi (Q376): theo đối tác + chi tiết chứng từ. Số lấy nguyên từ Postgres. */
export function buildIntercoMarginWorkbook(report: IntercoMarginReport, exportedAt: string): Buffer {
  const t = vi.interco;
  const meta = [`${t.from}: ${report.from} · ${t.to}: ${report.to}`, `${vi.mgmtExport.exportedAt}: ${exportedAt}`];
  return toBuffer([
    [t.counterparty, buildSheet(t.marginTitle, [...meta, t.marginNote], [
      { label: t.counterparty, format: "text" },
      { label: t.marginRevenue, format: "money" },
      { label: t.marginCost, format: "money" },
      { label: t.marginProfit, format: "money" },
      { label: t.marginPct, format: "pct" },
    ], report.pairs.map((p) => [p.counterparty, num(p.revenue), num(p.cost), num(p.margin), num(p.margin_pct)]))],
    [t.colDoc, buildSheet(t.marginTitle, meta, [
      { label: t.colDoc, format: "text" },
      { label: t.counterparty, format: "text" },
      { label: t.marginReceivedDate, format: "text" },
      { label: t.marginMarkup, format: "pct" },
      { label: t.marginRevenue, format: "money" },
      { label: t.marginCost, format: "money" },
      { label: t.marginProfit, format: "money" },
    ], report.docs.map((d) => [d.doc_no, d.counterparty, d.received_date, num(d.markup_pct), num(d.revenue), num(d.cost), num(d.margin)]))],
  ]);
}
