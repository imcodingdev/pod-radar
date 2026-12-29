/** Mọi ngưỡng của kho nằm ở đây. Đổi số ở file này, không rải số trong code. */
export const CAU_HINH_KHO = {
  /** Giá hợp lý, tính bằng cent: 100 = 1 USD, 50_000 = 500 USD. */
  giaToiThieuCent: 100,
  giaToiDaCent: 50_000,
  /** Kiểm cả lô (bài 5). */
  tiLeGiamLo: 0.5,
  tiLeNhayTrungVi: 10,
  tiLeLoaiLo: 0.5,
  dongToiThieuSoSanh: 5,
  /** Số cũ quá ngần này ngày thì đánh dấu (bài 6). */
  soNgayCu: 45,
  /** Chủ đề mẫu: so ngần này ngày gần nhất với ngần này ngày liền trước. */
  chuDeSoNgay: 30,
  /** Lần chụp cách mốc so sánh không quá ngần này ngày mới dùng được. */
  chuDeLechMocNgay: 7,
  /** "Đang lên" cần ít nhất ngần này mẫu mới, và ngần này tiệm cùng tăng. */
  chuDeDangLenMau: 3,
  chuDeDangLenTiem: 2,
  /** Tiệm có ngày đăng ở từ tỉ lệ này của mẫu thì so được ngay từ lần chụp đầu. */
  chuDeTiLeNgayDang: 0.9,
  /** Cụm phải có ở ngần này tiệm và ngần này mẫu mới được gợi ý. */
  goiYTiemToiThieu: 2,
  goiYMauToiThieu: 3,
  /** Cụm có trong hơn tỉ lệ này của mẫu (trung bình các tiệm) là quá chung. */
  goiYQuaChung: 0.4,
  /** Cụm dài chiếm từ tỉ lệ này số mẫu của cụm ngắn nằm trong nó thì là một chủ đề: chỉ hiện cụm ngắn. */
  goiYGanTrung: 0.7,
  goiYToiDaDong: 50,
  goiYBangChungToiDa: 10,
  /** Đổi quá 10% mới gọi là tăng hoặc giảm (bài 6). */
  nguongChieu: 0.1,
  /** Nhóm phải có từ ngần này quyết định mới hiện phần trăm (bài 9). */
  quyetDinhToiThieu: 5,
  /** Bộ thu Etsy (bài 10). */
  tranLuotNgay: 200,
  nghiGiuaLuotMs: 250,
  hanMoiLuotMs: 30_000,
  toiDaSanPhamMoiTiem: 300,
  soKetQuaMoiTrang: 100,
  /** Bộ thu DataForSEO: Google Shopping (hàng đợi) và lượt tìm Google Ads. */
  dataforseoTranLuotNgay: 100,
  /** Hỏi tasks_ready cách nhau ít nhất ngần này (dịch vụ cho tối đa 20 lượt hỏi mỗi phút). */
  dataforseoHoiLaiMs: 5_000,
  /** Tổng thời gian chờ việc sẵn trong một lần chạy. Hết giờ thì nhớ việc lại, lần sau lấy tiếp. */
  dataforseoTranChoMs: 180_000,
  /** Việc đã đăng quá ngần này ngày mà chưa lấy thì dịch vụ xoá: bỏ khỏi sổ và cho đăng lại. */
  dataforseoGiuViecNgay: 3,
  dataforseoViecMoiPost: 100,
  dataforseoDoSau: 40,
  dataforseoMaVung: 2840,
  dataforseoNgonNgu: 'en',
  dataforseoToiDaCumLuotTim: 1000,
  dataforseoKyTuMoiCum: 80,
  dataforseoTuMoiCum: 10,
  /** Bộ thu Apify: mỗi lần chạy actor là một lượt gọi có ghi sổ. */
  apifyTranLuotNgay: 10,
  /** Trần tiền của MỘT lần chạy actor, tính bằng USD. */
  apifyTranUsdMoiRun: 0.5,
  /** Tổng thời gian chờ một lần chạy actor. */
  apifyTranChoMs: 300_000,
  /** Mỗi lượt hỏi trạng thái giữ kết nối tới 60 giây, nên hạn của một lượt gọi phải dài hơn thế. */
  apifyHanMoiLuotMs: 90_000,
  apifyChoMoiLuotGiay: 60,
  apifyHoiLaiMs: 2_000,
  /** Bộ thu Bright Data: mỗi lượt tải trang là một lượt gọi có ghi sổ. 100 mỗi ngày nằm trong 5.000 lượt miễn phí mỗi tháng. */
  brightdataTranLuotNgay: 100,
  brightdataNghiMs: 1_000,
  brightdataHanMoiLuotMs: 120_000,
  /** Shopify cho tối đa 250 sản phẩm mỗi trang /products.json. */
  brightdataSanPhamMoiTrang: 250,
  brightdataToiDaTrang: 8,
  /** Số lần thử lại khi Bright Data không mở được trang (lượt hỏng không tính tiền). */
  brightdataThuLai: 2,
} as const

export const NGUONG_KHO = CAU_HINH_KHO
