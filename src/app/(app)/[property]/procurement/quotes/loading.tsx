import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function DailyQuotesLoading() {
  return (
    <div>
      <PageHeader
        title={vi.dailyQuote.title}
        description={vi.dailyQuote.description}
      />
      <p className="text-sm text-muted-foreground">{vi.dailyQuote.loading}</p>
    </div>
  );
}
