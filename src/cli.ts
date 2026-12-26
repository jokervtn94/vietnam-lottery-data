import { crawl } from "./crawl.js";
import { reportRegion } from "./report.js";
import type { Region } from "./types.js";

const REGIONS: Region[] = ["MB", "MT", "MN"];
function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 ? process.argv[index + 1] : undefined;
}
function regionsFromArg(): Region[] {
  const value = (arg("region") ?? "all").toUpperCase();
  if (value === "ALL") return REGIONS;
  if (!REGIONS.includes(value as Region)) throw new Error(`--region phải là mb|mt|mn|all, nhận '${value}'`);
  return [value as Region];
}

async function main() {
  const command = process.argv[2];
  if (command === "crawl") {
    const summaries = await crawl({ regions: regionsFromArg(), from: arg("from"), to: arg("to"), delayMs: Number(arg("delay") ?? 1500), log: console.log });
    console.table(summaries.map((s) => ({ region: s.region, days: s.days, added: s.added, changed: s.changed, incomplete: s.incomplete.length, failed: s.failed.length })));
    // Lỗi parse/mạng làm job đỏ để không âm thầm thiếu dữ liệu; ngày chưa đủ kết quả (chưa quay xong) thì không phải lỗi.
    if (summaries.some((s) => s.failed.length)) process.exitCode = 1;
  } else if (command === "validate" || command === "report") {
    let bad = false;
    for (const region of regionsFromArg()) {
      const report = reportRegion(region);
      console.log(JSON.stringify({ ...report, invalid: report.invalid.slice(0, 10), duplicateWarnings: report.duplicateWarnings.slice(0, 10) }, null, 1));
      if (report.invalid.length) bad = true;
    }
    if (command === "validate" && bad) process.exitCode = 1;
  } else {
    console.error("Dùng: pnpm crawl [--region mb|mt|mn|all] [--from YYYY-MM-DD] [--to YYYY-MM-DD] [--delay ms] | pnpm validate | pnpm report");
    process.exitCode = 2;
  }
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
