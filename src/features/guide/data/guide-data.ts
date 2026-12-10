import { normalizeSearch, searchWords } from "@/lib/text/normalize";
import { MODULES } from "./modules";
import { ROLES } from "./roles";
import { RULE_GROUPS } from "./rules";
import { WORKFLOWS } from "./workflows";
import type {
  GuideSource,
  ModuleGuide,
  RoleGuide,
  RuleGroup,
  WorkflowDiagram,
} from "../types";

export { MODULES, ROLES, RULE_GROUPS, WORKFLOWS };

export type GuideStats = {
  workflows: number;
  roles: number;
  modules: number;
  rules: number;
};

/** Có ít nhất một mã quyền liên quan trong tập quyền người dùng (kiểm quyền, không kiểm tên vai trò). */
export function isForYou(
  perms: readonly string[],
  granted: ReadonlySet<string>,
): boolean {
  return perms.some((p) => granted.has(p));
}

/** Xếp mục "Dành cho bạn" lên đầu, giữ nguyên thứ tự còn lại. */
export function sortForYou<T extends { perms: string[] }>(
  items: readonly T[],
  granted: ReadonlySet<string>,
): T[] {
  return [
    ...items.filter((i) => isForYou(i.perms, granted)),
    ...items.filter((i) => !isForYou(i.perms, granted)),
  ];
}

export function computeStats(): GuideStats {
  return {
    workflows: WORKFLOWS.length,
    roles: ROLES.length,
    modules: MODULES.length,
    rules: RULE_GROUPS.reduce((sum, g) => sum + g.rules.length, 0),
  };
}

/**
 * Ghép tiền tố vào đường dẫn trong dữ liệu:
 * `/m/...` → `/m/<p>/...`; `/admin`, `/settings` là toàn cục; còn lại `/<p>/...`.
 */
export function resolveGuideHref(path: string, propertyId: string): string {
  if (path === "/") return `/${propertyId}`;
  if (path === "/m" || path.startsWith("/m/")) {
    return `/m/${propertyId}${path.slice(2)}`;
  }
  if (path.startsWith("/admin") || path.startsWith("/settings")) return path;
  return `/${propertyId}${path}`;
}

export type GuideHit =
  | { source: "workflow"; id: string; title: string; snippet: string }
  | { source: "module"; id: string; title: string; snippet: string }
  | { source: "rule"; id: string; title: string; snippet: string }
  | { source: "role"; id: string; title: string; snippet: string };

export type GuideResults = Record<GuideSource, GuideHit[]>;

function workflowText(w: WorkflowDiagram): string {
  return [
    w.code,
    w.title,
    w.description,
    w.primaryRole,
    ...w.nodes.flatMap((n) => [n.title, n.role, n.action, ...n.details, n.caution ?? ""]),
  ].join(" ");
}

function moduleText(m: ModuleGuide): string {
  return [
    m.title,
    m.summary,
    ...m.rolesInvolved,
    ...m.features.flatMap((f) => [f.name, f.description, ...f.howTo, f.tips ?? ""]),
    ...m.faq.flatMap((q) => [q.q, q.a]),
  ].join(" ");
}

function roleText(r: RoleGuide): string {
  return [
    r.title,
    r.badge,
    r.description,
    ...r.keyResponsibilities,
    ...r.allowedRoutes.flatMap((a) => [a.label, a.desc]),
    ...r.prohibitedActions,
    ...r.dailyChecklist,
    r.securityNote,
  ].join(" ");
}

function groupText(g: RuleGroup): string {
  return [g.title, ...g.rules.flatMap((r) => [r.rule, r.detail])].join(" ");
}

function matches(haystack: string, words: string[]): boolean {
  const hay = normalizeSearch(haystack);
  return words.every((w) => hay.includes(w));
}

/** Tìm không dấu trên cả bốn nguồn; mọi từ phải xuất hiện. */
export function searchGuide(query: string): GuideResults {
  const words = searchWords(query);
  const empty: GuideResults = { workflow: [], module: [], rule: [], role: [] };
  if (words.length === 0) return empty;
  return {
    workflow: WORKFLOWS.filter((w) => matches(workflowText(w), words)).map(
      (w) => ({ source: "workflow", id: w.id, title: `${w.code} · ${w.title}`, snippet: w.description }),
    ),
    module: MODULES.filter((m) => matches(moduleText(m), words)).map((m) => ({
      source: "module",
      id: m.id,
      title: m.title,
      snippet: m.summary,
    })),
    rule: RULE_GROUPS.filter((g) => matches(groupText(g), words)).map((g) => ({
      source: "rule",
      id: g.id,
      title: g.title,
      snippet: g.rules.map((r) => r.rule).join(" · "),
    })),
    role: ROLES.filter((r) => matches(roleText(r), words)).map((r) => ({
      source: "role",
      id: r.key,
      title: r.title,
      snippet: r.description,
    })),
  };
}

export function totalHits(results: GuideResults): number {
  return (
    results.workflow.length +
    results.module.length +
    results.rule.length +
    results.role.length
  );
}
