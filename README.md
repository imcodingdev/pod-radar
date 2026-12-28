# Kho dữ liệu thị trường POD

Một app chạy trên máy của bạn, dành cho người bán POD (Etsy, Amazon, website riêng). Nó gom về một chỗ những thứ bạn cần để trả lời câu "nên bán gì tiếp": shop đối thủ vừa lên sản phẩm gì, cụm từ nào đang được tìm, sản phẩm nào đang leo hạng, và các quyết định trước của bạn ra kết quả thế nào.

Dữ liệu nằm trên máy bạn. App không gửi gì đi đâu; nó chỉ gọi ra Etsy khi bạn bấm Thu ngay.

## Cài đặt

Cần Windows 10 trở lên và Node.js 24 LTS (tải ở nodejs.org).

1. Đặt thư mục này ở đường dẫn ngắn, không dấu, ví dụ `C:\kho-pod`. Đừng đặt trong OneDrive hay thư mục đang đồng bộ.
2. Bấm đúp `cai-dat.cmd`. Lệnh cài thư viện, tạo bảng, tự kiểm bằng bộ file mẫu, rồi dựng bản chạy. Chờ dòng `Kho đã cài xong và qua tự kiểm.`
3. Bấm đúp `mo-kho.cmd`. Trình duyệt mở `http://localhost:3210`. Đóng cửa sổ đen là tắt kho.

Máy Mac hoặc Linux: `node scripts/cai-dat.mjs`, rồi `node scripts/mo-kho.mjs`.

Chạy lại `cai-dat.cmd` bao nhiêu lần cũng được: lệnh không xoá dữ liệu và không ghi đè file `.env`.

## Ba đường nạp dữ liệu

| Bạn theo dõi shop ở đâu | Cách nạp |
|---|---|
| Website riêng | Mở shop ở trang Tiệm theo dõi, dán danh sách sản phẩm chép từ Excel hoặc Google Sheets, xem trước, bấm Lưu |
| Amazon | Tải file CSV lên ở trang Nạp dữ liệu (cột như các file trong `mau/market-en/tiem/`) |
| Etsy | Nhờ trợ lý AI lấy số từ PodMax rồi dán vào kho: xem `NGUON-PODMAX.md`. Hoặc dán tay, tải CSV như hai dòng trên. Có khoá Etsy thì thêm đường tự động ở trang Kế hoạch thu |

Lượt tìm hằng tháng: tải file CSV xuất từ công cụ từ khoá, hoặc nhập tay ở trang Lượt tìm.

App không tự đọc website của người khác và không có đường tự động cho Amazon.

### Khoá Etsy

Đường tự động cho Etsy là tuỳ chọn; không có khoá thì kho vẫn dùng đủ bằng dán và CSV.

Etsy đã ngừng cho tạo ứng dụng cá nhân mới. Hiện có hai trường hợp:

- Bạn đã có ứng dụng Etsy từ trước: dùng keystring và shared secret của ứng dụng đó.
- Bạn có shop Etsy và chưa có ứng dụng nào: xin Seller API Access ở etsy.com/developers. Loại khoá này Etsy cấp để làm việc với shop của chính bạn; tính tới 28/12/2026 chưa xác nhận được nó có đọc được sản phẩm công khai của shop khác hay không. Điền khoá rồi thu thử một shop nhỏ: nếu kho báo bị chặn thì dùng đường dán và CSV.

Mở file `.env` bằng Notepad, điền:

```
ETSY_API_KEY=keystring:shared_secret
```

Lưu, tắt kho rồi mở lại. Khoá chỉ nằm trong file `.env` trên máy bạn. Kho giới hạn 200 lượt gọi mỗi ngày và tự nghỉ tới hết ngày nếu Etsy chặn.

## Kho kiểm dữ liệu thế nào

- Giá lưu bằng cent USD. Dòng có giá ngoài khoảng 1–500 USD, sai shop, hoặc tiền tệ khác USD bị loại kèm lý do, xem ở trang Kiểm dữ liệu.
- Một lô tụt quá nửa số dòng hoặc có số nhảy bất thường thì bị giữ lại chờ bạn bấm Chấp nhận hoặc Từ chối.
- Số thiếu hiện là "—", không thành 0. Lượt tìm từ hai nguồn đặt cạnh nhau, không cộng.
- Mỗi file thô chỉ nạp một lần. File thô nằm trong `thi-truong-tho/`.

## Sao lưu và chuyển máy

Chép file `dev.db` và thư mục `thi-truong-tho/` là đủ. Sang máy mới: đặt hai thứ đó vào thư mục app rồi chạy `cai-dat.cmd`.

Nhận bản app mới: chép đè thư mục app (giữ `dev.db`, `.env`, `thi-truong-tho/`), rồi chạy lại `cai-dat.cmd`.

## Lệnh cho người quen terminal

| Lệnh | Việc |
|---|---|
| `npm run tu-kiem` | Tự kiểm trên một kho tạm, không đụng dữ liệu của bạn |
| `npm run nap-thi-truong` | Nạp mọi file mới trong `thi-truong-tho/` (cờ `--den`, `--nap-lai`, `--file`) |
| `npm run thu-thi-truong` | Chạy bộ thu Etsy |
| `npm run gan-co` | Gắn cờ thương hiệu cho cụm từ theo `thi-truong-tho/thuong-hieu.txt` |
| `npm run xem-bang` | Mở Prisma Studio để xem thẳng các bảng |
| `npm run dev` | Chạy bản phát triển khi bạn muốn sửa code |

App dựng bằng Next.js, Prisma và SQLite. Tên bảng, cột và ngưỡng theo đúng lộ trình "Kho dữ liệu thị trường" của ImCoding, nên bạn có thể học lộ trình đó để hiểu và sửa từng phần.

## Lỗi hay gặp

| Thấy gì | Làm gì |
|---|---|
| `Chua co Node.js` | Cài Node.js 24 LTS, mở lại `cai-dat.cmd` |
| npm báo chặn install-scripts | Đối chiếu tên và phiên bản với `allowScripts` trong `package.json`, duyệt đúng các gói đó bằng `npm install-scripts approve`, chạy lại |
| Tự kiểm có dòng `HỎNG` | Chụp màn hình gửi người hỗ trợ; đừng dùng số trong kho cho tới khi sửa xong |
| Bộ thu báo thiếu shared secret | Khoá phải có cả hai phần, cách nhau dấu `:` |
| Bộ thu báo bị chặn | Etsy trả 403 hoặc 429. Chờ sang ngày hôm sau |

Số trong kho giúp bạn ra quyết định; nó không cam kết doanh số.
