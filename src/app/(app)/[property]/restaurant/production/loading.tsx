import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function ProductionLoading() {
  return (
    <div>
      <PageHeader title={vi.production.title} description={vi.production.description} />
      <p className="text-sm text-muted-foreground">{vi.production.loading}</p>
    </div>
  );
}
