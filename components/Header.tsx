import { cn } from "@/lib/cn";
import { BASE_PATH } from "@/lib/constants";
import { AutoHideHeader } from "./AutoHideHeader";
import { pillClass } from "./ui";

/** Funnel icon used as the site logo. */
export function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <path d="M3 4h18l-7 8v7l-4 2v-9z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function Brand({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 text-[17px] font-semibold tracking-[-0.01em] whitespace-nowrap",
        className,
      )}
    >
      <BrandMark />
    </div>
  );
}

/** Methodology and data pages, filled so they stand out from the page tabs. */
const pageLink = pillClass(
  "md",
  "border-transparent bg-[#fafaf9] text-[#0b0b0c] hover:border-transparent hover:bg-white",
);

/** The site's main pages, shown as tabs. `short` is the label on phones. */
const PAGES = [
  { id: "pl", label: "Quem pode pagar show", short: "Critérios", href: `${BASE_PATH}/` },
  { id: "shows", label: "Gasto com shows", short: "Gastos", href: `${BASE_PATH}/shows` },
  { id: "discussao", label: "Discussão", short: "Discussão", href: `${BASE_PATH}/discussao` },
] as const;

/** Other pages, as filled pills on the right. */
const SIDE_PAGES = [
  { id: "metodologia", label: "Metodologia", href: `${BASE_PATH}/metodologia` },
  { id: "dados", label: "Dados", href: `${BASE_PATH}/dados` },
] as const;

export type SitePage = (typeof PAGES)[number]["id"] | (typeof SIDE_PAGES)[number]["id"] | "projeto";

function PageTabs({ page }: { page: SitePage }) {
  return (
    <nav
      aria-label="Páginas"
      className="order-last flex w-full rounded-full border border-line bg-panel p-0.5 sm:order-none sm:w-auto"
    >
      {PAGES.map((p) => (
        <a
          key={p.id}
          href={p.href}
          aria-current={p.id === page ? "page" : undefined}
          className={cn(
            "flex-1 rounded-full px-3.5 py-[6px] text-center text-[13px] font-medium whitespace-nowrap no-underline sm:flex-none",
            p.id === page ? "bg-[#2a2a2e] text-ink" : "text-muted hover:text-ink",
            p.id === "shows" && p.id === page && "text-shows",
          )}
        >
          <span className="sm:hidden">{p.short}</span>
          <span className="hidden sm:inline">{p.label}</span>
        </a>
      ))}
    </nav>
  );
}

/** Site header on every page: page tabs, the bill's name in the middle, methodology and data on the right. */
export function Header({ page }: { page: SitePage }) {
  return (
    // On phones the page tabs wrap to a second row under the brand.
    <AutoHideHeader className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b border-line px-[18px] py-2.5">
      <a href={`${BASE_PATH}/`} aria-label="Início" className="text-ink no-underline">
        <Brand />
      </a>
      <PageTabs page={page} />

      {/* Centered on the screen, not between the side groups, whose widths differ. */}
      <a
        href={`${BASE_PATH}/o-projeto`}
        title="O que diz o projeto de lei"
        aria-current={page === "projeto" ? "page" : undefined}
        className="absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-center text-[12.5px] whitespace-nowrap text-muted underline decoration-muted underline-offset-[5px] hover:bg-panel hover:text-soft hover:decoration-ink 2xl:block"
      >
        <b className="font-semibold text-ink">PL 5870/2026</b> · Kim Kataguiri (Missão-SP)
      </a>

      <nav aria-label="Mais" className="ml-auto hidden gap-1.5 xl:flex">
        {SIDE_PAGES.map((p) => (
          <a
            key={p.id}
            className={cn(pageLink, p.id === page && "ring-2 ring-ink/40 ring-offset-2 ring-offset-page")}
            href={p.href}
            aria-current={p.id === page ? "page" : undefined}
          >
            {p.label}
          </a>
        ))}
      </nav>
    </AutoHideHeader>
  );
}
