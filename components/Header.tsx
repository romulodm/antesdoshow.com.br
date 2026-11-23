import { cn } from "@/lib/cn";
import { BASE_PATH } from "@/lib/constants";
import { HeaderActions } from "./HeaderActions";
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

/** Links to the separate pages (methodology, data), filled so they stand out from the in-page anchors. */
const pageLink = pillClass(
  "md",
  "border-transparent bg-[#fafaf9] text-[#0b0b0c] hover:border-transparent hover:bg-white",
);

/** `shows`: link to the shows map, which only exists once the PNCP collection has run. */
export function Header({ shows = false }: { shows?: boolean }) {
  return (
    // On phones the actions wrap to a second row under the brand.
    <header className="relative flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b border-line px-[18px] py-2.5">
      <Brand />
      <HeaderActions className="order-last w-full sm:order-none sm:w-auto" />

      {/* Centered on the screen, not between the side groups, whose widths differ. */}
      <a
        href={`${BASE_PATH}/o-projeto`}
        title="O que diz o projeto de lei"
        className="absolute top-1/2 left-1/2 hidden -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-center text-[12.5px] whitespace-nowrap text-muted underline decoration-muted underline-offset-[5px] hover:bg-panel hover:text-soft hover:decoration-ink 2xl:block"
      >
        <b className="font-semibold text-ink">PL 5870/2026</b> · Kim Kataguiri (Missão-SP)
      </a>

      <div className="ml-auto flex items-center gap-1.5">
        <nav aria-label="Seções" className="hidden gap-1.5 xl:flex">
          {shows && (
            <a className={pillClass()} href="#shows">
              Shows
            </a>
          )}
          <a className={pillClass()} href="#mundo">
            Mundo
          </a>
          <a className={pillClass()} href="#manifesto">
            Manifesto
          </a>
          <a className={pageLink} href={`${BASE_PATH}/metodologia`}>
            Metodologia
          </a>
          <a className={pageLink} href={`${BASE_PATH}/dados`}>
            Dados
          </a>
        </nav>
      </div>
    </header>
  );
}
