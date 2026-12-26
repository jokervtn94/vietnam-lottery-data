import * as cheerio from "cheerio";
import { normalizeStation } from "./stations.js";
import { DataError, LAYOUT, type Draw, type PrizeKey, type Region } from "./types.js";
import { validateDraw } from "./validate.js";

const LABELS: Record<string, PrizeKey> = { "ĐB": "DB", "DB": "DB", "1": "G1", "2": "G2", "3": "G3", "4": "G4", "5": "G5", "6": "G6", "7": "G7", "8": "G8", "G1": "G1", "G2": "G2", "G3": "G3", "G4": "G4", "G5": "G5", "G6": "G6", "G7": "G7", "G8": "G8", "G.1": "G1", "G.2": "G2", "G.3": "G3", "G.4": "G4", "G.5": "G5", "G.6": "G6", "G.7": "G7", "G.8": "G8" };

export class IncompleteDayError extends Error {}

function labelOf(text: string): PrizeKey | undefined {
  return LABELS[text.replace(/\s+/g, "").toUpperCase()] ?? LABELS[text.replace(/\s+/g, "")];
}

/**
 * Tách các số của một ô giải. Ưu tiên các phần tử con/khoảng trắng; nếu trang dán liền các số (không phân tách)
 * thì cắt theo độ dài chữ số của giải. Luôn kiểm tra đúng số lượng, không điền mặc định.
 */
export function splitNumbers(text: string, spec: { count: number; digits: number }): string[] {
  if (text.includes("...") || /\*/.test(text)) throw new IncompleteDayError("Kết quả chưa đầy đủ (còn '...')");
  const tokens = text.split(/\s+/).filter(Boolean);
  if (tokens.length === spec.count && tokens.every((token) => token.length === spec.digits)) return tokens;
  const joined = tokens.join("");
  if (joined.length === spec.count * spec.digits) return Array.from({ length: spec.count }, (_, index) => joined.slice(index * spec.digits, (index + 1) * spec.digits));
  throw new DataError(`Không tách được ${spec.count} số ${spec.digits} chữ số từ '${text}'`);
}

/** Văn bản của ô, mỗi phần tử con (span/div/br) là một số để không bị dính nhau. */
function cellText($: cheerio.CheerioAPI, cell: cheerio.Cheerio<any>): string {
  const clone = cell.clone();
  clone.find("br").replaceWith(" ");
  clone.children().each((_, child) => { $(child).append(" "); });
  return clone.text();
}

/** Trang miền Bắc: bảng `table.table-result`, mỗi hàng 2 ô (nhãn giải, các số). */
export function parseMB(html: string, date: string): Draw[] {
  const $ = cheerio.load(html);
  const table = $("table.table-result").first();
  if (!table.length) throw new DataError(`Không thấy bảng kết quả miền Bắc ngày ${date}`);
  const prizes: Draw["prizes"] = {};
  table.find("tr").each((_, row) => {
    const cells = $(row).children("th,td");
    if (cells.length !== 2) return;
    const key = labelOf(cells.eq(0).text());
    const spec = key ? LAYOUT.MB[key] : undefined;
    if (!key || !spec) return;
    prizes[key] = splitNumbers(cellText($, cells.eq(1)), spec);
  });
  const draw: Draw = { region: "MB", station: "Miền Bắc", date, prizes };
  validateDraw(draw);
  return [draw];
}

/** Trang miền Trung/Nam: hàng đầu là tên đài, các hàng sau là giải, mỗi đài một cột. */
export function parseMultiStation(html: string, date: string, region: Exclude<Region, "MB">): Draw[] {
  const $ = cheerio.load(html);
  const table = $("table.table-result").first();
  if (!table.length) throw new DataError(`Không thấy bảng kết quả ${region} ngày ${date}`);
  const rows = table.find("tr").toArray();
  const header = $(rows[0]).children("th,td").toArray().slice(1).map((cell) => normalizeStation($(cell).text()));
  if (!header.length || header.some((name) => !name)) throw new DataError(`Không đọc được tên đài ${region} ngày ${date}`);
  if (new Set(header).size !== header.length) throw new DataError(`Tên đài trùng trong cùng ngày ${date}: ${header.join(", ")}`);
  const byStation = new Map<string, Draw["prizes"]>(header.map((name) => [name, {}]));
  for (const row of rows.slice(1)) {
    const cells = $(row).children("th,td").toArray();
    if (cells.length < 2) continue;
    const key = labelOf($(cells[0]).text());
    const spec = key ? LAYOUT[region][key] : undefined;
    if (!key || !spec) continue;
    if (cells.length - 1 !== header.length) throw new DataError(`Hàng ${key} có ${cells.length - 1} cột nhưng có ${header.length} đài (${date})`);
    header.forEach((name, index) => { byStation.get(name)![key] = splitNumbers(cellText($, $(cells[index + 1])), spec); });
  }
  return header.map((station) => {
    const draw: Draw = { region, station, date, prizes: byStation.get(station)! };
    validateDraw(draw);
    return draw;
  });
}
