import { DataError, type Region } from "./types.js";

const PREFIX: Record<Region, string> = { MB: "xsmb", MT: "xsmt", MN: "xsmn" };
export const SOURCE_NAME = "xoso.com.vn";
const USER_AGENT = "vietnam-lottery-data/0.1 (+personal research crawler; low rate; contact via repository)";

export function pageUrl(region: Region, date: string): string {
  const [year, month, day] = date.split("-");
  return `https://xoso.com.vn/${PREFIX[region]}-${day}-${month}-${year}.html`;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Tải HTML một ngày; thử lại có lùi thời gian với lỗi 429/5xx/mạng, báo lỗi rõ với 4xx khác. */
export async function fetchDayHtml(region: Region, date: string, options: { retries?: number; delayMs?: number } = {}): Promise<string> {
  const retries = options.retries ?? 3;
  const url = pageUrl(region, date);
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, { headers: { "user-agent": USER_AGENT, "accept-language": "vi,en;q=0.5" }, signal: AbortSignal.timeout(20_000) });
      if (response.ok) return await response.text();
      if (response.status === 429 || response.status >= 500) throw new Error(`HTTP ${response.status}`);
      throw new DataError(`HTTP ${response.status} cho ${url}`);
    } catch (error) {
      if (error instanceof DataError) throw error;
      lastError = error;
      await sleep((options.delayMs ?? 1500) * 2 ** attempt);
    }
  }
  throw new DataError(`Không tải được ${url}: ${(lastError as Error)?.message ?? lastError}`);
}

export { sleep };
