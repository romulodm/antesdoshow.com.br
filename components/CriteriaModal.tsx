"use client";

import { useCallback } from "react";
import { cn } from "@/lib/cn";
import { enabledCount } from "@/lib/criteria";
import { fmt, pct } from "@/lib/format";
import { CriteriaControls } from "./CriteriaControls";
import { Dialog } from "./Dialog";
import { ResetToPL } from "./HeaderActions";
import { useScenario } from "./ScenarioContext";

/** "Testar outras metas" dialog: the controls plus a live count of cities that meet all of them. */
export function CriteriaModal() {
  const { editorOpen, setEditorOpen, stats, criteria } = useScenario();
  const active = enabledCount(criteria);
  const close = useCallback(() => setEditorOpen(false), [setEditorOpen]);

  return (
    <Dialog
      open={editorOpen}
      onClose={close}
      titleId="h-modal"
      title="Testar outras metas"
      description="Mude as metas, ou desligue alguma, e veja quantas cidades cumpririam todas ao mesmo tempo. O número ao lado de cada meta conta só ela. O mapa atualiza na hora."
      footer={
        <>
          <div className="mr-auto flex items-center gap-2.5" aria-live="polite">
            <b className={cn("text-[28px] font-bold tabular-nums", stats.pass > 0 ? "text-yes" : "text-no")}>
              {fmt(stats.pass)}
            </b>
            <span className="text-[13px] leading-tight">
              {stats.pass === 1 ? "cidade cumpre" : "cidades cumprem"} {active === 1 ? "a meta" : `as ${active} metas`}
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
