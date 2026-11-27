"use client";

import { useCallback, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { fillFor, MAP_MODES, NO_DATA_COLOR, type MapMode } from "@/lib/colors";
import { STATE_NAME } from "@/lib/constants";
import { batchFills, type MapHover } from "@/lib/mapDraw";
import { useScenario } from "../ScenarioContext";
import { cardClass, ToggleGroup } from "../ui";
import { useView } from "../ViewContext";
import { CitySearch } from "./CitySearch";
import { FocusSummary } from "./FocusSummary";
import { Legend } from "./Legend";
import { PassCount } from "./PassCount";
import { StateTooltip, Tooltip, type TipState } from "./Tooltip";
import { MapStage, useCanvasMap, useMapGeometry } from "./useCanvasMap";

/**
 * The map. At the Brazil level, hovering outlines a state and clicking opens it. With a state
 * open, the other states are dimmed and its municipalities react to hover and click.
 * Wheel and +/− zoom, drag pans, Esc goes back one level.
 */
export function MapPanel() {
  const { municipalities, byId, stats, applied } = useScenario();
  const { focus, selectState, selectCity, back, clearFocus } = useView();

  const { geo, failed } = useMapGeometry();
  const [mode, setMode] = useState<MapMode>("res");
  const [tip, setTip] = useState<TipState>(null);

  const fills = useMemo(() => {
    if (!geo) return [];
    return batchFills(geo, (id) => {
      const m = byId.get(id);
      return m ? fillFor(mode, m, applied) : NO_DATA_COLOR;
    });
  }, [geo, byId, mode, applied]);

  const onHover = useCallback((target: MapHover, x: number, y: number) => {
    if (target?.kind === "city") setTip({ kind: "city", id: target.id, x, y });
    else if (target?.kind === "state") setTip({ kind: "state", uf: target.uf, x, y });
    else setTip(null);
  }, []);

  const onSelect = (target: MapHover) => {
    if (target?.kind === "city" && focus.uf) selectCity(target.id, focus.uf);
    else if (target?.kind === "state") selectState(target.uf);
    else if (focus.uf) clearFocus(); // click on the sea: back to Brazil
  };

  const map = useCanvasMap({ geo, fills, focus, onHover, onSelect, onBack: back });
  const focusName = focus.uf ? STATE_NAME[focus.uf] : null;

  return (
    <section
      aria-label="Mapa"
      className={cn(
        cardClass,
        "-order-1 col-span-full flex min-h-[480px] flex-col p-3 sm:min-h-[640px] xl:order-none xl:col-span-1 xl:min-h-0",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <ToggleGroup label="Camada do mapa" options={MAP_MODES} value={mode} onChange={setMode} />
        <PassCount className="ml-auto" />
      </div>

      <MapStage
        map={map}
        geo={geo}
        failed={failed}
        focusUf={focus.uf}
        focusName={focusName}
        onBrazil={clearFocus}
        label={`Mapa ${focusName ? `de ${focusName}` : "do Brasil"} com os municípios coloridos pelo critério selecionado`}
        className="mt-2.5 min-h-[400px] flex-1 sm:min-h-[520px] xl:min-h-0"
      >
        <Legend mode={mode} stats={stats} criteria={applied} />
      </MapStage>

      <FocusSummary />
      <CitySearch municipalities={municipalities} onPick={(m) => selectCity(m.id, m.uf)} />

      {tip?.kind === "city" && <Tooltip tip={tip} city={byId.get(tip.id) ?? null} criteria={applied} />}
      {tip?.kind === "state" && <StateTooltip tip={tip} municipalities={municipalities} />}
    </section>
  );
}
