import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function BeoLoading() {
  return (
    <div>
      <PageHeader title={vi.beo.title} />
      <p className="text-sm text-muted-foreground">{vi.beo.loading}</p>
    </div>
  );
}
