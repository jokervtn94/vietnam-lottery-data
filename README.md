# vietnam-lottery-data

Crawler tự thu thập kết quả xổ số **3 miền, theo từng đài** (nguồn: `xoso.com.vn`), lưu JSON đã kiểm tra cấu trúc để engine thống kê trong `luan-tu-tru-next` (`/xo-so`) dùng trực tiếp, không phải lấy từ nhiều nguồn khác nhau.

Chỉ thu thập dữ liệu. Không có mô hình dự đoán: các kỳ quay độc lập, thống kê quá khứ không đổi xác suất kỳ sau.

## Dữ liệu
`data/{mb,mt,mn}/YYYY.json` — mảng kỳ quay cùng schema `LotteryDraw` của engine:

```json
{ "region": "MN", "station": "TP.HCM", "date": "2026-12-26",
  "prizes": { "G8": ["58"], "G7": ["398"], "G6": ["6218","8268","4720"], "G5": ["5587"], "G4": ["…7 số…"], "G3": ["…2 số…"], "G2": ["…"], "G1": ["…"], "DB": ["505840"] } }
```
Mọi giải là chuỗi chữ số đầy đủ (giữ số 0 đầu). Một kỳ chỉ được lưu khi **đủ mọi giải** đúng số lượng và độ dài; giải thiếu không bao giờ bị điền 0. Tên đài được chuẩn hóa (`TPHCM` → `TP.HCM`).

## Dùng
```bash
pnpm install
pnpm crawl                                   # tất cả miền, tự lấy từ (kỳ cuối - 3 ngày) đến hôm nay giờ VN
pnpm crawl --region mn --from 2025-08-01 --to 2025-08-31 --delay 2000   # backfill
pnpm validate                                # kiểm tra toàn bộ dữ liệu (CI dùng)
pnpm report                                  # số kỳ, ngày thiếu, số đài mỗi ngày, cảnh báo trùng số
```
Ngày chưa quay xong (còn `...`) bị bỏ qua và sẽ được vá ở lần chạy sau. Lỗi mạng/cấu trúc trang làm lệnh thoát mã 1 để job đỏ thay vì âm thầm thiếu dữ liệu.

## Tự động
`.github/workflows/crawl.yml`: 19:30 mỗi ngày (giờ VN) quét cả 3 miền, tự vá ngày bị lỡ (lùi 3 ngày); chạy tay được với `region/from/to` để backfill. Có commit dữ liệu mới thì bot tự đẩy lên `main`.

## Dùng trong engine
Trong `luan-tu-tru-next`: `pnpm lottery:import <đường dẫn>/data/mn/2026.json` (nhận đúng schema này). Có thể gộp nhiều file.

## Trạng thái kiểm chứng — đọc trước khi tin dữ liệu
- Bộ phân tích HTML được viết theo cấu trúc trang quan sát được (`table.table-result`, nhãn `ĐB`, `1`…`8`; miền Trung/Nam mỗi đài một cột) và kiểm thử bằng HTML **dựng lại**, không phải bản chụp thật của trang.
- Lần chạy thật đầu tiên (backfill nhỏ) là phép kiểm chứng: nếu cấu trúc khác, parser sẽ báo lỗi và không ghi gì, chứ không ghi sai.
- Nên tự đối chiếu vài kỳ với kết quả công bố chính thức trước khi dùng cho phân tích.
- Hãy kiểm tra điều khoản sử dụng/robots của `xoso.com.vn` trước khi crawl thường xuyên; crawler gửi 1 request mỗi 1,5 giây và dùng User-Agent nhận diện.
