"use client";

import { useRouter } from "next/navigation";
import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import { vi } from "@/i18n/vi";

/**
 * Nút hành động cần lý do, nhập ngay trên trang (thay `window.prompt`): bấm
 * lần 1 hiện ô lý do + "Xác nhận"/"Hủy"; "Xác nhận" gọi `onSubmit(lý do)`.
 * Trình duyệt tự động (và một số trình duyệt di động) chặn hộp thoại
 * prompt/confirm nên nút gốc chết im lặng (Muse BF-01).
 */
export function ReasonActionButton({
  label,
  reasonLabel,
  onSubmit,
  size,
  className,
  inputClassName,
}: {
  label: string;
  reasonLabel: string;
  onSubmit: (reason: string) => Promise<{ ok: boolean; error?: string }>;
  size?: ComponentProps<typeof Button>["size"];
  className?: string;
  inputClassName?: string;
}) {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    const trimmed = reason.trim();
    if (trimmed === "") {
      setError(reasonLabel);
      return;
    }
    setPending(true);
    setError(null);
    const res = await onSubmit(trimmed);
    setPending(false);
    if (!res.ok) {
      setError(res.error ?? vi.common.genericError);
      return;
    }
    setAsking(false);
    setReason("");
    router.refresh();
  }

  if (!asking) {
    return (
      <Button
        type="button"
        variant="outline"
        size={size}
        className={className}
        onClick={() => setAsking(true)}
      >
        {label}
      </Button>
    );
  }
  return (
    <span className="flex flex-col items-start gap-2 rounded-md border bg-muted/40 p-2">
      <label className="w-full space-y-1 text-sm">
        <span className="block font-medium">{reasonLabel}</span>
        <input
          type="text"
          value={reason}
          maxLength={300}
          onChange={(e) => setReason(e.target.value)}
          className={
            inputClassName ??
            "h-9 w-full min-w-56 rounded-lg border border-border bg-background px-2.5"
          }
        />
      </label>
      <span className="flex gap-2">
        <Button
          type="button"
          variant="destructive"
          size={size}
          className={className}
          disabled={pending}
          onClick={() => void submit()}
        >
          {vi.common.confirm}
        </Button>
        <Button
          type="button"
          variant="outline"
          size={size}
          className={className}
          disabled={pending}
          onClick={() => {
            setAsking(false);
            setReason("");
            setError(null);
          }}
        >
          {vi.common.cancel}
        </Button>
      </span>
      {error ? <span className="text-xs text-destructive">{error}</span> : null}
    </span>
  );
}
