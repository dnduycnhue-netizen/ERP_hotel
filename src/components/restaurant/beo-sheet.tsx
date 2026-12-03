import { DocStatusBadge } from "@/components/common/doc-status-badge";
import { formatMoney, formatNumber } from "@/components/common/money-text";
import { formatDateVn } from "@/features/export/hub";
import type { BanquetDetail } from "@/features/restaurant/queries";
import { vi } from "@/i18n/vi";

/**
 * "HH:mm:ss" hoặc "HH:mm" -> "HH:mm" (bỏ giây nếu có); chuỗi lạ giữ
 * nguyên, rỗng -> null (trang hiển thị "—").
 */
export function formatBeoTime(
  value: string | null | undefined,
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  const m = /^(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?$/.exec(trimmed);
  if (!m) return trimmed;
  return `${m[1].padStart(2, "0")}:${m[2]}`;
}

/**
 * Phiếu BEO một trang A4 (W1-A, M06): thông tin sự kiện, thực đơn
 * (không in đơn giá), ghi chú, chỗ ký. Chỉ đọc — không đổi dữ liệu.
 * Trên màn hình hiển thị như tờ giấy ở giữa trang; khi in (Ctrl+P)
 * nền trắng, chữ đen, chữ 11pt, vừa 1 trang A4 với tiệc ~15 món.
 */
export function BeoSheet({
  banquet,
  hotelName,
}: {
  banquet: BanquetDetail;
  hotelName: string;
}) {
  const r = vi.restaurant;
  const b = vi.beo;
  const cancelled = banquet.status === "cancelled";
  const eventDate = formatDateVn(banquet.event_date) ?? vi.common.noData;
  const startTime = formatBeoTime(banquet.start_time) ?? vi.common.noData;
  const endTime = formatBeoTime(banquet.end_time) ?? vi.common.noData;
  const depositLabel =
    banquet.deposit_status === "paid" ? r.depositPaid : r.depositUnpaid;

  const info: Array<{ label: string; value: string }> = [
    { label: r.customerName, value: banquet.customer_name },
    {
      label: r.customerPhone,
      value: banquet.customer_phone ?? vi.common.noData,
    },
    { label: r.eventDate, value: eventDate },
    { label: b.timeRange, value: `${startTime}–${endTime}` },
    { label: r.hall, value: banquet.hall },
    {
      label: r.tablesCount,
      value:
        banquet.tables_count === null || banquet.tables_count === undefined
          ? vi.common.noData
          : formatNumber(banquet.tables_count),
    },
    { label: r.guestsCount, value: formatNumber(banquet.guests_count) },
    {
      label: r.depositAmount,
      value: `${formatMoney(banquet.deposit_amount)} (${depositLabel})`,
    },
  ];

  return (
    <article className="rounded-lg border bg-white p-6 text-sm text-black shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none print:text-[11pt]">
      <header className="border-b-2 border-black pb-4 text-center">
        <p className="text-sm font-medium print:text-black">{hotelName}</p>
        <h2 className="mt-1 text-2xl font-bold tracking-wide print:text-[16pt]">
          {b.sheetTitle} — {banquet.doc_no}
        </h2>
        <div className="mt-2 flex justify-center">
          <DocStatusBadge status={banquet.status} />
        </div>
      </header>

      {cancelled ? (
        <div className="mt-4 break-inside-avoid rounded border border-red-600 px-3 py-2 print:border-red-700">
          <p className="text-base font-bold text-red-700">{b.cancelled}</p>
          {banquet.cancel_reason ? (
            <p className="mt-1 text-sm text-red-700">
              {r.cancelReason}: {banquet.cancel_reason}
            </p>
          ) : null}
        </div>
      ) : null}

      <section aria-label={b.infoTitle} className="mt-4 break-inside-avoid">
        <h3 className="text-base font-semibold">{b.infoTitle}</h3>
        <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
          {info.map((item) => (
            <div key={item.label} className="flex gap-2">
              <dt className="shrink-0 font-medium text-neutral-600 print:text-black">
                {item.label}:
              </dt>
              <dd className="min-w-0">{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-label={r.banquetDishes} className="mt-6">
        <h3 className="text-base font-semibold">{r.banquetDishes}</h3>
        {banquet.dishes.length > 0 ? (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full border-collapse text-sm print:text-[11pt]">
              <thead>
                <tr className="border-b-2 border-black text-left">
                  <th className="w-10 px-2 py-2 font-semibold">{b.colNo}</th>
                  <th className="px-2 py-2 font-semibold">
                    {b.colDishCode}
                  </th>
                  <th className="px-2 py-2 font-semibold">
                    {b.colDishName}
                  </th>
                  <th className="px-2 py-2 text-right font-semibold">
                    {b.colQty}
                  </th>
                  <th className="px-2 py-2 font-semibold">{b.colNote}</th>
                </tr>
              </thead>
              <tbody>
                {banquet.dishes.map((d, index) => (
                  <tr
                    key={d.recipe_id}
                    className="break-inside-avoid border-b last:border-0"
                  >
                    <td className="px-2 py-2 tabular-nums">{index + 1}</td>
                    <td className="px-2 py-2">{d.recipe_code}</td>
                    <td className="px-2 py-2">{d.recipe_name}</td>
                    <td className="px-2 py-2 text-right tabular-nums">
                      {formatNumber(d.qty)}
                    </td>
                    <td className="px-2 py-2">{d.note ?? vi.common.noData}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-2 text-neutral-600 print:text-black">
            {b.noDishes}
          </p>
        )}
      </section>

      {banquet.notes ? (
        <section aria-label={b.notesTitle} className="mt-6 break-inside-avoid">
          <h3 className="text-base font-semibold">{b.notesTitle}</h3>
          <p className="mt-1 whitespace-pre-wrap">{banquet.notes}</p>
        </section>
      ) : null}

      <section
        aria-label={b.kitchenNotes}
        className="mt-6 break-inside-avoid"
      >
        <h3 className="text-base font-semibold">{b.kitchenNotes}</h3>
        <div aria-hidden="true" className="mt-1">
          {[0, 1, 2, 3, 4].map((line) => (
            <div key={line} className="h-7 border-b border-black/40" />
          ))}
        </div>
      </section>

      <section aria-label={b.signCustomer} className="mt-8 break-inside-avoid">
        <div className="grid grid-cols-3 gap-6 text-center">
          {[
            { key: "customer", label: b.signCustomer },
            { key: "chef", label: b.signChef },
            { key: "manager", label: b.signManager },
          ].map((col) => (
            <div key={col.key}>
              <div aria-hidden="true" className="h-14 border-b border-black" />
              <p className="mt-1 font-medium">{col.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-4">{b.signDate}</p>
      </section>
    </article>
  );
}
