import { CAU_HINH_KHO } from './cauHinh'
import type { CsvRow } from './csv'

// Phép kiểm từng dòng của file tiệm (bài 4). File thuần: bộ nạp dùng khi ghi kho,
// ô dán nhiều dòng dùng ngay trên trình duyệt để xem trước dòng nào sẽ bị loại.

/** Thứ tự cột của file thô tiệm. Ba cột cuối do bộ thu và form nhập tay ghi thêm, bộ mẫu không có. */
export const COT_FILE_TIEM = ['maTiem', 'maSanPham', 'ten', 'gia', 'soDanhGia', 'banChay', 'luotThich', 'url', 'tienTe']

/** Ô trống hoặc không phải số thì là null, KHÔNG thành 0. */
export function docSo(o: string | undefined): number | null {
  if (o === undefined) return null
  const chu = o.trim()
  if (chu === '' || !/^[-+]?\d+(?:\.\d+)?$/.test(chu)) return null
  return Number(chu)
}

export function docChu(o: string | undefined): string | null {
  if (o === undefined) return null
  const chu = o.trim()
  return chu === '' ? null : chu
}

/** Kiểm từng dòng của file tiệm (bài 4). Trả lý do loại, hoặc null nếu dòng dùng được. */
export function kiemTraDongTiem(d: CsvRow, maTiem: string): string | null {
  if (d.maTiem !== maTiem) return 'khac_tiem'
  const gia = docSo(d.gia)
  if (gia === null) return 'thieu_gia'
  if (gia < CAU_HINH_KHO.giaToiThieuCent) return 'gia_duoi_nguong'
  if (gia > CAU_HINH_KHO.giaToiDaCent) return 'gia_tren_nguong'
  const tienTe = docChu(d.tienTe)
  if (tienTe !== null && tienTe !== 'USD') return 'tien_te_khong_phai_USD'
  return null
}
