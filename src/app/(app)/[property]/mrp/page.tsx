import { EmptyState } from "@/components/common/empty-state";
import { ErrorState } from "@/components/common/error-state";
import { formatMoney, formatNumber } from "@/components/common/money-text";
import { MrpCreatePr } from "@/components/mrp/mrp-create-pr";
import { PageHeader } from "@/components/shell/page-header";
import { getMrpPlan } from "@/features/mrp/queries";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

const DAYS = [1, 3, 7, 14, 30];

/** Đề xuất nhu cầu vật tư (Q351): chỉ đọc qua RPC; không tạo đơn mua. */
export default async function MrpPage({
  params,
  searchParams,
}: {
  params: Promise<{ property: string }>;
  searchParams: Promise<{ days?: string; safety?: string }>;
}) {
  const { property: propertyId } = await params;
  const sp = await searchParams;
  const days = DAYS.includes(Number(sp.days)) ? Number(sp.days) : 7;
  const safety = sp.safety && /^\d{1,3}([.,]\d{1,2})?$/.test(sp.safety.trim()) ? sp.safety.trim().replace(",", ".") : "0";

  const supabase = await createClient();
  const [res, uomNames, myPerms] = await Promise.all([
    getMrpPlan(propertyId, days, safety),
    getUomNames(),
    supabase.rpc("my_permissions", { p_property: propertyId }),
  ]);
  const canCreatePr = (myPerms.data ?? []).includes("pr.create");
  if (!res.ok) return <ErrorState description={res.error} />;
  const plan = res.data;
  const short = plan.items.filter((i) => i.shortfall > 0);

  const th = "px-3 py-2 text-left font-medium";
  const thr = "px-3 py-2 text-right font-medium";

  return (
    <div className="space-y-6">
      <PageHeader title={vi.mrp.title} description={vi.mrp.description} />

      <form method="get" className="flex flex-wrap items-end gap-2">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.mrp.days}</span>
          <select name="days" defaultValue={days} className="h-9 rounded-lg border border-border bg-background px-2.5">
            {DAYS.map((d) => (
              <option key={d} value={d}>{vi.mrp.dayOption.replace("{n}", String(d))}</option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.mrp.safety}</span>
          <input name="safety" inputMode="decimal" defaultValue={safety} className="h-9 w-28 rounded-lg border border-border bg-background px-2.5" />
        </label>
        <button type="submit" className="h-9 rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted">
          {vi.mrp.view}
        </button>
        <a className="inline-flex h-9 items-center rounded-lg border border-border px-3 text-sm font-medium hover:bg-muted" href={`/api/export/mgmt/mrp?property=${propertyId}&days=${days}&safety=${safety}`}>
          {vi.mgmtExport.button}
        </a>
      </form>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">{vi.mrp.range}</p>
          <p className="text-lg font-semibold">{plan.from} → {plan.to}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">{vi.mrp.shortItems}</p>
          <p className="text-lg font-semibold tabular-nums">{formatNumber(short.length)}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-muted-foreground">{vi.mrp.shortValue}</p>
          <p className="text-lg font-semibold tabular-nums">{formatMoney(plan.est_shortfall_value)}</p>
          {plan.unpriced_short_items > 0 ? (
            <p className="text-xs text-muted-foreground">{vi.mrp.unpriced.replace("{n}", formatNumber(plan.unpriced_short_items))}</p>
          ) : null}
        </div>
      </div>

      {short.length > 0 && canCreatePr ? (
        <MrpCreatePr propertyId={propertyId} days={days} safety={safety} shortCount={short.length} />
      ) : null}

      {plan.tentative_banquets > 0 ? (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {vi.mrp.tentative.replace("{n}", formatNumber(plan.tentative_banquets))}
        </p>
      ) : null}
      {plan.recipes_without_version.length > 0 ? (
        <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {vi.mrp.noRecipe.replace("{list}", plan.recipes_without_version.map((r) => `${r.recipe_name} (${formatNumber(r.portions)})`).join(", "))}
        </p>
      ) : null}
      {plan.unconvertible.length > 0 ? (
        <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          {vi.mrp.unconvertible.replace("{list}", plan.unconvertible.map((u) => `${u.item_name} (${resolveUomName(uomNames, u.uom)})`).join(", "))}
        </p>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-base font-semibold">{vi.mrp.itemsTitle}</h2>
        {plan.items.length === 0 ? (
          <EmptyState description={vi.mrp.empty} />
        ) : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>{vi.mrp.colItem}</th>
                  <th className={thr}>{vi.mrp.colNeed}</th>
                  <th className={thr}>{vi.mrp.colSafety}</th>
                  <th className={thr}>{vi.mrp.colOnHand}</th>
                  <th className={thr}>{vi.mrp.colIncoming}</th>
                  <th className={thr}>{vi.mrp.colShortfall}</th>
                  <th className={thr}>{vi.mrp.colValue}</th>
                </tr>
              </thead>
              <tbody>
                {plan.items.map((i) => (
                  <tr key={i.item_id} className="border-t align-top">
                    <td className="px-3 py-2">
                      <span className="font-medium">{i.name}</span>
                      <span className="ml-1 text-xs text-muted-foreground">{i.code} · {resolveUomName(uomNames, i.uom)}</span>
                      {i.expired > 0 ? <span className="block text-xs text-red-700">{vi.mrp.expired.replace("{q}", formatNumber(i.expired))}</span> : null}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(i.need)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(i.safety)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(i.on_hand)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(i.incoming)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums ${i.shortfall > 0 ? "font-semibold text-red-700" : ""}`}>{formatNumber(i.shortfall)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{i.shortfall > 0 ? formatMoney(i.est_value) : vi.common.noData}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {plan.recipes.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">{vi.mrp.recipesTitle}</h2>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className={th}>{vi.mrp.colDish}</th>
                  <th className={thr}>{vi.mrp.colBanquet}</th>
                  <th className={thr}>{vi.mrp.colBuffet}</th>
                  <th className={thr}>{vi.mrp.colSales}</th>
                  <th className={thr}>{vi.mrp.colTotal}</th>
                </tr>
              </thead>
              <tbody>
                {plan.recipes.map((r) => (
                  <tr key={r.recipe_code} className="border-t">
                    <td className="px-3 py-2">{r.recipe_name} <span className="text-xs text-muted-foreground">{r.recipe_code}</span></td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.banquet)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.buffet)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.sales)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{formatNumber(r.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
        <li>{vi.mrp.noteDemand.replace("{n}", String(plan.history_days))}</li>
        <li>{vi.mrp.noteStock}</li>
        <li>{vi.mrp.noteNoPo}</li>
      </ul>
    </div>
  );
}
