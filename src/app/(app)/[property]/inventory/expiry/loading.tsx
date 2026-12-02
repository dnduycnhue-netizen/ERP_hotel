import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function ExpiryLoading() {
  return (
    <div>
      <PageHeader title={vi.expiry.title} description={vi.expiry.description} />
      <p className="text-sm text-muted-foreground">{vi.expiry.loading}</p>
    </div>
  );
}
