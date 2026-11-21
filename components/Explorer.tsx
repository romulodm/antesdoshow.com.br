"use client";

import { CityList } from "./CityList";
import { DetailPanel } from "./DetailPanel";
import { MapPanel } from "./map/MapPanel";
import { useView } from "./ViewContext";

/** The map, and on its right either the city list or the panel of the open state/city. */
export function Explorer() {
  const { focus } = useView();
  return (
    <>
      <MapPanel />
      {focus.uf ? <DetailPanel /> : <CityList />}
    </>
  );
}
