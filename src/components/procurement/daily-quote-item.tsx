"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/components/common/money-text";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";
import {
  selectQuoteAction,
  withdrawQuoteAction,
} from "@/features/daily-quote/actions";
import {
  QUOTE_MIN_SUPPLIERS,
  QUOTE_SELECT_REASON_MIN,
  QUOTE_WITHDRAW_REASON_MIN,
  type QuoteItemCompare,
} from "@/features/daily-quote/types";

/** Phần trăm 1 chữ số thập phân + `%`; `null` → "—" (chỉ hiển thị, quy tắc 7). */
function formatPct(value: number | null): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return vi.common.noData;
  }
  return `${new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(value)}%`;
}

function statusBadgeClass(status: string): string {
  if (status === "selected") return "bg-emerald-100 text-emerald-800";
  if (status === "withdrawn") return "bg-muted text-muted-foreground";
  return "bg-blue-100 text-blue-800";
}

/**
 * Một khối mặt hàng: thống kê thấp/cao/trung bình/chênh lệch, nhãn số NCC,
 * bảng báo giá (giá thấp nhất nổi bật bằng chữ + huy hiệu), nút Chọn/Rút
 * với hộp thoại lý do trong trang (không dùng `window.confirm`).
 */
export function DailyQuoteItem({
  propertyId,
  item,
  isToday,
  canEnter,
  canSelect,
}: {
  propertyId: string;
  item: QuoteItemCompare;
  isToday: boolean;
  canEnter: boolean;
  canSelect: boolean;
}) {
  const router = useRouter();
  const [selectReasonFor, setSelectReasonFor] = useState<string | null>(null);
  const [withdrawFor, setWithdrawFor] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const supplierCount = item.canSelectWithoutReason
    ? vi.dailyQuote.supplierCount.enough.replace(
        "{n}",
        String(item.distinctSuppliers),
      )
    : vi.dailyQuote.supplierCount.notEnough
        .replace("{n}", String(item.distinctSuppliers))
        .replace("{min}", String(QUOTE_MIN_SUPPLIERS));

  const closeDialogs = () => {
    setSelectReasonFor(null);
    setWithdrawFor(null);
    setReason("");
    setReasonError(null);
  };

  const doSelect = async (quoteId: string, selectReason?: string) => {
    setBusy(true);
    setMessage(null);
    const res = await selectQuoteAction({
      propertyId,
      quoteId,
      reason: selectReason,
    });
    setBusy(false);
    if (res.ok) {
      setMessage({ ok: true, text: res.message });
      closeDialogs();
      router.refresh();
    } else {
      setMessage({ ok: false, text: res.error });
    }
  };

  const doWithdraw = async (quoteId: string) => {
    const trimmed = reason.trim();
    if (trimmed.length < QUOTE_WITHDRAW_REASON_MIN) {
      setReasonError(vi.dailyQuote.validation.reason);
      return;
    }
    setBusy(true);
    setMessage(null);
    const res = await withdrawQuoteAction({
      propertyId,
      quoteId,
      reason: trimmed,
    });
    setBusy(false);
    if (res.ok) {
      setMessage({ ok: true, text: res.message });
      closeDialogs();
      router.refresh();
    } else {
      setMessage({ ok: false, text: res.error });
    }
  };

  return (
    <section className="rounded-lg border p-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-base font-semibold">{item.itemName}</h2>
        <span className="font-mono text-xs text-muted-foreground">
          {item.itemCode}
        </span>
        <span className="text-xs text-muted-foreground">
          {vi.dailyQuote.unit.replace("{uom}", item.uom)}
        </span>
        <span
          className={cn(
            "rounded-full px-2 py-0.5 text-xs font-medium",
            item.canSelectWithoutReason
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-800",
          )}
        >
          {supplierCount}
        </span>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-muted-foreground">{vi.dailyQuote.stats.min}</dt>
          <dd className="font-medium">{formatNumber(item.minPrice)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{vi.dailyQuote.stats.max}</dt>
          <dd className="font-medium">{formatNumber(item.maxPrice)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">{vi.dailyQuote.stats.avg}</dt>
          <dd className="font-medium">{formatNumber(item.avgPrice)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {vi.dailyQuote.stats.spread}
          </dt>
          <dd className="font-medium">{formatPct(item.spreadPct)}</dd>
        </div>
      </dl>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="py-2 pr-2 font-medium">
                {vi.dailyQuote.columns.supplier}
              </th>
              <th className="py-2 pr-2 font-medium">
                {vi.dailyQuote.columns.price}
              </th>
              <th className="py-2 pr-2 font-medium">
                {vi.dailyQuote.columns.enteredBy}
              </th>
              <th className="py-2 pr-2 font-medium">
                {vi.dailyQuote.columns.status}
              </th>
              <th className="py-2 pr-2 font-medium">
                {vi.dailyQuote.columns.note}
              </th>
              <th className="py-2 font-medium">
                {vi.dailyQuote.columns.actions}
              </th>
            </tr>
          </thead>
          <tbody>
            {item.quotes.map((q) => (
              <tr
                key={q.quoteId}
                className={cn(
                  "border-t align-top",
                  q.status === "withdrawn" && "opacity-60",
                )}
              >
                <td className="py-2.5 pr-2">
                  <span className="font-medium">{q.supplierName}</span>
                  <span className="block font-mono text-xs text-muted-foreground">
                    {q.supplierCode}
                  </span>
                </td>
                <td className="py-2.5 pr-2">
                  <span className={cn(q.isLowest && "font-semibold")}>
                    {formatNumber(q.unitPrice)}
                  </span>
                  {q.isLowest && (
                    <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium whitespace-nowrap text-emerald-800">
                      {vi.dailyQuote.lowest}
                    </span>
                  )}
                </td>
                <td className="py-2.5 pr-2">
                  {q.enteredByName ?? vi.common.noData}
                  {q.isMine && (
                    <span className="block text-xs text-muted-foreground">
                      {vi.dailyQuote.mine}
                    </span>
                  )}
                </td>
                <td className="py-2.5 pr-2">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                      statusBadgeClass(q.status),
                    )}
                  >
                    {vi.dailyQuote.status[q.status]}
                  </span>
                  {q.status === "selected" && q.selectReason && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {q.selectReason}
                    </span>
                  )}
                </td>
                <td className="py-2.5 pr-2">{q.note ?? vi.common.noData}</td>
                <td className="py-2.5">
                  {q.status === "open" && isToday && (
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.hasSelected && !q.isMine && canSelect && (
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={() => {
                            if (item.canSelectWithoutReason) {
                              void doSelect(q.quoteId);
                            } else {
                              setWithdrawFor(null);
                              setReason("");
                              setReasonError(null);
                              setSelectReasonFor(q.quoteId);
                            }
                          }}
                        >
                          {vi.dailyQuote.select}
                        </Button>
                      )}
                      {!item.hasSelected && q.isMine && (
                        <span className="max-w-45 text-xs text-muted-foreground">
                          {vi.dailyQuote.cannotSelectOwn}
                        </span>
                      )}
                      {((q.isMine && canEnter) || canSelect) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={busy}
                          onClick={() => {
                            setSelectReasonFor(null);
                            setReason("");
                            setReasonError(null);
                            setWithdrawFor(q.quoteId);
                          }}
                        >
                          {vi.dailyQuote.withdraw}
                        </Button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectReasonFor && (
        <div className="mt-3 rounded-md border bg-muted/40 p-3">
          <p className="text-sm font-medium">
            {vi.dailyQuote.selectException.title}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {vi.dailyQuote.selectException.body
              .replace("{n}", String(item.distinctSuppliers))
              .replace("{min}", String(QUOTE_MIN_SUPPLIERS))}
          </p>
          <label
            htmlFor={`select-reason-${selectReasonFor}`}
            className="mt-3 block text-sm font-medium"
          >
            {vi.dailyQuote.selectException.reasonLabel}
          </label>
          <textarea
            id={`select-reason-${selectReasonFor}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {vi.dailyQuote.selectException.reasonHelp.replace(
              "{n}",
              String(QUOTE_SELECT_REASON_MIN),
            )}
          </p>
          {reasonError && (
            <p role="alert" className="mt-1 text-sm text-destructive">
              {reasonError}
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => {
                const trimmed = reason.trim();
                if (trimmed.length < QUOTE_SELECT_REASON_MIN) {
                  setReasonError(vi.dailyQuote.validation.reason);
                  return;
                }
                void doSelect(selectReasonFor, trimmed);
              }}
            >
              {vi.dailyQuote.confirm}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={closeDialogs}
            >
              {vi.dailyQuote.cancel}
            </Button>
          </div>
        </div>
      )}

      {withdrawFor && (
        <div className="mt-3 rounded-md border bg-muted/40 p-3">
          <p className="text-sm font-medium">
            {vi.dailyQuote.withdrawDialog.title}
          </p>
          <label
            htmlFor={`withdraw-reason-${withdrawFor}`}
            className="mt-3 block text-sm font-medium"
          >
            {vi.dailyQuote.withdrawDialog.reasonLabel}
          </label>
          <textarea
            id={`withdraw-reason-${withdrawFor}`}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            {vi.dailyQuote.withdrawDialog.reasonHelp.replace(
              "{n}",
              String(QUOTE_WITHDRAW_REASON_MIN),
            )}
          </p>
          {reasonError && (
            <p role="alert" className="mt-1 text-sm text-destructive">
              {reasonError}
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => void doWithdraw(withdrawFor)}
            >
              {vi.dailyQuote.confirm}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={closeDialogs}
            >
              {vi.dailyQuote.cancel}
            </Button>
          </div>
        </div>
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
    </section>
  );
}
