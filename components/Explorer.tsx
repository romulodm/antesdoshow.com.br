"use client";

import { CityList } from "./CityList";
import { DetailPanel } from "./DetailPanel";
import { MapPanel } from "./map/MapPanel";
import { useView } from "./ViewContext";

/** Client half of the dashboard: the map, and on the right either the city list or the open state/city. */
export function Explorer() {
  const { focus } = useView();
  return (
    <>
      <MapPanel />
      {focus.uf ? <DetailPanel /> : <CityList />}
    </>
  );
}
