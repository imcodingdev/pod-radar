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
} as const

export const NGUONG_KHO = CAU_HINH_KHO
