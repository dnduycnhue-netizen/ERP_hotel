import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function SpiritWeighLoading() {
  return (
    <div>
      <PageHeader title={vi.spiritWeigh.reviewTitle} description={vi.spiritWeigh.reviewDescription} />
      <p className="text-sm text-muted-foreground">{vi.spiritWeigh.loading}</p>
    </div>
  );
}
