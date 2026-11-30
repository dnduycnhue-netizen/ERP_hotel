import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function MetersLoading() {
  return (
    <div>
      <PageHeader title={vi.meters.title} description={vi.meters.description} />
      <p className="text-sm text-muted-foreground">{vi.meters.loading}</p>
    </div>
  );
}
