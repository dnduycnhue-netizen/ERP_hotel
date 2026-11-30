import type { MeterUsage } from "@/features/meter/types";
import { vi } from "@/i18n/vi";

const dmy = (ymd: string): string => ymd.split("-").reverse().join("/");
const fmt = (n: number | null): string =>
  n === null ? "—" : n.toLocaleString("vi-VN", { maximumFractionDigits: 3 });

/** Bảng tiêu thụ theo đồng hồ (chỉ hiển thị; mọi số đã tính trong Postgres). */
export function MeterUsageTable({ meters }: { meters: MeterUsage[] }) {
  const T = vi.meters.usage;
  const th = "px-3 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase text-right";
  if (meters.length === 0) {
    return <p className="rounded-lg border bg-card p-6 text-sm text-muted-foreground">{vi.meters.usageEmpty}</p>;
  }
  return (
    <div className="space-y-6">
      {meters.map((m) => (
        <section key={m.id} className="space-y-2">
          <h3 className="text-sm font-semibold">
            {m.name} ({m.code}) · {vi.meters.utility[m.utility]} · {m.unit}
          </h3>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className={`${th} text-left`}>{T.date}</th>
                  <th className={th}>{T.day}</th>
                  <th className={th}>{T.night}</th>
                  <th className={th}>{T.total}</th>
                  <th className={th}>{T.rooms}</th>
                  <th className={th}>{T.perRoom}</th>
                  <th className={th}>{T.avg7}</th>
                  <th className={`${th} text-left`}>{T.spike}</th>
                </tr>
              </thead>
              <tbody>
                {m.days.map((d) => (
                  <tr key={d.date} className="border-t">
                    <td className="px-3 py-2.5 whitespace-nowrap">{dmy(d.date)}</td>
                    <td className="px-3 py-2.5 text-right">{fmt(d.dayUsage)}</td>
                    <td className="px-3 py-2.5 text-right">{fmt(d.nightUsage)}</td>
                    <td className="px-3 py-2.5 text-right">{fmt(d.total)}</td>
                    <td className="px-3 py-2.5 text-right">{d.roomsSold ?? "—"}</td>
                    <td className="px-3 py-2.5 text-right">{fmt(d.perRoom)}</td>
                    <td className="px-3 py-2.5 text-right">{fmt(d.nightAvg7)}</td>
                    <td className="px-3 py-2.5 font-medium text-red-700">{d.spike ? T.yes : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
