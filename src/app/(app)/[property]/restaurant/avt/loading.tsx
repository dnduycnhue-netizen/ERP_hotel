import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function AvtLoading() {
  return (
    <div>
      <PageHeader title={vi.avt.title} description={vi.avt.description} />
      <p className="text-sm text-muted-foreground">{vi.avt.loading}</p>
    </div>
  );
}
