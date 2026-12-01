import Link from "next/link";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney } from "@/components/common/money-text";
import { interpolate } from "@/components/count/count-utils";
import { PageHeader } from "@/components/shell/page-header";
import { getPaymentSchedule } from "@/features/payment-schedule/queries";
import { vi } from "@/i18n/vi";

const dmy = (ymd: string): string => ymd.split("-").reverse().join("/");

/** Lịch thanh toán (Q318): công nợ mở theo tuần đến hạn; chỉ đọc. RPC tự kiểm `ap.view`. */
export default async function PaymentSchedulePage({
  params,
}: {
  params: Promise<{ property: string }>;
}) {
  const { property: propertyId } = await params;
  const res = await getPaymentSchedule(propertyId);
  if (!res.ok) return <ErrorState description={res.error} />;
  const { summary, buckets, requests, service, asOf } = res.data;
  const T = vi.paymentSchedule;
  const th = "px-3 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase";

  const cards: Array<[string, number]> = [
    [T.summary.totalOpen, summary.totalOpen],
    [T.summary.overdue, summary.overdue],
    [T.summary.due7d, summary.due7d],
    [T.summary.due30d, summary.due30d],
    [T.summary.requested, summary.requested],
    [T.summary.unrequested, summary.unrequested],
    [T.summary.serviceForecast, summary.serviceForecast],
  ];

  function bucketLabel(b: (typeof buckets)[number]): string {
    if (b.key === "overdue") return T.buckets.overdue;
    if (b.key === "later") return T.buckets.later;
    return `${interpolate(T.buckets.week, { n: b.key.slice(1) })} · ${interpolate(T.buckets.range, {
      from: b.from ? dmy(b.from) : "",
      to: b.to ? dmy(b.to) : "",
    })}`;
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={T.title} description={`${T.description} ${T.asOf} ${dmy(asOf)}.`} />

      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-lg border bg-card p-3">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-lg font-semibold">{formatMoney(value)}</dd>
          </div>
        ))}
      </dl>

      <div>
        <Link
          href={`/${propertyId}/finance/payment-requests`}
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {T.createRequest} →
        </Link>
      </div>

      {summary.totalOpen === 0 ? (
        <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">{T.empty}</p>
      ) : (
        <div className="space-y-2">
          {buckets
            .filter((b) => b.total > 0 || b.key === "overdue")
            .map((b) => (
              <details
                key={b.key}
                className="rounded-lg border bg-card"
                open={b.key === "overdue" || b.key === "w1"}
              >
                <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-medium">
                  <span>{bucketLabel(b)}</span>
                  <span className={b.key === "overdue" && b.total > 0 ? "font-semibold text-red-700" : "font-semibold"}>
                    {formatMoney(b.total)}
                  </span>
                </summary>
                {b.suppliers.length === 0 ? (
                  <p className="px-4 pb-3 text-sm text-muted-foreground">{T.buckets.noSuppliers}</p>
                ) : (
                  <div className="overflow-x-auto px-4 pb-3">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left">
                          <th className={th}>{T.buckets.supplier}</th>
                          <th className={`${th} text-right`}>{T.buckets.amount}</th>
                          <th className={th}>{T.buckets.earliestDue}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {b.suppliers.map((s) => (
                          <tr key={s.supplierId} className="border-t">
                            <td className="px-3 py-2">{s.name}</td>
                            <td className="px-3 py-2 text-right">{formatMoney(s.amount)}</td>
                            <td className="px-3 py-2 whitespace-nowrap">{dmy(s.earliestDue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </details>
            ))}
        </div>
      )}

      <section className="space-y-2">
        <h2 className="text-base font-semibold">{T.requests.title}</h2>
        {requests.length === 0 ? (
          <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">{T.requests.empty}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className={th}>{T.requests.docNo}</th>
                  <th className={th}>{T.requests.supplier}</th>
                  <th className={`${th} text-right`}>{T.requests.total}</th>
                  <th className={th}>{T.requests.due}</th>
                  <th className={th}>{T.requests.status}</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.docNo} className="border-t">
                    <td className="px-3 py-2.5 font-mono text-xs">{r.docNo}</td>
                    <td className="px-3 py-2.5">{r.name}</td>
                    <td className="px-3 py-2.5 text-right">{formatMoney(r.total)}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{r.dueDate ? dmy(r.dueDate) : "—"}</td>
                    <td className="px-3 py-2.5">
                      {r.status === "approved" ? T.requests.statusApproved : T.requests.statusSubmitted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">{T.service.title}</h2>
        {service.length === 0 ? (
          <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">{T.service.empty}</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-left">
                <tr>
                  <th className={th}>{T.service.due}</th>
                  <th className={th}>{T.service.contract}</th>
                  <th className={th}>{T.service.supplier}</th>
                  <th className={`${th} text-right`}>{T.service.amount}</th>
                </tr>
              </thead>
              <tbody>
                {service.map((s) => (
                  <tr key={`${s.dueDate}-${s.title}`} className="border-t">
                    <td className="px-3 py-2.5 whitespace-nowrap">{dmy(s.dueDate)}</td>
                    <td className="px-3 py-2.5">{s.title}</td>
                    <td className="px-3 py-2.5">{s.supplierName}</td>
                    <td className="px-3 py-2.5 text-right">{formatMoney(s.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
