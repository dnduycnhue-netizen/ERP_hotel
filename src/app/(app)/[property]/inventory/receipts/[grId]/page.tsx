import Link from "next/link";
import { ErrorState } from "@/components/common/error-state";
import { PageHeader } from "@/components/shell/page-header";
import { getReceipt } from "@/features/receiving/queries";
import { vi } from "@/i18n/vi";
import { resolveUomName } from "@/lib/uom/names";
import { getUomNames } from "@/lib/uom/server";

/**
 * Chi tiết phiếu nhận trên desktop — chỉ xem, cho người có `receiving.view`
 * (quản lý/chủ/kế toán soát phiếu đã ghi sổ; R-03). RPC `receiving_get_receipt`
 * tự kiểm quyền; đơn giá/thành tiền chỉ có khi người xem có `po.view_price`
 * (RPC trả null thì cột bị ẩn). Ghi/đảo phiếu vẫn làm trên mobile hiện trường.
 */
export default async function ReceiptDetailPage({
  params,
}: {
  params: Promise<{ property: string; grId: string }>;
}) {
  const { property: propertyId, grId } = await params;
  const uomNames = await getUomNames();
  const res = await getReceipt(grId);
  if (!res.ok) {
    return <ErrorState description={res.error} />;
  }
  const receipt = res.data;
  const showPrice = receipt.lines.some((line) => line.unit_cost !== null);
  const statusLabel =
    receipt.status === "posted"
      ? vi.receiving.statusPosted
      : receipt.status === "reversed"
        ? vi.receiving.statusReversed
        : vi.receiving.statusDraft;
  const th =
    "px-3 py-2.5 text-[11px] font-semibold tracking-wider whitespace-nowrap text-muted-foreground uppercase";

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title={`${vi.receiving.receiptTitle} ${receipt.doc_no}`} />
      <p className="text-sm text-muted-foreground">
        {receipt.supplier_name} · {statusLabel} ·{" "}
        {new Date(receipt.received_at).toLocaleString("vi-VN")}
      </p>
      {receipt.reverse_reason ? (
        <p className="rounded-lg border bg-card p-3 text-sm">
          {vi.receiving.reverseReason}: {receipt.reverse_reason}
        </p>
      ) : null}
      <div className="overflow-x-auto rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted/40 text-left">
            <tr>
              <th className={th}>{vi.receiving.itemName}</th>
              <th className={`${th} text-right`}>{vi.receiving.netQty}</th>
              <th className={`${th} text-right`}>{vi.receiving.acceptedQty}</th>
              <th className={th}>{vi.receiving.qcStatus}</th>
              <th className={th}>{vi.receiving.lotNo}</th>
              <th className={th}>{vi.receiving.expiryDate}</th>
              {showPrice ? (
                <th className={`${th} text-right`}>{vi.receiving.unitCost}</th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {receipt.lines.map((line) => (
              <tr key={line.id} className="border-t">
                <td className="px-3 py-3">{line.item_name}</td>
                <td className="px-3 py-3 text-right">
                  {line.net_qty} {resolveUomName(uomNames, line.uom)}
                </td>
                <td className="px-3 py-3 text-right">
                  {line.accepted_qty_stock}
                </td>
                <td className="px-3 py-3">{line.qc_status}</td>
                <td className="px-3 py-3">{line.lot_no ?? "—"}</td>
                <td className="px-3 py-3">{line.expiry_date ?? "—"}</td>
                {showPrice ? (
                  <td className="px-3 py-3 text-right">
                    {line.unit_cost !== null
                      ? line.unit_cost.toLocaleString("vi-VN")
                      : "—"}
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Link
        href={`/${propertyId}/inventory/receipts`}
        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        {vi.receiving.listTitle}
      </Link>
    </div>
  );
}
