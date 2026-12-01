import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { PaymentSchedule, ScheduleResult } from "./types";

/** Đọc lịch thanh toán (Q318) qua RPC `payment_schedule` (quyền `ap.view` do RPC kiểm; mọi số tiền đã tính trong Postgres). */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const num = z.coerce.number();

const schema = z.object({
  ok: z.literal(true),
  as_of: z.string(),
  weeks: num,
  summary: z.object({
    total_open: num,
    overdue: num,
    due_7d: num,
    due_30d: num,
    requested: num,
    unrequested: num,
    service_forecast: num,
  }),
  buckets: z.array(
    z.object({
      key: z.string(),
      from: z.string().nullable(),
      to: z.string().nullable(),
      total: num,
      suppliers: z.array(
        z.object({
          supplier_id: z.string(),
          code: z.string(),
          name: z.string(),
          amount: num,
          earliest_due: z.string(),
        }),
      ),
    }),
  ),
  requests: z.array(
    z.object({
      supplier_id: z.string(),
      code: z.string(),
      name: z.string(),
      status: z.enum(["submitted", "approved"]),
      total: num,
      due_date: z.string().nullable(),
      doc_no: z.string(),
    }),
  ),
  service: z.array(
    z.object({
      due_date: z.string(),
      title: z.string(),
      supplier_name: z.string(),
      amount: num,
      status: z.string(),
    }),
  ),
});

export async function getPaymentSchedule(
  propertyId: string,
  weeks = 8,
): Promise<ScheduleResult<PaymentSchedule>> {
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase.rpc("payment_schedule", {
    p_property: propertyId,
    p_weeks: weeks,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const parsed = schema.safeParse(data);
  if (!parsed.success) return { ok: false, error: vi.paymentSchedule.error };
  const d = parsed.data;
  return {
    ok: true,
    data: {
      asOf: d.as_of,
      weeks: d.weeks,
      summary: {
        totalOpen: d.summary.total_open,
        overdue: d.summary.overdue,
        due7d: d.summary.due_7d,
        due30d: d.summary.due_30d,
        requested: d.summary.requested,
        unrequested: d.summary.unrequested,
        serviceForecast: d.summary.service_forecast,
      },
      buckets: d.buckets.map((b) => ({
        key: b.key,
        from: b.from,
        to: b.to,
        total: b.total,
        suppliers: b.suppliers.map((s) => ({
          supplierId: s.supplier_id,
          code: s.code,
          name: s.name,
          amount: s.amount,
          earliestDue: s.earliest_due,
        })),
      })),
      requests: d.requests.map((r) => ({
        supplierId: r.supplier_id,
        code: r.code,
        name: r.name,
        status: r.status,
        total: r.total,
        dueDate: r.due_date,
        docNo: r.doc_no,
      })),
      service: d.service.map((s) => ({
        dueDate: s.due_date,
        title: s.title,
        supplierName: s.supplier_name,
        amount: s.amount,
        status: s.status,
      })),
    },
  };
}
