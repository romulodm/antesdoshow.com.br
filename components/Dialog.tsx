"use client";

import { cn } from "@/lib/cn";

import { useEffect, useRef, type ReactNode } from "react";
import { Hint, IconButton } from "./ui";

const FOCUSABLE = "button, input, a[href]";

/**
 * While the dialog is open: focus its first control, keep Tab inside it, close on Escape,
 * lock page scrolling, and give focus back to whatever opened it.
 * `close` must be stable (useCallback), or the dialog re-focuses on every render.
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

/** Modal dialog: dimmed backdrop, title, optional description, scrollable body and footer. */
export function Dialog({
  open,
  onClose,
  titleId,
  title,
  description,
  footer,
  size = "md",
  children,
}: {
  open: boolean;
  /** md: forms and short content; lg: charts. */
  size?: "md" | "lg";
  /** Must be stable (useCallback). */
  onClose: () => void;
  titleId: string;
  title: ReactNode;
  description?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const boxRef = useDialogBehavior(open, onClose);
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 grid animate-fade-in place-items-center bg-black/60 p-4"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cn(
          "flex flex-col rounded-2xl border border-[#303036] bg-panel shadow-[0_24px_60px_rgb(0_0_0/0.55)]",
          size === "lg"
            ? "max-h-[calc(100vh-32px)] w-[min(1080px,100%)]"
            : "max-h-[min(760px,calc(100vh-32px))] w-[min(600px,100%)]",
        )}
      >
        <div className="flex items-start justify-between gap-3 px-[18px] pt-[18px] pb-2">
          <div>
            <h2 id={titleId} className="mb-1 font-display text-2xl font-medium">
              {title}
            </h2>
            {description && <Hint className="mb-0">{description}</Hint>}
          </div>
          <IconButton aria-label="Fechar" onClick={onClose}>
            ✕
          </IconButton>
        </div>

        <div className="overflow-auto px-[18px] pt-2 pb-3">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center gap-3.5 border-t border-line px-[18px] py-3.5">{footer}</div>
        )}
      </div>
    </div>
  );
}
