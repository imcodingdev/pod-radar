import { chuanHoaTenMien, NGUON_APIFY, SAN_SHOPIFY } from './apify'
import { NGUON_BRIGHTDATA } from './brightdata'
import { CAU_HINH_KHO } from './cauHinh'
import { NGUON_DATAFORSEO } from './dataforseo'
import { docSoDem, laMa } from './dinhDang'
import { NGUON_ETSY, type EtsyFetch, type EtsyTarget, type KetQuaThuEtsy, type RawWriter, thuEtsy } from './etsy'
import { lapKeHoachThu, nguonDangNgat, type LuotGoi, type SoLuotGoi } from './nganSach'
import type { LuotTimRecord, MucTieuRecord, NguonRecord, ThuHangRecord, TiemTheoDoiRecord } from './types'

// Trang /thi-truong/ke-hoach (bài 10): mục tiêu thu, trần lượt gọi ngày, sổ lượt gọi, mốc nghỉ; và lượt thu Etsy
// dùng chung cho nút "Thu ngay" lẫn lệnh npm run thu-thi-truong. File thuần: fetch, chỗ ghi file, sổ đều là tham số.

export interface KeHoachView {
  tran: number
  nghiMs: number
  /** Số lượt đã ghi sổ trong ngày (mọi trạng thái đều tính vào trần). */
  daDung: number
  conLai: number
  /** Etsy đã chặn một lượt trong ngày: nghỉ tới hết ngày đó. */
  dangNgat: { luc: string; mucTieu: string } | null
  /** Các mục sẽ được gọi ở lượt thu kế tiếp trong ngày, đúng thứ tự. Mỗi mục có thể tốn nhiều lượt gọi. */
  keHoach: MucTieuRecord[]
  mucTieu: Array<MucTieuRecord & { trangThaiHomNay: string | null; soLuotHomNay: number }>
  luotHomNay: LuotGoi[]
}

export function viewKeHoach(mucTieu: MucTieuRecord[], luotHomNay: LuotGoi[], nguonEtsy: NguonRecord | null): KeHoachView {
  const tran = nguonEtsy?.tranLuotNgay ?? CAU_HINH_KHO.tranLuotNgay
  const cuaEtsy = mucTieu.filter((m) => m.nguon === NGUON_ETSY)
  const chay = cuaEtsy.filter((m) => !m.tamDung)
  const chan = luotHomNay.find((l) => l.trangThai === 'bi_chan' && l.nguon === NGUON_ETSY)
  const dangNgat = nguonDangNgat(luotHomNay).has(NGUON_ETSY) && chan ? { luc: chan.luc, mucTieu: chan.mucTieu } : null
  return {
    tran,
    nghiMs: Math.max(nguonEtsy?.nghiGiuaLuotMs ?? CAU_HINH_KHO.nghiGiuaLuotMs, CAU_HINH_KHO.nghiGiuaLuotMs),
    daDung: luotHomNay.length,
    conLai: Math.max(0, tran - luotHomNay.length),
    dangNgat,
    keHoach: lapKeHoachThu(chay, luotHomNay, tran),
    mucTieu: [...mucTieu]
      .sort((a, b) => a.ma.localeCompare(b.ma))
      .map((m) => {
        const cua = luotHomNay.filter((l) => l.mucTieu === m.ma)
        return { ...m, trangThaiHomNay: cua[cua.length - 1]?.trangThai ?? null, soLuotHomNay: cua.length }
      }),
    luotHomNay,
  }
}

/** Tên cố định của mục tiêu lượt tìm hằng tháng (mỗi kho chỉ cần một mục như vậy). */
export const TEN_MUC_LUOT_TIM = 'lượt tìm hằng tháng'

/** Mỗi nguồn thu được những loại mục tiêu nào. Form chọn nguồn trước rồi mới chọn loại. */
export const LOAI_THEO_NGUON: Record<string, Array<{ loai: MucTieuRecord['loai']; nhan: string }>> = {
  [NGUON_ETSY]: [
    { loai: 'tim-kiem', nhan: 'Trang kết quả tìm của một cụm từ trên Etsy' },
    { loai: 'tiem', nhan: 'Sản phẩm của một tiệm Etsy' },
  ],
  [NGUON_DATAFORSEO]: [
    { loai: 'tim-kiem', nhan: 'Trang kết quả Google Shopping của một cụm tìm' },
    { loai: 'luot-tim', nhan: 'Lượt tìm hằng tháng của mọi cụm tìm đang chạy' },
  ],
  [NGUON_APIFY]: [{ loai: 'tiem', nhan: 'Sản phẩm của một tiệm Shopify' }],
  [NGUON_BRIGHTDATA]: [{ loai: 'tiem', nhan: 'Sản phẩm của một tiệm Shopify' }],
}

const NGUON_SHOPIFY = new Set<string>([NGUON_APIFY, NGUON_BRIGHTDATA])

/**
 * Mục tiêu khác đang thu cùng tiệm Shopify này bằng nguồn kia. Hai nguồn ghi cùng một file của tiệm trong ngày,
 * nên chạy cả hai là trả tiền hai lần và file sau đè file trước. null = không vướng.
 */
export function trungNguonShopify(moi: MucTieuRecord, mucTieu: MucTieuRecord[]): MucTieuRecord | null {
  if (moi.tamDung || moi.loai !== 'tiem' || !NGUON_SHOPIFY.has(moi.nguon)) return null
  return mucTieu.find((m) => m.ma !== moi.ma && m.nguon !== moi.nguon && NGUON_SHOPIFY.has(m.nguon) && m.loai === 'tiem' && m.ten === moi.ten && !m.tamDung) ?? null
}

export interface OMucTieu {
  ma: string
  /** Nguồn thu: 'etsy' (mặc định), 'dataforseo', 'apify' hoặc 'brightdata'. */
  nguon?: string
  loai: string
  /** Với loại tiệm: mã tiệm trong TiemTheoDoi. Với loại tìm kiếm: cụm từ. */
  ten: string
  nong: boolean
  tamDung: boolean
}

export type KetQuaKiemMucTieu = { ok: true; mucTieu: MucTieuRecord } | { ok: false; loi: string }

/**
 * Kiểm form mục tiêu thu. Loại phải hợp với nguồn: Etsy thu tiệm Etsy và cụm tìm; DataForSEO thu cụm tìm
 * Google Shopping và lượt tìm hằng tháng; Apify và Bright Data thu tiệm sàn Shopify đã khai tên miền.
 */
export function kiemTraMucTieu(o: OMucTieu, tiem: TiemTheoDoiRecord[]): KetQuaKiemMucTieu {
  const loi = (cau: string): KetQuaKiemMucTieu => ({ ok: false, loi: cau })
  if (!laMa(o.ma)) return loi('Mã mục tiêu chỉ gồm chữ không dấu, số và gạch nối. Ví dụ: M01.')
  const nguon = o.nguon === undefined || o.nguon === '' ? NGUON_ETSY : o.nguon
  if (!(nguon in LOAI_THEO_NGUON)) return loi('Chọn nguồn thu: Etsy, DataForSEO, Apify hoặc Bright Data.')
  if (nguon !== NGUON_ETSY) {
    const tenNguon = nguon === NGUON_BRIGHTDATA ? 'Bright Data' : 'Apify'
    if (!LOAI_THEO_NGUON[nguon].some((x) => x.loai === o.loai)) {
      return loi(NGUON_SHOPIFY.has(nguon) ? `${tenNguon} chỉ thu sản phẩm của một tiệm Shopify. Chọn loại đó rồi chọn tiệm.` : 'DataForSEO thu hai thứ: trang kết quả Google Shopping của một cụm tìm, hoặc lượt tìm hằng tháng. Chọn một trong hai.')
    }
    const chung = { ma: o.ma, nguon, nong: o.nong, lanThuCuoi: null, tamDung: o.tamDung }
    if (o.loai === 'luot-tim') return { ok: true, mucTieu: { ...chung, ten: TEN_MUC_LUOT_TIM, loai: 'luot-tim', nong: false } }
    if (o.loai === 'tim-kiem') {
      const cum = o.ten.replace(/\s+/g, ' ').trim().toLowerCase()
      if (cum === '') return loi('Thiếu cụm tìm cần thu.')
      if (cum.length > 120) return loi('Cụm tìm dài quá 120 ký tự.')
      return { ok: true, mucTieu: { ...chung, ten: cum, loai: 'tim-kiem' } }
    }
    const maTiem = o.ten.trim()
    const t = tiem.find((x) => x.ma === maTiem)
    if (!t) return loi('Chọn một tiệm trong danh sách. Chưa có thì thêm tiệm ở trang Tiệm theo dõi trước, nơi bán chọn Shopify.')
    if (t.san !== SAN_SHOPIFY) return loi(`Tiệm ${t.ten} không khai là tiệm Shopify nên bộ thu ${tenNguon} không lấy được. Sửa nơi bán của tiệm ở trang Tiệm theo dõi nếu đó đúng là web dựng bằng Shopify.`)
    if (chuanHoaTenMien(t.maNgoai) === null) return loi(`Tiệm ${t.ten} chưa có tên miền shop hợp lệ. Sửa ô địa chỉ web của tiệm ở trang Tiệm theo dõi rồi quay lại.`)
    return { ok: true, mucTieu: { ...chung, ten: t.ma, loai: 'tiem' } }
  }
  if (o.loai !== 'tiem' && o.loai !== 'tim-kiem') return loi('Chọn thứ cần thu: sản phẩm của một tiệm Etsy, hoặc trang kết quả tìm của một cụm từ.')
  let ten = o.ten.replace(/\s+/g, ' ').trim()
  if (o.loai === 'tiem') {
    const t = tiem.find((x) => x.ma === ten)
    if (!t) return loi('Chọn một tiệm trong danh sách. Chưa có thì thêm tiệm ở trang Tiệm theo dõi trước.')
    if (t.san !== 'etsy') return loi(`Tiệm ${t.ten} không bán trên Etsy nên bộ thu Etsy không lấy được. Số của tiệm này đi qua nhập tay hoặc file CSV.`)
    if (!t.maNgoai || t.maNgoai.trim() === '') return loi(`Tiệm ${t.ten} chưa có tên shop Etsy. Sửa tiệm ở trang Tiệm theo dõi rồi quay lại.`)
  } else {
    ten = ten.toLowerCase()
    if (ten === '') return loi('Thiếu cụm từ cần thu.')
    if (ten.length > 120) return loi('Cụm từ dài quá 120 ký tự.')
  }
  return { ok: true, mucTieu: { ma: o.ma, nguon: NGUON_ETSY, ten, loai: o.loai, nong: o.nong, lanThuCuoi: null, tamDung: o.tamDung } }
}

/** Kiểm hai ô trần lượt gọi và thời gian nghỉ của nguồn Etsy. */
export function kiemTraTran(tran: string, nghiMs: string): { ok: true; tran: number; nghiMs: number } | { ok: false; loi: string } {
  const t = docSoDem(tran)
  if (t === null || t < 1 || t > 10_000) return { ok: false, loi: 'Trần lượt gọi mỗi ngày phải là số nguyên từ 1 tới 10.000.' }
  const n = docSoDem(nghiMs)
  if (n === null || n < CAU_HINH_KHO.nghiGiuaLuotMs || n > 60_000) {
    return { ok: false, loi: `Thời gian nghỉ giữa hai lượt gọi phải từ ${CAU_HINH_KHO.nghiGiuaLuotMs} tới 60.000 mili giây.` }
  }
  return { ok: true, tran: t, nghiMs: n }
}

/** Nguồn Etsy mặc định, tạo khi người dùng thêm mục tiêu đầu tiên (MucTieuThu và LuotGoi cần dòng Nguon này). */
export function nguonEtsyMacDinh(): NguonRecord {
  return {
    ma: NGUON_ETSY,
    ten: 'Etsy Open API',
    bangChung: 'cua_hang_khac',
    cachLay: 'api',
    loaiSo: 'do_duoc',
    nhip: 'moi_ngay',
    chiPhiThang: 0,
    phutMoiTuan: 0,
    dieuKhoan: 'Thu qua Etsy Open API v3 bằng khoá của chính tiệm. Tự đọc Etsy API Terms of Use rồi chép câu cho phép và ngày đọc vào đây.',
    dangDung: true,
    tranLuotNgay: CAU_HINH_KHO.tranLuotNgay,
    nghiGiuaLuotMs: CAU_HINH_KHO.nghiGiuaLuotMs,
  }
}

export function maMucTieuKeTiep(mucTieu: Array<{ ma: string }>): string {
  const so = mucTieu.map((m) => m.ma.match(/^M(\d+)$/)).flatMap((m) => (m ? [Number(m[1])] : []))
  return `M${String((so.length ? Math.max(...so) : 0) + 1).padStart(2, '0')}`
}

export interface GoiYMucTieu {
  loai: 'tiem' | 'tim-kiem'
  ten: string
  nhan: string
  ghiChu: string
  /** Nguồn thu nên dùng. Bỏ trống là Etsy. */
  nguon?: string
}

/**
 * Thứ kho đang có mà chưa nằm trong mục tiêu thu: tiệm sàn Etsy đã khai, và cụm từ đang có lượt tìm hoặc ảnh chụp tìm kiếm.
 * Chỉ là gợi ý để người dùng bấm thêm.
 */
export function goiYMucTieu(
  mucTieu: MucTieuRecord[],
  tiem: TiemTheoDoiRecord[],
  luotTim: LuotTimRecord[],
  thuHang: ThuHangRecord[],
): GoiYMucTieu[] {
  const daCo = new Set(mucTieu.map((m) => `${m.loai}|${m.ten.toLowerCase()}`))
  const ra: GoiYMucTieu[] = []
  for (const t of tiem) {
    if (t.san !== 'etsy' || daCo.has(`tiem|${t.ma.toLowerCase()}`)) continue
    ra.push({ loai: 'tiem', ten: t.ma, nhan: t.ten, ghiChu: t.maNgoai ? `shop ${t.maNgoai}` : 'chưa có tên shop Etsy' })
  }
  for (const t of tiem) {
    if (t.san !== SAN_SHOPIFY || daCo.has(`tiem|${t.ma.toLowerCase()}`)) continue
    ra.push({ loai: 'tiem', ten: t.ma, nhan: t.ten, ghiChu: t.maNgoai ? `shop Shopify ${t.maNgoai}, thu bằng Apify hoặc Bright Data` : 'chưa có tên miền shop', nguon: NGUON_APIFY })
  }
  const cacCum = [...new Set([...luotTim.map((x) => x.tuKhoa), ...thuHang.map((x) => x.tuKhoa)])].sort()
  for (const cum of cacCum) {
    if (daCo.has(`tim-kiem|${cum.toLowerCase()}`)) continue
    const cua = luotTim.filter((x) => x.tuKhoa === cum).sort((a, b) => b.thang.localeCompare(a.thang) || a.nguon.localeCompare(b.nguon))
    const moiNhat = cua[0]
    const soNgayChup = new Set(thuHang.filter((x) => x.tuKhoa === cum).map((x) => x.ngay)).size
    const phan = [
      moiNhat ? `${String(moiNhat.luotTim).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} lượt tìm tháng ${moiNhat.thang.slice(5)}/${moiNhat.thang.slice(0, 4)}` : null,
      soNgayChup > 0 ? `${soNgayChup} ngày có ảnh chụp tìm kiếm` : 'chưa có ảnh chụp tìm kiếm',
    ].filter(Boolean)
    ra.push({ loai: 'tim-kiem', ten: cum, nhan: cum, ghiChu: phan.join(' · ') })
  }
  return ra
}

export interface DuLieuLuotThu {
  mucTieu: MucTieuRecord[]
  tiem: TiemTheoDoiRecord[]
  nguonEtsy: NguonRecord | null
}

/** Đổi dòng MucTieuThu thành mục tiêu của bộ thu Etsy. Mục tạm dừng và mục của nguồn khác bị bỏ. */
export function mucTieuEtsy(mucTieu: MucTieuRecord[], tiem: TiemTheoDoiRecord[]): EtsyTarget[] {
  return mucTieu
    .filter((m) => m.nguon === NGUON_ETSY && !m.tamDung)
    .sort((a, b) => a.ma.localeCompare(b.ma))
    .map((m) => {
      const chung = { ma: m.ma, nguon: m.nguon, ten: m.ten, nong: m.nong, lanThuCuoi: m.lanThuCuoi }
      if (m.loai !== 'tiem') return { ...chung, loai: 'tim-kiem' as const }
      // Với mục tiêu loại tiệm, `ten` là mã tiệm trong TiemTheoDoi; tên shop Etsy nằm ở cột maNgoai.
      const t = tiem.find((x) => x.ma === m.ten)
      return { ...chung, loai: 'tiem' as const, maTiem: t?.ma, maNgoai: t?.maNgoai ?? t?.ten ?? m.ten }
    })
}

/**
 * Một lượt thu Etsy: lấy mục tiêu đang chạy, trần và nhịp nghỉ của nguồn, rồi gọi bộ thu.
 * Trả null khi chưa có mục tiêu nào (không gọi lượt nào).
 */
export async function chayLuotThuEtsy(
  duLieu: DuLieuLuotThu,
  apiKey: string | undefined,
  fetcher: EtsyFetch,
  writer: RawWriter,
  so: SoLuotGoi,
  ngay: string,
  nghi?: (ms: number) => Promise<void>,
): Promise<KetQuaThuEtsy | null> {
  const targets = mucTieuEtsy(duLieu.mucTieu, duLieu.tiem)
  if (targets.length === 0) return null
  return thuEtsy(targets, apiKey, fetcher, writer, so, {
    ngay,
    tran: duLieu.nguonEtsy?.tranLuotNgay,
    nghiMs: duLieu.nguonEtsy?.nghiGiuaLuotMs,
    nghi,
  })
}
