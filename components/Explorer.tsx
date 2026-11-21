"use client";

import { MapPanel } from "./map/MapPanel";
import { CityList } from "./CityList";

/** Client half of the dashboard: the map and the city list, both fed by the scenario context. */
export function Explorer() {
  return (
    <>
      <MapPanel />
      <CityList />
    </>
  );
}
