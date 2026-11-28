"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { getMyPermissionsAction } from "@/features/admin/actions";
import {
  isPermissionsRefreshDue,
  PERMISSIONS_REFRESH_INTERVAL_MS,
} from "./refresh-policy";

/**
 * Quyền của người dùng hiện tại tại khách sạn đang chọn
 * (docs/06-UI-UX.md mục 6.5): nạp lần đầu khi chọn khách sạn, làm mới
 * sau mỗi 5 phút và sau mỗi lần gán/thu hồi quyền.
 *
 * Server component truyền `initialPermissions` để lần render đầu không
 * phải chờ; client tự làm mới theo lịch.
 */
const PermissionsContext = createContext<ReadonlySet<string>>(
  new Set<string>(),
);

const RefreshContext = createContext<() => Promise<void>>(async () => {});

export function PermissionsProvider({
  propertyId,
  initialPermissions,
  children,
}: {
  propertyId: string | null;
  initialPermissions: string[];
  children: ReactNode;
}) {
  const [permissions, setPermissions] = useState<ReadonlySet<string>>(
    () => new Set(initialPermissions),
  );
  const lastRefreshRef = useRef(0);

  // R7-N2: server render lại layout (router.refresh, đổi quyền/module, đổi
  // phiên) gửi xuống bộ quyền mới — phải áp dụng ngay thay vì giữ bộ quyền
  // của lần render đầu tới lần hẹn giờ 5 phút kế tiếp. Dùng mẫu "đồng bộ
  // state từ props" của React (so sánh trong lúc render, không qua effect).
  const [seenInitial, setSeenInitial] = useState(initialPermissions);
  if (seenInitial !== initialPermissions) {
    setSeenInitial(initialPermissions);
    setPermissions(new Set(initialPermissions));
  }

  const refresh = useCallback(async () => {
    const next = await getMyPermissionsAction(propertyId);
    lastRefreshRef.current = Date.now();
    setPermissions(new Set(next));
  }, [propertyId]);

  useEffect(() => {
    lastRefreshRef.current = Date.now();
    // Tab ẩn/nền không làm mới: mỗi lần làm mới là một Server Action
    // (qua proxy + RPC) tính CPU Fluid; tab bỏ quên cả buổi sáng không nên
    // gọi server. Khi tab hiện lại mà đã quá chu kỳ thì làm mới ngay.
    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") {
        return;
      }
      void refresh();
    }, PERMISSIONS_REFRESH_INTERVAL_MS);
    const onVisible = () => {
      if (
        document.visibilityState === "visible" &&
        isPermissionsRefreshDue(lastRefreshRef.current, Date.now())
      ) {
        void refresh();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const value = useMemo(() => permissions, [permissions]);

  return (
    <PermissionsContext.Provider value={value}>
      <RefreshContext.Provider value={refresh}>
        {children}
      </RefreshContext.Provider>
    </PermissionsContext.Provider>
  );
}

/** Kiểm tra một mã quyền (AGENTS.md quy tắc 10: kiểm tra quyền, không kiểm tra vai trò). */
export function useCan(permissionCode: string): boolean {
  const permissions = useContext(PermissionsContext);
  return permissions.has(permissionCode);
}

/** Toàn bộ quyền hiện tại + hàm làm mới (dùng sau gán/thu hồi quyền). */
export function usePermissions(): {
  permissions: ReadonlySet<string>;
  refresh: () => Promise<void>;
} {
  return {
    permissions: useContext(PermissionsContext),
    refresh: useContext(RefreshContext),
  };
}
