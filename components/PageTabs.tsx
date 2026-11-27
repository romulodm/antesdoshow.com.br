"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { tabHref, useSiteTab, type SiteTab } from "./SiteTabs";

const TABS: { id: SiteTab; label: string; short: string }[] = [
  { id: "criterios", label: "Quem pode pagar show", short: "Quem pode pagar" },
  { id: "gastos", label: "Gasto com shows", short: "Gasto com shows" },
];

/**
 * The home page's two views. On the home page they switch in place; on the other pages they are links.
 * `children` sits right after the tabs (the tour's help button).
 */
export function PageTabs({ children }: { children?: ReactNode }) {
  const ctx = useSiteTab();
  return (
    <div className="order-last flex w-full items-center gap-2 lg:order-none lg:w-auto">
      <nav
        aria-label="Visões do mapa"
        className="flex flex-1 rounded-full border border-line bg-panel p-0.5 lg:flex-none"
      >
        {TABS.map((t) => {
          const active = ctx?.tab === t.id;
          return (
            <a
              key={t.id}
              href={tabHref(t.id)}
              aria-current={active ? "page" : undefined}
              onClick={(e) => {
                if (!ctx || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                ctx.setTab(t.id);
              }}
              className={cn(
                "flex-1 rounded-full px-3.5 py-[6px] text-center text-[13px] font-medium whitespace-nowrap no-underline lg:flex-none",
                active ? "bg-[#2a2a2e] text-ink" : "text-muted hover:text-ink",
                active && t.id === "gastos" && "text-shows",
              )}
            >
              {t.short === t.label ? (
                t.label
              ) : (
                <>
                  <span className="sm:hidden">{t.short}</span>
                  <span className="hidden sm:inline">{t.label}</span>
                </>
              )}
            </a>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
