import Link from "next/link";
import { notFound } from "next/navigation";
import { ErrorState } from "@/components/common/error-state";
import { BeoSheet } from "@/components/restaurant/beo-sheet";
import { PrintButton } from "@/components/restaurant/print-button";
import { PageHeader } from "@/components/shell/page-header";
import {
  getBanquet,
  getRestaurantPerms,
} from "@/features/restaurant/queries";
import { vi } from "@/i18n/vi";
import { createClient } from "@/lib/supabase/server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Tên khách sạn cho tiêu đề phiếu BEO (đọc trực tiếp qua RLS). */
async function getPropertyName(propertyId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("properties")
    .select("name")
    .eq("id", propertyId)
    .maybeSingle();
  return (data as { name: string } | null)?.name ?? null;
}

/**
 * In phiếu BEO một trang A4 cho một tiệc (W1-A, M06): chỉ đọc.
 * Chỉ hiện cho người có quyền xem nhà hàng; tiệc không tồn tại -> 404.
 */
export default async function BeoPage({
  params,
}: {
  params: Promise<{ property: string; id: string }>;
}) {
  const { property: propertyId, id: banquetId } = await params;

  // Id sai định dạng UUID (vd /banquets/abc/beo) -> 404, đừng để query uuid
  // lỗi rồi rơi vào trang lỗi chung (BEO-02).
  if (!UUID_RE.test(banquetId)) {
    notFound();
  }

  const [perms, res, hotelName] = await Promise.all([
    getRestaurantPerms(propertyId),
    getBanquet(propertyId, banquetId),
    getPropertyName(propertyId),
  ]);

  if (!perms.canView && !perms.canManageBanquet) {
    notFound();
  }
  if (!res.ok) {
    return <ErrorState description={res.error} />;
  }
  if (!res.data) {
    notFound();
  }
  const banquet = res.data;

  return (
    <div className="mx-auto max-w-[210mm] space-y-4 print:m-0 print:max-w-none print:space-y-0">
      <div className="print:hidden">
        <PageHeader
          title={vi.beo.title}
          description={`${vi.beo.sheetTitle} — ${banquet.doc_no}`}
          actions={
            <>
              <Link
                href={`/${propertyId}/restaurant/banquets/${banquet.id}`}
                className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
              >
                {vi.beo.backToBanquet}
              </Link>
              <PrintButton />
            </>
          }
        />
      </div>
      <BeoSheet banquet={banquet} hotelName={hotelName ?? vi.common.noData} />
    </div>
  );
}
