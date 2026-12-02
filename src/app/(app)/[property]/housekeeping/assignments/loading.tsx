import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function HkAssignLoading() {
  return (
    <div>
      <PageHeader title={vi.hkAssign.title} description={vi.hkAssign.description} />
      <p className="text-sm text-muted-foreground">{vi.hkAssign.loading}</p>
    </div>
  );
}
