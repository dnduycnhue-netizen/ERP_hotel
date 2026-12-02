import Link from "next/link";
import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatNumber } from "@/components/common/money-text";
import { HkAssignEditor } from "@/components/housekeeping/hk-assign-editor";
import { PageHeader } from "@/components/shell/page-header";
import { getHkBoard, getHkReconcile } from "@/features/hk-assign/queries";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";

function vnToday(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}

/** Ngày thật theo lịch (loại 2026-13-45, 2026-02-30); sai thì dùng hôm nay. */
function isValidDate(value: string | undefined): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Phân phòng buồng phòng + đối soát theo nhân viên (Q328, M07d).
 * Người có `hk.assign.manage` thấy cả phần phân phòng; người chỉ có `hk.assign.view` chỉ thấy đối soát.
 */
export default async function HkAssignPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ date?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const today = vnToday();
  const date = isValidDate(sp.date) ? sp.date! : today;

  const supabase = await createClient();
  const { data: myPerms } = await supabase.rpc("my_permissions", { p_property: propertyId });
  const canManage = (myPerms ?? []).includes("hk.assign.manage");

  const [boardRes, reconcileRes] = await Promise.all([
    canManage ? getHkBoard(propertyId, date) : Promise.resolve(null),
    getHkReconcile(propertyId, date),
  ]);
  if (boardRes && !boardRes.ok) return <ErrorState description={boardRes.error} />;
  if (!reconcileRes.ok) return <ErrorState description={reconcileRes.error} />;
  const reconcile = reconcileRes.data;
  const base = `/${propertyId}/housekeeping/assignments`;

  return (
    <div className="space-y-6">
      <PageHeader title={vi.hkAssign.title} description={vi.hkAssign.description} />

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex gap-2 text-sm">
          <Link href={`${base}?date=${today}`} className="rounded-lg border px-3 py-2 hover:bg-muted">
            {vi.hkAssign.today}
          </Link>
          <Link href={`${base}?date=${addDays(today, 1)}`} className="rounded-lg border px-3 py-2 hover:bg-muted">
            {vi.hkAssign.tomorrow}
          </Link>
        </div>
        <form method="get" className="flex items-end gap-2">
          <label className="space-y-1 text-sm">
            <span className="block font-medium">{vi.hkAssign.dateLabel}</span>
            <input type="date" name="date" defaultValue={date} className="h-9 rounded-lg border border-border bg-background px-2.5" />
          </label>
          <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
            {vi.hkAssign.viewDate}
          </button>
        </form>
      </div>

      {boardRes && boardRes.ok ? (
        <HkAssignEditor
          key={`${boardRes.data.date}:${boardRes.data.rooms.map((r) => r.attendant_id ?? "-").join(",")}`}
          propertyId={propertyId}
          board={boardRes.data}
        />
      ) : null}

      <section className="space-y-3">
        <h2 className="text-base font-semibold">
          {vi.hkAssign.reconcileTitle} — {date}
        </h2>
        {reconcile.rows.length === 0 ? (
          <EmptyState description={vi.hkAssign.reconcileEmpty} />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left">
                  <th className="px-3 py-2 font-medium">{vi.hkAssign.colAttendant}</th>
                  <th className="px-3 py-2 text-right font-medium">{vi.hkAssign.colAssigned}</th>
                  <th className="px-3 py-2 text-right font-medium">{vi.hkAssign.colCleaned}</th>
                  <th className="px-3 py-2 text-right font-medium">{vi.hkAssign.colPending}</th>
                  <th className="px-3 py-2 text-right font-medium">{vi.hkAssign.colInspected}</th>
                  <th className="px-3 py-2 text-right font-medium">{vi.hkAssign.colRework}</th>
                  <th className="px-3 py-2 text-right font-medium">{vi.hkAssign.colOtherRooms}</th>
                  <th className="px-3 py-2 text-right font-medium">{vi.hkAssign.colAvgMinutes}</th>
                </tr>
              </thead>
              <tbody>
                {reconcile.rows.map((r) => (
                  <tr key={r.attendant_id} className="border-b last:border-0">
                    <td className="px-3 py-2">
                      {r.attendant_name ?? vi.common.noData}
                      {r.employee_code ? ` (${r.employee_code})` : ""}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.assigned)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.cleaned)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.pending)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.inspected)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.rework)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.cleaned_other_rooms)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.avg_minutes)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <ul className="space-y-1 text-sm text-muted-foreground">
          <li>{vi.hkAssign.unassignedCleaned.replace("{n}", formatNumber(reconcile.unassigned_cleaned))}</li>
          <li>{vi.hkAssign.cleanedByOther.replace("{n}", formatNumber(reconcile.cleaned_by_other))}</li>
          <li>{vi.hkAssign.avgNote}</li>
        </ul>
      </section>
    </div>
  );
}
