import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function CentralPurchaseLoading() {
  return (
    <div>
      <PageHeader title={vi.central.title} description={vi.central.description} />
      <p className="text-sm text-muted-foreground">{vi.central.loading}</p>
    </div>
  );
}
