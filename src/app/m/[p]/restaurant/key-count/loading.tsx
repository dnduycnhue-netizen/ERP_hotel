import { vi } from "@/i18n/vi";

export default function MobileKeyCountLoading() {
  return <p className="text-base text-muted-foreground">{vi.keyCount.loading}</p>;
}
