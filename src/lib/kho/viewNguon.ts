import { docGiaNhap, docSoDem, laMa } from './dinhDang'
import type { LanNapRecord, LuotTimRecord, NguonRecord } from './types'

// Trang /thi-truong/nguon: bảng nguồn (bài 2), hai dòng cộng, kiểm form. File thuần.

export const BANG_CHUNG: Record<string, string> = {
  cua_hang_khac: 'Cửa hàng khác',
  luot_tim: 'Lượt tìm',
  ban_chay: 'Bán chạy',
  cua_minh: 'Của chính mình',
}

export const CACH_LAY: Record<string, string> = {
  api: 'Cửa chính thức (API)',
  file: 'File của chính mình',
  tra_phi: 'Công cụ trả phí',
  doc_trang_tay: 'Đọc trang bằng tay',
  doc_trang_tu_dong: 'Đọc trang tự động',
}

export const NHIP: Record<string, string> = { moi_ngay: 'mỗi ngày', moi_tuan: 'mỗi tuần', moi_thang: 'mỗi tháng' }

export const LOAI_SO: Record<string, string> = { do_duoc: 'đo được', uoc_luong: 'ước lượng', gian_tiep: 'gián tiếp' }

/** Hai cách lấy phải chép câu điều khoản cho phép trước khi lưu (bài 2). */
export const CAN_DIEU_KHOAN = ['api', 'doc_trang_tu_dong']

export interface ONguon {
  ma: string
  ten: string
  bangChung: string
  cachLay: string
  loaiSo: string
  nhip: string
  /** Đô la mỗi tháng, gõ như ô giá: 25 hoặc 12,50. Trống = miễn phí. */
  chiPhiThang: string
  phutMoiTuan: string
  dieuKhoan: string
  dangDung: boolean
  tranLuotNgay?: string
  nghiGiuaLuotMs?: string
}

export type KetQuaKiemNguon = { ok: true; nguon: NguonRecord } | { ok: false; loi: string }

/** Kiểm form nguồn ở máy chủ. `cu` là dòng đang có khi sửa: hai cột ngân sách không có trên form thì giữ nguyên. */
export function kiemTraNguon(o: ONguon, cu: NguonRecord | null = null): KetQuaKiemNguon {
  const loi = (cau: string): KetQuaKiemNguon => ({ ok: false, loi: cau })
  if (!laMa(o.ma)) return loi('Mã nguồn chỉ gồm chữ không dấu, số và gạch nối. Ví dụ: tiem-theo-doi.')
  const ten = o.ten.trim()
  if (ten === '') return loi('Thiếu tên nguồn.')
  if (ten.length > 120) return loi('Tên nguồn dài quá 120 ký tự.')
  if (!(o.bangChung in BANG_CHUNG)) return loi('Chọn loại bằng chứng mà nguồn này cho.')
  if (!(o.cachLay in CACH_LAY)) return loi('Chọn cách lấy số của nguồn này.')
  if (!(o.loaiSo in LOAI_SO)) return loi('Chọn loại số: đo được, ước lượng hay gián tiếp.')
  if (!(o.nhip in NHIP)) return loi('Chọn nhịp lấy số.')
  const chiPhi = o.chiPhiThang.trim() === '' ? 0 : docGiaNhap(o.chiPhiThang)
  if (chiPhi === null) return loi('Chi phí mỗi tháng phải là số tiền đô la, ví dụ 25 hoặc 12,50. Miễn phí thì để trống.')
  const phut = o.phutMoiTuan.trim() === '' ? 0 : docSoDem(o.phutMoiTuan)
  if (phut === null) return loi('Số phút công mỗi tuần phải là số nguyên không âm.')
  const dieuKhoan = o.dieuKhoan.trim()
  if (CAN_DIEU_KHOAN.includes(o.cachLay) && dieuKhoan === '') {
    return loi(
      'Cách lấy này cần câu điều khoản cho phép: chép đúng câu trong điều khoản của nơi cho số, kèm ngày bạn đọc. Chưa tìm được câu nào thì chưa được dùng cách này.',
    )
  }
  if (dieuKhoan.length > 1000) return loi('Câu điều khoản dài quá 1.000 ký tự.')
  const tran = o.tranLuotNgay === undefined || o.tranLuotNgay.trim() === '' ? (cu?.tranLuotNgay ?? 200) : docSoDem(o.tranLuotNgay)
  if (tran === null || tran < 1 || tran > 10_000) return loi('Trần lượt gọi mỗi ngày phải là số nguyên từ 1 tới 10.000.')
  const nghi = o.nghiGiuaLuotMs === undefined || o.nghiGiuaLuotMs.trim() === '' ? (cu?.nghiGiuaLuotMs ?? 250) : docSoDem(o.nghiGiuaLuotMs)
  if (nghi === null || nghi > 60_000) return loi('Thời gian nghỉ giữa hai lượt gọi phải từ 0 tới 60.000 mili giây.')
  return {
    ok: true,
    nguon: {
      ma: o.ma,
      ten,
      bangChung: o.bangChung,
      cachLay: o.cachLay,
      loaiSo: o.loaiSo,
      nhip: o.nhip,
      chiPhiThang: chiPhi,
      phutMoiTuan: phut,
      dieuKhoan,
      dangDung: o.dangDung,
      tranLuotNgay: tran,
      nghiGiuaLuotMs: nghi,
    },
  }
}

export interface NguonView {
  dong: NguonRecord[]
  soDangDung: number
  /** Hai dòng cộng chỉ tính nguồn đang dùng. */
  tongChiPhiThang: number
  tongPhutMoiTuan: number
}

export function viewNguon(nguon: NguonRecord[]): NguonView {
  const dong = [...nguon].sort((a, b) => Number(b.dangDung) - Number(a.dangDung) || a.ma.localeCompare(b.ma))
  const dung = dong.filter((x) => x.dangDung)
  return {
    dong,
    soDangDung: dung.length,
    tongChiPhiThang: dung.reduce((n, x) => n + x.chiPhiThang, 0),
    tongPhutMoiTuan: dung.reduce((n, x) => n + x.phutMoiTuan, 0),
  }
}

export interface SoTrongKho {
  /** Mã nguồn như các bài dùng: tiem-theo-doi, tim-kiem, tu-khoa-quang-cao, tu-khoa-san. */
  ma: string
  nhan: string
  soFile: number
  soDong: number
  ngayThuGanNhat: string | null
}

/**
 * Kho đang thật sự có số từ đâu, tính tới ngày mốc: số file hợp lệ đã nạp, số dòng nhận, ngày thu gần nhất.
 * Lượt tìm tách theo hai nguồn và đếm số dòng đang có trong bảng (không cộng lượt tìm).
 */
export function soTrongKho(lanNap: LanNapRecord[], luotTim: LuotTimRecord[], moc: string): SoTrongKho[] {
  const ok = lanNap.filter((x) => x.ketQua === 'ok' && x.ngayThu <= moc)
  const gan = (ngay: string[]) => [...ngay].sort().pop() ?? null
  const tho = (nguon: string, ma: string, nhan: string): SoTrongKho => {
    const cua = ok.filter((x) => x.nguon === nguon)
    return { ma, nhan, soFile: cua.length, soDong: cua.reduce((n, x) => n + x.soDong, 0), ngayThuGanNhat: gan(cua.map((x) => x.ngayThu)) }
  }
  const luot = (ma: string, nhan: string): SoTrongKho => {
    const cua = luotTim.filter((x) => x.nguon === ma && x.ngayThu <= moc)
    return { ma, nhan, soFile: new Set(cua.map((x) => x.lanNapId)).size, soDong: cua.length, ngayThuGanNhat: gan(cua.map((x) => x.ngayThu)) }
  }
  return [
    tho('tiem', 'tiem-theo-doi', 'Ảnh chụp sản phẩm của các tiệm'),
    tho('tim-kiem', 'tim-kiem', 'Trang kết quả tìm'),
    luot('tu-khoa-quang-cao', 'Lượt tìm từ công cụ từ khoá quảng cáo'),
    luot('tu-khoa-san', 'Lượt tìm từ báo cáo từ khoá của sàn'),
  ]
}

/** Năm nguồn của phương án tiết kiệm (bài 2), để người mới bấm một lần là có bảng nguồn. Mã đúng như các bài dùng. */
export const NGUON_THUONG_DUNG: NguonRecord[] = [
  ['tiem-theo-doi', 'Các tiệm theo dõi', 'cua_hang_khac', 'doc_trang_tay', 'do_duoc', 'moi_tuan', 15],
  ['tu-khoa-quang-cao', 'Công cụ từ khoá quảng cáo', 'luot_tim', 'file', 'do_duoc', 'moi_thang', 5],
  ['tu-khoa-san', 'Báo cáo từ khoá của sàn', 'luot_tim', 'file', 'do_duoc', 'moi_thang', 5],
  ['tim-kiem', 'Trang kết quả tìm', 'ban_chay', 'doc_trang_tay', 'gian_tiep', 'moi_tuan', 20],
  ['don-hang', 'Bảng đơn hàng của tiệm mình', 'cua_minh', 'file', 'do_duoc', 'moi_tuan', 0],
].map(([ma, ten, bangChung, cachLay, loaiSo, nhip, phut]) => ({
  ma: String(ma),
  ten: String(ten),
  bangChung: String(bangChung),
  cachLay: String(cachLay),
  loaiSo: String(loaiSo),
  nhip: String(nhip),
  chiPhiThang: 0,
  phutMoiTuan: Number(phut),
  dieuKhoan: '',
  dangDung: true,
  tranLuotNgay: 200,
  nghiGiuaLuotMs: 250,
}))
