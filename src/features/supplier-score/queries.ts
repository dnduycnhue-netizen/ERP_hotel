import "server-only";

import { vi } from "@/i18n/vi";
import {
  SUPPLIER_SCORE_DEFAULT_PERIOD,
  type SupplierScoreDetail,
  type SupplierScoreList,
  type SupplierScoreResult,
  type SupplierScoreRow,
} from "./types";

/**
 * Q290-DB — HÀM TẠM: trả dữ liệu mẫu để giao diện (Muse) dựng song song với
 * phần DB (Claude Code). Chữ ký hàm là hợp đồng và KHÔNG đổi; khi migration
 * `supplier_scorecard_*` xong, Claude Code thay thân hàm bằng lời gọi RPC.
 * Giao diện chỉ import từ file này và `types.ts`, không tự gọi Supabase.
 */

const SAMPLE_ROWS: SupplierScoreRow[] = [
  {
    supplierId: "00000000-0000-4000-8000-0000000000a1",
    supplierCode: "NCC-MAU-01",
    supplierName: vi.supplierScore.sample.veg,
    deliveries: 14,
    onTimePct: 92.9,
    fullQtyPct: 97.5,
    qualityPct: 99.1,
    pricePct: 100,
    score: 96.8,
    grade: "A",
  },
  {
    supplierId: "00000000-0000-4000-8000-0000000000a2",
    supplierCode: "NCC-MAU-02",
    supplierName: vi.supplierScore.sample.seafood,
    deliveries: 9,
    onTimePct: 66.7,
    fullQtyPct: 88.0,
    qualityPct: 81.4,
    pricePct: 75,
    score: 78.3,
    grade: "B",
  },
  {
    supplierId: "00000000-0000-4000-8000-0000000000a3",
    supplierCode: "NCC-MAU-03",
    supplierName: vi.supplierScore.sample.drinks,
    deliveries: 5,
    onTimePct: 40,
    fullQtyPct: 70.2,
    qualityPct: 90.5,
    pricePct: null,
    score: 62.6,
    grade: "C",
  },
  {
    supplierId: "00000000-0000-4000-8000-0000000000a4",
    supplierCode: "NCC-MAU-04",
    supplierName: vi.supplierScore.sample.stationery,
    deliveries: 2,
    onTimePct: 100,
    fullQtyPct: 100,
    qualityPct: null,
    pricePct: null,
    score: null,
    grade: null,
  },
];

export async function listSupplierScores(
  propertyId: string,
  days: number = SUPPLIER_SCORE_DEFAULT_PERIOD,
): Promise<SupplierScoreResult<SupplierScoreList>> {
  return { ok: true, data: { propertyId, days, rows: SAMPLE_ROWS } };
}

export async function getSupplierScoreDetail(
  propertyId: string,
  supplierId: string,
  days: number = SUPPLIER_SCORE_DEFAULT_PERIOD,
): Promise<SupplierScoreResult<SupplierScoreDetail>> {
  const summary = SAMPLE_ROWS.find((row) => row.supplierId === supplierId);
  if (!summary) {
    return { ok: false, error: vi.supplierScore.sample.notFound };
  }
  return {
    ok: true,
    data: {
      propertyId,
      days,
      summary,
      orders: [
        {
          poId: "00000000-0000-4000-8000-0000000000b1",
          poDocNo: "PO-MAU-0001",
          orderDate: "2026-11-02",
          expectedDate: "2026-11-04",
          lastReceivedDate: "2026-11-04",
          onTime: true,
          fullQtyPct: 100,
          lossPct: 0,
          overCeilingLines: 0,
          ceilingLines: 3,
        },
        {
          poId: "00000000-0000-4000-8000-0000000000b2",
          poDocNo: "PO-MAU-0002",
          orderDate: "2026-11-09",
          expectedDate: "2026-11-10",
          lastReceivedDate: "2026-11-12",
          onTime: false,
          fullQtyPct: 85.5,
          lossPct: 6.2,
          overCeilingLines: 1,
          ceilingLines: 2,
        },
        {
          poId: "00000000-0000-4000-8000-0000000000b3",
          poDocNo: "PO-MAU-0003",
          orderDate: "2026-11-20",
          expectedDate: null,
          lastReceivedDate: null,
          onTime: null,
          fullQtyPct: null,
          lossPct: null,
          overCeilingLines: 0,
          ceilingLines: 0,
        },
      ],
    },
  };
}
