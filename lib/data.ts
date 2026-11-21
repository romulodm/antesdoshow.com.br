import "server-only";
import raw from "@/data/mun.json";
import rawWorld from "@/data/world.json";
import { PL_CRITERIA } from "./criteria";
import { decode, evaluateAll, type CompactData } from "./municipality";
import { computeStats } from "./stats";
import { decodeWorld, type WorldCompact } from "./world";

// Read once at build time; the page is statically exported.
export const munData = raw as CompactData;

/** Municipalities and stats under the bill's own criteria (used by the editorial text). */
export const plMunicipalities = evaluateAll(decode(munData), PL_CRITERIA);
export const plStats = computeStats(plMunicipalities);

/** Country indicators for the world comparison (data/world.json). */
export const worldCountries = decodeWorld(rawWorld as WorldCompact);
