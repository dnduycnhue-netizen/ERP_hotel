import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function LinenCountLoading() {
  return (
    <div>
      <PageHeader title={vi.linenStock.title} description={vi.linenStock.description} />
      <p className="text-sm text-muted-foreground">{vi.linenStock.loading}</p>
    </div>
  );
}
