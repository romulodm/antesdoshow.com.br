"use client";

import { useMemo } from "react";
import { decode, type CompactData } from "@/lib/municipality";
import { computeStats } from "@/lib/stats";
import { MapPanel } from "./map/MapPanel";
import { CityList } from "./CityList";

/**
 * Client half of the dashboard. Receives the compact dataset once (so it is
 * serialized into the page a single time) and shares it with the map and the list.
 */
export function Explorer({ data }: { data: CompactData }) {
  const municipalities = useMemo(() => decode(data), [data]);
  const byId = useMemo(() => new Map(municipalities.map((m) => [m.id, m])), [municipalities]);
  const stats = useMemo(() => computeStats(municipalities), [municipalities]);

  return (
    <>
      <MapPanel municipalities={municipalities} byId={byId} stats={stats} />
      <CityList municipalities={municipalities} stats={stats} />
    </>
  );
}
