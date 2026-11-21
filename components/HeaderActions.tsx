"use client";

import { useScenario } from "./ScenarioContext";

/** Underlined link that restores the bill's criteria. A real link: without JS it reloads the page with no query. */
export function ResetToPL() {
  const { isPL, reset } = useScenario();
  return (
    <a
      href="./"
      className={`reset-link${isPL ? " current" : ""}`}
      aria-disabled={isPL}
      onClick={(e) => {
        e.preventDefault();
        reset();
      }}
    >
      Voltar aos critérios do PL 5870/2026
    </a>
  );
}

export function HeaderActions() {
  const { setEditorOpen, isPL } = useScenario();
  return (
    <div className="hdr-actions">
      <button type="button" className={`btn-criteria${isPL ? "" : " changed"}`} onClick={() => setEditorOpen(true)}>
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="6" r="2" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="10" cy="12" r="2" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="18" cy="18" r="2" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        Mudar critérios
        {!isPL && <span className="dot" aria-label="cenário alterado" />}
      </button>
      <ResetToPL />
    </div>
  );
}
