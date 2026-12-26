export type Region = "MB" | "MT" | "MN";
export type PrizeKey = "DB" | "G1" | "G2" | "G3" | "G4" | "G5" | "G6" | "G7" | "G8";

/** Cùng schema với `LotteryDraw` của engine (luan-tu-tru-next/lib/lottery): chuỗi chữ số đầy đủ, giữ số 0 đầu. */
export interface Draw {
  region: Region;
  station: string;
  /** YYYY-MM-DD, giờ Việt Nam. */
  date: string;
  prizes: Partial<Record<PrizeKey, string[]>>;
}

export const LAYOUT: Record<Region, Partial<Record<PrizeKey, { count: number; digits: number }>>> = {
  MB: { DB: { count: 1, digits: 5 }, G1: { count: 1, digits: 5 }, G2: { count: 2, digits: 5 }, G3: { count: 6, digits: 5 }, G4: { count: 4, digits: 4 }, G5: { count: 6, digits: 4 }, G6: { count: 3, digits: 3 }, G7: { count: 4, digits: 2 } },
  MT: { DB: { count: 1, digits: 6 }, G1: { count: 1, digits: 5 }, G2: { count: 1, digits: 5 }, G3: { count: 2, digits: 5 }, G4: { count: 7, digits: 5 }, G5: { count: 1, digits: 4 }, G6: { count: 3, digits: 4 }, G7: { count: 1, digits: 3 }, G8: { count: 1, digits: 2 } },
  MN: { DB: { count: 1, digits: 6 }, G1: { count: 1, digits: 5 }, G2: { count: 1, digits: 5 }, G3: { count: 2, digits: 5 }, G4: { count: 7, digits: 5 }, G5: { count: 1, digits: 4 }, G6: { count: 3, digits: 4 }, G7: { count: 1, digits: 3 }, G8: { count: 1, digits: 2 } },
};

export const PRIZE_KEYS = Object.keys(LAYOUT.MN) as PrizeKey[];

export class DataError extends Error {}
