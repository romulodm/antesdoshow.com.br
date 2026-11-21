"use client";

import { useEffect, useRef } from "react";
import { fmt, pct } from "@/lib/format";
import { CriteriaControls } from "./CriteriaControls";
import { ResetToPL } from "./HeaderActions";
import { useScenario } from "./ScenarioContext";

/** "Mudar critérios" dialog: the controls plus a live count of cities that pass. */
export function CriteriaModal() {
  const { editorOpen, setEditorOpen, stats } = useScenario();
  const boxRef = useRef<HTMLDivElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!editorOpen) return;
    returnTo.current = document.activeElement as HTMLElement | null;
    boxRef.current?.querySelector<HTMLElement>("button, input")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        setEditorOpen(false);
      }
      // Keep keyboard focus inside the dialog.
      if (e.key === "Tab" && boxRef.current) {
        const els = [...boxRef.current.querySelectorAll<HTMLElement>("button, input, a[href]")].filter((el) => !el.hasAttribute("disabled"));
        const first = els[0];
        const last = els[els.length - 1];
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
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      returnTo.current?.focus();
    };
  }, [editorOpen, setEditorOpen]);

  if (!editorOpen) return null;

  return (
    <div className="modal-dim" onPointerDown={(e) => e.target === e.currentTarget && setEditorOpen(false)}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="h-modal" ref={boxRef}>
        <div className="modal-head">
          <div>
            <h2 id="h-modal">Mudar critérios</h2>
            <p className="hint">Arraste para testar outras metas ou desligue um critério. O mapa atualiza na hora.</p>
          </div>
          <button type="button" className="dp-x" aria-label="Fechar" onClick={() => setEditorOpen(false)}>
            ✕
          </button>
        </div>
        <div className="modal-body">
          <CriteriaControls />
        </div>
        <div className="modal-foot">
          <div className="modal-count" aria-live="polite">
            <b className={`num ${stats.pass > 0 ? "g" : "r"}`}>{fmt(stats.pass)}</b>
            <span>
              cidades passariam
              <small className="num">{pct((stats.popPass / stats.popTotal) * 100)} da população</small>
            </span>
          </div>
          <ResetToPL />
          <button type="button" className="btn-primary" onClick={() => setEditorOpen(false)}>
            Ver no mapa
          </button>
        </div>
      </div>
    </div>
  );
}
