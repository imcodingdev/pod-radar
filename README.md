# Kho dữ liệu thị trường POD

Một app chạy trên máy của bạn, dành cho người bán POD (Etsy, Amazon, website riêng). Nó gom về một chỗ những thứ bạn cần để trả lời câu "nên bán gì tiếp": shop đối thủ vừa lên sản phẩm gì, cụm từ nào đang được tìm, sản phẩm nào đang leo hạng, và các quyết định trước của bạn ra kết quả thế nào.

Dữ liệu nằm trên máy bạn. App không gửi gì đi đâu; nó chỉ gọi ra Etsy, DataForSEO, Apify hoặc Bright Data khi bạn đã điền khoá của dịch vụ đó và bấm Thu ngay.

## Cài đặt

Cần Windows 10 trở lên và Node.js 24 LTS (tải ở nodejs.org).

1. Tải về: trên trang GitHub này bấm **Code → Download ZIP**, giải nén, rồi đặt thư mục ở đường dẫn ngắn, không dấu, ví dụ `C:\kho-pod`. Đừng đặt trong OneDrive hay thư mục đang đồng bộ.
2. Bấm đúp `cai-dat.cmd`. Windows hỏi vì file tải từ mạng thì bấm **More info → Run anyway**. Lệnh cài thư viện, tạo bảng, tự kiểm bằng bộ file mẫu, rồi dựng bản chạy. Chờ dòng `Kho đã cài xong và qua tự kiểm.`
3. Bấm đúp `mo-kho.cmd`. Trình duyệt mở `http://localhost:3210`. Đóng cửa sổ đen là tắt kho. Chỉ máy này mở được kho, máy khác chung Wi-Fi thì không.

Máy Mac hoặc Linux: `node scripts/cai-dat.mjs`, rồi `node scripts/mo-kho.mjs`.

Chạy lại `cai-dat.cmd` bao nhiêu lần cũng được: lệnh không xoá dữ liệu và không ghi đè file `.env`.

## Các đường nạp dữ liệu

| Bạn theo dõi shop ở đâu | Cách nạp |
|---|---|
| Website riêng | Mở shop ở trang Tiệm theo dõi, dán danh sách sản phẩm chép từ Excel hoặc Google Sheets, xem trước, bấm Lưu. Shop dựng bằng Shopify thì có thêm đường tự động qua Apify hoặc Bright Data, xem mục "Kéo tự động bằng dịch vụ trả phí" |
| Amazon | Tải file CSV lên ở trang Nạp dữ liệu (cột như các file trong `mau/market-en/tiem/`) |
| Etsy | Nhờ trợ lý AI lấy số từ PodMax rồi dán vào kho: xem `NGUON-PODMAX.md`. Hoặc dán tay, tải CSV như hai dòng trên. Có khoá Etsy thì thêm đường tự động ở trang Kế hoạch thu |

Lượt tìm hằng tháng: tải file CSV xuất từ công cụ từ khoá, hoặc nhập tay ở trang Lượt tìm.

App không tự đọc website của người khác; đường đọc shop Shopify đi qua dịch vụ Apify hoặc Bright Data bằng tài khoản của bạn. Không có đường tự động cho Amazon.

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

Ba dịch vụ dưới đây là tuỳ chọn. Muốn đọc shop Shopify đối thủ thì chỉ cần một trong hai: Apify hoặc Bright Data. Bạn tự mở tài khoản, tự trả tiền cho dịch vụ, và điền khoá của chính bạn vào file `.env`. Kho không kèm khoá nào và không thu tiền hộ.

**Các bộ thu này chưa được chạy với khoá thật.** Chúng viết theo tài liệu của từng dịch vụ đọc ngày 28/12/2026 và chỉ mới thử với dữ liệu giả. Lượt đầu tiên: đặt một mục tiêu, bấm Thu ngay, rồi mở file vừa ghi trong `thi-truong-tho/` bằng Excel và so vài dòng với trang thật trước khi tin số trong kho. Thấy cột trống hoặc số lạ thì báo người hỗ trợ.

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

### Bright Data: lựa chọn thứ hai để đọc shop Shopify

Trả lời cùng câu hỏi với Apify. Chọn cái nào:

| | Apify | Bright Data |
|---|---|---|
| Mở tài khoản | Email thường | Cần email doanh nghiệp (không nhận Gmail) và thẻ thanh toán để xác minh |
| Tính tiền | Theo sản phẩm | Theo trang tải, mỗi trang tới 250 sản phẩm |
| Số sản phẩm mỗi shop | 300 | 2.000 |
| Đọc được shop nào | Shop Shopify mà actor đọc được | Chỉ shop còn mở danh sách `/products.json` |

Lấy khoá: ở brightdata.com, tạo một API loại Web Unlocker. Tên đặt lúc tạo chính là tên zone và không đổi được sau đó. Mở thẻ Overview của zone, chép API key và tên zone.

```
BRIGHTDATA_API_KEY=khoa-cua-ban
BRIGHTDATA_ZONE=ten-zone-cua-ban
```

Giá (đọc ngày 28/12/2026, xem lại trang giá của dịch vụ): 5.000 lượt miễn phí mỗi tháng, sau đó 1,5 USD mỗi 1.000 lượt. Một shop 300 sản phẩm tốn 3 lượt: một lượt đọc loại tiền và tổng số sản phẩm, hai lượt tải danh sách.

Đặt mục tiêu như Apify, chọn nguồn Bright Data. Một shop chỉ chạy được bằng một nguồn: muốn chuyển thì bấm "dừng" ở mục tiêu cũ trước.

Trần mặc định: 100 lượt mỗi ngày. Shop không bán bằng USD, shop đóng danh sách sản phẩm, hoặc thiếu một trang bất kỳ thì kho không ghi file và nói lý do.

### Khi dịch vụ từ chối

Kho dừng nguồn đó và nói rõ nguyên nhân; các nguồn khác vẫn chạy.

- **Sai khoá, hết tiền, thiếu quyền:** sửa xong thì bấm Thu ngay lại được luôn. Đổi khoá trong `.env` thì phải đóng cửa sổ đen đang chạy kho rồi mở lại `mo-kho.cmd`, vì kho chỉ đọc `.env` lúc khởi động.
- **Gọi quá nhịp:** kho nghỉ nguồn đó tới hết ngày, hôm sau thu lại.

Trần ngày và nhịp nghỉ của từng nguồn sửa ở trang Kế hoạch thu. Các trần còn lại (tiền mỗi lần chạy actor, số sản phẩm mỗi tiệm, thời gian chờ) nằm trong `src/lib/kho/cauHinh.ts`.

## Chủ đề mẫu: các tiệm đang cùng làm gì

Trang Chủ đề mẫu gom sản phẩm của mọi tiệm theo cụm từ trong tiêu đề, để thấy chủ đề nào nhiều tiệm cùng lên mẫu.

1. Cần ít nhất hai tiệm có sản phẩm, càng nhiều tiệm càng đáng tin.
2. Kho gợi ý các cụm 1–3 từ lặp lại ở nhiều tiệm, đã bỏ các từ chỉ loại hàng (shirt, canvas, gift…). Cụm nào là một chủ đề thì bấm **Theo dõi**; cùng nghĩa với chủ đề đã có thì gõ tên chủ đề rồi bấm **Gộp**; còn lại bấm **Bỏ qua**. Lần đầu mất chừng 15 phút dọn danh sách, về sau chỉ còn cụm mới.
3. Bấm vào một chủ đề để xem từng mẫu, giá, từ hay đi kèm, rồi **Ghi quyết định** với bằng chứng điền sẵn.

Đọc số cho đúng:

- Số ở đây cho biết các tiệm đang **lên mẫu gì**, không cho biết mẫu nào **bán được**.
- "Đang lên" cần từ 3 mẫu mới trong 30 ngày, nhiều hơn 30 ngày trước đó, và ít nhất hai tiệm cùng tăng. Muốn so được thì mỗi tiệm phải được chụp đều (ít nhất mỗi tuần một lần) trong 60 ngày.
- Riêng tiệm Shopify thu qua Apify hoặc Bright Data có thể so được ngay từ lần thu đầu nếu dịch vụ trả về ngày đăng của từng mẫu. **Phần này chưa được xác nhận bằng lượt thu thật**: sau lượt đầu, mở file trong `thi-truong-tho/` xem cột `ngayDang` có số không. Cột trống thì kho tính theo cách thường.
- "Sản phẩm mới" ở trang Tổng quan và trang tiệm đếm theo ngày kho thấy lần đầu, còn trang này ưu tiên ngày đăng, nên hai con số có thể khác nhau.
- Kho chỉ đọc chữ trong tiêu đề. Mẫu không ghi chủ đề trong tiêu đề thì không gom được. Phần gợi ý đã thử trên tiêu đề thật của hơn 50 shop Etsy bán canvas, áo và cốc (29/12/2026): trong 20 dòng đầu còn khoảng 4–6 dòng không phải chủ đề, bạn bấm Bỏ qua. Từ nào hay lọt vào thì thêm vào `src/lib/kho/tuLoaiHang.ts`. Danh sách từ chỉ loại hàng hiện là tiếng Anh.

## Kho kiểm dữ liệu thế nào

- Giá lưu bằng cent USD. Dòng có giá ngoài khoảng 1–500 USD, sai shop, hoặc tiền tệ khác USD bị loại kèm lý do, xem ở trang Kiểm dữ liệu.
- Một lô tụt quá nửa số dòng hoặc có số nhảy bất thường thì bị giữ lại chờ bạn bấm Chấp nhận hoặc Từ chối.
- Số thiếu hiện là "—", không thành 0. Lượt tìm từ hai nguồn đặt cạnh nhau, không cộng.
- Mỗi file thô chỉ nạp một lần. File thô nằm trong `thi-truong-tho/`.

## Mở kho qua mạng

Muốn mở kho từ điện thoại, cho người khác cùng xem, hoặc để kho tự thu số mỗi sáng khi máy bạn tắt: làm theo [LEN-SERVER.md](LEN-SERVER.md) để cài website và database lên một server Ubuntu, có HTTPS, mật khẩu và sao lưu mỗi đêm. Đừng tự mở cổng của kho ra internet: app không có trang đăng nhập riêng.

## Sao lưu và chuyển máy

Chép file `dev.db` và thư mục `thi-truong-tho/` là đủ. Sang máy mới: đặt hai thứ đó vào thư mục app rồi chạy `cai-dat.cmd`.

Nhận bản app mới: chép đè thư mục app (giữ `dev.db`, `.env`, `thi-truong-tho/`), rồi chạy lại `cai-dat.cmd`.

## Lệnh cho người quen terminal

| Lệnh | Việc |
|---|---|
| `npm run tu-kiem` | Tự kiểm trên một kho tạm, không đụng dữ liệu của bạn |
| `npm run nap-thi-truong` | Nạp mọi file mới trong `thi-truong-tho/` (cờ `--den`, `--nap-lai`, `--file`) |
| `npm run thu-thi-truong` | Chạy lần lượt mọi bộ thu có khoá (Etsy, DataForSEO, Apify, Bright Data); nguồn chưa có khoá thì bỏ qua |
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
| Bright Data báo không nhận zone | `BRIGHTDATA_ZONE` phải đúng tên zone Web Unlocker và zone đang bật. Sửa `.env` xong thì đóng kho và mở lại `mo-kho.cmd` |
| DataForSEO hoặc Apify báo hết tiền | Nạp tiền hoặc xem hạn mức trên trang của dịch vụ, rồi thu lại |
| Apify báo chưa chạy xong | Mở Apify Console, mục Runs, tìm mã run trong thông báo; hôm sau thu lại |

Số trong kho giúp bạn ra quyết định; nó không cam kết doanh số.

## Giấy phép

Bản quyền (c) 2026 ImCoding. Bạn được tải, dùng và sửa cho việc kinh doanh của chính mình, không mất phí. Không được bán lại, phát hành lại, hoặc dùng để làm dịch vụ cho nhiều khách khi chưa có đồng ý của ImCoding. Đọc đủ trong file [LICENSE](LICENSE); muốn dùng ngoài phạm vi đó thì viết tới hello@imcoding.dev.
