"use client";

import { ToggleGroup } from "./ui";
import { useView, type View } from "./ViewContext";

const OPTIONS: { id: View; label: string }[] = [
  { id: "mun", label: "Municípios" },
  { id: "uf", label: "Estados" },
];

/** Switches the side list between municipalities and states. */
export function ViewToggle() {
  const { view, setView } = useView();
  return <ToggleGroup label="Recorte" variant="boxed" options={OPTIONS} value={view} onChange={setView} />;
}
