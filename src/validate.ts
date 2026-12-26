import { DataError, LAYOUT, type Draw, type PrizeKey } from "./types.js";

/** Kỳ quay hợp lệ phải đủ MỌI giải theo cơ cấu của miền, đúng số lượng và số chữ số. Không bao giờ điền 0 cho giải thiếu. */
export function validateDraw(draw: Draw): void {
  const where = `${draw.region} ${draw.station} ${draw.date}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draw.date) || Number.isNaN(Date.parse(draw.date))) throw new DataError(`Ngày không hợp lệ: ${where}`);
  if (!draw.station.trim()) throw new DataError(`Thiếu tên đài: ${where}`);
  const layout = LAYOUT[draw.region];
  for (const key of Object.keys(layout) as PrizeKey[]) {
    const spec = layout[key]!;
    const values = draw.prizes[key];
    if (!values) throw new DataError(`Thiếu giải ${key}: ${where}`);
    if (values.length !== spec.count) throw new DataError(`Giải ${key} cần ${spec.count} số, có ${values.length}: ${where}`);
    for (const value of values) if (!new RegExp(`^\\d{${spec.digits}}$`).test(value)) throw new DataError(`Giải ${key} cần ${spec.digits} chữ số, gặp '${value}': ${where}`);
  }
  for (const key of Object.keys(draw.prizes)) if (!(key in layout)) throw new DataError(`Giải ${key} không tồn tại ở ${draw.region}: ${where}`);
  // Phát hiện lỗi parser kiểu "giải thứ n sao chép giải thứ m": hai số 4+ chữ số giống nhau trong cùng một nhóm giải là bất thường
  // (có thể xảy ra thật nhưng rất hiếm) nên chỉ cảnh báo qua duplicateWarnings, không chặn.
}

/** Trong một kỳ thật, trùng số ≥4 chữ số trong cùng nhóm giải xác suất cực nhỏ; nếu lặp ở nhiều kỳ là dấu hiệu parser lỗi. */
export function duplicateWarnings(draw: Draw): string[] {
  const warnings: string[] = [];
  for (const [key, values] of Object.entries(draw.prizes)) {
    const list = values ?? [];
    if (list[0] && list[0].length >= 4 && new Set(list).size !== list.length) warnings.push(`${draw.region} ${draw.station} ${draw.date}: ${key} có số trùng ${list.join(",")}`);
  }
  return warnings;
}
