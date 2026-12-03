import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function ChainCompareLoading() {
  return (
    <div>
      <PageHeader title={vi.chainCompare.title} description={vi.chainCompare.description} />
      <p className="text-sm text-muted-foreground">{vi.chainCompare.loading}</p>
    </div>
  );
}
