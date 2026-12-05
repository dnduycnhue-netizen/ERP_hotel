import { formatMoney, formatMoneySigned, formatNumber } from "@/components/common/money-text";
import type { MenuClass, MenuEngRow } from "@/features/menu-engineering/types";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";

/** Menu Engineering (Q336): nhãn + màu badge theo phân loại Kasavana–Smith. Chữ luôn đi kèm màu (không chỉ dựa vào màu). */
export const MENU_CLASS_META: Record<MenuClass, { label: string; badgeClass: string }> = {
  star: { label: vi.menuEng.classStar, badgeClass: "bg-green-100 text-green-800" },
  plowhorse: { label: vi.menuEng.classPlowhorse, badgeClass: "bg-amber-100 text-amber-800" },
  puzzle: { label: vi.menuEng.classPuzzle, badgeClass: "bg-blue-100 text-blue-800" },
  dog: { label: vi.menuEng.classDog, badgeClass: "bg-red-100 text-red-800" },
  unknown: { label: vi.menuEng.classUnknown, badgeClass: "bg-muted text-muted-foreground" },
};

export function menuClassLabel(cls: MenuClass): string {
  return MENU_CLASS_META[cls].label;
}

/** Lọc nhanh theo phân loại (`?class=`); "all" hoặc giá trị lạ → giữ toàn bộ. */
export function filterMenuRows(rows: MenuEngRow[], cls: string | undefined): MenuEngRow[] {
  if (!cls || cls === "all") return rows;
  if (cls !== "star" && cls !== "plowhorse" && cls !== "puzzle" && cls !== "dog" && cls !== "unknown") {
    return rows;
  }
  return rows.filter((r) => r.class === cls);
}

const thRight = "px-3 py-2 text-right font-medium";
const tdRight = "px-3 py-2 text-right tabular-nums";

/** Bảng món Menu Engineering; RPC đã sắp theo số phần bán giảm dần. */
export function MenuEngineeringTable({ rows }: { rows: MenuEngRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left">
            <th className="px-3 py-2 font-medium">{vi.menuEng.colDish}</th>
            <th className="px-3 py-2 font-medium">{vi.menuEng.colGroup}</th>
            <th className={thRight}>{vi.menuEng.colQty}</th>
            <th className={thRight}>{vi.menuEng.colShare}</th>
            <th className={thRight}>{vi.menuEng.colAvgPrice}</th>
            <th className={thRight}>{vi.menuEng.colUnitCost}</th>
            <th className={thRight}>{vi.menuEng.colCm}</th>
            <th className={thRight}>{vi.menuEng.colMargin}</th>
            <th className="px-3 py-2 font-medium">{vi.menuEng.colClass}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.recipe_id} className="border-b last:border-0">
              <td className="px-3 py-2">
                <span className="font-medium">{r.name}</span>
                <span className="ml-1 text-muted-foreground">({r.code})</span>
              </td>
              <td className="px-3 py-2">{r.group_name ?? vi.common.noData}</td>
              <td className={tdRight}>{formatNumber(r.qty)}</td>
              <td className={tdRight}>{r.share_pct === null ? vi.common.noData : `${formatNumber(r.share_pct)}%`}</td>
              <td className={tdRight}>{formatMoney(r.avg_price)}</td>
              <td className={tdRight}>{formatMoney(r.unit_cost)}</td>
              <td className={tdRight}>{formatMoneySigned(r.cm)}</td>
              <td className={tdRight}>{formatMoneySigned(r.margin_total)}</td>
              <td className="px-3 py-2">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap",
                    MENU_CLASS_META[r.class].badgeClass,
                  )}
                >
                  {MENU_CLASS_META[r.class].label}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
