"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Printer, Search, X } from "lucide-react";
import { vi } from "@/i18n/vi";
import { cn } from "@/lib/utils";
import {
  computeStats,
  searchGuide,
  totalHits,
  type GuideHit,
} from "../data/guide-data";
import type { GuideSource } from "../types";
import { ModuleGuideView } from "./module-guide-view";
import { RoleGuideView } from "./role-guide-view";
import { RulesView } from "./rules-view";
import { WorkflowVisualizer } from "./workflow-visualizer";

type TabId = "workflows" | "roles" | "modules" | "rules";
const TABS: { id: TabId; label: string }[] = [
  { id: "workflows", label: vi.guide.tabs.workflows },
  { id: "roles", label: vi.guide.tabs.roles },
  { id: "modules", label: vi.guide.tabs.modules },
  { id: "rules", label: vi.guide.tabs.rules },
];
const SOURCE_TAB: Record<GuideSource, TabId> = {
  workflow: "workflows",
  module: "modules",
  rule: "rules",
  role: "roles",
};
const SOURCE_ORDER: GuideSource[] = ["workflow", "module", "rule", "role"];

/** Trung tâm Hướng dẫn & SOP: hero, tìm kiếm toàn cục, 4 tab nội dung. */
export function GuideHub({
  propertyId,
  permissions = [],
}: {
  propertyId: string;
  /** Mã quyền của người dùng tại khách sạn này (để đánh dấu "Dành cho bạn"). */
  permissions?: string[];
}) {
  const granted = useMemo(() => new Set(permissions), [permissions]);
  const [tab, setTab] = useState<TabId>("workflows");
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState<{ source: GuideSource; id: string } | null>(null);
  const stats = useMemo(() => computeStats(), []);
  const results = useMemo(() => searchGuide(query), [query]);
  const searching = query.trim().length > 0;
  const hits = totalHits(results);

  function openHit(hit: GuideHit) {
    setTab(SOURCE_TAB[hit.source]);
    setFocus({ source: hit.source, id: hit.id });
    setQuery("");
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="rounded-2xl bg-slate-900 p-6 text-slate-50 print:bg-white print:text-black">
        <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-medium">
          {vi.guide.heroBadge}
        </span>
        <h1 className="mt-3 text-2xl font-bold">{vi.guide.title}</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-300 print:text-black">
          {vi.guide.heroDescription}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
          <span><strong className="text-lg">{stats.workflows}</strong> {vi.guide.stats.workflows}</span>
          <span><strong className="text-lg">{stats.roles}</strong> {vi.guide.stats.roles}</span>
          <span><strong className="text-lg">{stats.modules}</strong> {vi.guide.stats.modules}</span>
          <span><strong className="text-lg">{stats.rules}</strong> {vi.guide.stats.rules}</span>
          <button
            type="button"
            onClick={() => window.print()}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 hover:bg-white/20 print:hidden"
          >
            <Printer aria-hidden className="size-4" />
            {vi.guide.print}
          </button>
        </div>
      </header>

      <div className="relative print:hidden">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label={vi.guide.searchLabel}
          placeholder={vi.guide.searchPlaceholder}
          className="h-10 w-full rounded-lg border bg-background pl-9 pr-24 text-sm"
        />
        {searching ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-2 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
          >
            <X aria-hidden className="size-3" />
            {vi.guide.clearSearch}
          </button>
        ) : null}
      </div>

      {searching ? (
        <section aria-live="polite" className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {hits} {vi.guide.resultCount}
          </p>
          {hits === 0 ? (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              {vi.guide.searchEmpty}
            </p>
          ) : (
            SOURCE_ORDER.filter((s) => results[s].length > 0).map((s) => (
              <div key={s}>
                <h2 className="mb-2 text-sm font-semibold">{vi.guide.groups[s]}</h2>
                <ul className="grid gap-2 md:grid-cols-2">
                  {results[s].map((h) => (
                    <li key={`${s}:${h.id}`}>
                      <button
                        type="button"
                        onClick={() => openHit(h)}
                        className="flex h-full w-full flex-col gap-0.5 rounded-xl border bg-card p-3 text-left hover:bg-muted"
                      >
                        <span className="text-sm font-medium">{h.title}</span>
                        <span className="line-clamp-2 text-xs text-muted-foreground">{h.snippet}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>
      ) : (
        <>
          <div role="tablist" aria-label={vi.guide.tabs.label} className="flex flex-wrap gap-1 border-b print:hidden">
            {TABS.map((t) => (
              <button
                key={t.id}
                id={`guide-tab-${t.id}`}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                aria-controls={`guide-panel-${t.id}`}
                onClick={() => setTab(t.id)}
                className={cn(
                  "-mb-px border-b-2 px-3 py-2 text-sm font-medium transition-colors",
                  tab === t.id
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`guide-panel-${tab}`} aria-labelledby={`guide-tab-${tab}`}>
            {tab === "workflows" ? (
              <WorkflowVisualizer
                key={focus?.source === "workflow" ? focus.id : "w"}
                propertyId={propertyId}
                permissions={granted}
                initialId={focus?.source === "workflow" ? focus.id : undefined}
              />
            ) : null}
            {tab === "roles" ? (
              <RoleGuideView
                key={focus?.source === "role" ? focus.id : "r"}
                propertyId={propertyId}
                initialKey={focus?.source === "role" ? focus.id : undefined}
              />
            ) : null}
            {tab === "modules" ? (
              <ModuleGuideView
                key={focus?.source === "module" ? focus.id : "m"}
                propertyId={propertyId}
                permissions={granted}
                initialId={focus?.source === "module" ? focus.id : undefined}
              />
            ) : null}
            {tab === "rules" ? <RulesView propertyId={propertyId} /> : null}
          </div>
        </>
      )}

      <footer className="flex flex-col gap-1 text-xs text-muted-foreground print:hidden">
        <p>{vi.guide.disclaimer}</p>
        <Link href={`/${propertyId}/help`} className="text-primary hover:underline">
          {vi.guide.moreHelp}
        </Link>
      </footer>
    </div>
  );
}
