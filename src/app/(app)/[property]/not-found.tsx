import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { vi } from "@/i18n/vi";

/** Trang "Không tìm thấy" nằm trong khung của khách sạn (N-22, Q295): vẫn còn menu để đi tiếp. */
export default function PropertyNotFound() {
  return (
    <section className="mx-auto mt-10 w-full max-w-lg rounded-xl border bg-card p-6 shadow-sm">
      <h1 className="text-xl font-semibold">{vi.errors.notFoundTitle}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {vi.errors.notFoundDescription}
      </p>
      <Link className={buttonVariants({ className: "mt-6" })} href="/">
        {vi.errors.backHome}
      </Link>
    </section>
  );
}
