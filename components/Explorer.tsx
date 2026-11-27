"use client";

import { STATE_NAME } from "@/lib/constants";
import { CityList } from "./CityList";
import { DetailPanel } from "./DetailPanel";
import { MapPanel } from "./map/MapPanel";
import { useScenario } from "./ScenarioContext";
import { randomItem, useTourMap } from "./tour/bridge";
import { useView } from "./ViewContext";

/** The map, and on its right either the city list or the panel of the open state/city. */
export function Explorer() {
  const { focus, selectState, selectCity, clearFocus } = useView();
  const { municipalities } = useScenario();

  // The guided tour opens a random state and a city of at least 20 thousand people, whose panel has the most to show.
  useTourMap({
    getFocus: () => ({ uf: focus.uf, cityId: focus.cityId }),
    selectState: (uf) => (uf ? selectState(uf) : clearFocus()),
    selectCity,
    pick: () => {
      const uf = randomItem(Object.keys(STATE_NAME));
      if (!uf) return null;
      const inState = municipalities.filter((m) => m.uf === uf);
      const city = randomItem(inState.filter((m) => (m.pop ?? 0) >= 20_000)) ?? randomItem(inState);
      return city ? { uf, ufName: STATE_NAME[uf], cityId: city.id, cityName: city.nome } : null;
    },
  });

  return (
    <>
      <MapPanel />
      {focus.uf ? <DetailPanel /> : <CityList />}
    </>
  );
}
