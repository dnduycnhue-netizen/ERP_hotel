import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/shell/page-header";
import { getIntercoList } from "@/features/interco/queries";
import type { IntercoStatus } from "@/features/interco/types";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";

const STATUS: Record<IntercoStatus, string> = {
  draft: vi.interco.statusDraft,
  pending_approval: vi.interco.statusPending,
  approved: vi.interco.statusApproved,
  in_transit: vi.interco.statusInTransit,
  received: vi.interco.statusReceived,
  short_pending: vi.interco.statusShortPending,
  closed_short: vi.interco.statusClosedShort,
  cancelled: vi.interco.statusCancelled,
};

/** Danh sách điều chuyển liên khách sạn (Q359): phiếu đi và phiếu đến. Quyền kiểm trong Postgres. */
export default async function IntercoPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ dir?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const dir = sp.dir === "in" ? "in" : "out";
  const supabase = await createClient();
  const [res, perms] = await Promise.all([getIntercoList(propertyId, dir), supabase.rpc("my_permissions", { p_property: propertyId })]);
  const mine = new Set<string>(perms.data ?? []);
  const th = "px-3 py-2 text-left font-medium";
  const tab = (active: boolean) => `rounded-lg border px-3 py-2 text-sm ${active ? "bg-muted font-medium" : "hover:bg-muted"}`;

  return (
    <div className="space-y-4">
      <PageHeader title={vi.interco.title} description={vi.interco.description} />
      <div className="flex flex-wrap items-center gap-2">
        <Link className={tab(dir === "out")} href={`/${propertyId}/interco`}>{vi.interco.tabOut}</Link>
        <Link className={tab(dir === "in")} href={`/${propertyId}/interco?dir=in`}>{vi.interco.tabIn}</Link>
        {mine.has("interco.view") ? <Link className={tab(false)} href={`/${propertyId}/interco/report`}>{vi.interco.reportLink}</Link> : null}
        {mine.has("interco.send") ? <Link className="ml-auto rounded-lg border bg-primary px-3 py-2 text-sm font-medium text-primary-foreground" href={`/${propertyId}/interco/new`}>{vi.interco.newDoc}</Link> : null}
      </div>
      {!res.ok ? (
        <ErrorState description={res.error} />
      ) : res.data.rows.length === 0 ? (
        <EmptyState description={dir === "out" ? vi.interco.emptyOut : vi.interco.emptyIn} />
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className={th}>{vi.interco.colDoc}</th>
                <th className={th}>{vi.interco.colDate}</th>
                <th className={th}>{vi.interco.colFrom}</th>
                <th className={th}>{vi.interco.colTo}</th>
                <th className={th}>{vi.interco.colLines}</th>
                <th className={th}>{vi.interco.colStatus}</th>
                <th className={th}>{vi.interco.colBy}</th>
              </tr>
            </thead>
            <tbody>
              {res.data.rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="px-3 py-2"><Link className="font-medium underline" href={`/${propertyId}/interco/${r.id}`}>{r.doc_no}</Link></td>
                  <td className="px-3 py-2">{r.business_date}</td>
                  <td className="px-3 py-2">{r.from_property}</td>
                  <td className="px-3 py-2">{r.to_property}</td>
                  <td className="px-3 py-2">{r.lines}</td>
                  <td className="px-3 py-2">{STATUS[r.status]}</td>
                  <td className="px-3 py-2">{r.created_by_name ?? vi.common.noData}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
