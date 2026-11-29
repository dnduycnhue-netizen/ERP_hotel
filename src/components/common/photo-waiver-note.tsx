import type { PhotoWaiver } from "@/features/common/photo-waivers";
import { vi } from "@/i18n/vi";

/** Khối hiện lý do miễn ảnh cho người duyệt/soát; không có miễn ảnh thì không hiện gì. */
export function PhotoWaiverNote({ waivers }: { waivers: PhotoWaiver[] }) {
  if (waivers.length === 0) return null;
  return (
    <section className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
      <p className="font-semibold">{vi.components.photoWaiver.title}</p>
      <ul className="mt-1 space-y-1">
        {waivers.map((waiver) => (
          <li key={waiver.createdAt}>
            {vi.components.photoWaiver.reasonLabel}: {waiver.reason} ·{" "}
            {new Date(waiver.createdAt).toLocaleString("vi-VN")}
          </li>
        ))}
      </ul>
    </section>
  );
}
