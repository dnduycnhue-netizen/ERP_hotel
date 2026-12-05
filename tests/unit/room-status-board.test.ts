import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { visibleRoomNext } from "@/components/housekeeping/room-status-board";
import type { RoomRow } from "@/features/room-status/types";

function room(over: Partial<RoomRow>): RoomRow {
  return {
    id: "room-101",
    roomNo: "101",
    floor: "1",
    roomType: "Deluxe",
    status: "clean",
    statusAt: null,
    statusByName: null,
    reason: null,
    next: ["dirty", "inspected", "out_of_order"],
    ...over,
  };
}

/**
 * RS-01 — ẩn nút "Đã kiểm" trên phòng Sạch do chính người xem đặt (SoD
 * SOD_ROOM_INSPECT). Các chuyển khác giữ nguyên `next` do RPC quyết.
 */
describe("visibleRoomNext", () => {
  it("phòng Sạch do mình đặt: ẩn 'inspected', giữ 'dirty' và 'out_of_order'", () => {
    expect(visibleRoomNext(room({}), new Set(["room-101"]))).toEqual([
      "dirty",
      "out_of_order",
    ]);
  });

  it("phòng Sạch do người khác đặt: giữ đủ 3 nút", () => {
    expect(visibleRoomNext(room({}), new Set(["room-999"]))).toEqual([
      "dirty",
      "inspected",
      "out_of_order",
    ]);
  });

  it("phòng Bẩn: không ẩn gì dù mình là người đổi trạng thái trước đó", () => {
    expect(
      visibleRoomNext(
        room({ status: "dirty", next: ["cleaning", "out_of_order"] }),
        new Set(["room-101"]),
      ),
    ).toEqual(["cleaning", "out_of_order"]);
  });

  it("phòng Sạch do mình đặt nhưng `next` không có 'inspected': giữ nguyên", () => {
    expect(
      visibleRoomNext(room({ next: ["dirty", "out_of_order"] }), new Set(["room-101"])),
    ).toEqual(["dirty", "out_of_order"]);
  });
});
