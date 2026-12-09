import { vi } from "@/i18n/vi";

export default function MobileIntercoLoading() {
  return <p className="text-sm text-muted-foreground">{vi.interco.loading}</p>;
}
