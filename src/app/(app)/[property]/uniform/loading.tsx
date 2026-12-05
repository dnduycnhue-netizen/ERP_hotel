import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function UniformLoading() {
  return (
    <div>
      <PageHeader title={vi.uniform.title} description={vi.uniform.description} />
      <p className="text-sm text-muted-foreground">{vi.uniform.loading}</p>
    </div>
  );
}
