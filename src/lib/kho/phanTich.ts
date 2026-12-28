import { CAU_HINH_KHO } from './cauHinh'
import type { CoTuKhoa, LuotTimRecord, ThuHangRecord, TuKhoaCoRecord } from './types'

// ---------- Bài 6: lượt tìm ----------

export type Chieu = 'tang' | 'giam' | 'ngang'

/** Chiều của MỘT nguồn giữa hai tháng. null khi tháng đầu là 0 (không chia cho 0). */
export function chieu(dau: number, cuoi: number, nguong: number = CAU_HINH_KHO.nguongChieu): Chieu | null {
  if (dau === 0) return null
  const thayDoi = cuoi / dau - 1
  if (thayDoi > nguong) return 'tang'
  if (thayDoi < -nguong) return 'giam'
  return 'ngang'
}

export type XacNhan = 'cung_chieu' | 'di_ngang' | 'chi_mot_nguon' | 'chua_xac_nhan'

/** Hai nguồn có xác nhận nhau không. */
export function cungChieu(a: Chieu | null, b: Chieu | null): XacNhan {
  if (a === null || b === null) return 'chi_mot_nguon'
  if (a === b && a !== 'ngang') return 'cung_chieu'
  if (a === 'ngang' && b === 'ngang') return 'di_ngang'
  return 'chua_xac_nhan'
}

/** Phần trăm thay đổi, ví dụ 20 nghĩa là tăng 20%. null khi tháng đầu là 0. */
export function phanTramThayDoi(dau: number, cuoi: number): number | null {
  if (dau === 0) return null
  return (cuoi / dau - 1) * 100
}

/** Chỉ số mùa: một tháng so với trung bình 12 tháng của CÙNG nguồn. Chưa đủ 12 tháng thì không tính. */
export function chiSoMua(muoiHaiThang: number[], thangCanXem: number): number | null {
  if (muoiHaiThang.length !== 12) return null
  const trungBinh = muoiHaiThang.reduce((a, b) => a + b, 0) / 12
  return trungBinh === 0 ? null : thangCanXem / trungBinh
}

/** Số ngày từ b tới a (a sau b thì dương). */
export function soNgayGiua(a: string, b: string): number {
  return Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86_400_000)
}

/** Con số thu từ ngày `ngayThu` có cũ quá ngưỡng so với ngày `moc` không. */
export function soCu(ngayThu: string, moc: string, soNgay: number = CAU_HINH_KHO.soNgayCu): boolean {
  return soNgayGiua(moc, ngayThu) > soNgay
}

export interface LuotTimMotNguon {
  nguon: string
  luotTim: number
  loaiSo: string
  ngayThu: string
}

/** Lượt tìm của một cụm trong một tháng, MỖI NGUỒN MỘT DÒNG. Không có dòng cộng. */
export function luotTimTheoNguon(luotTim: LuotTimRecord[], tuKhoa: string, thang: string): LuotTimMotNguon[] {
  return luotTim
    .filter((x) => x.tuKhoa === tuKhoa && x.thang === thang)
    .map((x) => ({ nguon: x.nguon, luotTim: x.luotTim, loaiSo: x.loaiSo, ngayThu: x.ngayThu }))
    .sort((a, b) => a.nguon.localeCompare(b.nguon))
}

function motSo(luotTim: LuotTimRecord[], tuKhoa: string, nguon: string, thang: string): number | null {
  const dong = luotTim.find((x) => x.tuKhoa === tuKhoa && x.nguon === nguon && x.thang === thang)
  return dong ? dong.luotTim : null
}

export interface ThayDoiLuotTim {
  dau: number
  cuoi: number
  phanTram: number | null
  chieu: Chieu | null
}

/** Thay đổi của một cụm trong MỘT nguồn giữa hai tháng. null khi thiếu một trong hai tháng. */
export function thayDoiLuotTim(
  luotTim: LuotTimRecord[],
  tuKhoa: string,
  nguon: string,
  thangDau: string,
  thangCuoi: string,
): ThayDoiLuotTim | null {
  const dau = motSo(luotTim, tuKhoa, nguon, thangDau)
  const cuoi = motSo(luotTim, tuKhoa, nguon, thangCuoi)
  if (dau === null || cuoi === null) return null
  return { dau, cuoi, phanTram: phanTramThayDoi(dau, cuoi), chieu: chieu(dau, cuoi) }
}

/** Chỉ số mùa của một tháng, tính từ 12 tháng gần nhất của cụm đó trong MỘT nguồn. */
export function chiSoMuaCuaCum(luotTim: LuotTimRecord[], tuKhoa: string, nguon: string, thang: string): number | null {
  const cuaCum = luotTim
    .filter((x) => x.tuKhoa === tuKhoa && x.nguon === nguon)
    .sort((a, b) => a.thang.localeCompare(b.thang))
  const muoiHai = cuaCum.slice(-12)
  const canXem = muoiHai.find((x) => x.thang === thang)
  if (!canXem) return null
  return chiSoMua(
    muoiHai.map((x) => x.luotTim),
    canXem.luotTim,
  )
}

// ---------- Bài 7: lịch sử thứ hạng ----------

export interface LichSuItem {
  ngay: string
  trangThai: 'ngoai_10_o' | 'quang_cao' | 'tu_nhien'
  o?: number
  viTriTuNhien?: number | null
  soDanhGia?: number | null
}

/** Sàn mặc định của dòng thứ hạng không ghi sàn (dữ liệu trước khi có cột `san`, file tải tay, bộ thu Etsy). */
export const SAN_MAC_DINH = 'etsy'

export function sanCuaDong(x: { san?: string | null }): string {
  return x.san ? x.san : SAN_MAC_DINH
}

/** Các sàn có trang kết quả của một cụm từ. Sàn mặc định đứng đầu nếu có. */
export function cacSanCuaCum(thuHang: ThuHangRecord[], tuKhoa: string): string[] {
  const san = [...new Set(thuHang.filter((x) => x.tuKhoa === tuKhoa).map(sanCuaDong))].sort()
  return san.includes(SAN_MAC_DINH) ? [SAN_MAC_DINH, ...san.filter((s) => s !== SAN_MAC_DINH)] : san
}

/**
 * Các dòng thứ hạng của một cụm từ trên MỘT sàn. Không nêu sàn thì lấy sàn đầu tiên của cụm
 * (sàn mặc định nếu có): thứ hạng Google Shopping không bao giờ trộn với thứ hạng Etsy.
 */
export function thuHangCuaCum(thuHang: ThuHangRecord[], tuKhoa: string, san?: string | null): ThuHangRecord[] {
  const chon = san ?? cacSanCuaCum(thuHang, tuKhoa)[0] ?? SAN_MAC_DINH
  return thuHang.filter((x) => x.tuKhoa === tuKhoa && sanCuaDong(x) === chon)
}

/** Lịch sử của một mẫu với một cụm từ. Ngày KHÔNG có ảnh chụp thì không nằm trong danh sách. */
export function lichSu(cacNgayCoAnhChup: string[], dong: ThuHangRecord[]): LichSuItem[] {
  return cacNgayCoAnhChup.map((ngay) => {
    const d = dong.find((x) => x.ngay === ngay)
    if (!d) return { ngay, trangThai: 'ngoai_10_o' }
    return {
      ngay,
      trangThai: d.quangCao ? 'quang_cao' : 'tu_nhien',
      o: d.o,
      viTriTuNhien: d.viTriTuNhien,
      soDanhGia: d.soDanhGia,
    }
  })
}

/** Các ngày có ảnh chụp trang tìm kiếm của một cụm từ, xếp tăng dần. */
export function cacNgayChupTimKiem(thuHang: ThuHangRecord[], tuKhoa: string, san?: string | null): string[] {
  return [...new Set(thuHangCuaCum(thuHang, tuKhoa, san).map((x) => x.ngay))].sort()
}

/** Lịch sử của một mẫu với một cụm từ, đọc thẳng từ bảng ThuHang. */
export function lichSuCuaMau(thuHang: ThuHangRecord[], tuKhoa: string, maSanPham: string, san?: string | null): LichSuItem[] {
  const cuaCum = thuHangCuaCum(thuHang, tuKhoa, san)
  const cuaMau = cuaCum.filter((x) => x.maSanPham === maSanPham)
  return lichSu([...new Set(cuaCum.map((x) => x.ngay))].sort(), cuaMau)
}

/** Vị trí tự nhiên tốt nhất từng thấy. null khi mẫu chỉ xuất hiện bằng quảng cáo. */
export function hangTotNhat(ls: LichSuItem[]): number | null {
  const viTri = ls.flatMap((x) => (x.viTriTuNhien == null ? [] : [x.viTriTuNhien]))
  return viTri.length ? Math.min(...viTri) : null
}

// ---------- Bài 8: học mẫu bán chạy, cờ thương hiệu ----------

/** Các mẫu TỰ NHIÊN trong lần chụp gần nhất của một cụm từ. */
export function mauTuNhienGanNhat(thuHang: ThuHangRecord[], tuKhoa: string, san?: string | null): { ngay: string | null; mau: ThuHangRecord[] } {
  const cuaCum = thuHangCuaCum(thuHang, tuKhoa, san)
  const cacNgay = [...new Set(cuaCum.map((x) => x.ngay))].sort()
  const ngay = cacNgay[cacNgay.length - 1] ?? null
  if (ngay === null) return { ngay: null, mau: [] }
  const mau = cuaCum
    .filter((x) => x.ngay === ngay && !x.quangCao)
    .sort((a, b) => a.o - b.o)
  return { ngay, mau }
}

/** Đếm SỐ MẪU có mỗi cụm trong tiêu đề (không đếm số lần lặp). */
export function demTuTrongTieuDe(mau: Array<{ ten: string }>, cumTu: string[]): Array<{ cum: string; soMau: number }> {
  return cumTu
    .map((cum) => ({
      cum,
      soMau: mau.filter((m) => m.ten.toLowerCase().includes(cum.toLowerCase())).length,
    }))
    .sort((a, b) => b.soMau - a.soMau || a.cum.localeCompare(b.cum))
}

export function trungVi(values: number[]): number | null {
  if (values.length === 0) return null
  const a = [...values].sort((x, y) => x - y)
  const m = Math.floor(a.length / 2)
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2
}

export function khoangGia(mau: Array<{ gia: number }>): { thapNhat: number | null; trungVi: number | null; caoNhat: number | null } {
  const g = mau.map((m) => m.gia).sort((a, b) => a - b)
  return { thapNhat: g[0] ?? null, trungVi: trungVi(g), caoNhat: g[g.length - 1] ?? null }
}

/** Đọc thuong-hieu.txt: mỗi dòng một tên, bỏ dòng trống, đưa về chữ thường. */
export function docDanhSachThuongHieu(noiDung: string): string[] {
  return noiDung
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((x) => x.trim().toLowerCase())
    .filter((x) => x !== '')
}

/** Cờ thương hiệu: khớp NGUYÊN TỪ. "duskglow" khớp "duskglow candle", không khớp "duskglowing". */
export function coThuongHieu(tuKhoa: string, danhSach: string[]): string | null {
  const chu = ` ${tuKhoa.toLowerCase().replace(/\s+/g, ' ').trim()} `
  return danhSach.find((th) => chu.includes(` ${th.toLowerCase().trim()} `)) ?? null
}

/**
 * Dòng TuKhoaCo của một cụm từ: cờ thương hiệu, kèm số mẫu tự nhiên có cụm `tu` trong tiêu đề
 * và giá trung vị của các mẫu đó.
 */
export function taoCoTuKhoa(
  tuKhoa: string,
  tu: string,
  mau: Array<{ ten: string; gia: number }>,
  thuongHieu: string[] = [],
  lanNapId = 0,
  coCu: CoTuKhoa | null = null,
): TuKhoaCoRecord {
  const ten = coThuongHieu(tuKhoa, thuongHieu)
  const giaTrungVi = trungVi(mau.map((m) => m.gia))
  let co: CoTuKhoa = 'sach'
  if (ten) co = 'thuong_hieu'
  else if (coCu === 'can_xem') co = 'can_xem' // cờ người đặt tay thì giữ
  return {
    tuKhoa,
    tu,
    soMau: mau.filter((m) => m.ten.toLowerCase().includes(tu.toLowerCase())).length,
    giaTrungVi: giaTrungVi === null ? null : Math.round(giaTrungVi),
    co,
    thuongHieu: ten,
    lanNapId,
  }
}

export interface KetQuaGanCo {
  soCum: number
  thuongHieu: string[]
  dong: TuKhoaCoRecord[]
}

/** Gắn cờ cho mọi cụm từ có trong LuotTim hoặc ThuHang. Mỗi cụm một dòng, `tu` là chính cụm đó. */
export function ganCoMoiCum(
  luotTim: LuotTimRecord[],
  thuHang: ThuHangRecord[],
  danhSachThuongHieu: string[],
  coHienCo: TuKhoaCoRecord[] = [],
): KetQuaGanCo {
  const cacCum = [...new Set([...luotTim.map((x) => x.tuKhoa), ...thuHang.map((x) => x.tuKhoa)])].sort()
  const dong = cacCum.map((cum) => {
    const { mau } = mauTuNhienGanNhat(thuHang, cum)
    const cu = coHienCo.find((x) => x.tuKhoa === cum && x.tu === cum)
    return taoCoTuKhoa(cum, cum, mau, danhSachThuongHieu, 0, cu?.co ?? null)
  })
  return {
    soCum: cacCum.length,
    thuongHieu: dong.filter((x) => x.co === 'thuong_hieu').map((x) => x.tuKhoa),
    dong,
  }
}
