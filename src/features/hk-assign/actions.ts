"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import type { HkResult } from "./types";

/** Lưu phân phòng (Q328) qua RPC `hk_assign_save`; kiểm ngày, quyền, người được giao nằm trong Postgres. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

const uuid = z.string().uuid();
const schema = z.object({
  propertyId: uuid,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  lines: z.array(z.object({ roomId: uuid, attendantId: uuid.nullable() })).min(1),
});

export async function saveHkAssignmentsAction(
  input: z.infer<typeof schema>,
): Promise<HkResult<{ message: string }>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: vi.hkAssign.error };
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { error } = await supabase.rpc("hk_assign_save", {
    p_property: parsed.data.propertyId,
    p_date: parsed.data.date,
    p_lines: parsed.data.lines.map((l) => ({ room_id: l.roomId, attendant_id: l.attendantId })),
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  revalidatePath(`/${parsed.data.propertyId}/housekeeping/assignments`);
  revalidatePath(`/m/${parsed.data.propertyId}/rooms`);
  return { ok: true, data: { message: vi.hkAssign.saved } };
}
