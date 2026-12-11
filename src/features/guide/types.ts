/**
 * Mô hình dữ liệu Trung tâm Hướng dẫn & SOP (Q364).
 * Mọi đường dẫn `screen`/`path`/`route` viết KHÔNG kèm tiền tố khách sạn
 * (ví dụ "/procurement/po"); `resolveGuideHref` ghép tiền tố khi hiển thị.
 */

export type GuideIconName =
  | "shopping-cart"
  | "package-check"
  | "boxes"
  | "wallet"
  | "utensils"
  | "bed"
  | "shirt"
  | "wrench"
  | "gauge"
  | "chart"
  | "settings"
  | "building"
  | "users"
  | "shield"
  | "clipboard"
  | "scale"
  | "hotel"
  | "trash"
  | "arrow-right-left"
  | "lock"
  | "book";

export type WorkflowNode = {
  id: string;
  stepNumber: number;
  title: string;
  /** Vai trò thực hiện (tên hiển thị). */
  role: string;
  /** Mô tả ngắn việc làm ở bước này. */
  action: string;
  /** Màn hình thật (không kèm tiền tố khách sạn). */
  screen: string;
  /** Các thao tác cụ thể; nhãn nút/tab đặt trong dấu nháy đơn. */
  details: string[];
  /** Cảnh báo kiểm soát rủi ro/bảo mật của bước. */
  caution?: string;
};

export type WorkflowDiagram = {
  id: string;
  /** Mã quyền liên quan: có ÍT NHẤT MỘT quyền thì quy trình "Dành cho bạn". */
  perms: string[];
  /** Mã SOP, ví dụ SOP-PO-01. */
  code: string;
  title: string;
  description: string;
  primaryRole: string;
  nodes: WorkflowNode[];
};

export type RoleGuide = {
  key: string;
  /** Mã quy trình (id trong workflows.ts) mà vai trò này tham gia. */
  sopIds: string[];
  title: string;
  badge: string;
  badgeColor: "blue" | "emerald" | "amber" | "violet" | "rose" | "slate" | "cyan";
  iconName: GuideIconName;
  description: string;
  keyResponsibilities: string[];
  allowedRoutes: { path: string; label: string; desc: string }[];
  prohibitedActions: string[];
  dailyChecklist: string[];
  securityNote: string;
};

export type ModuleFeature = {
  name: string;
  description: string;
  howTo: string[];
  tips?: string;
};

export type ModuleGuide = {
  id: string;
  /** Mã quyền liên quan (xem WorkflowDiagram.perms). */
  perms: string[];
  title: string;
  route: string;
  iconName: GuideIconName;
  summary: string;
  rolesInvolved: string[];
  features: ModuleFeature[];
  faq: { q: string; a: string }[];
};

export type RuleItem = { rule: string; detail: string; where?: string };

export type RuleGroup = {
  id: string;
  title: string;
  iconName: GuideIconName;
  rules: RuleItem[];
};

export type GuideSource = "workflow" | "module" | "rule" | "role";
