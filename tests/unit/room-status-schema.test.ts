import { describe, expect, it } from "vitest";
import { setRoomStatusSchema } from "@/features/room-status/schema";

const ID = "e0308000-0000-4000-8000-000000000401";

describe("setRoomStatusSchema", () => {
  it("nhận trạng thái hợp lệ", () => {
    expect(setRoomStatusSchema.safeParse({ roomId: ID, status: "cleaning" }).success).toBe(true);
  });
  it("từ chối trạng thái lạ", () => {
    expect(setRoomStatusSchema.safeParse({ roomId: ID, status: "bay_ba" }).success).toBe(false);
  });
  it("từ chối id không phải uuid", () => {
    expect(setRoomStatusSchema.safeParse({ roomId: "101", status: "clean" }).success).toBe(false);
  });
  it("từ chối lý do quá 300 ký tự", () => {
    expect(
      setRoomStatusSchema.safeParse({ roomId: ID, status: "out_of_order", reason: "x".repeat(301) }).success,
    ).toBe(false);
  });
});
