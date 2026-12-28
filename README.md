# Kho dữ liệu thị trường POD

Một app chạy trên máy của bạn, dành cho người bán POD (Etsy, Amazon, website riêng). Nó gom về một chỗ những thứ bạn cần để trả lời câu "nên bán gì tiếp": shop đối thủ vừa lên sản phẩm gì, cụm từ nào đang được tìm, sản phẩm nào đang leo hạng, và các quyết định trước của bạn ra kết quả thế nào.

Dữ liệu nằm trên máy bạn. App không gửi gì đi đâu; nó chỉ gọi ra Etsy, DataForSEO hoặc Apify khi bạn đã điền khoá của dịch vụ đó và bấm Thu ngay.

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
| Website riêng | Mở shop ở trang Tiệm theo dõi, dán danh sách sản phẩm chép từ Excel hoặc Google Sheets, xem trước, bấm Lưu. Shop dựng bằng Shopify thì có thêm đường tự động qua Apify, xem mục "Kéo tự động bằng dịch vụ trả phí" |
| Amazon | Tải file CSV lên ở trang Nạp dữ liệu (cột như các file trong `mau/market-en/tiem/`) |
| Etsy | Nhờ trợ lý AI lấy số từ PodMax rồi dán vào kho: xem `NGUON-PODMAX.md`. Hoặc dán tay, tải CSV như hai dòng trên. Có khoá Etsy thì thêm đường tự động ở trang Kế hoạch thu |

Lượt tìm hằng tháng: tải file CSV xuất từ công cụ từ khoá, hoặc nhập tay ở trang Lượt tìm.

App không tự đọc website của người khác; đường đọc shop Shopify đi qua dịch vụ Apify bằng tài khoản của bạn. Không có đường tự động cho Amazon.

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

## Kéo tự động bằng dịch vụ trả phí

Hai dịch vụ dưới đây là tuỳ chọn. Bạn tự mở tài khoản, tự trả tiền cho dịch vụ, và điền khoá của chính bạn vào file `.env`. Kho không kèm khoá nào và không thu tiền hộ.

**Hai bộ thu này chưa được chạy với khoá thật.** Chúng viết theo tài liệu của hai dịch vụ đọc ngày 28/12/2026 và chỉ mới thử với dữ liệu giả. Lượt đầu tiên: đặt một mục tiêu, bấm Thu ngay, rồi mở file vừa ghi trong `thi-truong-tho/` bằng Excel và so vài dòng với trang thật trước khi tin số trong kho. Thấy cột trống hoặc số lạ thì báo người hỗ trợ.

Giá dưới đây là giá đọc ngày 28/12/2026, xem lại trang giá của dịch vụ trước khi nạp tiền.

### DataForSEO: Google Shopping và lượt tìm

Trả lời hai câu:

- Với một cụm tìm, ai đang hiện trên Google Shopping và bán giá bao nhiêu. Số này vào trang Thứ hạng và Học mẫu, gắn nhãn sàn "Google Shopping", không trộn với thứ hạng Etsy của cùng cụm.
- Mỗi cụm tìm được tìm bao nhiêu lượt mỗi tháng theo Google Ads. Số này vào trang Lượt tìm, nguồn "Công cụ từ khoá quảng cáo".

Lấy khoá: mở tài khoản ở dataforseo.com, nạp tiền (tối thiểu 50 USD, tiền không hết hạn), vào thẻ API Access rồi chép API login và API password. Đây không phải mật khẩu đăng nhập tài khoản.

```
DATAFORSEO_LOGIN=login-api-cua-ban
DATAFORSEO_PASSWORD=mat-khau-api-cua-ban
```

Giá (đọc ngày 28/12/2026, xem lại trang giá của dịch vụ): Google Shopping hàng ưu tiên 0,002 USD mỗi cụm mỗi lần thu; lượt tìm 0,09 USD mỗi lượt gọi trả ngay, một lượt gửi được tới 1.000 cụm.

Đặt mục tiêu ở trang Kế hoạch thu, chọn nguồn DataForSEO:

- "Trang kết quả Google Shopping của một cụm tìm": mỗi cụm một mục tiêu. Kho đăng mọi cụm tới lượt trong một lượt gọi, chờ dịch vụ chạy (tối đa 3 phút), rồi lấy kết quả về. Cụm nào chưa xong thì kho nhớ lại và lấy ở lần Thu ngay sau, không đăng lại nên không trả tiền hai lần. Việc để quá 3 ngày không lấy thì dịch vụ xoá và kho đăng lại.
- "Lượt tìm hằng tháng": chỉ cần một mục tiêu. Mỗi tháng lịch kho gọi một lượt cho mọi cụm tìm DataForSEO đang chạy.

Trần mặc định: 100 lượt gọi tính tiền mỗi ngày. Chỉ lấy sản phẩm giá USD; dòng tiền tệ khác bị bỏ và được đếm trong thông báo. Cuối mỗi lượt kho in số tiền dịch vụ báo đã tính, ví dụ `DataForSEO báo lượt này tốn $0.012`.

### Apify: sản phẩm của shop Shopify đối thủ

Trả lời câu: shop Shopify này đang bán những sản phẩm nào, giá bao nhiêu, vừa lên mẫu gì. Số vào trang Tiệm theo dõi như mọi tiệm khác.

Kho chạy actor `trovevault~shopify-products-scraper` trên Apify. Actor do bên thứ ba viết và đọc trang công khai của shop khác; bạn tự cân nhắc điều khoản của shop đó và của Apify.

Lấy khoá: mở tài khoản ở apify.com (gói miễn phí có 5 USD dùng mỗi tháng), vào Settings, thẻ API & Integrations, chép Personal API token.

```
APIFY_TOKEN=token-cua-ban
```

Giá (đọc ngày 28/12/2026, xem lại trang giá của dịch vụ): actor tính khoảng 0,0009 USD mỗi sản phẩm, tức shop 300 sản phẩm khoảng 0,27 USD một lần thu.

Đặt mục tiêu: ở trang Tiệm theo dõi thêm tiệm với nơi bán là Shopify và điền tên miền của shop (`ten-shop.com`). Sang trang Kế hoạch thu, chọn nguồn Apify rồi chọn tiệm đó.

Trần mặc định: 0,50 USD cho một lần chạy actor, tối đa 300 sản phẩm mỗi tiệm, 10 lần chạy mỗi ngày. Tiệm có nhiều hơn 300 sản phẩm thì kho báo "file này chưa đủ". Actor chạy hỏng, chạy quá 5 phút, hoặc không trả sản phẩm nào thì kho không ghi file, để tiệm không bị hiểu nhầm là đã gỡ hết hàng; thông báo kèm mã run để bạn xem trên Apify Console.

### Khi dịch vụ từ chối

Kho dừng nguồn đó và nói rõ nguyên nhân; các nguồn khác vẫn chạy.

- **Sai khoá, hết tiền, thiếu quyền:** sửa xong thì bấm Thu ngay lại được luôn. Đổi khoá trong `.env` thì phải đóng cửa sổ đen đang chạy kho rồi mở lại `mo-kho.cmd`, vì kho chỉ đọc `.env` lúc khởi động.
- **Gọi quá nhịp:** kho nghỉ nguồn đó tới hết ngày, hôm sau thu lại.

Trần ngày và nhịp nghỉ của từng nguồn sửa ở trang Kế hoạch thu. Các trần còn lại (tiền mỗi lần chạy actor, số sản phẩm mỗi tiệm, thời gian chờ) nằm trong `src/lib/kho/cauHinh.ts`.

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
| `npm run thu-thi-truong` | Chạy lần lượt mọi bộ thu có khoá (Etsy, DataForSEO, Apify); nguồn chưa có khoá thì bỏ qua |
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
| DataForSEO báo sai khoá | Dùng API login và API password ở thẻ API Access, không dùng mật khẩu đăng nhập. Sửa `.env` xong thì đóng kho và mở lại `mo-kho.cmd` |
| DataForSEO hoặc Apify báo hết tiền | Nạp tiền hoặc xem hạn mức trên trang của dịch vụ, rồi thu lại |
| Apify báo chưa chạy xong | Mở Apify Console, mục Runs, tìm mã run trong thông báo; hôm sau thu lại |

Số trong kho giúp bạn ra quyết định; nó không cam kết doanh số.
