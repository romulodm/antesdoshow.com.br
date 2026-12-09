import { cn } from "@/lib/cn";
import { BASE_PATH } from "@/lib/constants";
import { AutoHideHeader } from "./AutoHideHeader";
import { GitHubStars } from "./GitHubStars";
import { PageTabs } from "./PageTabs";
import { TourButton } from "./tour/Tour";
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

/** The other pages, filled so they stand out from the map tabs. */
const pageLink = pillClass(
  "md",
  "border-transparent bg-[#fafaf9] px-2.5 text-[12.5px] text-[#0b0b0c] hover:border-transparent hover:bg-white sm:px-[13px] sm:text-[13px]",
);

const SIDE_PAGES = [
  { id: "discussao", label: "Discussão", href: `${BASE_PATH}/discussao` },
  { id: "metodologia", label: "Metodologia", href: `${BASE_PATH}/metodologia` },
  { id: "dados", label: "Dados", href: `${BASE_PATH}/dados` },
] as const;

export type SitePage = "mapa" | "projeto" | (typeof SIDE_PAGES)[number]["id"];

/** Site header on every page: map tabs, the bill's name in the middle, the other pages on the right. */
export function Header({ page }: { page: SitePage }) {
  return (
    // On phones and tablets the map tabs wrap to a second row under the brand.
    <AutoHideHeader className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b border-line px-[18px] py-2.5">
      <a href={`${BASE_PATH}/`} aria-label="Início" className="text-ink no-underline">
        <Brand />
      </a>
      <PageTabs>{page === "mapa" && <TourButton />}</PageTabs>

      {/* Centered on the screen, not between the side groups, whose widths differ. */}
      <a
        href={`${BASE_PATH}/o-projeto`}
        title="O que diz o projeto de lei"
        aria-current={page === "projeto" ? "page" : undefined}
        className="absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-center text-[12.5px] whitespace-nowrap text-muted underline decoration-muted underline-offset-[5px] hover:bg-panel hover:text-soft hover:decoration-ink 2xl:block"
      >
        <b className="font-semibold text-ink">PL 5870/2026</b> · Kim Kataguiri (Missão-SP)
      </a>

      <nav aria-label="Mais" className="ml-auto flex items-center gap-1.5">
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
        {/* Last, at the far right. Hidden on phones, where the row has no room; the footer has it there. */}
        <GitHubStars className="hidden sm:inline-flex" />
      </nav>
    </AutoHideHeader>
  );
}
