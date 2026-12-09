import {
  BarChart3,
  ListChecks,
  Trash2,
  ArrowRightLeft,
  ShoppingCart,
  WashingMachine,
  Scale,
  BedDouble,
  Bell,
  BellRing,
  Boxes,
  Building2,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  HeartPulse,
  ScrollText,
  ToggleRight,
  Hotel,
  KeyRound,
  LifeBuoy,
  LayoutDashboard,
  Gauge,
  Wrench,
  Shirt,
  Package,
  PackageCheck,
  Settings,
  Users,
  Wallet,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { vi } from "@/i18n/vi";
import { REPORT_CODES, getReportMeta } from "@/features/report/definitions";

/**
 * Điều hướng chính của app (ADR-006): 1 nguồn sự thật duy nhất.
 * Tập mã quyền của từng mục được chép 1-1 từ 11 component `*Link` cũ
 * (đã xóa khi thay header bằng sidebar). Mục nào người dùng không có
 * quyền nào trong tập thì ẩn — kiểm bằng mã quyền, KHÔNG kiểm tên vai
 * trò (AGENTS.md quy tắc 10).
 */

export type NavGroupId =
  "overview" | "operations" | "housekeeping" | "insights" | "system";

export type NavItem = {
  key: string;
  group: NavGroupId;
  label: string;
  href: (propertyId: string) => string;
  /** Tiền tố đường dẫn để đánh dấu mục đang mở. */
  matchPrefix: (propertyId: string) => string;
  icon: LucideIcon;
  visible: (permissions: ReadonlySet<string>) => boolean;
};

const hasAny =
  (...codes: string[]) =>
  (permissions: ReadonlySet<string>): boolean =>
    codes.some((code) => permissions.has(code));

const REPORT_PERMISSIONS = REPORT_CODES.map(
  (code) => getReportMeta(code).permission,
);

/**
 * Điểm đáp của khu Kho (R4-N5/R5-N5): phiếu lĩnh nếu có quyền lĩnh/duyệt/xuất/nhận,
 * không thì màn đầu tiên người dùng thật sự mở được (khớp thứ tự tab InventoryNav).
 * Dùng chung cho menu Kho và trang `/inventory`.
 */
export function inventoryLandingPath(
  propertyId: string,
  permissions: ReadonlySet<string>,
): string {
  const has = (...codes: string[]): boolean =>
    codes.some((code) => permissions.has(code));
  const base = `/${propertyId}/inventory`;
  if (
    has(
      "requisition.create",
      "requisition.approve",
      "requisition.issue",
      "requisition.receive",
    )
  ) {
    return `${base}/requisitions`;
  }
  if (has("transfer.send", "transfer.receive", "stock.view_qty")) {
    return `${base}/transfers`;
  }
  if (has("purpose_issue.post", "purpose_issue.reverse")) {
    return `${base}/issues`;
  }
  if (has("waste.propose", "waste.approve", "waste.approve.large")) {
    return `${base}/waste`;
  }
  if (
    has(
      "count.open",
      "count.perform",
      "count.view_variance",
      "count.lock",
      "count.adjust.approve",
    )
  ) {
    return `${base}/counts`;
  }
  if (has("stock.view_qty", "stock.view_value")) return `${base}/stock`;
  return `${base}/requisitions`;
}

/**
 * Điểm đáp khu Thu mua theo quyền: yêu cầu mua nếu có quyền PR/PO/chợ/tạm ứng/
 * dịch vụ, không thì điểm NCC, rồi báo giá. Dùng chung cho menu và `/procurement`.
 */
export function procurementLandingPath(
  propertyId: string,
  permissions: ReadonlySet<string>,
): string {
  const has = (...codes: string[]): boolean =>
    codes.some((code) => permissions.has(code));
  const base = `/${propertyId}/procurement`;
  if (
    has(
      "pr.create",
      "pr.approve",
      "po.create",
      "po.view",
      "market.order.create",
      "advance.request",
      "advance.approve",
      "advance.disburse",
      "advance.settle",
      "service.contract.manage",
      "service.accept",
    )
  ) {
    return `${base}/pr`;
  }
  if (permissions.has("supplier.score.view")) return `${base}/supplier-scores`;
  // Q335/W2-A: người chỉ xem giá đáp xuống trang Biến động giá (sau điểm
  // NCC để không đổi điểm đáp của người vừa xem điểm NCC vừa xem giá).
  if (permissions.has("stock.view_value")) return `${base}/price-variance`;
  return `${base}/quotes`;
}

/**
 * Menu Kho trỏ thẳng tới điểm đáp theo quyền (cùng hàm `inventoryLandingPath`
 * mà trang `/inventory` dùng để redirect phía máy chủ) — bỏ một vòng
 * `/inventory` → redirect (trang trắng + 2 RPC quyền) mỗi lần bấm menu Kho.
 * Trang `/inventory` vẫn giữ redirect cho URL gõ tay / liên kết cũ.
 */
export function resolveNavHref(
  item: NavItem,
  propertyId: string,
  permissions: ReadonlySet<string>,
): string {
  if (item.key === "inventory") {
    return inventoryLandingPath(propertyId, permissions);
  }
  if (item.key === "procurement") {
    return procurementLandingPath(propertyId, permissions);
  }
  return item.href(propertyId);
}

export const NAV_GROUPS: { id: NavGroupId; label: string }[] = [
  { id: "overview", label: vi.shell.groups.overview },
  { id: "operations", label: vi.shell.groups.operations },
  { id: "housekeeping", label: vi.shell.groups.housekeeping },
  { id: "insights", label: vi.shell.groups.insights },
  { id: "system", label: vi.shell.groups.system },
];

export const NAV_ITEMS: NavItem[] = [
  {
    key: "dashboard",
    group: "overview",
    label: vi.property.dashboard,
    href: (propertyId) => `/${propertyId}`,
    matchPrefix: (propertyId) => `/${propertyId}`,
    icon: LayoutDashboard,
    visible: () => true,
  },
  {
    key: "help",
    group: "overview",
    label: vi.guide.nav,
    href: (propertyId) => `/${propertyId}/guide`,
    matchPrefix: (propertyId) => `/${propertyId}/guide`,
    icon: LifeBuoy,
    visible: () => true,
  },
  {
    key: "procurement",
    group: "operations",
    label: vi.procurement.title,
    href: (propertyId) => `/${propertyId}/procurement`,
    matchPrefix: (propertyId) => `/${propertyId}/procurement`,
    icon: ClipboardList,
    visible: hasAny(
      "pr.create",
      "pr.approve",
      "po.create",
      "po.view",
      "service.contract.manage",
      "service.accept",
      // R-04: người chỉ xem điểm NCC / báo giá vẫn thấy mục Thu mua.
      "supplier.score.view",
      "quote.view",
      "quote.enter",
      "quote.select",
      // Q335/W2-A: người chỉ xem giá vẫn thấy mục Thu mua.
      "stock.view_value",
    ),
  },
  {
    key: "receiving",
    group: "operations",
    label: vi.receiving.receivingTitle,
    href: (propertyId) => `/${propertyId}/receiving`,
    matchPrefix: (propertyId) => `/${propertyId}/receiving`,
    icon: PackageCheck,
    visible: hasAny(
      "receiving.view",
      "receiving.review_photos",
      "supplier_return.post",
    ),
  },
  {
    key: "inventory",
    group: "operations",
    label: vi.inventory.title,
    href: (propertyId) => `/${propertyId}/inventory/requisitions`,
    matchPrefix: (propertyId) => `/${propertyId}/inventory`,
    icon: Boxes,
    visible: hasAny(
      "requisition.create",
      "requisition.approve",
      "requisition.issue",
      "requisition.receive",
      "transfer.send",
      "transfer.receive",
      "purpose_issue.post",
      "purpose_issue.reverse",
      "waste.propose",
      "waste.approve",
      "waste.approve.large",
      "stock.view_qty",
      "stock.view_value",
      "day.lock",
      "day.unlock",
      "period.close",
      "period.reopen",
    ),
  },
  {
    key: "finance",
    group: "operations",
    label: vi.finance.title,
    href: (propertyId) => `/${propertyId}/finance`,
    matchPrefix: (propertyId) => `/${propertyId}/finance`,
    icon: Wallet,
    visible: hasAny(
      "invoice.manage",
      "invoice.approve",
      "ap.view",
      "payment.request",
      "payment.approve",
      "payment.mark_paid",
      "advance.settle",
      "export.accounting",
      "po.view",
      // Q330: người chỉ có quyền ngân sách vẫn thấy mục Tài chính.
      "budget.manage",
      "budget.view",
    ),
  },
  {
    key: "restaurant",
    group: "operations",
    label: vi.restaurant.title,
    href: (propertyId) => `/${propertyId}/restaurant/kitchen`,
    matchPrefix: (propertyId) => `/${propertyId}/restaurant`,
    icon: UtensilsCrossed,
    visible: hasAny(
      "restaurant.view",
      "restaurant.dish.manage",
      "restaurant.sale.record",
      "restaurant.buffet.manage",
      "restaurant.banquet.manage",
      "spirit.weigh.review",
      "keycount.review",
      "avt.view",
      // Q336/Q337: người chỉ xem báo cáo F&B vẫn thấy mục Nhà hàng.
      "report.view.rpt_fnb_revenue",
      "restaurant.comp.request",
      "restaurant.comp.approve",
    ),
  },
  {
    key: "meters",
    group: "operations",
    label: vi.meters.nav,
    href: (propertyId) => `/${propertyId}/engineering/meters`,
    matchPrefix: (propertyId) => `/${propertyId}/engineering/meters`,
    icon: Gauge,
    visible: hasAny("meter.read", "meter.view", "meter.manage"),
  },
  {
    key: "maintenance",
    group: "operations",
    label: vi.maintenance.nav,
    href: (propertyId) => `/${propertyId}/engineering/maintenance`,
    matchPrefix: (propertyId) => `/${propertyId}/engineering/maintenance`,
    icon: Wrench,
    visible: hasAny(
      "maintenance.report",
      "maintenance.work",
      "maintenance.manage",
      "maintenance.view",
    ),
  },
  {
    key: "linen",
    group: "housekeeping",
    label: vi.linen.nav,
    href: (propertyId) => `/${propertyId}/housekeeping/linen`,
    matchPrefix: (propertyId) => `/${propertyId}/housekeeping/linen`,
    icon: Shirt,
    visible: hasAny(
      "linen.send",
      "linen.receive",
      "linen.manage",
      "linen.view",
      "linen.count",
      "linen.par.manage",
    ),
  },
  {
    key: "hkAssign",
    group: "housekeeping",
    label: vi.hkAssign.nav,
    href: (propertyId) => `/${propertyId}/housekeeping/assignments`,
    matchPrefix: (propertyId) => `/${propertyId}/housekeeping/assignments`,
    icon: ClipboardList,
    visible: hasAny("hk.assign.manage", "hk.assign.view"),
  },
  {
    key: "frontdesk",
    group: "housekeeping",
    label: vi.minibar.frontdeskTitle,
    href: (propertyId) => `/${propertyId}/frontdesk/minibar`,
    matchPrefix: (propertyId) => `/${propertyId}/frontdesk/minibar`,
    icon: Hotel,
    visible: hasAny(
      "minibar.request_check",
      "minibar.charge.confirm",
      "minibar.waive.request",
      "minibar.waive.approve",
    ),
  },
  {
    key: "pms-daily",
    group: "housekeeping",
    label: vi.pmsDaily.title,
    href: (propertyId) => `/${propertyId}/frontdesk/pms-daily`,
    matchPrefix: (propertyId) => `/${propertyId}/frontdesk/pms-daily`,
    icon: CalendarDays,
    visible: hasAny("pms.input"),
  },
  {
    key: "housekeeping",
    group: "housekeeping",
    label: vi.minibar.housekeepingTitle,
    href: (propertyId) => `/${propertyId}/housekeeping/minibar`,
    matchPrefix: (propertyId) => `/${propertyId}/housekeeping/minibar`,
    icon: BedDouble,
    visible: hasAny(
      "minibar.check",
      "minibar.refill",
      "minibar.price.manage",
      "minibar.reconcile",
      "report.view.rpt_minibar",
    ),
  },
  {
    key: "housekeeping-rooms",
    group: "housekeeping",
    label: vi.roomStatus.nav,
    href: (propertyId) => `/${propertyId}/housekeeping/rooms`,
    matchPrefix: (propertyId) => `/${propertyId}/housekeeping/rooms`,
    icon: BedDouble,
    visible: hasAny("room.status.view"),
  },
  {
    key: "housekeeping-standards",
    group: "housekeeping",
    label: vi.housekeeping.standardsTitle,
    href: (propertyId) => `/${propertyId}/housekeeping/standards`,
    matchPrefix: (propertyId) => `/${propertyId}/housekeeping/standards`,
    icon: ClipboardList,
    visible: hasAny("hk.standard.manage", "hk.trolley.operate"),
  },
  {
    key: "housekeeping-trolleys",
    group: "housekeeping",
    label: vi.housekeeping.trolleysTitle,
    href: (propertyId) => `/${propertyId}/housekeeping/trolleys`,
    matchPrefix: (propertyId) => `/${propertyId}/housekeeping/trolleys`,
    icon: Package,
    visible: hasAny("hk.trolley.operate", "hk.standard.manage"),
  },
  {
    key: "reports",
    group: "insights",
    label: vi.reports.title,
    href: (propertyId) => `/${propertyId}/reports`,
    matchPrefix: (propertyId) => `/${propertyId}/reports`,
    icon: BarChart3,
    visible: hasAny(...REPORT_PERMISSIONS),
  },
  {
    key: "chain-compare",
    group: "insights",
    label: vi.chainCompare.nav,
    href: (propertyId) => `/${propertyId}/chain-compare`,
    matchPrefix: (propertyId) => `/${propertyId}/chain-compare`,
    icon: Scale,
    visible: hasAny("chain.compare.view"),
  },
  {
    key: "uniform",
    group: "housekeeping",
    label: vi.uniform.nav,
    href: (propertyId) => `/${propertyId}/uniform`,
    matchPrefix: (propertyId) => `/${propertyId}/uniform`,
    icon: Shirt,
    visible: hasAny("uniform.issue", "uniform.view"),
  },
  {
    key: "laundry-runs",
    group: "housekeeping",
    label: vi.laundry.nav,
    href: (propertyId) => `/${propertyId}/laundry`,
    matchPrefix: (propertyId) => `/${propertyId}/laundry`,
    icon: WashingMachine,
    visible: hasAny("laundry.record", "laundry.view"),
  },
  {
    key: "central-purchase",
    group: "operations",
    label: vi.central.nav,
    href: (propertyId) => `/${propertyId}/central-purchase`,
    matchPrefix: (propertyId) => `/${propertyId}/central-purchase`,
    icon: ShoppingCart,
    visible: hasAny("central.purchase"),
  },
  {
    key: "interco",
    group: "operations",
    label: vi.interco.nav,
    href: (propertyId) => `/${propertyId}/interco`,
    matchPrefix: (propertyId) => `/${propertyId}/interco`,
    icon: ArrowRightLeft,
    visible: hasAny("interco.send", "interco.approve", "interco.receive", "interco.close", "interco.view"),
  },
  {
    key: "mrp",
    group: "operations",
    label: vi.mrp.nav,
    href: (propertyId) => `/${propertyId}/mrp`,
    matchPrefix: (propertyId) => `/${propertyId}/mrp`,
    icon: ListChecks,
    visible: hasAny("mrp.view"),
  },
  {
    key: "garbage",
    group: "operations",
    label: vi.garbage.nav,
    href: (propertyId) => `/${propertyId}/garbage`,
    matchPrefix: (propertyId) => `/${propertyId}/garbage`,
    icon: Trash2,
    visible: hasAny("garbage.record", "garbage.view"),
  },
  {
    key: "alerts",
    group: "insights",
    label: vi.alerts.title,
    href: (propertyId) => `/${propertyId}/alerts`,
    matchPrefix: (propertyId) => `/${propertyId}/alerts`,
    icon: Bell,
    visible: (permissions) =>
      [...permissions].some((p) => p.startsWith("alert.receive.")),
  },
  {
    key: "master",
    group: "system",
    label: vi.master.title,
    href: (propertyId) => `/${propertyId}/master/items`,
    matchPrefix: (propertyId) => `/${propertyId}/master`,
    icon: Package,
    visible: hasAny(
      "item.view",
      "item.manage",
      "warehouse.manage",
      "room.manage",
      "supplier.view",
      "price.view",
    ),
  },
  {
    key: "admin",
    group: "system",
    label: vi.admin.title,
    href: () => "/admin/roles",
    matchPrefix: () => "/admin",
    icon: Settings,
    visible: hasAny("admin.roles.manage", "admin.users.manage"),
  },
];

export type JumpDestination = {
  label: string;
  groupLabel: string;
  href: (propertyId: string) => string;
  /** Chỉ hiện khi người dùng thấy được mục cha. */
  visible: (permissions: ReadonlySet<string>) => boolean;
};

/**
 * Cờ hiển thị từng mục điều hướng khu quản trị (Q122): AppShell ở
 * mode="admin" nhận đúng object này từ server layout (quyền đã kiểm ở
 * layout, shell chỉ hiển thị theo cờ — không kiểm quyền ở đây).
 */
export type AdminNavVisibility = {
  roles: boolean;
  users: boolean;
  organizations: boolean;
  settings: boolean;
  approvalRules: boolean;
  alertRules: boolean;
  health: boolean;
  audit: boolean;
  modules: boolean;
};

export type AdminNavItem = {
  key: keyof AdminNavVisibility;
  label: string;
  href: string;
  icon: LucideIcon;
};

/**
 * Điều hướng khu quản trị: 1 nhóm duy nhất "Hệ thống" với 6 mục.
 * Nhãn lấy từ `vi.admin.*` (AGENTS.md quy tắc 11).
 */
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { key: "roles", label: vi.admin.roles, href: "/admin/roles", icon: KeyRound },
  { key: "users", label: vi.admin.users, href: "/admin/users", icon: Users },
  {
    key: "organizations",
    label: vi.admin.organizations,
    href: "/admin/organizations",
    icon: Building2,
  },
  {
    key: "settings",
    label: vi.admin.settings,
    href: "/admin/settings",
    icon: Settings,
  },
  {
    key: "approvalRules",
    label: vi.admin.approvalRules,
    href: "/admin/approval-rules",
    icon: ClipboardCheck,
  },
  {
    key: "alertRules",
    label: vi.admin.alertRules,
    href: "/admin/alert-rules",
    icon: BellRing,
  },
  {
    key: "health",
    label: vi.admin.health.title,
    href: "/admin/health",
    icon: HeartPulse,
  },
  {
    key: "audit",
    label: vi.admin.auditNav,
    href: "/admin/audit",
    icon: ScrollText,
  },
  {
    key: "modules",
    label: vi.admin.modulesNav,
    href: "/admin/modules",
    icon: ToggleRight,
  },
];

/**
 * Index tìm kiếm nhảy nhanh ở topbar (ADR-006): chỉ là các đích điều
 * hướng có sẵn, không tìm dữ liệu nghiệp vụ. Nhãn lấy từ `vi.ts`.
 */
export function buildJumpDestinations(propertyId: string): JumpDestination[] {
  const byKey = (key: string): NavItem =>
    NAV_ITEMS.find((item) => item.key === key) as NavItem;
  const item = (key: string, label: string, path: string): JumpDestination => {
    const parent = byKey(key);
    return {
      label,
      groupLabel: parent.label,
      href: () => `/${propertyId}${path}`,
      visible: parent.visible,
    };
  };
  return [
    ...NAV_ITEMS.map((navItem) => ({
      label: navItem.label,
      groupLabel:
        NAV_GROUPS.find((group) => group.id === navItem.group)?.label ?? "",
      href: () => navItem.href(propertyId),
      visible: navItem.visible,
    })),
    item("procurement", vi.procurement.nav.pr, "/procurement/pr"),
    item("procurement", vi.procurement.nav.po, "/procurement/po"),
    item("procurement", vi.procurement.pr.createTitle, "/procurement/pr/new"),
    item("procurement", vi.procurement.nav.approvals, "/procurement/approvals"),
    item("procurement", vi.procurement.nav.market, "/procurement/market"),
    item(
      "procurement",
      vi.procurement.market.createTitle,
      "/procurement/market/new",
    ),
    item("procurement", vi.procurement.nav.advances, "/procurement/advances"),
    item(
      "procurement",
      vi.procurement.nav.serviceContracts,
      "/procurement/service-contracts",
    ),
    item(
      "procurement",
      vi.service.schedulesTitle,
      "/procurement/service-contracts/schedules",
    ),
    item("receiving", vi.receiving.receivingTitle, "/receiving"),
    item("receiving", vi.receiving.returnsListTitle, "/receiving/returns"),
    item("receiving", vi.receiving.photoReviewTitle, "/receiving/review"),
    item("help", vi.help.title, "/help"),
    item("inventory", vi.receiving.listTitle, "/inventory/receipts"),
    item("inventory", vi.inventory.nav.requisitions, "/inventory/requisitions"),
    item("inventory", vi.inventory.nav.transfers, "/inventory/transfers"),
    item("inventory", vi.inventory.nav.issues, "/inventory/issues"),
    item("inventory", vi.inventory.nav.waste, "/inventory/waste"),
    item("inventory", vi.inventory.nav.stock, "/inventory/stock"),
    item("inventory", vi.inventory.nav.counts, "/inventory/counts"),
    item("inventory", vi.inventory.nav.locks, "/inventory/locks"),
    item("inventory", vi.count.openTitle, "/inventory/counts/new"),
    item("restaurant", vi.restaurant.navDishes, "/restaurant/dishes"),
    item("restaurant", vi.restaurant.navKitchen, "/restaurant/kitchen"),
    item("restaurant", vi.restaurant.navSales, "/restaurant/sales"),
    item("restaurant", vi.restaurant.navBuffet, "/restaurant/buffet"),
    item("restaurant", vi.restaurant.navBanquets, "/restaurant/banquets"),
    item("finance", vi.finance.navInvoices, "/finance/invoices"),
    item("finance", vi.finance.newInvoice, "/finance/invoices/new"),
    item("finance", vi.finance.navPayables, "/finance/payables"),
    item("finance", vi.finance.navAdvances, "/finance/advances"),
    item("finance", vi.finance.navPaymentRequests, "/finance/payment-requests"),
    item(
      "finance",
      vi.finance.newPaymentRequest,
      "/finance/payment-requests/new",
    ),
    item(
      "finance",
      vi.finance.navNoInvoiceListings,
      "/finance/no-invoice-listings",
    ),
    item("finance", vi.finance.navExport, "/finance/export"),
    item("frontdesk", vi.minibar.frontdeskTitle, "/frontdesk/minibar"),
    item("pms-daily", vi.pmsDaily.frontdeskTitle, "/frontdesk/pms-daily"),
    item("housekeeping", vi.minibar.housekeepingTitle, "/housekeeping/minibar"),
    ...REPORT_CODES.map((code) => {
      const parent = byKey("reports");
      return {
        label: getReportMeta(code).title,
        groupLabel: parent.label,
        href: () => `/${propertyId}/reports/${getReportMeta(code).slug}`,
        visible: (permissions: ReadonlySet<string>) =>
          permissions.has(getReportMeta(code).permission),
      };
    }),
    item("master", vi.master.nav.items, "/master/items"),
    item("master", vi.master.nav.itemGroups, "/master/item-groups"),
    item("master", vi.master.nav.uoms, "/master/uoms"),
    item("master", vi.master.nav.warehouses, "/master/warehouses"),
    item("master", vi.master.nav.rooms, "/master/rooms"),
    item("master", vi.master.nav.outlets, "/master/outlets"),
    item(
      "master",
      vi.master.nav.expenseCategories,
      "/master/expense-categories",
    ),
    item("master", vi.master.nav.suppliers, "/master/suppliers"),
    item("master", vi.master.nav.prices, "/master/prices"),
    item("master", vi.master.nav.import, "/master/import"),
    item("admin", vi.admin.roles, "/admin/roles"),
    item("admin", vi.admin.users, "/admin/users"),
    item("admin", vi.admin.approvalRules, "/admin/approval-rules"),
    item("admin", vi.admin.alertRules, "/admin/alert-rules"),
    item("admin", vi.admin.settings, "/admin/settings"),
    item("admin", vi.admin.health.title, "/admin/health"),
    {
      label: vi.password.changePasswordTitle,
      groupLabel: vi.auth.account,
      href: () => "/settings/password",
      visible: () => true,
    },
  ];
}

/** Khớp không dấu, không phân biệt hoa thường (tìm kiếm nhảy nhanh). */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}
