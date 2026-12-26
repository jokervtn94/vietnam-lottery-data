/** Chuẩn hóa tên đài về một dạng duy nhất (khử dấu cách thừa, khác biệt viết tắt giữa các trang). */
const ALIASES: Record<string, string> = {
  "tphcm": "TP.HCM", "tp.hcm": "TP.HCM", "tp hcm": "TP.HCM", "tp. hcm": "TP.HCM", "hồ chí minh": "TP.HCM", "tp.ho chi minh": "TP.HCM",
  "vũng tàu": "Vũng Tàu", "bà rịa vũng tàu": "Vũng Tàu", "bà rịa - vũng tàu": "Vũng Tàu",
  "đắc lắc": "Đắk Lắk", "đắk lắk": "Đắk Lắk", "đắc nông": "Đắk Nông", "đắk nông": "Đắk Nông",
  "thừa thiên huế": "Huế", "tt huế": "Huế", "huế": "Huế",
};

export function normalizeStation(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  return ALIASES[cleaned.toLowerCase()] ?? cleaned;
}
