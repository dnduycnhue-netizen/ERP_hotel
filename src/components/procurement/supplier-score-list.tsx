"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/common/data-table";
import { PageHeader } from "@/components/shell/page-header";
import {
  SUPPLIER_SCORE_MIN_DELIVERIES,
  SUPPLIER_SCORE_PERIODS,
  type SupplierScoreGrade,
  type SupplierScoreRow,
} from "@/features/supplier-score/types";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";

/**
 * Định dạng phần trăm đã tính sẵn trong DB (1 chữ số thập phân);
 * `null` (không có dữ liệu) hiện "—". Chỉ hiển thị, không tính lại
 * (AGENTS.md quy tắc 7).
 */
export function formatSupplierScorePct(value: number | null): string {
  if (value === null) return vi.supplierScore.noValue;
  return `${value.toLocaleString("vi-VN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

/** Định dạng điểm tổng (1 chữ số thập phân); `null` hiện "—". */
export function formatSupplierScoreValue(value: number | null): string {
  if (value === null) return vi.supplierScore.noValue;
  return value.toLocaleString("vi-VN", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

const GRADE_CLASS: Record<SupplierScoreGrade, string> = {
  A: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200",
  B: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  C: "bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-200",
  D: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
};

/** Huy hiệu hạng (màu + chữ, không chỉ dựa vào màu). */
export function SupplierScoreGradeBadge({
  grade,
}: {
  grade: SupplierScoreGrade | null;
}) {
  if (grade === null) {
    return (
      <span className="text-muted-foreground">
        {vi.supplierScore.noValue}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap",
        GRADE_CLASS[grade],
      )}
    >
      {vi.supplierScore.grade[grade]}
    </span>
  );
}

type SupplierScoreTableRow = SupplierScoreRow & { id: string };

/** Bảng điểm NCC (Q290): chọn kỳ, bảng 8 cột, khối "Cách tính" thu gọn. */
export function SupplierScoreList({
  propertyId,
  days,
  rows,
}: {
  propertyId: string;
  days: number;
  rows: SupplierScoreRow[];
}) {
  const router = useRouter();

  const columns: DataTableColumn<SupplierScoreTableRow>[] = [
    {
      key: "supplier",
      header: vi.supplierScore.columns.supplier,
      cell: (row) => (
        <span>
          <Link
            href={`/${propertyId}/procurement/supplier-scores/${row.supplierId}?days=${days}`}
            className="font-medium text-primary hover:underline"
          >
            {row.supplierName}
          </Link>
          <span className="block font-mono text-xs text-muted-foreground">
            {row.supplierCode}
          </span>
        </span>
      ),
    },
    {
      key: "deliveries",
      header: vi.supplierScore.columns.deliveries,
      align: "right",
      cell: (row) => String(row.deliveries),
    },
    {
      key: "onTimePct",
      header: vi.supplierScore.columns.onTime,
      align: "right",
      cell: (row) => formatSupplierScorePct(row.onTimePct),
    },
    {
      key: "fullQtyPct",
      header: vi.supplierScore.columns.fullQty,
      align: "right",
      cell: (row) => formatSupplierScorePct(row.fullQtyPct),
    },
    {
      key: "qualityPct",
      header: vi.supplierScore.columns.quality,
      align: "right",
      cell: (row) => formatSupplierScorePct(row.qualityPct),
    },
    {
      key: "pricePct",
      header: vi.supplierScore.columns.price,
      align: "right",
      cell: (row) => formatSupplierScorePct(row.pricePct),
    },
    {
      key: "score",
      header: vi.supplierScore.columns.score,
      align: "right",
      cell: (row) =>
        row.score === null ? (
          <span>
            <span className="block text-sm font-medium">
              {vi.supplierScore.notEnoughData}
            </span>
            <span className="block text-xs text-muted-foreground">
              {vi.supplierScore.notEnoughDataHint.replace(
                "{n}",
                String(SUPPLIER_SCORE_MIN_DELIVERIES),
              )}
            </span>
          </span>
        ) : (
          <span className="font-semibold">
            {formatSupplierScoreValue(row.score)}
          </span>
        ),
    },
    {
      key: "grade",
      header: vi.supplierScore.columns.grade,
      align: "center",
      cell: (row) => <SupplierScoreGradeBadge grade={row.grade} />,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={vi.supplierScore.title}
        description={vi.supplierScore.description}
      />

      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor="supplier-score-period"
          className="text-sm font-medium"
        >
          {vi.supplierScore.periodLabel}
        </label>
        <select
          id="supplier-score-period"
          value={days}
          onChange={(e) =>
            router.push(
              `/${propertyId}/procurement/supplier-scores?days=${e.target.value}`,
            )
          }
          aria-label={vi.supplierScore.periodLabel}
          className="h-9 rounded-md border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          {SUPPLIER_SCORE_PERIODS.map((n) => (
            <option key={n} value={n}>
              {vi.supplierScore.periodOption.replace("{n}", String(n))}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={rows.map((row) => ({ ...row, id: row.supplierId }))}
        emptyTitle={vi.supplierScore.empty}
      />

      <details className="rounded-lg border bg-card px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand/40">
          {vi.supplierScore.methodTitle}
        </summary>
        <p className="mt-2 text-sm text-muted-foreground">
          {vi.supplierScore.methodBody}
        </p>
      </details>
    </div>
  );
}
