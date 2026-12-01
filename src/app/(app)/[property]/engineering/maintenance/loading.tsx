import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function MaintenanceLoading() {
  return (
    <div>
      <PageHeader title={vi.maintenance.title} description={vi.maintenance.description} />
      <p className="text-sm text-muted-foreground">{vi.maintenance.loading}</p>
    </div>
  );
}
