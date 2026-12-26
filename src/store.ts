import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { validateDraw } from "./validate.js";
import type { Draw, Region } from "./types.js";

export const DATA_DIR = join(process.cwd(), "data");
const folder = (region: Region) => join(DATA_DIR, region.toLowerCase());

export function loadRegion(region: Region): Draw[] {
  const dir = folder(region);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((name) => /^\d{4}\.json$/.test(name)).sort().flatMap((name) => JSON.parse(readFileSync(join(dir, name), "utf8")) as Draw[]);
}

const order = (a: Draw, b: Draw) => a.date.localeCompare(b.date) || a.station.localeCompare(b.station);

/** Gộp theo (đài, ngày), bản mới ghi đè; ghi lại các file theo năm. Trả về số kỳ mới/đổi. */
export function saveDraws(region: Region, incoming: Draw[]): { added: number; changed: number } {
  const map = new Map<string, Draw>(loadRegion(region).map((draw) => [`${draw.station}|${draw.date}`, draw]));
  let added = 0;
  let changed = 0;
  for (const draw of incoming) {
    validateDraw(draw);
    const key = `${draw.station}|${draw.date}`;
    const previous = map.get(key);
    if (!previous) added += 1;
    else if (JSON.stringify(previous.prizes) !== JSON.stringify(draw.prizes)) changed += 1;
    map.set(key, draw);
  }
  const byYear = new Map<string, Draw[]>();
  for (const draw of [...map.values()].sort(order)) byYear.set(draw.date.slice(0, 4), [...(byYear.get(draw.date.slice(0, 4)) ?? []), draw]);
  mkdirSync(folder(region), { recursive: true });
  for (const [year, list] of byYear) writeFileSync(join(folder(region), `${year}.json`), JSON.stringify(list, null, 1) + "\n");
  return { added, changed };
}
