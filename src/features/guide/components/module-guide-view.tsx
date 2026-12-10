"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Lightbulb } from "lucide-react";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";
import { MODULES, isForYou, resolveGuideHref, sortForYou } from "../data/guide-data";
import { GuideIcon } from "./guide-icon";

export function ModuleGuideView({
  propertyId,
  initialId,
  permissions,
}: {
  propertyId: string;
  initialId?: string;
  permissions: ReadonlySet<string>;
}) {
  const ordered = sortForYou(MODULES, permissions);
  const [id, setId] = useState(initialId ?? ordered[0]?.id ?? "");
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const mod = MODULES.find((m) => m.id === id) ?? MODULES[0];
  if (!mod) return null;

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={vi.guide.pickModule} className="flex flex-wrap gap-2 print:hidden">
        {ordered.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={m.id === mod.id}
            onClick={() => {
              setId(m.id);
              setOpenFaq(null);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors",
              m.id === mod.id
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-muted",
            )}
          >
            <GuideIcon name={m.iconName} className="size-4" />
            {m.title}
            {isForYou(m.perms, permissions) ? (
              <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {vi.guide.forYou}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <section className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{mod.title}</h2>
          <Link
            href={resolveGuideHref(mod.route, propertyId)}
            className="rounded-full bg-muted px-2 py-0.5 font-mono text-xs hover:underline"
          >
            {mod.route}
          </Link>
          {mod.rolesInvolved.map((r) => (
            <span key={r} className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
              {r}
            </span>
          ))}
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{mod.summary}</p>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">{vi.guide.features}</h3>
        <ul className="grid gap-3 md:grid-cols-2">
          {mod.features.map((f) => (
            <li key={f.name} className="flex flex-col gap-2 rounded-xl border bg-card p-4">
              <h4 className="font-medium">{f.name}</h4>
              <p className="text-sm text-muted-foreground">{f.description}</p>
              <p className="text-xs font-semibold">{vi.guide.howTo}</p>
              <ol className="flex flex-col gap-1.5">
                {f.howTo.map((h, i) => (
                  <li key={h} className="flex gap-2 text-sm">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                      {i + 1}
                    </span>
                    {h}
                  </li>
                ))}
              </ol>
              {f.tips ? (
                <p className="flex gap-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
                  <Lightbulb aria-hidden className="mt-0.5 size-4 shrink-0" />
                  <span>
                    <strong>{vi.guide.tip}: </strong>
                    {f.tips}
                  </span>
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold">{vi.guide.faq}</h3>
        <ul className="flex flex-col gap-2">
          {mod.faq.map((q) => {
            const open = openFaq === q.q;
            return (
              <li key={q.q} className="rounded-xl border bg-card">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : q.q)}
                  className="flex w-full items-center justify-between gap-2 p-3 text-left text-sm font-medium"
                >
                  {q.q}
                  <ChevronDown aria-hidden className={cn("size-4 transition-transform", open && "rotate-180")} />
                </button>
                {open ? <p className="border-t p-3 text-sm text-muted-foreground">{q.a}</p> : null}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
