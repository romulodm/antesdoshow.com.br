"use client";

import { useView } from "./ViewContext";

export function ViewToggle() {
  const { view, setView } = useView();
  return (
    <div className="seg" role="group" aria-label="Recorte">
      <button type="button" aria-pressed={view === "mun"} onClick={() => setView("mun")}>
        Municípios
      </button>
      <button type="button" aria-pressed={view === "uf"} onClick={() => setView("uf")}>
        Estados
      </button>
    </div>
  );
}
