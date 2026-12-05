import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function MenuEngineeringLoading() {
  return (
    <div>
      <PageHeader title={vi.menuEng.title} description={vi.menuEng.description} />
      <p className="text-sm text-muted-foreground">{vi.menuEng.loading}</p>
    </div>
  );
}
