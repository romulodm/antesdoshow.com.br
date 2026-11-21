import "server-only";
import raw from "@/data/mun.json";
import { decode, type CompactData } from "./municipality";
import { computeStats } from "./stats";

// Read once at build time; the page is statically exported.
export const munData = raw as CompactData;
export const municipalities = decode(munData);
export const stats = computeStats(municipalities);
