import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function BreakdownLoading() {
  return (
    <div>
      <PageHeader title={vi.breakdown.title} description={vi.breakdown.description} />
      <p className="text-sm text-muted-foreground">{vi.breakdown.loading}</p>
    </div>
  );
}
