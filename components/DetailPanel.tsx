"use client";

import { cn } from "@/lib/cn";
import { CityPanel } from "./detail/CityPanel";
import { StatePanel } from "./detail/StatePanel";
import { cardClass } from "./ui";
import { useView } from "./ViewContext";

/** Right-hand panel while a state or a city is open on the map. */
export function DetailPanel() {
  const { focus } = useView();
  if (!focus.uf) return null;
  return (
    <aside className={cn(cardClass, "flex max-h-[806px] flex-col")} aria-label="Detalhes" aria-live="polite">
      {focus.cityId != null ? <CityPanel id={focus.cityId} uf={focus.uf} /> : <StatePanel uf={focus.uf} />}
    </aside>
  );
}
