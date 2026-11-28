import { describe, expect, it } from "vitest";
import {
  isPermissionsRefreshDue,
  PERMISSIONS_REFRESH_INTERVAL_MS,
} from "@/lib/permissions/refresh-policy";

describe("isPermissionsRefreshDue", () => {
  const interval = PERMISSIONS_REFRESH_INTERVAL_MS;

  it("chưa tới chu kỳ thì không làm mới", () => {
    expect(isPermissionsRefreshDue(1_000, 1_000 + interval - 1)).toBe(false);
  });

  it("đúng chu kỳ hoặc quá chu kỳ thì làm mới", () => {
    expect(isPermissionsRefreshDue(1_000, 1_000 + interval)).toBe(true);
    expect(isPermissionsRefreshDue(1_000, 1_000 + 3 * interval)).toBe(true);
  });

  it("chu kỳ mặc định là 5 phút và nhận chu kỳ tùy chỉnh", () => {
    expect(interval).toBe(300_000);
    expect(isPermissionsRefreshDue(0, 10, 10)).toBe(true);
    expect(isPermissionsRefreshDue(0, 9, 10)).toBe(false);
  });
});
