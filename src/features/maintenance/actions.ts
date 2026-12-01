"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { MAINT_NOTE_MIN, MAINT_PRIORITIES, type MaintResult } from "./types";

/** Báo/nhận/giao/hoàn thành/đóng/mở lại/hủy phiếu sửa chữa (Q320) qua RPC; quyền, SoD và luật trạng thái nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const uuid = z.string().uuid();

const reportSchema = z
  .object({
    propertyId: uuid,
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(1000).nullable().optional(),
    kind: z.enum(["room", "area"]),
    roomId: z.string().uuid().nullable().optional(),
    area: z.string().trim().max(80).nullable().optional(),
    priority: z.enum(MAINT_PRIORITIES as unknown as [string, ...string[]]),
  })
  .refine((v) => (v.kind === "room" ? !!v.roomId : (v.area?.trim().length ?? 0) >= 2), {
    message: vi.maintenance.error,
  });

export async function reportMaintenanceAction(
  input: z.infer<typeof reportSchema>,
): Promise<MaintResult<{ message: string }>> {
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.maintenance.error };
  const supabase = await rpcClient();
  const { error } = await supabase.rpc("maintenance_report", {
    p_property: parsed.data.propertyId,
    p_title: parsed.data.title,
    p_description: parsed.data.description?.length ? parsed.data.description : null,
    p_location_kind: parsed.data.kind,
    p_room: parsed.data.kind === "room" ? parsed.data.roomId : null,
    p_area: parsed.data.kind === "area" ? parsed.data.area : null,
    p_priority: parsed.data.priority,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.maintenance.form.done } };
}

const opSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("claim"), ticketId: uuid }),
  z.object({ op: z.literal("assign"), ticketId: uuid, userId: uuid }),
  z.object({ op: z.literal("complete"), ticketId: uuid, note: z.string().trim().min(MAINT_NOTE_MIN, vi.maintenance.action.shortNote).max(1000) }),
  z.object({ op: z.literal("close"), ticketId: uuid, note: z.string().trim().max(1000).nullable().optional() }),
  z.object({ op: z.literal("reopen"), ticketId: uuid, note: z.string().trim().min(MAINT_NOTE_MIN, vi.maintenance.action.shortNote).max(300) }),
  z.object({ op: z.literal("cancel"), ticketId: uuid, note: z.string().trim().min(MAINT_NOTE_MIN, vi.maintenance.action.shortNote).max(300) }),
]);

export async function maintenanceOpAction(
  input: z.infer<typeof opSchema>,
): Promise<MaintResult<{ message: string }>> {
  const parsed = opSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? vi.maintenance.error };
  }
  const v = parsed.data;
  const supabase = await rpcClient();
  const call = (() => {
    switch (v.op) {
      case "claim":
        return supabase.rpc("maintenance_claim", { p_ticket: v.ticketId });
      case "assign":
        return supabase.rpc("maintenance_assign", { p_ticket: v.ticketId, p_user: v.userId });
      case "complete":
        return supabase.rpc("maintenance_complete", { p_ticket: v.ticketId, p_note: v.note });
      case "close":
        return supabase.rpc("maintenance_close", { p_ticket: v.ticketId, p_note: v.note?.length ? v.note : null });
      case "reopen":
        return supabase.rpc("maintenance_reopen", { p_ticket: v.ticketId, p_reason: v.note });
      case "cancel":
        return supabase.rpc("maintenance_cancel", { p_ticket: v.ticketId, p_reason: v.note });
    }
  })();
  const { error } = await call;
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  return { ok: true, data: { message: vi.maintenance.action.done } };
}
