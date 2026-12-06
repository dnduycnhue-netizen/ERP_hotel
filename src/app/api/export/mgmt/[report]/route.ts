import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import type { ChainCompareReport } from "@/features/chain-compare/types";
import { buildChainWorkbook, buildMrpWorkbook, buildUsaliWorkbook } from "@/features/export/mgmtWorkbook";
import { callJsonRpc } from "@/features/export/rpc";
import type { MrpPlan } from "@/features/mrp/types";
import type { UsaliReport } from "@/features/usali/types";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient, getAuthenticatedUser } from "@/lib/supabase/server";
import { getUomNames } from "@/lib/uom/server";

/**
 * GET /api/export/mgmt/[report] — xuất Excel báo cáo quản trị (Q352), chỉ ĐỌC.
 *   mrp   ?property=<uuid>&days=1..30&safety=0..100   (quyền mrp.view)
 *   usali ?property=<uuid>&month=yyyy-mm              (quyền report.view.rpt_opex)
 *   chain ?from=yyyy-mm-dd&to=yyyy-mm-dd              (quyền chain.compare.view, từng khách sạn)
 * Quyền và phạm vi dữ liệu do chính RPC của trang kiểm trong Postgres (phiên người dùng, không service role).
 * 400 tham số sai · 401 chưa đăng nhập · 403 thiếu quyền · 404 loại báo cáo lạ.
 * Không ghi `export_batches` (bảng đó dành cho xuất kế toán, chống xuất trùng).
 */

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const schemas = {
  mrp: z.object({
    property: z.string().uuid(),
    days: z.coerce.number().int().min(1).max(30),
    safety: z.string().regex(/^\d{1,3}(\.\d{1,2})?$/),
  }),
  usali: z.object({ property: z.string().uuid(), month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) }),
  chain: z.object({ from: date, to: date }),
};

function fail(status: number, error: string, code?: string | null): NextResponse {
  return NextResponse.json({ error, ...(code ? { code } : {}) }, { status });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ report: string }> },
): Promise<NextResponse> {
  const { report } = await context.params;
  if (report !== "mrp" && report !== "usali" && report !== "chain") return fail(404, vi.export.unknownKind);

  const parsed = schemas[report].safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return fail(400, vi.mgmtExport.invalidParams);

  const supabase = await createClient();
  const user = await getAuthenticatedUser(supabase);
  if (!user) return fail(401, vi.export.unauthorized);

  const q = parsed.data as { property?: string; days?: number; safety?: string; month?: string; from?: string; to?: string };
  const call =
    report === "mrp"
      ? { fn: "mrp_plan", args: { p_property: q.property, p_days: q.days, p_safety_pct: q.safety } }
      : report === "usali"
        ? { fn: "usali_report", args: { p_property: q.property, p_month: q.month } }
        : { fn: "chain_compare", args: { p_from: q.from, p_to: q.to } };

  const result = await callJsonRpc(supabase, call.fn, call.args);
  if (!result.ok) {
    if (result.sqlstate === "42501") return fail(403, getRpcErrorMessage(result.code), result.code);
    if (result.code === "ERR_INVALID_VALUE") return fail(400, getRpcErrorMessage(result.code), result.code);
    return fail(500, vi.mgmtExport.failed, result.code);
  }

  const exportedAt = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  let buffer: Buffer;
  let name: string;
  try {
    if (report === "mrp") {
      const plan = result.data as MrpPlan;
      buffer = buildMrpWorkbook(plan, await getUomNames(), exportedAt);
      name = `nhu-cau-vat-tu-${plan.from}-${plan.to}.xlsx`;
    } else if (report === "usali") {
      const data = result.data as UsaliReport;
      buffer = buildUsaliWorkbook(data, exportedAt);
      name = `chi-phi-bo-phan-${data.month}.xlsx`;
    } else {
      const data = result.data as ChainCompareReport;
      buffer = buildChainWorkbook(data, exportedAt);
      name = `so-sanh-khach-san-${data.from}-${data.to}.xlsx`;
    }
  } catch {
    return fail(500, vi.mgmtExport.failed);
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name.replace(/[^A-Za-z0-9._-]/g, "-")}"`,
      "Cache-Control": "no-store",
    },
  });
}
