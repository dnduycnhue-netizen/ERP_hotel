"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { formatNumber } from "@/components/common/money-text";
import { Button } from "@/components/ui/button";
import { createCentralOrdersAction } from "@/features/central-purchase/actions";
import type { CentralLine, CentralOrder } from "@/features/central-purchase/types";
import { vi } from "@/i18n/vi";
import { resolveUomName, type UomNames } from "@/lib/uom/names";

const inputCls = "h-10 w-full rounded-lg border border-border bg-background px-2.5 text-base";

/** Gom nhu cầu đã duyệt của nhiều khách sạn: chọn dòng, một nhà cung cấp và kênh mua → mỗi khách sạn một đơn mua nháp. */
export function CentralPurchaseForm({
  propertyId,
  lines,
  suppliers,
  uomNames,
}: {
  propertyId: string;
  lines: CentralLine[];
  suppliers: Array<{ id: string; name: string }>;
  uomNames: UomNames;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [supplierId, setSupplierId] = useState("");
  const [channel, setChannel] = useState<"contract" | "quote" | "market">("contract");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<CentralOrder[] | null>(null);
  const [tierLines, setTierLines] = useState(0);

  // Gom theo mặt hàng (chỉ để HIỂN THỊ tổng nhu cầu; số lượng đơn do Postgres lấy từ từng dòng đề nghị).
  const groups = useMemo(() => {
    const m = new Map<string, { item: CentralLine; lines: CentralLine[] }>();
    for (const l of lines) {
      const g = m.get(l.item_id);
      if (g) g.lines.push(l);
      else m.set(l.item_id, { item: l, lines: [l] });
    }
    return [...m.values()];
  }, [lines]);

  function toggle(ids: string[], on: boolean) {
    setSelected((cur) => {
      const next = new Set(cur);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  const propertiesPicked = new Set(lines.filter((l) => selected.has(l.pr_line_id)).map((l) => l.property_id)).size;
  const canCreate = !pending && selected.size > 0 && supplierId !== "";

  async function create() {
    setPending(true);
    setError(null);
    const res = await createCentralOrdersAction({ propertyId, supplierId, channel, lineIds: [...selected] });
    setPending(false);
    if (!res.ok) return setError(res.error);
    setOrders(res.data.orders);
    setTierLines(res.data.tierLines);
    setSelected(new Set());
    router.refresh();
  }

  if (orders) {
    return (
      <div className="space-y-3 rounded-xl border border-green-300 bg-green-50 p-4">
        <p className="text-sm font-medium text-green-800">{vi.central.created.replace("{n}", String(orders.length))}</p>
        {tierLines > 0 ? <p className="text-sm text-green-800">{vi.central.tierApplied.replace("{n}", String(tierLines))}</p> : null}
        <ul className="space-y-1 text-sm">
          {orders.map((o) => (
            <li key={o.id}>
              {o.property_name}: <Link className="font-medium underline" href={`/${o.property_id}/procurement/po/${o.id}`}>{o.doc_no}</Link> ({vi.central.lineCount.replace("{n}", String(o.lines))})
            </li>
          ))}
        </ul>
        <Button type="button" variant="outline" onClick={() => setOrders(null)}>{vi.central.continue}</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-xl border bg-card p-4 md:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.central.supplier}</span>
          <select className={inputCls} value={supplierId} onChange={(e) => { setError(null); setSupplierId(e.target.value); }}>
            <option value="">{vi.central.choose}</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="block font-medium">{vi.central.channel}</span>
          <select className={inputCls} value={channel} onChange={(e) => setChannel(e.target.value as "contract" | "quote" | "market")}>
            <option value="contract">{vi.central.channelContract}</option>
            <option value="quote">{vi.central.channelQuote}</option>
            <option value="market">{vi.central.channelMarket}</option>
          </select>
        </label>
        <div className="flex flex-col justify-end gap-1">
          <p className="text-xs text-muted-foreground">{vi.central.picked.replace("{lines}", String(selected.size)).replace("{props}", String(propertiesPicked))}</p>
          <Button type="button" disabled={!canCreate} onClick={create}>{vi.central.create}</Button>
        </div>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="space-y-3">
        {groups.map((g) => {
          const total = g.lines.reduce((s, l) => s + l.remaining, 0);
          const ids = g.lines.map((l) => l.pr_line_id);
          const all = ids.every((id) => selected.has(id));
          return (
            <div key={g.item.item_id} className="rounded-lg border">
              <label className="flex flex-wrap items-center gap-3 bg-muted/50 px-3 py-2 text-sm">
                <input type="checkbox" checked={all} onChange={(e) => toggle(ids, e.target.checked)} aria-label={g.item.name} />
                <span className="font-medium">{g.item.name}</span>
                <span className="text-xs text-muted-foreground">{g.item.code}</span>
                <span className="ml-auto tabular-nums">{vi.central.total}: {formatNumber(total)} {resolveUomName(uomNames, g.item.uom)} · {vi.central.propertyCount.replace("{n}", String(new Set(g.lines.map((l) => l.property_id)).size))}</span>
              </label>
              <ul className="divide-y text-sm">
                {g.lines.map((l) => (
                  <li key={l.pr_line_id} className="flex flex-wrap items-center gap-3 px-3 py-2">
                    <input type="checkbox" checked={selected.has(l.pr_line_id)} onChange={(e) => toggle([l.pr_line_id], e.target.checked)} aria-label={`${l.property_name} ${l.pr_doc_no}`} />
                    <span>{l.property_name}</span>
                    <span className="text-xs text-muted-foreground">{l.pr_doc_no}{l.need_date ? ` · ${vi.central.needDate} ${l.need_date}` : ""}</span>
                    <span className="ml-auto tabular-nums">{formatNumber(l.remaining)} {resolveUomName(uomNames, l.uom)}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
