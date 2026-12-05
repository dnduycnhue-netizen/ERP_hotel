import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function PriceVarianceLoading() {
  return (
    <div>
      <PageHeader title={vi.priceVariance.title} description={vi.priceVariance.description} />
      <p className="text-sm text-muted-foreground">{vi.priceVariance.loading}</p>
    </div>
  );
}
