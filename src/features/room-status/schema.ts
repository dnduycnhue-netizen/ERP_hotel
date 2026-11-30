import { z } from "zod";
import { vi } from "@/i18n/vi";
import { ROOM_REASON_MAX, ROOM_STATUSES } from "./types";

export const setRoomStatusSchema = z.object({
  roomId: z.string().uuid(),
  status: z.enum(ROOM_STATUSES),
  reason: z
    .string()
    .trim()
    .max(ROOM_REASON_MAX, vi.roomStatus.reasonTooLong)
    .nullable()
    .optional(),
});

export type SetRoomStatusInput = z.infer<typeof setRoomStatusSchema>;
