"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCan } from "@/lib/permissions/permissions-provider";
import { cn } from "@/lib/utils";
import { vi } from "@/i18n/vi";

/** Tab điều hướng khu Nhà hàng (M06): ẩn tab mà user không có quyền xem. */
export function RestaurantNav({ propertyId }: { propertyId: string }) {
  const pathname = usePathname();

  // Mỗi useCan phải gọi vô điều kiện (không OR trực tiếp trên lời gọi
  // hook — ESLint react-hooks/rules-of-hooks bắt lỗi này).
  const canView = useCan("restaurant.view");
  const canManageDish = useCan("restaurant.dish.manage");
  const canRecordSale = useCan("restaurant.sale.record");
  const canManageBuffet = useCan("restaurant.buffet.manage");
  const canManageBanquet = useCan("restaurant.banquet.manage");
  const canReviewSpirit = useCan("spirit.weigh.review");
  const canReviewKeyCount = useCan("keycount.review");
  const canViewAvt = useCan("avt.view");
  const canViewFnbRevenue = useCan("report.view.rpt_fnb_revenue");
  const canRecordBreakdown = useCan("breakdown.record");
  const canViewBreakdown = useCan("breakdown.view");
  const canApproveBreakdown = useCan("breakdown.approve");
  const canManageStandard = useCan("breakdown.standard.manage");
  const canRecordProduction = useCan("production.record");
  const canViewProduction = useCan("production.view");
  const canApproveProduction = useCan("production.approve");
  const canManageProdStandard = useCan("production.standard.manage");
  const canRequestComp = useCan("restaurant.comp.request");
  const canApproveComp = useCan("restaurant.comp.approve");

  const links: { href: string; label: string }[] = [];
  if (
    canView ||
    canManageDish ||
    canRecordSale ||
    canManageBuffet ||
    canManageBanquet
  ) {
    links.push({
      href: `/${propertyId}/restaurant/kitchen`,
      label: vi.restaurant.navKitchen,
    });
  }
  if (canView || canManageDish) {
    links.push({
      href: `/${propertyId}/restaurant/dishes`,
      label: vi.restaurant.navDishes,
    });
  }
  if (canView || canRecordSale || canManageBuffet || canManageBanquet) {
    links.push({
      href: `/${propertyId}/restaurant/sales`,
      label: vi.restaurant.navSales,
    });
  }
  if (canView || canManageBuffet) {
    links.push({
      href: `/${propertyId}/restaurant/buffet`,
      label: vi.restaurant.navBuffet,
    });
  }
  if (canView || canManageBanquet) {
    links.push({
      href: `/${propertyId}/restaurant/banquets`,
      label: vi.restaurant.navBanquets,
    });
    links.push({
      href: `/${propertyId}/restaurant/halls`,
      label: vi.restaurant.navHalls,
    });
  }

  // Q314: tab "Tặng món" cho người ghi/duyệt tặng món (quy tắc 10).
  if (canRequestComp || canApproveComp) {
    links.push({
      href: `/${propertyId}/restaurant/comps`,
      label: vi.comps.nav,
    });
  }
  // Q310: tab "Cân rượu" chỉ cho người xem kết quả (quy tắc 10).
  if (canReviewSpirit) {
    links.push({
      href: `/${propertyId}/restaurant/spirit-weigh`,
      label: vi.spiritWeigh.navReview,
    });
  }

  // Q324: tab "Kiểm kê Key Items" cho người xem kết quả.
  if (canReviewKeyCount) {
    links.push({
      href: `/${propertyId}/restaurant/key-count`,
      label: vi.keyCount.navReview,
    });
  }

  // Q334: tab "AvT hằng ngày" cho người xem chênh lệch bằng tiền.
  if (canViewAvt) {
    links.push({
      href: `/${propertyId}/restaurant/avt`,
      label: vi.avt.nav,
    });
  }

  // Q336/Q337: tab "Menu Engineering" + "Flash cost" cho người xem báo cáo F&B.
  if (canViewFnbRevenue) {
    links.push({
      href: `/${propertyId}/restaurant/menu-engineering`,
      label: vi.menuEng.nav,
    });
    links.push({
      href: `/${propertyId}/restaurant/flash-cost`,
      label: vi.fnbFlash.nav,
    });
  }

  // Q339: tab "Pha lóc" (+ "Chuẩn yield" cho người xem/đặt chuẩn).
  if (canRecordBreakdown || canViewBreakdown || canApproveBreakdown || canManageStandard) {
    links.push({ href: `/${propertyId}/restaurant/breakdown`, label: vi.breakdown.nav });
  }
  if (canViewBreakdown || canApproveBreakdown || canManageStandard) {
    links.push({ href: `/${propertyId}/restaurant/breakdown/standards`, label: vi.breakdown.standardsNav });
  }

  // Q341: tab "Sản xuất lô" (+ "Định mức lô" cho người xem/đặt định mức).
  if (canRecordProduction || canViewProduction || canApproveProduction || canManageProdStandard) {
    links.push({ href: `/${propertyId}/restaurant/production`, label: vi.production.nav });
  }
  if (canViewProduction || canApproveProduction || canManageProdStandard) {
    links.push({ href: `/${propertyId}/restaurant/production/standards`, label: vi.production.standardsNav });
  }

  if (links.length === 0) return null;

  return (
    <nav
      aria-label={vi.restaurant.title}
      className="flex flex-wrap gap-1 border-b pb-2 print:hidden"
    >
      {links.map((link) => {
        const active =
          pathname.startsWith(link.href) &&
          !(link.href.endsWith("/restaurant/breakdown") && pathname.includes("/restaurant/breakdown/standards")) &&
          !(link.href.endsWith("/restaurant/production") && pathname.includes("/restaurant/production/standards"));
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
