import Link from "next/link";
import { vi } from "@/i18n/vi";
import { RULE_GROUPS, resolveGuideHref } from "../data/guide-data";
import { GuideIcon } from "./guide-icon";

export function RulesView({ propertyId }: { propertyId: string }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {RULE_GROUPS.map((g) => (
        <section key={g.id} id={`rule-${g.id}`} className="rounded-xl border bg-card p-4">
          <h2 className="mb-3 flex items-center gap-2 text-base font-semibold">
            <GuideIcon name={g.iconName} className="size-4 text-primary" />
            {g.title}
          </h2>
          <dl className="flex flex-col gap-3">
            {g.rules.map((r) => (
              <div key={r.rule}>
                <dt className="text-sm font-medium">{r.rule}</dt>
                <dd className="text-sm text-muted-foreground">
                  {r.detail}
                  {r.where ? (
                    <>
                      {" "}
                      <span className="text-xs">{vi.guide.where}: </span>
                      {r.where.startsWith("/") ? (
                        <Link
                          href={resolveGuideHref(r.where, propertyId)}
                          className="font-mono text-xs text-primary hover:underline"
                        >
                          {r.where}
                        </Link>
                      ) : (
                        <span className="font-mono text-xs">{r.where}</span>
                      )}
                    </>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
