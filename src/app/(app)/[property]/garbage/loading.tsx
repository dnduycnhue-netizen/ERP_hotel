import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function GarbageLoading() {
  return (
    <div>
      <PageHeader title={vi.garbage.title} description={vi.garbage.description} />
      <p className="text-sm text-muted-foreground">{vi.garbage.loading}</p>
    </div>
  );
}
