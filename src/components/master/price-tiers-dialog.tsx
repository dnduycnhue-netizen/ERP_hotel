"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { listPriceTiersAction, setPriceTiersAction, type PriceTier } from "@/features/price-tiers/actions";
import { vi } from "@/i18n/vi";

const inputCls = "h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm";

/** Đặt bậc giá theo tổng số lượng cả chuỗi cho một dòng hợp đồng khung (Q372). Postgres kiểm: giá giảm dần và rẻ hơn giá dòng. */
export function PriceTiersDialog({
  propertyId,
  lineId,
  title,
  basePrice,
  onClose,
}: {
  propertyId: string;
  lineId: string;
  title: string;
  basePrice: number;
  onClose: () => void;
}) {
  const [tiers, setTiers] = useState<PriceTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void listPriceTiersAction(lineId).then((res) => {
      if (!alive) return;
      if (res.ok) setTiers(res.data);
      else setError(res.error);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [lineId]);

  function update(i: number, patch: Partial<PriceTier>) {
    setError(null);
    setTiers((cur) => cur.map((t, n) => (n === i ? { ...t, ...patch } : t)));
  }

  async function save() {
    setSaving(true);
    setError(null);
    const res = await setPriceTiersAction({ propertyId, lineId, tiers });
    setSaving(false);
    if (!res.ok) return setError(res.error);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={vi.priceTiers.title}>
      <div className="w-full max-w-md space-y-3 rounded-xl border bg-background p-6 shadow-lg">
        <div className="flex items-center justify-between border-b pb-3">
          <h3 className="font-semibold">{vi.priceTiers.title}</h3>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label={vi.common.close}>✕</Button>
        </div>
        <p className="text-sm">{title}</p>
        <p className="text-xs text-muted-foreground">{vi.priceTiers.hint.replace("{price}", basePrice.toLocaleString("vi-VN"))}</p>
        {loading ? <p className="text-sm text-muted-foreground">{vi.priceTiers.loading}</p> : null}
        {!loading && tiers.length === 0 ? <p className="text-sm text-muted-foreground">{vi.priceTiers.empty}</p> : null}
        {tiers.map((t, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            <label className="text-xs text-muted-foreground">
              {vi.priceTiers.minQty}
              <input className={inputCls} inputMode="decimal" value={t.minQty} onChange={(e) => update(i, { minQty: e.target.value })} />
            </label>
            <label className="text-xs text-muted-foreground">
              {vi.priceTiers.unitPrice}
              <input className={inputCls} inputMode="decimal" value={t.unitPrice} onChange={(e) => update(i, { unitPrice: e.target.value })} />
            </label>
            <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={() => setTiers((cur) => cur.filter((_, n) => n !== i))}>
              {vi.priceTiers.remove}
            </Button>
          </div>
        ))}
        <Button type="button" variant="outline" size="sm" disabled={tiers.length >= 10} onClick={() => setTiers((cur) => [...cur, { minQty: "", unitPrice: "" }])}>
          + {vi.priceTiers.add}
        </Button>
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={onClose}>{vi.common.cancel}</Button>
          <Button type="button" disabled={saving || loading} onClick={save}>{vi.priceTiers.save}</Button>
        </div>
      </div>
    </div>
  );
}
