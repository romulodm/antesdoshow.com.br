"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { BASE_PATH } from "@/lib/constants";

/** The two views of the home page. "criterios" is the default and has no query key. */
export type SiteTab = "criterios" | "gastos";

/** ?aba=gastos opens the spending view; a shared ?gasto=PE link (from before the tab existed) does too. */
const KEY = "aba";

function tabFromQuery(search: string): SiteTab {
  const p = new URLSearchParams(search);
  const v = p.get(KEY);
  if (v === "gastos") return "gastos";
  if (v == null && p.has("gasto")) return "gastos";
  return "criterios";
}

export function tabHref(tab: SiteTab): string {
  return tab === "gastos" ? `${BASE_PATH}/?${KEY}=gastos` : `${BASE_PATH}/`;
}

type Ctx = { tab: SiteTab; setTab: (tab: SiteTab) => void };

const SiteTabContext = createContext<Ctx | null>(null);

/**
 * Which view of the home page is open. It lives in the URL like the open state or city, so a shared link
 * opens the same view; switching pushes a history entry, so the back button returns to the other view.
 */
export function SiteTabProvider({ children }: { children: ReactNode }) {
  const [tab, setTabState] = useState<SiteTab>("criterios");

  useEffect(() => {
    const sync = () => setTabState(tabFromQuery(window.location.search));
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  const setTab = useCallback((next: SiteTab) => {
    const params = new URLSearchParams(window.location.search);
    if (next === "gastos") params.set(KEY, "gastos");
    else params.delete(KEY);
    const search = params.toString();
    const url = `${window.location.pathname}${search ? `?${search}` : ""}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.pushState(null, "", url);
    setTabState(next);
    window.scrollTo({ top: 0 });
  }, []);

  const value = useMemo(() => ({ tab, setTab }), [tab, setTab]);
  return <SiteTabContext.Provider value={value}>{children}</SiteTabContext.Provider>;
}

/** The tab state on the home page; null on the other pages, where the tabs are plain links. */
export function useSiteTab(): Ctx | null {
  return useContext(SiteTabContext);
}

/** Renders its content only while its tab is open, so each map mounts (and reads the URL) when shown. */
export function TabPanel({ tab, children }: { tab: SiteTab; children: ReactNode }) {
  const ctx = useSiteTab();
  return ctx?.tab === tab ? <>{children}</> : null;
}

/**
 * Link to one of the two views. On the home page it switches in place; elsewhere it navigates. `before`
 * runs first, e.g. to put the place to open in the URL for the map that is about to mount.
 */
export function TabLink({
  tab,
  href,
  before,
  className,
  children,
}: {
  tab: SiteTab;
  /** Full link, for opening in a new tab or from another page; defaults to the plain tab link. */
  href?: string;
  before?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const ctx = useSiteTab();
  return (
    <a
      href={href ?? tabHref(tab)}
      className={className}
      onClick={(e) => {
        if (!ctx || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        before?.();
        ctx.setTab(tab);
      }}
    >
      {children}
    </a>
  );
}
