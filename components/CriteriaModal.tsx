"use client";

import { useCallback } from "react";
import { cn } from "@/lib/cn";
import { fmt, pct } from "@/lib/format";
import { CriteriaControls } from "./CriteriaControls";
import { Dialog } from "./Dialog";
import { ResetToPL } from "./HeaderActions";
import { useScenario } from "./ScenarioContext";

/** "Mudar critérios" dialog: the controls plus a live count of cities that pass. */
export function CriteriaModal() {
  const { editorOpen, setEditorOpen, stats } = useScenario();
  const close = useCallback(() => setEditorOpen(false), [setEditorOpen]);

  return (
    <Dialog
      open={editorOpen}
      onClose={close}
      titleId="h-modal"
      title="Mudar critérios"
      description="Arraste para testar outras metas ou desligue um critério. O mapa atualiza na hora."
      footer={
        <>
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
        </>
      }
    >
      <CriteriaControls />
    </Dialog>
  );
}
