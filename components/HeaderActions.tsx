"use client";

import { cn } from "@/lib/cn";
import { useScenario } from "./ScenarioContext";

/**
 * Underlined link that restores the bill's criteria. It is a real link, so without
 * JavaScript it reloads the page without a query string (= the bill's scenario).
 */
export function ResetToPL({ className }: { className?: string }) {
  const { isPL, reset } = useScenario();
  return (
    <a
      href="./"
      aria-disabled={isPL}
      onClick={(e) => {
        e.preventDefault();
        reset();
      }}
      className={cn(
        "text-[12.5px] whitespace-nowrap underline underline-offset-[3px]",
        isPL ? "cursor-default text-muted decoration-muted" : "text-ink decoration-muted hover:decoration-ink",
        className,
      )}
    >
      Voltar aos critérios do PL 5870/2026
    </a>
  );
}

function SlidersIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="6" r="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="10" cy="12" r="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <circle cx="18" cy="18" r="2" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/** "Mudar critérios" (opens the dialog) and, once the scenario changed, the link back to the bill's criteria. */
export function HeaderActions({ className }: { className?: string }) {
  const { setEditorOpen, isPL } = useScenario();
  return (
    <div className={cn("flex items-center gap-3.5", className)}>
      <button
        type="button"
        onClick={() => setEditorOpen(true)}
        className={cn(
          "inline-flex items-center gap-2 rounded-full border bg-raised px-3.5 py-[7px] text-[13px] font-semibold whitespace-nowrap hover:bg-track",
          isPL ? "border-line hover:border-[#4a4a52]" : "border-custom text-custom",
        )}
      >
        <SlidersIcon />
        Mudar critérios
        {!isPL && <span className="size-[7px] rounded-full bg-custom" aria-label="cenário alterado" />}
      </button>
      {!isPL && <ResetToPL className="hidden md:inline" />}
    </div>
  );
}
