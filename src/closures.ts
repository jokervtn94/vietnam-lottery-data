import type { Region } from "./types.js";

/**
 * Ngày nghỉ quay đã xác nhận (trang nguồn không có bảng kết quả). Chỉ thêm ngày khi có bằng chứng,
 * vì ngày thiếu bảng mà KHÔNG nằm trong danh sách này vẫn bị coi là lỗi (có thể trang đổi cấu trúc).
 *
 * 2026-02-16..19: nghỉ Tết Bính Ngọ; lần chạy thật đầu tiên 26/12/2026 xác nhận trang miền Bắc không có bảng cho 4 ngày này,
 * và một bộ dữ liệu độc lập (aloha123890/vietnam-lottery) cũng không có miền Bắc ở đúng 4 ngày đó.
 */
export const NO_DRAW_DAYS: Record<Region, string[]> = {
  MB: ["2026-02-16", "2026-02-17", "2026-02-18", "2026-02-19"],
  MT: [],
  MN: [],
};

export function isKnownNoDrawDay(region: Region, date: string): boolean {
  return NO_DRAW_DAYS[region].includes(date);
}
