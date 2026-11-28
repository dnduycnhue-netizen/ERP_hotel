"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";
import { saveQuoteAction } from "@/features/daily-quote/actions";
import { saveQuoteSchema } from "@/features/daily-quote/schema";
import type { QuoteFormOptions } from "@/features/daily-quote/types";

/**
 * Form "Nhập báo giá" (Q293). LƯU Ý: `react-hook-form` KHÔNG có trong
 * `package.json` của repo (không file nào dùng `useForm`) và luật cấm thêm thư
 * viện nên form validate bằng `saveQuoteSchema.safeParse` trực tiếp; thông
 * báo lỗi là khóa → tra `vi.dailyQuote.validation[khóa]`, hiển thị dưới từng ô.
 */
export function DailyQuoteForm({
  propertyId,
  options,
  optionsError,
  existingPairs,
  onClose,
}: {
  propertyId: string;
  options: QuoteFormOptions | null;
  optionsError: string | null;
  existingPairs: ReadonlySet<string>;
  onClose: () => void;
}) {
  const router = useRouter();
  const [supplierId, setSupplierId] = useState("");
  const [itemId, setItemId] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{
    supplier?: string;
    item?: string;
    price?: string;
    note?: string;
  }>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const selectedItem = options?.items.find((i) => i.id === itemId) ?? null;
  const isUpdate =
    supplierId !== "" &&
    itemId !== "" &&
    existingPairs.has(`${supplierId}:${itemId}`);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const parsed = saveQuoteSchema.safeParse({
      propertyId,
      supplierId,
      itemId,
      unitPrice: Number(unitPrice),
      note: note === "" ? undefined : note,
    });
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.message as keyof typeof vi.dailyQuote.validation;
        const text =
          vi.dailyQuote.validation[key] ?? vi.dailyQuote.error;
        const field = issue.path[0];
        if (field === "supplierId") next.supplier = text;
        else if (field === "itemId") next.item = text;
        else if (field === "unitPrice") next.price = text;
        else if (field === "note") next.note = text;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    setBusy(true);
    const res = await saveQuoteAction(parsed.data);
    setBusy(false);
    if (res.ok) {
      setMessage({ ok: true, text: res.message });
      setUnitPrice("");
      setNote("");
      router.refresh();
    } else {
      setMessage({ ok: false, text: res.error });
    }
  };

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="mb-6 rounded-lg border p-4"
    >
      <h2 className="text-base font-semibold">{vi.dailyQuote.form.title}</h2>

      {options === null ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {optionsError ?? vi.dailyQuote.error}
        </p>
      ) : (
        <>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="quote-supplier"
                className="block text-sm font-medium"
              >
                {vi.dailyQuote.form.supplier}
              </label>
              <select
                id="quote-supplier"
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                <option value="">
                  {vi.dailyQuote.form.supplierPlaceholder}
                </option>
                {options.suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
              {errors.supplier && (
                <p role="alert" className="mt-1 text-sm text-destructive">
                  {errors.supplier}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="quote-item" className="block text-sm font-medium">
                {vi.dailyQuote.form.item}
              </label>
              <select
                id="quote-item"
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                <option value="">{vi.dailyQuote.form.itemPlaceholder}</option>
                {options.items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.code})
                  </option>
                ))}
              </select>
              {errors.item && (
                <p role="alert" className="mt-1 text-sm text-destructive">
                  {errors.item}
                </p>
              )}
            </div>
          </div>

          {isUpdate && (
            <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {vi.dailyQuote.form.updateHint}
            </p>
          )}

          <div className="mt-4">
            <label
              htmlFor="quote-price"
              className="block text-sm font-medium"
            >
              {vi.dailyQuote.form.unitPrice}
              {selectedItem && (
                <span className="ml-2 font-normal text-muted-foreground">
                  {vi.dailyQuote.unit.replace("{uom}", selectedItem.uom)}
                </span>
              )}
            </label>
            <input
              id="quote-price"
              type="number"
              inputMode="decimal"
              step="any"
              min="0"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:w-64"
            />
            {errors.price && (
              <p role="alert" className="mt-1 text-sm text-destructive">
                {errors.price}
              </p>
            )}
          </div>

          <div className="mt-4">
            <label htmlFor="quote-note" className="block text-sm font-medium">
              {vi.dailyQuote.form.note}
            </label>
            <textarea
              id="quote-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder={vi.dailyQuote.form.notePlaceholder}
              className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            />
            {errors.note && (
              <p role="alert" className="mt-1 text-sm text-destructive">
                {errors.note}
              </p>
            )}
          </div>
        </>
      )}

      {message && (
        <p
          role={message.ok ? "status" : "alert"}
          className={cn(
            "mt-3 text-sm",
            message.ok ? "text-emerald-700" : "text-destructive",
          )}
        >
          {message.text}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <Button type="submit" size="sm" disabled={busy || options === null}>
          {vi.dailyQuote.save}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClose}>
          {vi.dailyQuote.cancel}
        </Button>
      </div>
    </form>
  );
}
