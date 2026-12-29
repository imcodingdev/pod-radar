import { cacSanCuaCum, coThuongHieu, hangTotNhat, khoangGia, lichSu, SAN_MAC_DINH, sanCuaDong, thuHangCuaCum, type LichSuItem } from './phanTich'
import type { ThuHangRecord } from './types'

// Trang /thi-truong/thu-hang (bài 7) và /thi-truong/hoc-mau (bài 8). File thuần.

/** Các cụm từ có ảnh chụp trang tìm kiếm tới ngày mốc. */
export function cacCumCoThuHang(thuHang: ThuHangRecord[], moc: string): string[] {
  return [...new Set(thuHang.filter((x) => x.ngay <= moc).map((x) => x.tuKhoa))].sort()
}

/** Mọi sàn có trang kết quả tìm trong kho tới ngày mốc. Sàn mặc định đứng đầu nếu có. */
export function cacSanCoThuHang(thuHang: ThuHangRecord[], moc: string): string[] {
  const san = [...new Set(thuHang.filter((x) => x.ngay <= moc).map(sanCuaDong))].sort()
  return san.includes(SAN_MAC_DINH) ? [SAN_MAC_DINH, ...san.filter((s) => s !== SAN_MAC_DINH)] : san
}

export interface MauThuHangView {
  maSanPham: string
  maTiem: string
  ten: string
  /** Một ô cho mỗi ngày có ảnh chụp của cụm từ, đúng thứ tự `cacNgay`. */
  lichSu: LichSuItem[]
  /** Vị trí tự nhiên tốt nhất; null khi mẫu chỉ xuất hiện ở ô quảng cáo. */
  hangTotNhat: number | null
  soNgayCoMat: number
  soNgayQuangCao: number
  danhGiaDau: number | null
  danhGiaCuoi: number | null
}

const NHAN_SAN_THU_HANG: Record<string, string> = {
  etsy: 'Etsy hoặc file không ghi sàn',
  'google-shopping': 'Google Shopping',
}

/** Tên sàn của một trang kết quả tìm, viết cho người đọc. Mã lạ thì giữ nguyên. */
export function nhanSanThuHang(san: string | null | undefined): string {
  return NHAN_SAN_THU_HANG[san ?? SAN_MAC_DINH] ?? String(san)
}

/** Sàn đang xem của một cụm: sàn người dùng chọn nếu cụm có số của sàn đó, không thì sàn đầu tiên của cụm. */
export function chonSan(thuHang: ThuHangRecord[], tuKhoa: string, moc: string, sanChon: string | null | undefined): { san: string; cacSan: string[] } {
  const cacSan = cacSanCuaCum(
    thuHang.filter((x) => x.ngay <= moc),
    tuKhoa,
  )
  return { san: sanChon && cacSan.includes(sanChon) ? sanChon : (cacSan[0] ?? SAN_MAC_DINH), cacSan }
}

export interface ThuHangView {
  tuKhoa: string
  /** Sàn của các dòng trong bảng này. Một bảng chỉ có số của một sàn. */
  san: string
  /** Mọi sàn có trang kết quả của cụm này tới ngày mốc. */
  cacSan: string[]
  /** Các ngày có ảnh chụp, tăng dần. Ngày không chụp không nằm ở đây và hiện riêng ở `ngayKhongChup`. */
  cacNgay: string[]
  ngayKhongChup: string[]
  mau: MauThuHangView[]
}

function congMotNgay(ngay: string): string {
  const d = new Date(`${ngay}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** Lịch sử ô và vị trí tự nhiên của mọi mẫu từng xuất hiện với một cụm từ trên MỘT sàn, tới ngày mốc. */
export function viewThuHang(thuHang: ThuHangRecord[], tuKhoa: string, moc: string, sanChon?: string | null): ThuHangView {
  const toiMoc = thuHang.filter((x) => x.ngay <= moc)
  const { san, cacSan } = chonSan(toiMoc, tuKhoa, moc, sanChon)
  const cuaCum = thuHangCuaCum(toiMoc, tuKhoa, san)
  const cacNgay = [...new Set(cuaCum.map((x) => x.ngay))].sort()
  const co = new Set(cacNgay)
  const ngayKhongChup: string[] = []
  if (cacNgay.length > 0) {
    for (let d = cacNgay[0]; d < cacNgay[cacNgay.length - 1]; d = congMotNgay(d)) {
      if (!co.has(d)) ngayKhongChup.push(d)
    }
  }
  const theoMa = new Map<string, ThuHangRecord[]>()
  for (const x of cuaCum) {
    const ds = theoMa.get(x.maSanPham)
    if (ds) ds.push(x)
    else theoMa.set(x.maSanPham, [x])
  }
  const mau = [...theoMa.entries()].map(([maSanPham, dong]): MauThuHangView => {
    const xep = [...dong].sort((a, b) => a.ngay.localeCompare(b.ngay))
    const ls = lichSu(cacNgay, xep)
    const coDanhGia = xep.filter((x) => x.soDanhGia !== null)
    return {
      maSanPham,
      maTiem: xep[xep.length - 1].maTiem,
      ten: xep[xep.length - 1].ten,
      lichSu: ls,
      hangTotNhat: hangTotNhat(ls),
      soNgayCoMat: xep.length,
      soNgayQuangCao: xep.filter((x) => x.quangCao).length,
      danhGiaDau: coDanhGia[0]?.soDanhGia ?? null,
      danhGiaCuoi: coDanhGia[coDanhGia.length - 1]?.soDanhGia ?? null,
    }
  })
  // Mẫu đang đứng cao ở lần chụp gần nhất lên đầu; mẫu vắng mặt lần gần nhất xuống cuối.
  const oCuoi = (m: MauThuHangView) => m.lichSu[m.lichSu.length - 1]?.o ?? 999
  mau.sort((a, b) => oCuoi(a) - oCuoi(b) || (a.hangTotNhat ?? 999) - (b.hangTotNhat ?? 999) || a.maSanPham.localeCompare(b.maSanPham))
  return { tuKhoa, san, cacSan, cacNgay, ngayKhongChup, mau }
}

// ---------- Học mẫu bán chạy ----------

/** Từ nối tiếng Anh và tiếng Việt không dấu hay gặp trong tiêu đề, không nói gì về sản phẩm. */
export const TU_BO = new Set([
  'the', 'and', 'for', 'with', 'of', 'in', 'on', 'to', 'a', 'an', 'by', 'from', 'your', 'our', 'set', 'pack', 'pcs', 'new',
  'cho', 'và', 'va', 'của', 'cua', 'với', 'voi', 'cái', 'cai', 'bộ', 'bo', 'các', 'cac', 'một', 'mot',
])

/** Tách tiêu đề thành các từ: chữ thường, bỏ số đo (150g, 40x60), bỏ từ nối, bỏ từ dưới 3 ký tự. */
export function tachTu(tieuDe: string): string[] {
  const tu = tieuDe
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((x) => x.length >= 3 && !TU_BO.has(x) && !/^\d/.test(x))
  return [...new Set(tu)]
}

export interface TuHayGap {
  tu: string
  /** Số MẪU có từ này trong tiêu đề (không đếm số lần lặp). */
  soMau: number
  /** Từ nằm ngay trong cụm đang xem: có mặt ở hầu hết tiêu đề là đương nhiên. */
  thuocCum: boolean
}

/** Từ có mặt trong tiêu đề của ít nhất `toiThieu` mẫu, nhiều mẫu nhất đứng đầu. */
export function tuHayGap(mau: Array<{ ten: string }>, tuKhoa: string, toiThieu = 2): TuHayGap[] {
  const dem = new Map<string, number>()
  for (const m of mau) {
    for (const t of tachTu(m.ten)) {
      dem.set(t, (dem.get(t) ?? 0) + 1)
    }
  }
  const cuaCum = new Set(tachTu(tuKhoa))
  return [...dem.entries()]
    .filter(([, soMau]) => soMau >= toiThieu)
    .map(([tu, soMau]) => ({ tu, soMau, thuocCum: cuaCum.has(tu) }))
    .sort((a, b) => b.soMau - a.soMau || a.tu.localeCompare(b.tu))
}

export interface HocMauView {
  tuKhoa: string
  san: string
  cacSan: string[]
  cacNgay: string[]
  /** Ngày đang xem: ngày người dùng chọn nếu có ảnh chụp, không thì lần chụp gần nhất tới ngày mốc. */
  ngay: string | null
  /** Mẫu tự nhiên của ngày đó, theo thứ tự ô. Ô quảng cáo không tính vào khuôn chung. */
  mau: ThuHangRecord[]
  soQuangCao: number
  tu: TuHayGap[]
  gia: { thapNhat: number | null; trungVi: number | null; caoNhat: number | null }
  /** Tên thương hiệu khớp nguyên từ trong cụm; null = cụm không mang cờ thương hiệu. */
  thuongHieu: string | null
}

export function viewHocMau(
  thuHang: ThuHangRecord[],
  tuKhoa: string,
  ngayChon: string | null,
  moc: string,
  danhSachThuongHieu: string[],
  sanChon?: string | null,
): HocMauView {
  const toiMoc = thuHang.filter((x) => x.ngay <= moc)
  const { san, cacSan } = chonSan(toiMoc, tuKhoa, moc, sanChon)
  const cuaCum = thuHangCuaCum(toiMoc, tuKhoa, san)
  const cacNgay = [...new Set(cuaCum.map((x) => x.ngay))].sort()
  const ngay = ngayChon !== null && cacNgay.includes(ngayChon) ? ngayChon : (cacNgay[cacNgay.length - 1] ?? null)
  const trongNgay = cuaCum.filter((x) => x.ngay === ngay)
  const mau = trongNgay.filter((x) => !x.quangCao).sort((a, b) => a.o - b.o)
  return {
    tuKhoa,
    san,
    cacSan,
    cacNgay,
    ngay,
    mau,
    soQuangCao: trongNgay.length - mau.length,
    tu: tuHayGap(mau, tuKhoa),
    gia: khoangGia(mau),
    thuongHieu: coThuongHieu(tuKhoa, danhSachThuongHieu),
  }
}

/** Chuẩn hoá ô sửa danh sách thương hiệu: mỗi dòng một tên, chữ thường, bỏ trùng, bỏ dòng trống. */
export function chuanHoaThuongHieu(vanBan: string): { danhSach: string[]; noiDung: string } {
  const danhSach = [
    ...new Set(
      vanBan
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .map((x) => x.replace(/\s+/g, ' ').trim().toLowerCase())
        .filter((x) => x !== ''),
    ),
  ]
  return { danhSach, noiDung: danhSach.length ? `${danhSach.join('\n')}\n` : '' }
}

/** Mọi cụm từ trong kho đang mang cờ thương hiệu theo danh sách hiện tại. */
export function cumMangCoThuongHieu(cacCum: string[], danhSach: string[]): Array<{ tuKhoa: string; thuongHieu: string }> {
  return [...new Set(cacCum)]
    .sort()
    .flatMap((tuKhoa) => {
      const th = coThuongHieu(tuKhoa, danhSach)
      return th ? [{ tuKhoa, thuongHieu: th }] : []
    })
}
