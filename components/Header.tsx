import { cn } from "@/lib/cn";
import { BASE_PATH } from "@/lib/constants";
import { HeaderActions } from "./HeaderActions";
import { ShareButton } from "./ShareButton";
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

/** `shows`: link to the shows map, which only exists once the PNCP collection has run. */
export function Header({ shows = false }: { shows?: boolean }) {
  return (
    // On phones the actions wrap to a second row under the brand.
    <header className="flex flex-wrap items-center gap-x-3.5 gap-y-2 border-b border-line px-[18px] py-2.5">
      <Brand />
      <HeaderActions className="order-last w-full sm:order-none sm:w-auto" />

      <div className="mx-auto hidden text-center text-[12.5px] whitespace-nowrap text-muted 2xl:block">
        <b className="font-semibold text-ink">PL 5870/2026</b> · Kim Kataguiri (Missão-SP)
      </div>

      {/* Section links and "Copiar link" share one row, so they are evenly spaced. */}
      <div className="ml-auto flex items-center gap-1.5 2xl:ml-0">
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
          <a className={pillClass()} href={`${BASE_PATH}/metodologia`}>
            Metodologia
          </a>
          <a className={pillClass()} href={`${BASE_PATH}/dados`}>
            Dados
          </a>
        </nav>
        <ShareButton />
      </div>
    </header>
  );
}
