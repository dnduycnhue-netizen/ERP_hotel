import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function KeyCountLoading() {
  return (
    <div>
      <PageHeader title={vi.keyCount.reviewTitle} description={vi.keyCount.reviewDescription} />
      <p className="text-sm text-muted-foreground">{vi.keyCount.loading}</p>
    </div>
  );
}
