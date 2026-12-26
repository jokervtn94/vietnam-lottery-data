import { describe, expect, it } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { IncompleteDayError, parseMB, parseMultiStation, splitNumbers } from "../src/parse";
import { addDays, eachDate, todayVN } from "../src/dates";
import { normalizeStation } from "../src/stations";
import { duplicateWarnings, validateDraw } from "../src/validate";
import { LAYOUT, DataError, type Draw } from "../src/types";

// LƯU Ý: HTML dưới đây do test tự dựng theo cấu trúc trang đã quan sát (table.table-result, nhãn ĐB/1..8), KHÔNG phải bản chụp thật.
// Parser chỉ được coi là đã kiểm chứng sau lần chạy thật đầu tiên trên Actions (job sẽ đỏ nếu cấu trúc khác).
const digits = (n: number, seed: number) => String(seed * 7919 % 10 ** n).padStart(n, "0");
function prizeNumbers(region: "MB" | "MT" | "MN", key: string, salt: number) {
  const spec = (LAYOUT[region] as any)[key] as { count: number; digits: number };
  return Array.from({ length: spec.count }, (_, i) => digits(spec.digits, salt * 31 + i * 17 + key.charCodeAt(key.length - 1)));
}
const MB_ORDER = ["DB", "G1", "G2", "G3", "G4", "G5", "G6", "G7"];
const MN_ORDER = ["G8", "G7", "G6", "G5", "G4", "G3", "G2", "G1", "DB"];
const label = (key: string) => (key === "DB" ? "ĐB" : key.slice(1));

function mbHtml(glued: boolean, mutate?: (rows: string[][]) => string[][]) {
  let rows = MB_ORDER.map((key) => [label(key), ...[prizeNumbers("MB", key, 1)].map((list) => (glued ? list.join("") : list.map((n) => `<span>${n}</span>`).join("")))]);
  if (mutate) rows = mutate(rows);
  return `<html><body><table class="table-result">${rows.map(([k, v]) => `<tr><td>${k}</td><td>${v}</td></tr>`).join("")}</table></body></html>`;
}
function multiHtml(region: "MT" | "MN", stations: string[], cellFor?: (station: number, key: string, original: string) => string) {
  const head = `<tr><th></th>${stations.map((s) => `<th>${s}</th>`).join("")}</tr>`;
  const rows = MN_ORDER.map((key) => `<tr><th>${label(key)}</th>${stations.map((_, si) => {
    const original = prizeNumbers(region, key, si + 2).map((n) => `<div>${n}</div>`).join("");
    return `<td>${cellFor ? cellFor(si, key, original) : original}</td>`;
  }).join("")}</tr>`);
  return `<table class="table-result">${head}${rows.join("")}</table>`;
}

describe("parseMB", () => {
  it.each([false, true])("đọc đủ 27 số, giữ số 0 đầu (số dính liền=%s)", (glued) => {
    const [draw] = parseMB(mbHtml(glued), "2026-12-25");
    expect(draw.region).toBe("MB");
    expect(draw.prizes.G3).toHaveLength(6);
    expect(draw.prizes.G7).toHaveLength(4);
    expect(draw.prizes.G3).toEqual(prizeNumbers("MB", "G3", 1)); // đủ 6 số khác vị trí, không sao chép giải
    expect(Object.values(draw.prizes).flat()).toHaveLength(27);
  });
  it("báo lỗi khi thiếu một giải hoặc thiếu số", () => {
    expect(() => parseMB(mbHtml(false, (rows) => rows.filter((r) => r[0] !== "5")), "2026-12-25")).toThrow(DataError);
    expect(() => parseMB(mbHtml(false, (rows) => rows.map((r) => (r[0] === "3" ? [r[0], "<span>12345</span>"] : r))), "2026-12-25")).toThrow(DataError);
  });
  it("kết quả chưa quay xong ('...') là IncompleteDayError", () => {
    expect(() => parseMB(mbHtml(false, (rows) => rows.map((r) => (r[0] === "ĐB" ? [r[0], "..."] : r))), "2026-12-25")).toThrow(IncompleteDayError);
  });
});

describe("parseMultiStation", () => {
  it("đọc từng đài, chuẩn hóa tên, đủ 18 số mỗi đài", () => {
    const draws = parseMultiStation(multiHtml("MN", ["TPHCM", "Long An", "Bình Phước", "Hậu Giang"]), "2026-12-26", "MN");
    expect(draws.map((d) => d.station)).toEqual(["TP.HCM", "Long An", "Bình Phước", "Hậu Giang"]);
    for (const draw of draws) expect(Object.values(draw.prizes).flat()).toHaveLength(18);
    expect(draws[0].prizes.G4).toHaveLength(7);
  });
  it("một đài còn '...' làm cả ngày chưa đủ; không lưu nửa vời", () => {
    const html = multiHtml("MT", ["Huế", "Kon Tum"], (si, key, original) => (si === 1 && key === "DB" ? "..." : original));
    expect(() => parseMultiStation(html, "2026-12-26", "MT")).toThrow(IncompleteDayError);
  });
  it("sai số cột so với số đài, hoặc đài trùng tên: lỗi", () => {
    expect(() => parseMultiStation(multiHtml("MN", ["A", "A"]), "2026-12-26", "MN")).toThrow(DataError);
    const broken = multiHtml("MN", ["A", "B"]).replace(/<td>[^]*?<\/td>/, "");
    expect(() => parseMultiStation(broken, "2026-12-26", "MN")).toThrow(DataError);
  });
});

describe("splitNumbers / validate / tiện ích", () => {
  it("cắt chuỗi dính liền theo độ dài giải và từ chối độ dài sai", () => {
    expect(splitNumbers("0123456789", { count: 2, digits: 5 })).toEqual(["01234", "56789"]);
    expect(() => splitNumbers("012345678", { count: 2, digits: 5 })).toThrow(DataError);
  });
  it("validateDraw bắt thiếu giải, sai chữ số; duplicateWarnings bắt số trùng", () => {
    const [draw] = parseMB(mbHtml(false), "2026-12-25");
    expect(() => validateDraw(draw)).not.toThrow();
    expect(() => validateDraw({ ...draw, prizes: { ...draw.prizes, G7: ["1", "22", "33", "44"] } })).toThrow(DataError);
    const dup: Draw = { ...draw, prizes: { ...draw.prizes, G3: ["11111", "22222", "33333", "44444", "33333", "55555"] } };
    expect(duplicateWarnings(dup)).toHaveLength(1);
    expect(duplicateWarnings(draw)).toHaveLength(0);
  });
  it("ngày và tên đài", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect([...eachDate("2026-12-30", "2027-01-02")]).toHaveLength(4);
    expect(todayVN(new Date("2026-12-25T18:00:00Z"))).toBe("2026-12-26"); // 01:00 sáng giờ VN
    expect(normalizeStation("  TPHCM ")).toBe("TP.HCM");
    expect(normalizeStation("Đắc Lắc")).toBe("Đắk Lắk");
  });
});

describe("store", () => {
  it("lưu theo năm, ghi đè theo (đài, ngày), đếm mới/đổi", async () => {
    const dir = mkdtempSync(join(tmpdir(), "vld-"));
    const cwd = process.cwd();
    process.chdir(dir);
    try {
      const { saveDraws, loadRegion } = await import("../src/store");
      const [mb] = parseMB(mbHtml(false), "2026-12-25");
      expect(saveDraws("MB", [mb])).toEqual({ added: 1, changed: 0 });
      expect(saveDraws("MB", [mb])).toEqual({ added: 0, changed: 0 });
      expect(saveDraws("MB", [{ ...mb, prizes: { ...mb.prizes, G7: ["11", "22", "33", "44"] } }])).toEqual({ added: 0, changed: 1 });
      expect(saveDraws("MB", [{ ...mb, date: "2027-01-01" }])).toEqual({ added: 1, changed: 0 });
    } finally { process.chdir(cwd); }
  });
});

describe("ngày nghỉ quay", () => {
  it("chỉ ngày đã xác nhận mới được bỏ qua", async () => {
    const { isKnownNoDrawDay } = await import("../src/closures");
    expect(isKnownNoDrawDay("MB", "2026-02-17")).toBe(true);
    expect(isKnownNoDrawDay("MB", "2026-02-20")).toBe(false);
    expect(isKnownNoDrawDay("MN", "2026-02-17")).toBe(false);
  });
});
