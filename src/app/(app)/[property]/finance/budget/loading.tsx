import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function BudgetLoading() {
  return (
    <div>
      <PageHeader title={vi.budget.title} description={vi.budget.description} />
      <p className="text-sm text-muted-foreground">{vi.budget.loading}</p>
    </div>
  );
}
