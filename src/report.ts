import { addDays } from "./dates.js";
import { loadRegion } from "./store.js";
import type { Region } from "./types.js";
import { duplicateWarnings, validateDraw } from "./validate.js";

export interface RegionReport {
  region: Region; draws: number; first?: string; last?: string; stations: number;
  missingDates: string[]; stationsPerDay: Record<string, number>; invalid: string[]; duplicateWarnings: string[];
}

export function reportRegion(region: Region): RegionReport {
  const draws = loadRegion(region);
  const dates = [...new Set(draws.map((draw) => draw.date))].sort();
  const invalid: string[] = [];
  const duplicates: string[] = [];
  for (const draw of draws) {
    try { validateDraw(draw); } catch (error) { invalid.push((error as Error).message); }
    duplicates.push(...duplicateWarnings(draw));
  }
  const missing: string[] = [];
  if (dates.length) for (let date = dates[0]; date <= dates.at(-1)!; date = addDays(date, 1)) if (!dates.includes(date)) missing.push(date);
  const perDay = new Map<string, number>();
  for (const draw of draws) perDay.set(draw.date, (perDay.get(draw.date) ?? 0) + 1);
  const distribution: Record<string, number> = {};
  for (const count of perDay.values()) distribution[count] = (distribution[count] ?? 0) + 1;
  return { region, draws: draws.length, first: dates[0], last: dates.at(-1), stations: new Set(draws.map((draw) => draw.station)).size, missingDates: missing, stationsPerDay: distribution, invalid, duplicateWarnings: duplicates };
}
