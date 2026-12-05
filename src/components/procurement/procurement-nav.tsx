"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { vi } from "@/i18n/vi";

import { useCan } from "@/lib/permissions/permissions-provider";

/** Tab điều hướng khu thu mua: yêu cầu mua, đơn mua, chờ tôi duyệt. */
export function ProcurementNav({ propertyId }: { propertyId: string }) {
  const pathname = usePathname();
  const canViewSupplierScores = useCan("supplier.score.view");
  // Q293: cả hai hook gọi vô điều kiện rồi mới OR (rules-of-hooks).
  const canViewQuotes = useCan("quote.view");
  const canEnterQuotes = useCan("quote.enter");
  // Q335/W2-A: tab "Biến động giá" chỉ hiện khi có quyền xem giá (quy tắc 10).
  const canViewPrice = useCan("stock.view_value");

  const links = [
    { href: `/${propertyId}/procurement/pr`, label: vi.procurement.nav.pr },
    { href: `/${propertyId}/procurement/po`, label: vi.procurement.nav.po },
    {
      href: `/${propertyId}/procurement/approvals`,
      label: vi.procurement.nav.approvals,
    },
    {
      href: `/${propertyId}/procurement/market`,
      label: vi.procurement.nav.market,
    },
    {
      href: `/${propertyId}/procurement/advances`,
      label: vi.procurement.nav.advances,
    },
    {
      href: `/${propertyId}/procurement/service-contracts`,
      label: vi.procurement.nav.serviceContracts,
    },
    // Q290: tab "Chấm điểm NCC" chỉ hiện khi có quyền xem (quy tắc 10).
    // Quyền do migration 20261109591000 thêm và gán cho thu mua/quản lý/chủ/kế toán.
    ...(canViewSupplierScores
      ? [
          {
            href: `/${propertyId}/procurement/supplier-scores`,
            label: vi.supplierScore.nav,
          },
        ]
      : []),
    // Q335/W2-A: tab "Biến động giá" chỉ hiện khi có quyền xem giá.
    ...(canViewPrice
      ? [
          {
            href: `/${propertyId}/procurement/price-variance`,
            label: vi.priceVariance.nav,
          },
        ]
      : []),
    // Q293: tab "Báo giá" hiện khi có quyền xem hoặc nhập (quy tắc 10).
    // Quyền do migration Q293 thêm và gán theo M03c; chưa có trong DB tới
    // khi Claude Code xong migration nên tab ẩn trên môi trường thật.
    ...(canViewQuotes || canEnterQuotes
      ? [
          {
            href: `/${propertyId}/procurement/quotes`,
            label: vi.dailyQuote.nav,
          },
        ]
      : []),
  ];

  return (
    <nav
      aria-label={vi.procurement.nav.title}
      className="mb-6 flex gap-1 overflow-x-auto border-b"
    >
      {links.map((link) => {
        const isActive = pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "shrink-0 border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              isActive
                ? "border-brand text-brand"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
