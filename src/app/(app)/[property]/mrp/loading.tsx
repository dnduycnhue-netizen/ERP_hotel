import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function MrpLoading() {
  return (
    <div>
      <PageHeader title={vi.mrp.title} description={vi.mrp.description} />
      <p className="text-sm text-muted-foreground">{vi.mrp.loading}</p>
    </div>
  );
}
