import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function LaundryLoading() {
  return (
    <div>
      <PageHeader title={vi.laundry.title} description={vi.laundry.description} />
      <p className="text-sm text-muted-foreground">{vi.laundry.loading}</p>
    </div>
  );
}
