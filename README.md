# vietnam-lottery-data

Crawler tự thu thập kết quả xổ số **3 miền, theo từng đài** (nguồn: `xoso.com.vn`), lưu JSON đã kiểm tra cấu trúc để engine thống kê trong `luan-tu-tru-next` (`/xo-so`) dùng trực tiếp, không phải lấy từ nhiều nguồn khác nhau.

> ## ⚠️ Cảnh báo và miễn trừ trách nhiệm (đọc trước khi dùng)
>
> - **Không phải nguồn chính thức.** Dữ liệu do chương trình tự thu thập từ trang công khai `xoso.com.vn`, có thể thiếu, chậm hoặc sai (đã gặp 3 chữ số lệch giữa hai lần thu thập độc lập). Kết quả có giá trị pháp lý là kết quả do các công ty xổ số kiến thiết công bố. Dự án cung cấp "NGUYÊN TRẠNG" (as is), không bảo đảm chính xác hay đầy đủ.
> - **Không phải dịch vụ xổ số, không nhận cược.** Dự án chỉ lưu trữ kết quả quá khứ phục vụ thống kê/nghiên cứu. Không có chức năng mua bán vé, ghi số, nhận cược hay dự đoán.
> - **Cá cược trái phép là vi phạm pháp luật Việt Nam.** Đánh bạc, tổ chức đánh bạc, ghi lô đề trái phép có thể bị xử phạt hành chính hoặc truy cứu trách nhiệm hình sự (Bộ luật Hình sự 2015, các Điều 321 và 322). Chỉ mua xổ số của công ty xổ số kiến thiết được cấp phép, qua đại lý hợp pháp. Người dưới 18 tuổi không được tham gia mua xổ số theo quy định hiện hành.
> - **Thống kê không dự đoán được kết quả.** Các kỳ quay độc lập; tần suất, độ gan hay bất kỳ mô hình nào trên dữ liệu quá khứ đều không làm thay đổi xác suất kỳ sau. Đừng dùng dữ liệu này làm căn cứ để chơi hoặc cá cược; chơi có trách nhiệm.
> - **Quyền đối với dữ liệu.** Kết quả xổ số là thông tin do các công ty xổ số kiến thiết công bố; việc trình bày/biên tập trên trang nguồn có thể thuộc quyền của chủ trang đó. Dự án chỉ lưu các con số kết quả (không sao chép bài viết, hình ảnh, bình luận), thu thập tần suất thấp (1 yêu cầu/1,5 giây, mỗi ngày một lần). **Chủ sở hữu nguồn dữ liệu nếu có yêu cầu gỡ bỏ hoặc ngừng thu thập, vui lòng mở Issue; yêu cầu sẽ được xử lý.** Người dùng tự kiểm tra điều khoản của trang nguồn trước khi dùng lại dữ liệu cho mục đích thương mại.
> - **Không thu thập dữ liệu cá nhân** của bất kỳ ai; repo chỉ chứa các con số kết quả công bố công khai.
> - **Giấy phép mã nguồn:** hiện chưa gắn giấy phép (mặc định bảo lưu mọi quyền). Nội dung này không phải tư vấn pháp lý; người dùng tự chịu trách nhiệm tuân thủ pháp luật nơi mình sinh sống.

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
Engine `luan-tu-tru-next` tự tải `https://raw.githubusercontent.com/jokervtn94/vietnam-lottery-data/main/data/{mb,mt,mn}/{năm}.json` khi chạy (không cần token, cache 30 phút, lỗi thì dùng bản đóng gói). Nhập tay: `pnpm lottery:import <đường dẫn>/data/mn/2026.json`.

## Trạng thái kiểm chứng — đọc trước khi tin dữ liệu
- Bộ phân tích HTML được viết theo cấu trúc trang quan sát được (`table.table-result`, nhãn `ĐB`, `1`…`8`; miền Trung/Nam mỗi đài một cột) và kiểm thử bằng HTML **dựng lại**, không phải bản chụp thật của trang.
- Lần chạy thật đầu tiên (backfill nhỏ) là phép kiểm chứng: nếu cấu trúc khác, parser sẽ báo lỗi và không ghi gì, chứ không ghi sai.
- Nên tự đối chiếu vài kỳ với kết quả công bố chính thức trước khi dùng cho phân tích.
- Mình chưa xác minh điều khoản sử dụng/robots của `xoso.com.vn`; crawler chỉ gửi 1 yêu cầu mỗi 1,5 giây, mỗi ngày một lần, với User-Agent nhận diện và liên hệ qua Issues của repo. Ai fork/chạy lại cần tự kiểm tra điều khoản của trang nguồn.
- Repo công khai: engine đọc dữ liệu qua `raw.githubusercontent.com` không cần token.
