# Lấy số shop Etsy từ PodMax vào kho

Etsy không còn cấp khoá API mới cho người ngoài, nên đường nhanh nhất để theo dõi shop Etsy là: trợ lý AI của bạn (Claude, ChatGPT, Cursor) hỏi PodMax, xuất ra đúng dạng dòng mà kho nhận, bạn dán vào kho.

Kho không tự gọi PodMax. PodMax chỉ cho trợ lý AI của thành viên dùng, đăng nhập bằng tài khoản PodMax; không có khoá để app khác gọi thay.

## Cần có

- Tài khoản PodMax có gói PodMax MCP của chính bạn (podmax.app), đã nối vào trợ lý AI bạn dùng. Mỗi lần hỏi một shop tốn một lượt gọi trong giới hạn ngày của gói.
- Shop muốn theo dõi đã có trong trang Tiệm theo dõi của kho, sàn chọn Etsy.

## Mỗi lần lấy số (khoảng 2 phút một shop)

1. Mở trợ lý AI, dán câu dưới, thay tên shop:

```
Dùng PodMax, tìm shop Etsy tên "TEN_SHOP" rồi lấy chi tiết shop đó.
Gộp danh sách listing bán chạy và listing mới nhất, bỏ dòng trùng listingId.
Chỉ trả về một khối văn bản, mỗi listing một dòng, không tiêu đề cột, không giải thích, đúng 7 ô ngăn bằng dấu phẩy:
listingId,"tiêu đề",giá,,bán chạy,lượt thích,đường dẫn Etsy
Quy tắc:
- tiêu đề đặt trong ngoặc kép; dấu ngoặc kép trong tiêu đề viết thành hai dấu
- giá là số đô la, dấu chấm thập phân, không có ký hiệu tiền
- ô thứ tư để trống
- bán chạy ghi "có" nếu 7 ngày qua có ít nhất 1 đơn, ghi "không" nếu là 0, để trống nếu PodMax không có số
- lượt thích là số favorers
- listing không tính bằng USD thì bỏ, và nói riêng ở cuối là đã bỏ mấy dòng
```

2. Trong kho: Tiệm theo dõi → mở shop → Dán nhiều dòng từ bảng tính → dán khối văn bản → Xem trước → Lưu.

Lần sau dùng lại đúng câu này, để các lần chụp so được với nhau.

## Đọc số này thế nào

- PodMax trả về nhóm listing bán chạy và nhóm mới nhất của shop (khoảng hai chục dòng), không phải toàn bộ shop. Trong kho, "Không còn thấy" với shop lấy theo đường này nghĩa là listing rời khỏi hai nhóm đó, chưa chắc đã bị gỡ.
- "Sản phẩm mới" đáng tin hơn "Không còn thấy", nhưng vẫn lẫn hai thứ: listing shop vừa lên, và listing cũ vừa lọt vào nhóm bán chạy. Kho không phân biệt được hai loại này.
- Vì vậy, ở trang Tiệm theo dõi hãy đánh dấu "Kho chỉ thấy một phần tiệm này" cho mọi shop lấy theo đường này. Trang Chủ đề mẫu sẽ ghi "có thể đang lên" thay vì "đang lên" khi kết luận phải dựa vào các shop đó.
- Cột Bán chạy ở đây là "có đơn trong 7 ngày theo PodMax đếm", khác nhãn bán chạy của sàn.
- Kho không có số đánh giá từng listing từ nguồn này; ô đó hiện "—".
- Số lượt bán PodMax đếm là số của PodMax. Ghi nguồn này ở trang Nguồn dữ liệu là loại "ước lượng", kèm tiền gói mỗi tháng, để trang Chi phí cho thấy nó có đáng tiền không.
- Dùng để học cái gì đang bán. Không chép tiêu đề hay ảnh của shop khác.

## Chưa nối

Lượt tìm hằng tháng và thứ hạng tìm kiếm trong kho không lấy từ PodMax: các con số từ khoá của PodMax đo thứ khác (độ cạnh tranh, tag đang lên), đưa vào hai trang đó sẽ lẫn hai loại số. Dùng chúng để chọn cụm từ cần theo dõi, rồi nạp lượt tìm từ công cụ từ khoá của nền tảng quảng cáo.
