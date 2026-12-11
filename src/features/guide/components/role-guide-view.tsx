"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, Check, ShieldAlert } from "lucide-react";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";
import { ROLES, WORKFLOWS, resolveGuideHref } from "../data/guide-data";
import { GuideIcon } from "./guide-icon";

const BADGE: Record<string, string> = {
  blue: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-100",
  emerald: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100",
  amber: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-100",
  violet: "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-100",
  rose: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-100",
  slate: "bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-slate-100",
  cyan: "bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-100",
};

export function RoleGuideView({
  propertyId,
  initialKey,
}: {
  propertyId: string;
  initialKey?: string;
}) {
  const [key, setKey] = useState(initialKey ?? ROLES[0]?.key ?? "");
  const [done, setDone] = useState<Record<string, boolean>>({});
  const role = ROLES.find((r) => r.key === key) ?? ROLES[0];
  if (!role) return null;
  const sops = role.sopIds.flatMap((id) => WORKFLOWS.filter((w) => w.id === id));

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={vi.guide.pickRole} className="flex flex-wrap gap-2 print:hidden">
        {ROLES.map((r) => (
          <button
            key={r.key}
            type="button"
            aria-pressed={r.key === role.key}
            onClick={() => setKey(r.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors",
              r.key === role.key
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-muted",
            )}
          >
            <GuideIcon name={r.iconName} className="size-4" />
            {r.title}
          </button>
        ))}
      </div>

      <section className="rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{role.title}</h2>
          <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", BADGE[role.badgeColor])}>
            {role.badge}
          </span>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">{role.description}</p>
        <p className="mt-2 text-xs text-muted-foreground">{vi.guide.roleDisclaimer}</p>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">{vi.guide.dailyChecklist}</h3>
          <ul className="flex flex-col gap-1.5">
            {role.dailyChecklist.map((item) => {
              const id = `${role.key}:${item}`;
              const ticked = done[id] === true;
              return (
                <li key={item}>
                  <label className="flex cursor-pointer items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={ticked}
                      onChange={() => setDone((d) => ({ ...d, [id]: !ticked }))}
                      className="mt-1"
                    />
                    <span className={cn(ticked && "text-green-700 line-through dark:text-green-400")}>
                      {item}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </section>
        <section className="rounded-xl border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">{vi.guide.responsibilities}</h3>
          <ul className="flex flex-col gap-1.5">
            {role.keyResponsibilities.map((item) => (
              <li key={item} className="flex gap-2 text-sm">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {sops.length > 0 ? (
        <section className="rounded-xl border bg-card p-4">
          <h3 className="mb-2 text-sm font-semibold">{vi.guide.roleSops}</h3>
          <ul className="flex flex-col gap-1.5">
            {sops.map((w) => (
              <li key={w.id} className="flex flex-wrap items-baseline gap-2 text-sm">
                <code className="font-mono text-xs text-muted-foreground">{w.code}</code>
                <span className="font-medium">{w.title}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h3 className="mb-2 text-sm font-semibold">{vi.guide.allowedScreens}</h3>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {role.allowedRoutes.map((r) => (
            <li key={r.path}>
              <Link
                href={resolveGuideHref(r.path, propertyId)}
                className="flex h-full flex-col gap-0.5 rounded-xl border bg-card p-3 hover:bg-muted"
              >
                <span className="text-sm font-medium">{r.label}</span>
                <span className="text-xs text-muted-foreground">{r.desc}</span>
                <code className="font-mono text-xs text-muted-foreground">{r.path}</code>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-red-300 bg-red-50 p-4 text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <ShieldAlert aria-hidden className="size-4" />
            {vi.guide.prohibited}
          </h3>
          <ul className="list-disc pl-5 text-sm">
            {role.prohibitedActions.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold">
            <AlertTriangle aria-hidden className="size-4" />
            {vi.guide.securityNote}
          </h3>
          <p className="text-sm">{role.securityNote}</p>
        </section>
      </div>
    </div>
  );
}
