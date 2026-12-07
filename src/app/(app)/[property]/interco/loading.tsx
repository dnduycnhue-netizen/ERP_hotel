import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function IntercoLoading() {
  return (
    <div>
      <PageHeader title={vi.interco.title} description={vi.interco.description} />
      <p className="text-sm text-muted-foreground">{vi.interco.loading}</p>
    </div>
  );
}
