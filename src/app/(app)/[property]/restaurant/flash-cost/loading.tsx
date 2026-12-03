import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function FlashCostLoading() {
  return (
    <div>
      <PageHeader title={vi.fnbFlash.title} description={vi.fnbFlash.description} />
      <p className="text-sm text-muted-foreground">{vi.fnbFlash.loading}</p>
    </div>
  );
}
