import { PageHeader } from "@/components/shell/page-header";
import { vi } from "@/i18n/vi";

export default function RoomStatusLoading() {
  return (
    <div>
      <PageHeader
        title={vi.roomStatus.title}
        description={vi.roomStatus.description}
      />
      <p className="text-sm text-muted-foreground">{vi.roomStatus.loading}</p>
    </div>
  );
}
