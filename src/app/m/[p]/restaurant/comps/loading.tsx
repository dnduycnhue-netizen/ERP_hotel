import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function CompsLoading() {
  return (
    <div>
      <PageHeader title={vi.comps.title} description={vi.comps.description} />
      <p className="text-sm text-muted-foreground">{vi.comps.loading}</p>
    </div>
  );
}
