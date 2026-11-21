"use client";

import { cn } from "@/lib/cn";
import { useCallback, useEffect, useRef } from "react";
import { fmt, pct } from "@/lib/format";
import { CriteriaControls } from "./CriteriaControls";
import { ResetToPL } from "./HeaderActions";
import { useScenario } from "./ScenarioContext";
import { Hint, IconButton } from "./ui";

const FOCUSABLE = "button, input, a[href]";

/**
 * While the dialog is open: focus its first control, keep Tab inside it, close on Escape,
 * lock page scrolling, and give focus back to whatever opened it.
 */
function useDialogBehavior(open: boolean, close: () => void) {
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    boxRef.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Capture phase + stop: the map also listens for Escape (to zoom out).
        e.stopImmediatePropagation();
        close();
      }
      if (e.key === "Tab" && boxRef.current) {
        const items = [...boxRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
          (el) => !el.hasAttribute("disabled"),
        );
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };

    window.addEventListener("keydown", onKey, true);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [open, close]);

  return boxRef;
}

/** "Mudar critérios" dialog: the controls plus a live count of cities that pass. */
export function CriteriaModal() {
  const { editorOpen, setEditorOpen, stats } = useScenario();
  const close = useCallback(() => setEditorOpen(false), [setEditorOpen]);
  const boxRef = useDialogBehavior(editorOpen, close);

  if (!editorOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-black/60 p-4"
      onPointerDown={(e) => e.target === e.currentTarget && close()}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="h-modal"
        className="flex max-h-[min(760px,calc(100vh-32px))] w-[min(600px,100%)] flex-col rounded-2xl border border-[#303036] bg-panel shadow-[0_24px_60px_rgb(0_0_0/0.55)]"
      >
        <div className="flex items-start justify-between gap-3 px-[18px] pt-[18px] pb-2">
          <div>
            <h2 id="h-modal" className="mb-1 font-display text-2xl font-medium">
              Mudar critérios
            </h2>
            <Hint className="mb-0">
              Arraste para testar outras metas ou desligue um critério. O mapa atualiza na hora.
            </Hint>
          </div>
          <IconButton aria-label="Fechar" onClick={close}>
            ✕
          </IconButton>
        </div>

        <div className="overflow-auto px-[18px] pt-2 pb-3">
          <CriteriaControls />
        </div>

        <div className="flex flex-wrap items-center gap-3.5 border-t border-line px-[18px] py-3.5">
          <div className="mr-auto flex items-center gap-2.5" aria-live="polite">
            <b className={cn("text-[28px] font-bold tabular-nums", stats.pass > 0 ? "text-yes" : "text-no")}>
              {fmt(stats.pass)}
            </b>
            <span className="text-[13px] leading-tight">
              cidades passariam
              <small className="block text-[11.5px] text-muted tabular-nums">
                {pct((stats.popPass / stats.popTotal) * 100)} da população
              </small>
            </span>
          </div>
          <ResetToPL />
          <button
            type="button"
            onClick={close}
            className="rounded-full bg-ink px-4 py-[9px] text-[13px] font-semibold text-page hover:bg-white"
          >
            Ver no mapa
          </button>
        </div>
      </div>
    </div>
  );
}
