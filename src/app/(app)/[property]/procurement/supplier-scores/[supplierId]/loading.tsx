import { vi } from "@/i18n/vi";

export default function SupplierScoreDetailLoading() {
  return (
    <div
      aria-busy="true"
      aria-live="polite"
      className="flex items-center justify-center px-6 py-12"
    >
      <p className="text-sm text-muted-foreground">
        {vi.supplierScore.loading}
      </p>
    </div>
  );
}
