import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getRpcErrorMessage } from "@/i18n/errors.vi";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import {
  MAINT_PRIORITIES,
  MAINT_STATUSES,
  type MaintAssignee,
  type MaintDetail,
  type MaintResult,
  type MaintRoomOption,
  type MaintTicket,
} from "./types";

/** Đọc phiếu sửa chữa (Q320) qua RPC `maintenance_*`; quyền và luật trạng thái do Postgres kiểm. */

function extractRpcCode(message: string): string | null {
  const match = message.match(/ERR_[A-Z_]+(?::[A-Za-z0-9._-]+)?/);
  return match ? match[0] : null;
}

async function rpcClient(): Promise<SupabaseClient> {
  return (await createClient()) as unknown as SupabaseClient;
}

const statusEnum = z.enum(MAINT_STATUSES as unknown as [string, ...string[]]);
const priorityEnum = z.enum(MAINT_PRIORITIES as unknown as [string, ...string[]]);

const listSchema = z.object({
  ok: z.literal(true),
  tickets: z.array(
    z.object({
      id: z.string(),
      doc_no: z.string(),
      title: z.string(),
      priority: priorityEnum,
      status: statusEnum,
      location: z.string(),
      location_kind: z.enum(["room", "area"]),
      room_status: z.string().nullable(),
      reported_by_name: z.string().nullable(),
      reported_at: z.string(),
      assigned_to_name: z.string().nullable(),
      mine_reported: z.boolean(),
      mine_assigned: z.boolean(),
    }),
  ),
});

const getSchema = z.object({
  ok: z.literal(true),
  ticket: z.object({
    id: z.string(),
    property_id: z.string(),
    doc_no: z.string(),
    title: z.string(),
    description: z.string().nullable(),
    priority: priorityEnum,
    status: statusEnum,
    location: z.string(),
    room_status: z.string().nullable(),
    reported_by_name: z.string().nullable(),
    reported_at: z.string(),
    assigned_to_name: z.string().nullable(),
    done_by_name: z.string().nullable(),
    resolution_note: z.string().nullable(),
    cancel_reason: z.string().nullable(),
    mine_reported: z.boolean(),
    mine_assigned: z.boolean(),
    mine_done: z.boolean(),
  }),
  events: z.array(
    z.object({
      from: statusEnum.nullable(),
      to: statusEnum,
      note: z.string().nullable(),
      by_name: z.string().nullable(),
      at: z.string(),
    }),
  ),
});

export async function listMaintenance(
  propertyId: string,
  status: string | null = null,
): Promise<MaintResult<MaintTicket[]>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("maintenance_list", {
    p_property: propertyId,
    p_status: status,
    p_limit: 200,
  });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const parsed = listSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: vi.maintenance.error };
  return {
    ok: true,
    data: parsed.data.tickets.map((t) => ({
      id: t.id,
      docNo: t.doc_no,
      title: t.title,
      priority: t.priority as MaintTicket["priority"],
      status: t.status as MaintTicket["status"],
      location: t.location,
      locationKind: t.location_kind,
      roomStatus: t.room_status,
      reportedByName: t.reported_by_name,
      reportedAt: t.reported_at,
      assignedToName: t.assigned_to_name,
      mineReported: t.mine_reported,
      mineAssigned: t.mine_assigned,
    })),
  };
}

export async function getMaintenance(ticketId: string): Promise<MaintResult<MaintDetail>> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("maintenance_get", { p_ticket: ticketId });
  if (error) return { ok: false, error: getRpcErrorMessage(extractRpcCode(error.message)) };
  const parsed = getSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: vi.maintenance.error };
  const t = parsed.data.ticket;
  return {
    ok: true,
    data: {
      id: t.id,
      propertyId: t.property_id,
      docNo: t.doc_no,
      title: t.title,
      description: t.description,
      priority: t.priority as MaintDetail["priority"],
      status: t.status as MaintDetail["status"],
      location: t.location,
      roomStatus: t.room_status,
      reportedByName: t.reported_by_name,
      reportedAt: t.reported_at,
      assignedToName: t.assigned_to_name,
      doneByName: t.done_by_name,
      resolutionNote: t.resolution_note,
      cancelReason: t.cancel_reason,
      mineReported: t.mine_reported,
      mineAssigned: t.mine_assigned,
      mineDone: t.mine_done,
      events: parsed.data.events.map((e) => ({
        from: e.from as MaintDetail["status"] | null,
        to: e.to as MaintDetail["status"],
        note: e.note,
        byName: e.by_name,
        at: e.at,
      })),
    },
  };
}

/** Người nhận việc được (cần `maintenance.manage`); lỗi quyền → danh sách rỗng (không chặn trang). */
export async function listAssignees(propertyId: string): Promise<MaintAssignee[]> {
  const supabase = await rpcClient();
  const { data, error } = await supabase.rpc("maintenance_assignees", { p_property: propertyId });
  if (error) return [];
  const parsed = z
    .object({ users: z.array(z.object({ id: z.string(), name: z.string().nullable() })) })
    .safeParse(data);
  return parsed.success ? parsed.data.users.map((u) => ({ id: u.id, name: u.name ?? u.id })) : [];
}

/** Phòng của khách sạn cho ô chọn vị trí (đọc qua RLS của `rooms`). */
export async function listRoomOptions(propertyId: string): Promise<MaintRoomOption[]> {
  const supabase = await rpcClient();
  const { data } = await supabase
    .from("rooms")
    .select("id, room_no")
    .eq("property_id", propertyId)
    .order("room_no");
  return ((data ?? []) as { id: string; room_no: string }[]).map((r) => ({ id: r.id, roomNo: r.room_no }));
}
