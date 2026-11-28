"use client";

import Link from "next/link";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/common/data-table";
import { PageHeader } from "@/components/shell/page-header";
import type {
  SupplierScoreDetail as SupplierScoreDetailData,
  SupplierScoreOrder,
} from "@/features/supplier-score/types";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";
import {
  formatSupplierScorePct,
  formatSupplierScoreValue,
  SupplierScoreGradeBadge,
} from "./supplier-score-list";

/** Ngày nghiệp vụ `yyyy-mm-dd` → `dd/mm/yyyy` bằng cắt chuỗi (không qua Date: tránh lệch múi giờ). */
function formatScoreDate(value: string): string {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

type SupplierScoreOrderTableRow = SupplierScoreOrder & { id: string };

/** Chi tiết NCC (Q290, S2): tóm tắt điểm + bảng "Đơn mua gần nhất". */
export function SupplierScoreDetail({
  propertyId,
  detail,
}: {
  propertyId: string;
  detail: SupplierScoreDetailData;
}) {
  const { summary, orders, days } = detail;

  const columns: DataTableColumn<SupplierScoreOrderTableRow>[] = [
    {
      key: "poDocNo",
      header: vi.supplierScore.detail.poNo,
      cell: (row) => (
        <span className="font-mono text-xs font-bold">{row.poDocNo}</span>
      ),
    },
    {
      key: "orderDate",
      header: vi.supplierScore.detail.orderDate,
      cell: (row) => formatScoreDate(row.orderDate),
    },
    {
      key: "expectedDate",
      header: vi.supplierScore.detail.expectedDate,
      cell: (row) =>
        row.expectedDate === null
          ? vi.supplierScore.noValue
          : formatScoreDate(row.expectedDate),
    },
    {
      key: "lastReceivedDate",
      header: vi.supplierScore.detail.receivedDate,
      cell: (row) =>
        row.lastReceivedDate === null
          ? vi.supplierScore.detail.notReceived
          : formatScoreDate(row.lastReceivedDate),
    },
    {
      key: "onTime",
      header: vi.supplierScore.detail.onTime,
      align: "center",
      cell: (row) =>
        row.onTime === null ? (
          <span className="text-muted-foreground">
            {vi.supplierScore.noValue}
          </span>
        ) : (
          <span
            className={cn(
              "font-medium",
              row.onTime
                ? "text-emerald-700 dark:text-emerald-300"
                : "text-red-700 dark:text-red-300",
            )}
          >
            {row.onTime
              ? vi.supplierScore.detail.onTimeYes
              : vi.supplierScore.detail.onTimeNo}
          </span>
        ),
    },
    {
      key: "fullQtyPct",
      header: vi.supplierScore.detail.fullQty,
      align: "right",
      cell: (row) => formatSupplierScorePct(row.fullQtyPct),
    },
    {
      key: "lossPct",
      header: vi.supplierScore.detail.loss,
      align: "right",
      cell: (row) => formatSupplierScorePct(row.lossPct),
    },
    {
      key: "overCeiling",
      header: vi.supplierScore.detail.overCeiling,
      align: "center",
      cell: (row) =>
        row.ceilingLines === 0
          ? vi.supplierScore.noValue
          : `${row.overCeilingLines}/${row.ceilingLines}`,
    },
  ];

  return (
    <div className="space-y-4">
      <Link
        href={`/${propertyId}/procurement/supplier-scores?days=${days}`}
        className="text-sm font-medium text-primary hover:underline"
      >
        {vi.supplierScore.detail.back}
      </Link>

      <PageHeader
        title={summary.supplierName}
        description={summary.supplierCode}
      />

      <div className="grid grid-cols-2 gap-3 rounded-lg border bg-card p-4 sm:grid-cols-4 lg:grid-cols-7">
        <div>
          <p className="text-xs text-muted-foreground">
            {vi.supplierScore.columns.deliveries}
          </p>
          <p className="mt-1 text-lg font-semibold">{summary.deliveries}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            {vi.supplierScore.columns.onTime}
          </p>
          <p className="mt-1 text-lg font-semibold">
            {formatSupplierScorePct(summary.onTimePct)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            {vi.supplierScore.columns.fullQty}
          </p>
          <p className="mt-1 text-lg font-semibold">
            {formatSupplierScorePct(summary.fullQtyPct)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            {vi.supplierScore.columns.quality}
          </p>
          <p className="mt-1 text-lg font-semibold">
            {formatSupplierScorePct(summary.qualityPct)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            {vi.supplierScore.columns.price}
          </p>
          <p className="mt-1 text-lg font-semibold">
            {formatSupplierScorePct(summary.pricePct)}
          </p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            {vi.supplierScore.columns.score}
          </p>
          {summary.score === null ? (
            <p className="mt-1 text-sm font-medium">
              {vi.supplierScore.notEnoughData}
            </p>
          ) : (
            <p className="mt-1 text-lg font-semibold">
              {formatSupplierScoreValue(summary.score)}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs text-muted-foreground">
            {vi.supplierScore.columns.grade}
          </p>
          <p className="mt-1">
            <SupplierScoreGradeBadge grade={summary.grade} />
          </p>
        </div>
      </div>

      <h2 className="text-base font-semibold">
        {vi.supplierScore.detail.ordersTitle}
      </h2>
      <DataTable
        columns={columns}
        rows={orders.map((order) => ({ ...order, id: order.poId }))}
        emptyTitle={vi.supplierScore.detail.ordersEmpty}
      />
    </div>
  );
}
