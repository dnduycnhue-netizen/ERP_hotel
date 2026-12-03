import { vi } from "@/i18n/vi";

export default function MobileLinenCountLoading() {
  return <p className="text-base text-muted-foreground">{vi.linenStock.loading}</p>;
}
