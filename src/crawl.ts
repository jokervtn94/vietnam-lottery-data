import { eachDate, addDays, todayVN } from "./dates.js";
import { fetchDayHtml, sleep } from "./fetch.js";
import { IncompleteDayError, parseMB, parseMultiStation } from "./parse.js";
import { loadRegion, saveDraws } from "./store.js";
import { isKnownNoDrawDay } from "./closures.js";
import type { Region } from "./types.js";

export interface CrawlOptions { regions: Region[]; from?: string; to?: string; delayMs: number; log?: (message: string) => void }
export interface CrawlSummary { region: Region; days: number; added: number; changed: number; incomplete: string[]; failed: Array<{ date: string; error: string }> }

/** Mặc định: lùi 3 ngày so với kỳ cuối đã có (tự vá kỳ cập nhật muộn); chưa có dữ liệu thì lấy 7 ngày gần nhất. */
export function defaultFrom(region: Region, to: string): string {
  const last = loadRegion(region).map((draw) => draw.date).sort().at(-1);
  return last ? addDays(last, -3) : addDays(to, -7);
}

export async function crawl(options: CrawlOptions): Promise<CrawlSummary[]> {
  const to = options.to ?? todayVN();
  const log = options.log ?? (() => {});
  const summaries: CrawlSummary[] = [];
  for (const region of options.regions) {
    const from = options.from ?? defaultFrom(region, to);
    const summary: CrawlSummary = { region, days: 0, added: 0, changed: 0, incomplete: [], failed: [] };
    for (const date of eachDate(from, to)) {
      summary.days += 1;
      if (isKnownNoDrawDay(region, date)) { log(`${region} ${date}: ngày nghỉ quay đã xác nhận, bỏ qua`); continue; }
      try {
        const html = await fetchDayHtml(region, date, { delayMs: options.delayMs });
        const draws = region === "MB" ? parseMB(html, date) : parseMultiStation(html, date, region);
        const result = saveDraws(region, draws);
        summary.added += result.added;
        summary.changed += result.changed;
        log(`${region} ${date}: ${draws.length} đài, +${result.added} mới, ${result.changed} đổi`);
      } catch (error) {
        if (error instanceof IncompleteDayError) { summary.incomplete.push(date); log(`${region} ${date}: chưa đủ kết quả, bỏ qua`); }
        else { summary.failed.push({ date, error: (error as Error).message }); log(`${region} ${date}: LỖI ${(error as Error).message}`); }
      }
      await sleep(options.delayMs);
    }
    summaries.push(summary);
  }
  return summaries;
}
