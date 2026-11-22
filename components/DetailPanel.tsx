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
    // Below the map on phones (no height cap, the page scrolls); beside it on wide screens.
    <aside
      id="detalhes"
      className={cn(cardClass, "flex scroll-mt-3 flex-col xl:max-h-[806px]")}
      aria-label="Detalhes"
      aria-live="polite"
    >
      {focus.cityId != null ? <CityPanel id={focus.cityId} uf={focus.uf} /> : <StatePanel uf={focus.uf} />}
    </aside>
  );
}
