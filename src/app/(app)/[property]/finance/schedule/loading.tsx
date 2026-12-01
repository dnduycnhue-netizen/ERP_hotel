import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function PaymentScheduleLoading() {
  return (
    <div>
      <PageHeader title={vi.paymentSchedule.title} description={vi.paymentSchedule.description} />
      <p className="text-sm text-muted-foreground">{vi.paymentSchedule.loading}</p>
    </div>
  );
}
