"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ArrowRight, Printer } from "lucide-react";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";
import { WORKFLOWS, isForYou, resolveGuideHref, sortForYou } from "../data/guide-data";

/** Bản vẽ quy trình: chọn SOP, xem chuỗi bước, bấm bước để xem chi tiết. */
export function WorkflowVisualizer({
  propertyId,
  initialId,
  permissions,
}: {
  propertyId: string;
  initialId?: string;
  permissions: ReadonlySet<string>;
}) {
  const ordered = sortForYou(WORKFLOWS, permissions);
  const [workflowId, setWorkflowId] = useState(
    initialId ?? ordered[0]?.id ?? "",
  );
  const [nodeId, setNodeId] = useState<string | null>(null);
  const workflow = WORKFLOWS.find((w) => w.id === workflowId) ?? WORKFLOWS[0];
  if (!workflow) return null;
  const node =
    workflow.nodes.find((n) => n.id === nodeId) ?? workflow.nodes[0];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        {ordered.map((w) => (
          <button
            key={w.id}
            type="button"
            aria-pressed={w.id === workflow.id}
            onClick={() => {
              setWorkflowId(w.id);
              setNodeId(null);
            }}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-left text-sm transition-colors",
              w.id === workflow.id
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card hover:bg-muted",
            )}
          >
            <span className="font-mono text-xs opacity-80">{w.code}</span>{" "}
            {w.title}
            {isForYou(w.perms, permissions) ? (
              <span className="ml-1.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                {vi.guide.forYou}
              </span>
            ) : null}
          </button>
        ))}
        <button
          type="button"
          onClick={() => window.print()}
          className="ml-auto inline-flex items-center gap-1.5 rounded-lg border bg-card px-3 py-1.5 text-sm hover:bg-muted"
        >
          <Printer aria-hidden className="size-4" />
          {vi.guide.printSop}
        </button>
      </div>

      <section className="rounded-xl border bg-card p-4">
        <p className="font-mono text-xs text-muted-foreground">
          {workflow.code}
        </p>
        <h2 className="text-lg font-semibold">{workflow.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {workflow.description}
        </p>
        <p className="mt-2 text-sm">
          <span className="text-muted-foreground">{vi.guide.primaryRole}: </span>
          <strong>{workflow.primaryRole}</strong>
        </p>
      </section>

      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {workflow.nodes.map((n) => (
          <li key={n.id}>
            <button
              type="button"
              aria-pressed={n.id === node.id}
              onClick={() => setNodeId(n.id)}
              className={cn(
                "flex h-full w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors",
                n.id === node.id
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "bg-card hover:bg-muted",
              )}
            >
              <span className="text-xs font-semibold text-primary">
                {vi.guide.step} {n.stepNumber}
              </span>
              <span className="text-sm font-medium">{n.title}</span>
              <span className="text-xs text-muted-foreground">{n.role}</span>
            </button>
          </li>
        ))}
      </ol>

      <section
        aria-live="polite"
        className="rounded-xl border bg-card p-4 shadow-sm"
      >
        <p className="text-xs font-semibold text-primary">
          {vi.guide.step} {node.stepNumber}
        </p>
        <h3 className="text-base font-semibold">{node.title}</h3>
        <p className="mt-1 text-sm">
          <span className="text-muted-foreground">{vi.guide.performedBy}: </span>
          <strong>{node.role}</strong>
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <code className="rounded bg-muted px-2 py-0.5 font-mono text-xs">
            {node.screen}
          </code>
          <Link
            href={resolveGuideHref(node.screen, propertyId)}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline print:hidden"
          >
            {vi.guide.openScreen}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        <p className="mt-3 text-sm">
          <span className="font-medium">{vi.guide.actionLabel}: </span>
          {node.action}
        </p>
        <h4 className="mt-3 text-sm font-semibold">{vi.guide.concreteSteps}</h4>
        <ol className="mt-2 grid gap-2 md:grid-cols-2">
          {node.details.map((d, i) => (
            <li key={d} className="flex gap-2 rounded-lg border bg-background p-2 text-sm">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
                {i + 1}
              </span>
              <span>{d}</span>
            </li>
          ))}
        </ol>
        {node.caution ? (
          <div
            role="note"
            className="mt-3 flex gap-2 rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-100"
          >
            <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-semibold">{vi.guide.caution}</p>
              <p>{node.caution}</p>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
