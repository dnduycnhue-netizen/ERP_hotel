import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";
import { vi } from "@/i18n/vi";
import {
  MODULES,
  ROLES,
  RULE_GROUPS,
  WORKFLOWS,
  computeStats,
  isForYou,
  sortForYou,
  resolveGuideHref,
  searchGuide,
} from "@/features/guide/data/guide-data";

const APP_DIR = join(process.cwd(), "src", "app");

function collectPages(dir: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) collectPages(full, out);
    else if (name === "page.tsx") out.push(full);
  }
}

function routePatterns(): Set<string> {
  const files: string[] = [];
  collectPages(APP_DIR, files);
  return new Set(
    files.map((f) => {
      const rel = f.slice(APP_DIR.length, -"/page.tsx".length);
      const route = rel
        .split(sep)
        .filter((seg) => seg !== "" && !/^\(.*\)$/.test(seg))
        .join("/");
      return `/${route}`;
    }),
  );
}

/** Đường dẫn trong dữ liệu → mẫu route thật của Next. */
function toPattern(path: string): string {
  if (path === "/") return "/[property]";
  if (path === "/m" || path.startsWith("/m/")) return `/m/[p]${path.slice(2)}`;
  if (path.startsWith("/admin") || path.startsWith("/settings")) return path;
  return `/[property]${path}`;
}

function allPaths(): string[] {
  return [
    ...WORKFLOWS.flatMap((w) => w.nodes.map((n) => n.screen)),
    ...ROLES.flatMap((r) => r.allowedRoutes.map((a) => a.path)),
    ...MODULES.map((m) => m.route),
    ...RULE_GROUPS.flatMap((g) =>
      g.rules.flatMap((r) => (r.where?.startsWith("/") ? [r.where] : [])),
    ),
  ];
}

function allTexts(): string[] {
  return [
    ...WORKFLOWS.flatMap((w) => [
      w.title,
      w.description,
      ...w.nodes.flatMap((n) => [n.action, ...n.details, n.caution ?? ""]),
    ]),
    ...ROLES.flatMap((r) => [
      ...r.keyResponsibilities,
      ...r.prohibitedActions,
      ...r.dailyChecklist,
      r.securityNote,
    ]),
    ...MODULES.flatMap((m) => [
      ...m.features.flatMap((f) => [...f.howTo, f.tips ?? ""]),
      ...m.faq.flatMap((q) => [q.q, q.a]),
    ]),
    ...RULE_GROUPS.flatMap((g) => g.rules.map((r) => r.detail)),
  ];
}

function flattenStrings(value: unknown, out: string[]): void {
  if (typeof value === "string") out.push(value);
  else if (value !== null && typeof value === "object") {
    for (const v of Object.values(value)) flattenStrings(v, out);
  }
}

describe("Trung tâm Hướng dẫn (Q364)", () => {
  it("mọi đường dẫn trong dữ liệu là route thật (không 404)", () => {
    const routes = routePatterns();
    const missing = [...new Set(allPaths())].filter(
      (p) => !routes.has(toPattern(p)),
    );
    expect(missing).toEqual([]);
  });

  it("mọi nhãn trong dấu nháy đơn khớp một chuỗi giao diện thật trong vi.ts", () => {
    const viStrings: string[] = [];
    flattenStrings(vi, viStrings);
    const missing: string[] = [];
    for (const text of allTexts()) {
      for (const m of text.matchAll(/'([^']+)'/g)) {
        const label = m[1] ?? "";
        if (!viStrings.some((s) => s.includes(label))) missing.push(label);
      }
    }
    expect([...new Set(missing)]).toEqual([]);
  });

  it("id duy nhất; mã SOP đúng dạng; số bước liên tục từ 1", () => {
    expect(new Set(WORKFLOWS.map((w) => w.id)).size).toBe(WORKFLOWS.length);
    for (const w of WORKFLOWS) {
      expect(w.code).toMatch(/^SOP-[A-Z]+-\d{2}$/);
      expect(w.nodes.map((n) => n.stepNumber)).toEqual(
        w.nodes.map((_, i) => i + 1),
      );
    }
    expect(new Set(ROLES.map((r) => r.key)).size).toBe(ROLES.length);
    expect(new Set(MODULES.map((m) => m.id)).size).toBe(MODULES.length);
  });

  it("mọi mã quyền gắn vào quy trình/phân hệ có trong seed permissions", () => {
    const dir = join(process.cwd(), "supabase", "migrations");
    const sql = readdirSync(dir)
      .filter((f) => f.endsWith(".sql"))
      .map((f) => readFileSync(join(dir, f), "utf-8"))
      .join("\n");
    const codes = new Set([
      ...WORKFLOWS.flatMap((w) => w.perms),
      ...MODULES.flatMap((m) => m.perms),
    ]);
    const missing = [...codes].filter((c) => !sql.includes(`'${c}'`));
    expect(missing).toEqual([]);
  });

  it('đánh dấu "Dành cho bạn" theo quyền và xếp lên đầu', () => {
    const granted = new Set(["count.open"]);
    const sorted = sortForYou(WORKFLOWS, granted);
    expect(sorted[0]?.id).toBe("kiem-ke-thang");
    expect(sorted).toHaveLength(WORKFLOWS.length);
    expect(isForYou(["count.open"], new Set())).toBe(false);
    expect(sortForYou(WORKFLOWS, new Set()).map((w) => w.id)).toEqual(
      WORKFLOWS.map((w) => w.id),
    );
  });

  it("thống kê tính từ dữ liệu", () => {
    const s = computeStats();
    expect(s.workflows).toBe(WORKFLOWS.length);
    expect(s.roles).toBe(ROLES.length);
    expect(s.modules).toBe(MODULES.length);
    expect(s.rules).toBe(
      RULE_GROUPS.reduce((n, g) => n + g.rules.length, 0),
    );
  });

  it("ghép tiền tố khách sạn đúng loại đường dẫn", () => {
    expect(resolveGuideHref("/procurement/po", "p1")).toBe("/p1/procurement/po");
    expect(resolveGuideHref("/m/receive", "p1")).toBe("/m/p1/receive");
    expect(resolveGuideHref("/admin/users", "p1")).toBe("/admin/users");
    expect(resolveGuideHref("/", "p1")).toBe("/p1");
  });

  it("tìm kiếm không dấu trên cả bốn nguồn", () => {
    const r = searchGuide("nhan hang mu");
    expect(r.workflow.some((h) => h.id === "nhan-hang-mu")).toBe(true);
    expect(searchGuide("Kiểm kê").module.length).toBeGreaterThan(0);
    expect(searchGuide("tach biet nhiem vu").rule.length).toBeGreaterThan(0);
    expect(searchGuide("thu mua").role.length).toBeGreaterThan(0);
    expect(searchGuide("   ").workflow).toEqual([]);
    expect(searchGuide("zzzzkhongco").module).toEqual([]);
  });

  it("sopIds của vai trò trỏ tới quy trình có thật và mỗi quy trình có ít nhất một vai trò", () => {
    const ids = new Set(WORKFLOWS.map((w) => w.id));
    const used = new Set<string>();
    for (const r of ROLES) {
      for (const id of r.sopIds) {
        expect(ids.has(id), `${r.key} -> ${id}`).toBe(true);
        used.add(id);
      }
    }
    for (const id of ids) expect(used.has(id), id).toBe(true);
  });
});
