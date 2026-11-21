import "server-only";
import raw from "@/data/mun.json";
import { PL_CRITERIA } from "./criteria";
import { decode, evaluateAll, type CompactData } from "./municipality";
import { computeStats } from "./stats";

// Read once at build time; the page is statically exported.
export const munData = raw as CompactData;

/** Municipalities and stats under the bill's own criteria (used by the editorial text). */
export const plMunicipalities = evaluateAll(decode(munData), PL_CRITERIA);
export const plStats = computeStats(plMunicipalities);
