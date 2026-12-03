import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ErrorState } from "@/components/common/error-state";
import { MoneyText } from "@/components/common/money-text";
import {
  getApAging,
  getFinancePerms,
  listInvoices,
  listPaymentRequests,
} from "@/features/finance/queries";
import { listAdvances } from "@/features/procurement/queries";
import { vi } from "@/i18n/vi";
import { PageHeader } from "@/components/shell/page-header";

/** Tổng quan tài chính (T-041): còn phải trả, quá hạn, hóa đơn chờ xử lý. */
export default async function FinanceOverviewPage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;

  // Q330: người chỉ có quyền ngân sách (không có quyền công nợ/hóa đơn nào) vào thẳng trang Ngân sách
  // thay vì thấy tổng quan công nợ báo lỗi quyền.
  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  const have = new Set(myPerms ?? []);
  const hasApSide = [
    "invoice.manage",
    "invoice.approve",
    "ap.view",
    "payment.request",
    "payment.approve",
    "payment.mark_paid",
    "advance.settle",
    "advance.approve",
    "advance.disburse",
    "export.accounting",
    "po.view",
  ].some((p) => have.has(p));
  // Người chỉ có quyền xem/xuất đơn mua (vd thu mua) không có quyền công nợ/hóa đơn: vào thẳng trang Xuất file
  // thay vì thấy tổng quan báo lỗi quyền (Muse A-01).
  const hasCoreAp = [
    "invoice.manage",
    "invoice.approve",
    "ap.view",
    "payment.request",
    "payment.approve",
    "payment.mark_paid",
    "advance.settle",
    "advance.approve",
    "advance.disburse",
  ].some((p) => have.has(p));
  if (!hasCoreAp && (have.has("budget.manage") || have.has("budget.view"))) {
    redirect(`/${propertyId}/finance/budget`);
  }
  if (!hasCoreAp && hasApSide) {
    redirect(`/${propertyId}/finance/export`);
  }

  const [agingRes, invoicesRes, requestsRes, advancesRes, perms] =
    await Promise.all([
      getApAging(propertyId),
      listInvoices(propertyId),
      listPaymentRequests(propertyId, { status: "submitted" }),
      listAdvances(propertyId, { pageSize: 100 }),
      getFinancePerms(propertyId),
    ]);

  if (!agingRes.ok) {
    return <ErrorState description={agingRes.error} />;
  }
  if (!invoicesRes.ok) {
    return <ErrorState description={invoicesRes.error} />;
  }
  if (!requestsRes.ok) {
    return <ErrorState description={requestsRes.error} />;
  }
  // M-02 (Q298): người có quyền tài chính nhưng không có quyền tạm ứng (vd kế toán trưởng)
  // vẫn xem được tổng quan; chỉ ẩn thẻ "Tạm ứng chưa quyết toán" thay vì sập cả trang.

  const balance = agingRes.data.reduce((s, r) => s + r.balance, 0);
  const overdue = agingRes.data.reduce(
    (s, r) =>
      s + r.overdue1to30 + r.overdue31to60 + r.overdue61to90 + r.overdueOver90,
    0,
  );
  const waitingInvoices = invoicesRes.data.filter(
    (i) => i.status === "draft" || i.status === "on_hold",
  ).length;
  const unsettledAdvances = advancesRes.ok
    ? advancesRes.data.rows.filter((a) =>
        ["requested", "approved", "disbursed", "settling", "overdue"].includes(
          a.status,
        ),
      ).length
    : null;

  return (
    <div className="space-y-4">
      <PageHeader title={vi.finance.overviewTitle} />
      <p className="text-sm text-muted-foreground">{vi.finance.overviewHint}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          href={`/${propertyId}/finance/payables`}
          className="rounded-lg border bg-card p-4 hover:bg-muted/50"
        >
          <p className="text-sm text-muted-foreground">
            {vi.finance.totalPayable}
          </p>
          <p className="mt-1 text-xl font-semibold">
            <MoneyText amount={balance} />
          </p>
        </Link>
        <Link
          href={`/${propertyId}/finance/payables`}
          className="rounded-lg border bg-card p-4 hover:bg-muted/50"
        >
          <p className="text-sm text-muted-foreground">
            {vi.finance.totalOverdue}
          </p>
          <p
            className={`mt-1 text-xl font-semibold ${overdue > 0 ? "text-red-800" : ""}`}
          >
            <MoneyText amount={overdue} />
          </p>
        </Link>
        <Link
          href={`/${propertyId}/finance/payment-requests?status=submitted`}
          className="rounded-lg border bg-card p-4 hover:bg-muted/50"
        >
          <p className="text-sm text-muted-foreground">
            {vi.finance.pendingPaymentRequests}
          </p>
          <p className="mt-1 text-xl font-semibold">
            {requestsRes.data.length}
          </p>
        </Link>
        {unsettledAdvances === null ? null : (
          <Link
            href={`/${propertyId}/finance/advances`}
            className="rounded-lg border bg-card p-4 hover:bg-muted/50"
          >
            <p className="text-sm text-muted-foreground">
              {vi.finance.unsettledAdvances}
            </p>
            <p className="mt-1 text-xl font-semibold">{unsettledAdvances}</p>
          </Link>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href={`/${propertyId}/finance/invoices`}
          className="rounded-lg border bg-card p-4 hover:bg-muted/50"
        >
          <p className="font-medium">{vi.finance.navInvoices}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {waitingInvoices} {vi.finance.invoicesTitle.toLowerCase()} ·{" "}
            {vi.components.docStatus.draft}/{vi.components.docStatus.onHold}
          </p>
        </Link>
        <Link
          href={`/${propertyId}/finance/no-invoice-listings`}
          className="rounded-lg border bg-card p-4 hover:bg-muted/50"
        >
          <p className="font-medium">{vi.finance.navNoInvoiceListings}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {vi.finance.listingApproveNote}
          </p>
        </Link>
      </div>
      {!perms.canManageInvoice &&
      !perms.canApproveInvoice &&
      !perms.canViewAp &&
      !perms.canRequestPayment &&
      !perms.canApprovePayment &&
      !perms.canMarkPaid &&
      !perms.canSettleAdvance ? (
        <ErrorState description={vi.finance.noPermissionInvoice} />
      ) : null}
    </div>
  );
}
