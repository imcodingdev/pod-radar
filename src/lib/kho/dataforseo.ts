import { CAU_HINH_KHO } from './cauHinh'
import { ghiCsv, slugHoa } from './csv'
import type { RawWriter } from './etsy'
import { nguonDangNgat, xepUuTien, type MucTieuThu, type SoLuotGoi, type SoViecCho, type TrangThaiLuot, type ViecCho } from './nganSach'
import { soNgayGiua } from './phanTich'
import { cheBiMat, chu, doLaRaCent, goiCoHan, laDoiTuong, mang, nghiThat, soHoacNull, type HttpFetch, type Json, type KetQuaThuNguon } from './thuChung'

// Bộ thu DataForSEO: trang kết quả Google Shopping của một cụm tìm (hàng đợi task_post → tasks_ready → task_get)
// và lượt tìm hằng tháng của Google Ads (search_volume/live).
// File này thuần: `fetch`, chỗ ghi file, sổ lượt gọi, sổ việc chờ và hàm nghỉ đều nhận qua tham số.
// Bộ thu chỉ GHI FILE THÔ vào thi-truong-tho/; bộ nạp mới là thứ đưa số vào kho.
// Hình dạng trả lời lấy từ tài liệu đọc ngày 28/12/2026, CHƯA kiểm bằng lượt gọi thật: trường thiếu thì để trống.

export const NGUON_DATAFORSEO = 'dataforseo'
export const GOC_DATAFORSEO = 'https://api.dataforseo.com'
/** Giá trị cột `san` của các dòng thứ hạng lấy từ Google Shopping. */
export const SAN_GOOGLE_SHOPPING = 'google-shopping'
/** Tám cột bộ nạp đang đọc, thêm cột `san` ở cuối để thứ hạng Google Shopping không trộn với thứ hạng Etsy. */
export const COT_FILE_TIM_KIEM_CO_SAN = ['tuKhoa', 'viTri', 'maSanPham', 'maTiem', 'ten', 'gia', 'soDanhGia', 'quangCao', 'san']
export const COT_FILE_LUOT_TIM = ['tuKhoa', 'thang', 'luotTim']

const DUONG_DANG = '/v3/merchant/google/products/task_post'
const DUONG_SAN = '/v3/merchant/google/products/tasks_ready'
const DUONG_LAY = '/v3/merchant/google/products/task_get/advanced/'
const DUONG_LUOT_TIM = '/v3/keywords_data/google_ads/search_volume/live'

export interface DataForSeoTarget extends MucTieuThu {
  /** 'tim-kiem': `ten` là cụm tìm trên Google Shopping · 'luot-tim': lượt tìm hằng tháng của mọi cụm đang chạy. */
  loai: 'tim-kiem' | 'luot-tim'
  /** Mục tạm dừng không được đăng việc mới; việc đã đăng (đã trả tiền) của nó vẫn được lấy về. */
  tamDung?: boolean
}

export interface KhoaDataForSeo {
  login: string | undefined
  password: string | undefined
}

export interface TuyChonThuDataForSeo {
  /** Ngày thu, dạng 2026-12-28. */
  ngay: string
  /** Trần lượt gọi tính tiền mỗi ngày của nguồn này. */
  tran?: number
  nghi?: (ms: number) => Promise<void>
  nghiMs?: number
  hanMs?: number
  goc?: string
  /** Khoảng cách giữa hai lượt hỏi tasks_ready, không thấp hơn mức trong cauHinh.ts. */
  hoiLaiMs?: number
  /** Tổng thời gian chờ việc sẵn. */
  tranChoMs?: number
}

export interface KetQuaThuDataForSeo extends KetQuaThuNguon {
  /** Tổng trường `cost` (USD) của các lượt gọi trong lần chạy này. */
  chiPhiUsd: number
  /** Số lượt POST đăng việc đã gửi (để kiểm "không trả tiền hai lần"). */
  soPostDangViec: number
}

/** Kiểm khoá trước khi gọi bất cứ lượt nào. Trả câu báo lỗi, hoặc null nếu đủ hai phần. */
export function kiemTraKhoaDataForSeo(login: string | undefined, password: string | undefined): string | null {
  if (!login || !login.trim() || !password || !password.trim()) {
    return 'Chưa có khoá DataForSEO. Mở file .env và điền DATAFORSEO_LOGIN, DATAFORSEO_PASSWORD (login và mật khẩu API ở thẻ API Access của DataForSEO, không phải mật khẩu tài khoản) rồi chạy lại.'
  }
  return null
}

export function headerBasic(login: string, password: string): string {
  return `Basic ${Buffer.from(`${login}:${password}`, 'utf8').toString('base64')}`
}

export type NguyenNhanChan = 'sai_khoa' | 'het_tien' | 'qua_nhip'

/** Đọc mã HTTP và mã `status_code` trong thân ra nguyên nhân phải dừng cả lượt. null = không phải ba nguyên nhân này. */
export function nguyenNhanChanDataForSeo(http: number, ma: number | null): NguyenNhanChan | null {
  if (http === 401 || ma === 40100) return 'sai_khoa'
  if (http === 402 || ma === 40200 || ma === 40210) return 'het_tien'
  if (http === 429 || ma === 40202 || ma === 40209) return 'qua_nhip'
  return null
}

const CAU_CHAN: Record<NguyenNhanChan, string> = {
  sai_khoa:
    'DataForSEO từ chối vì sai khoá. Xem lại DATAFORSEO_LOGIN và DATAFORSEO_PASSWORD trong file .env: phải là login và mật khẩu API ở thẻ API Access, không phải mật khẩu tài khoản.',
  het_tien: 'DataForSEO báo tài khoản hết tiền. Nạp thêm tiền ở trang DataForSEO rồi chạy lại.',
  qua_nhip: 'DataForSEO báo gọi quá nhịp cho phép.',
}

export interface DongShopping {
  tuKhoa: string
  viTri: number | ''
  maSanPham: string
  maTiem: string
  ten: string
  gia: number
  soDanhGia: number | ''
  quangCao: 'khong'
  san: string
  [cot: string]: string | number
}

export interface KetQuaDocShopping {
  dong: DongShopping[]
  /** Item bị bỏ vì tiền tệ khác USD (bộ thu không đổi tiền). */
  boKhacTien: number
  boThieuGia: number
  boThieuMa: number
}

/**
 * Đọc `tasks[0].result[0].items[]` của task_get ra các dòng file tìm kiếm. Chỉ lấy item `google_shopping_serp`.
 * Mã sản phẩm mang tiền tố `gs-` để không bao giờ trùng mã listing của Etsy trong cùng ngày, cùng cụm.
 */
export function docKetQuaShopping(viec: unknown, tuKhoa: string): KetQuaDocShopping {
  const kq: KetQuaDocShopping = { dong: [], boKhacTien: 0, boThieuGia: 0, boThieuMa: 0 }
  const ketQua = laDoiTuong(viec) ? mang(viec.result)[0] : undefined
  for (const it of mang(ketQua?.items)) {
    if (it.type !== 'google_shopping_serp') continue
    const tienTe = chu(it.currency).trim().toUpperCase()
    if (tienTe !== 'USD') {
      kq.boKhacTien += 1
      continue
    }
    const gia = doLaRaCent(it.price)
    if (gia === '') {
      kq.boThieuGia += 1
      continue
    }
    const ma = chu(it.product_id).trim() || chu(it.data_docid).trim() || chu(it.gid).trim()
    if (ma === '') {
      kq.boThieuMa += 1
      continue
    }
    const hang = soHoacNull(it.rank_absolute)
    const danhGia = soHoacNull(it.reviews_count)
    kq.dong.push({
      tuKhoa,
      viTri: hang === null ? '' : Math.round(hang),
      maSanPham: `gs-${ma}`,
      maTiem: slugHoa(chu(it.seller)),
      ten: chu(it.title),
      gia,
      soDanhGia: danhGia === null ? '' : Math.round(danhGia),
      quangCao: 'khong',
      san: SAN_GOOGLE_SHOPPING,
    })
  }
  // Bộ nạp tính vị trí tự nhiên theo thứ tự dòng: xếp theo thứ hạng, dòng thiếu hạng xuống cuối.
  kq.dong.sort((a, b) => (a.viTri === '' ? 1e9 : a.viTri) - (b.viTri === '' ? 1e9 : b.viTri))
  return kq
}

export interface DongLuotTim {
  tuKhoa: string
  thang: string
  luotTim: number
  [cot: string]: string | number
}

/** Đọc `tasks[0].result[]` của search_volume ra từng dòng tháng. Tháng thiếu số thì bỏ, KHÔNG thành 0. */
export function docLuotTimDataForSeo(viec: unknown): DongLuotTim[] {
  const ra: DongLuotTim[] = []
  if (!laDoiTuong(viec)) return ra
  for (const r of mang(viec.result)) {
    const tuKhoa = chu(r.keyword).trim().toLowerCase()
    if (tuKhoa === '') continue
    for (const m of mang(r.monthly_searches)) {
      const nam = soHoacNull(m.year)
      const thang = soHoacNull(m.month)
      const luot = soHoacNull(m.search_volume)
      if (nam === null || thang === null || luot === null) continue
      if (!Number.isInteger(nam) || !Number.isInteger(thang) || thang < 1 || thang > 12 || nam < 2000 || nam > 2100 || luot < 0) continue
      ra.push({ tuKhoa, thang: `${nam}-${String(thang).padStart(2, '0')}`, luotTim: Math.round(luot) })
    }
  }
  return ra.sort((a, b) => a.tuKhoa.localeCompare(b.tuKhoa) || a.thang.localeCompare(b.thang))
}

/** Cụm hợp lệ cho search_volume: tối đa 80 ký tự và 10 từ. */
export function cumHopLeLuotTim(cum: string): boolean {
  const gon = cum.trim()
  return gon !== '' && gon.length <= CAU_HINH_KHO.dataforseoKyTuMoiCum && gon.split(/\s+/).length <= CAU_HINH_KHO.dataforseoTuMoiCum
}

function tienUsd(so: number): string {
  const tron = so.toFixed(4).replace(/0+$/, '').replace(/\.$/, '')
  return `$${tron.includes('.') ? tron.padEnd(tron.indexOf('.') + 4, '0') : tron}`
}

/** Quá nhịp thì phải nghỉ; sai khoá và hết tiền thì khách sửa được ngay nên không khoá nguồn tới hôm sau. */
function trangThaiChan(ly: NguyenNhanChan): 'bi_chan' | 'bi_tu_choi' {
  return ly === 'qua_nhip' ? 'bi_chan' : 'bi_tu_choi'
}

function cauDung(ly: NguyenNhanChan, ngay: string): string {
  return ly === 'qua_nhip' ? `Dừng cả lượt DataForSEO, nghỉ tới hết ngày ${ngay}.` : 'Dừng cả lượt DataForSEO. Sửa xong thì thu lại được ngay.'
}

/** Việc đã gửi mà không nhận được mã: nhận lại bằng `tag` khi dịch vụ báo xong. Chỉ giữ trong ngày. */
const CHUA_RO_MA = 'chua-ro-ma:'

type KetQuaLuot = { loai: 'ok'; than: Json } | { loai: 'loi'; /** Không rõ dịch vụ đã nhận và tính tiền chưa. */ khongRo?: boolean } | { loai: 'bi_chan' } | { loai: 'bi_tu_choi' } | { loai: 'het_tran' }

/**
 * Một lượt thu DataForSEO.
 * - Lấy các việc đang chờ TRƯỚC; cụm nào còn việc chờ thì không đăng lại (không trả tiền hai lần).
 * - Mỗi POST đăng việc, mỗi task_get, mỗi lượt search_volume ghi một dòng sổ TRƯỚC khi gọi và tính vào trần ngày.
 *   tasks_ready không tốn tiền nên không ghi sổ.
 * - Quá nhịp: dừng cả lượt, dòng bi_chan trong sổ là mốc nghỉ tới hết ngày.
 * - Sai khoá, hết tiền: dừng cả lượt, ghi bi_tu_choi; sửa xong thì thu lại được ngay trong ngày.
 * - Lỗi mạng, hết giờ, 5xx: bỏ mục đó, đi tiếp.
 */
export async function thuDataForSeo(
  targets: DataForSeoTarget[],
  khoa: KhoaDataForSeo,
  fetcher: HttpFetch,
  writer: RawWriter,
  so: SoLuotGoi,
  soViec: SoViecCho,
  tuyChon: TuyChonThuDataForSeo,
): Promise<KetQuaThuDataForSeo> {
  const loiKhoa = kiemTraKhoaDataForSeo(khoa.login, khoa.password)
  if (loiKhoa) throw new Error(loiKhoa)
  const login = (khoa.login as string).trim()
  const password = (khoa.password as string).trim()
  const uyQuyen = headerBasic(login, password)
  const biMat = [uyQuyen, uyQuyen.slice(6), password, login]
  const sach = (cau: string) => cheBiMat(cau, biMat)

  const { ngay } = tuyChon
  const tran = tuyChon.tran ?? CAU_HINH_KHO.dataforseoTranLuotNgay
  const nghi = tuyChon.nghi ?? nghiThat
  const nghiMs = Math.max(tuyChon.nghiMs ?? CAU_HINH_KHO.nghiGiuaLuotMs, CAU_HINH_KHO.nghiGiuaLuotMs)
  const hanMs = tuyChon.hanMs ?? CAU_HINH_KHO.hanMoiLuotMs
  const goc = tuyChon.goc ?? GOC_DATAFORSEO
  const hoiLaiMs = Math.max(tuyChon.hoiLaiMs ?? CAU_HINH_KHO.dataforseoHoiLaiMs, CAU_HINH_KHO.dataforseoHoiLaiMs)
  const tranChoMs = tuyChon.tranChoMs ?? CAU_HINH_KHO.dataforseoTranChoMs

  const homNay = (await so.luotTrongNgay(ngay)).filter((l) => l.nguon === NGUON_DATAFORSEO)
  const kq: KetQuaThuDataForSeo = { trangThai: 'xong', daGoi: 0, file: [], conCho: 0, thongBao: [], chiPhiUsd: 0, soPostDangViec: 0 }
  const bao = (cau: string) => kq.thongBao.push(sach(cau))

  const theoMa = new Map(targets.map((t) => [t.ma, t]))
  const cumDangChay = targets.filter((t) => t.loai === 'tim-kiem' && !t.tamDung)
  const mucLuotTim = targets.find((t) => t.loai === 'luot-tim' && !t.tamDung) ?? null

  // ---- Việc đang chờ từ các lần chạy trước ----
  const cho: ViecCho[] = []
  for (const v of await soViec.danhSach(NGUON_DATAFORSEO)) {
    if (v.ma.startsWith(CHUA_RO_MA) && v.ngayDang !== ngay) {
      await soViec.xoa(v.ma)
    } else if (soNgayGiua(ngay, v.ngayDang) > CAU_HINH_KHO.dataforseoGiuViecNgay) {
      await soViec.xoa(v.ma)
      bao(`"${v.tuKhoa}": việc đăng ngày ${v.ngayDang} đã quá ${CAU_HINH_KHO.dataforseoGiuViecNgay} ngày, DataForSEO không còn giữ kết quả. Bỏ việc cũ, cụm này được đăng lại.`)
    } else if (!theoMa.has(v.mucTieu)) {
      await soViec.xoa(v.ma)
      bao(`"${v.tuKhoa}": mục tiêu ${v.mucTieu} không còn trong kho nên bỏ việc đang chờ của nó.`)
    } else {
      cho.push(v)
    }
  }
  const coViecCho = new Set(cho.map((v) => v.mucTieu))
  const canDang = xepUuTien(cumDangChay.filter((t) => t.lanThuCuoi !== ngay && !coViecCho.has(t.ma)))
  const luotTimToiLuot =
    mucLuotTim !== null && (mucLuotTim.lanThuCuoi ?? '').slice(0, 7) !== ngay.slice(0, 7) && !homNay.some((l) => l.mucTieu === mucLuotTim.ma && l.trangThai !== 'bi_tu_choi')
  const tongToiLuot = new Set([...canDang.map((t) => t.ma), ...cho.map((v) => v.mucTieu)]).size + (luotTimToiLuot ? 1 : 0)
  let daXong = 0
  const dong = () => {
    kq.conCho = Math.max(0, tongToiLuot - daXong)
    if (kq.trangThai === 'het_tran') bao(`Đã hết trần ${tran} lượt gọi DataForSEO của ngày ${ngay}. Còn ${kq.conCho} mục chờ, mai chạy lại.`)
    if (kq.trangThai === 'bi_chan' || kq.trangThai === 'bi_tu_choi') bao(`Còn ${kq.conCho} mục chờ.`)
    if (kq.daGoi > 0) bao(`DataForSEO báo lượt này tốn ${tienUsd(kq.chiPhiUsd)}`)
    return kq
  }

  if (nguonDangNgat(homNay).has(NGUON_DATAFORSEO)) {
    kq.trangThai = 'bi_chan'
    kq.conCho = tongToiLuot
    bao(`DataForSEO đã từ chối một lượt trong ngày ${ngay}. Nghỉ tới hết ngày, không gọi lượt nào. Còn ${tongToiLuot} mục chờ.`)
    return kq
  }

  let daDung = homNay.length
  const headers: Record<string, string> = { Authorization: uyQuyen, 'Content-Type': 'application/json' }

  /** Một lượt gọi tính tiền: ghi sổ trước, gọi, đọc mã trong thân. */
  const goiTinhTien = async (maMucTieu: string, ten: string, method: 'GET' | 'POST', duong: string, than?: unknown): Promise<KetQuaLuot> => {
    if (daDung >= tran) return { loai: 'het_tran' }
    if (kq.daGoi > 0) await nghi(nghiMs)
    const id = await so.ghiTruoc({ ngay, nguon: NGUON_DATAFORSEO, mucTieu: maMucTieu, trangThai: 'giu_cho', luc: new Date().toISOString() })
    daDung += 1
    kq.daGoi += 1
    const dongSo = async (trangThai: TrangThaiLuot, thongBao?: string) => {
      await so.capNhat(id, trangThai)
      if (thongBao) bao(thongBao)
    }
    const tra = await goiCoHan(fetcher, `${goc}${duong}`, { method, headers, body: than === undefined ? undefined : JSON.stringify(than) }, hanMs)
    if (tra.loai === 'loi_mang') {
      await dongSo('loi', `${ten}: không gọi được DataForSEO (${tra.lyDo}). Bỏ mục này.`)
      return { loai: 'loi', khongRo: !tra.chuaGui }
    }
    if (tra.loai === 'het_gio') {
      await dongSo('loi', `${ten}: DataForSEO không trả lời trong ${Math.round(hanMs / 1000)} giây. Bỏ mục này.`)
      return { loai: 'loi', khongRo: true }
    }
    const body = laDoiTuong(tra.than) ? tra.than : null
    const chiPhi = soHoacNull(body?.cost)
    if (chiPhi !== null && chiPhi > 0) kq.chiPhiUsd += chiPhi
    const maTren = soHoacNull(body?.status_code)
    const maViec = mang(body?.tasks).map((t) => soHoacNull(t.status_code))
    const chan = nguyenNhanChanDataForSeo(tra.status, maTren) ?? maViec.map((m) => nguyenNhanChanDataForSeo(200, m)).find((x) => x !== null) ?? null
    if (chan) {
      const maGay = [maTren, ...maViec].find((m) => m !== null && nguyenNhanChanDataForSeo(200, m) !== null)
      const maBao = maGay !== undefined && maGay !== null ? `mã ${maGay}` : `mã HTTP ${tra.status}`
      await dongSo(trangThaiChan(chan), `${CAU_CHAN[chan]} (${maBao}) ${cauDung(chan, ngay)}`)
      return { loai: trangThaiChan(chan) }
    }
    if (!tra.ok) {
      await dongSo('loi', `${ten}: DataForSEO trả mã HTTP ${tra.status}. Bỏ mục này.`)
      return { loai: 'loi', khongRo: tra.status >= 500 }
    }
    if (body === null) {
      await dongSo('loi', `${ten}: DataForSEO trả về thứ không đọc được. Bỏ mục này.`)
      return { loai: 'loi', khongRo: true }
    }
    if (maTren !== null && maTren !== 20000) {
      await dongSo('loi', `${ten}: DataForSEO trả mã ${maTren} (${chu(body.status_message).slice(0, 160)}). Bỏ mục này.`)
      return { loai: 'loi' }
    }
    await dongSo('xong')
    return { loai: 'ok', than: body }
  }

  /** Dừng cả lượt khi một lượt gọi bị từ chối hoặc chạm trần. */
  const phaiDung = (loai: KetQuaLuot['loai']): boolean => {
    if (loai !== 'bi_chan' && loai !== 'bi_tu_choi' && loai !== 'het_tran') return false
    kq.trangThai = loai
    return true
  }

  // ---- Đăng các cụm tới lượt: một POST cho tối đa 100 cụm ----
  for (let i = 0; i < canDang.length; i += CAU_HINH_KHO.dataforseoViecMoiPost) {
    const lo = canDang.slice(i, i + CAU_HINH_KHO.dataforseoViecMoiPost)
    const than = lo.map((t) => ({
      keyword: t.ten,
      location_code: CAU_HINH_KHO.dataforseoMaVung,
      language_code: CAU_HINH_KHO.dataforseoNgonNgu,
      depth: CAU_HINH_KHO.dataforseoDoSau,
      priority: 2,
      tag: t.ma,
    }))
    const tenLo = lo.length === 1 ? `"${lo[0].ten}"` : `${lo.length} cụm (${lo[0].ma} tới ${lo[lo.length - 1].ma})`
    const luot = await goiTinhTien(lo[0].ma, `Đăng ${tenLo}`, 'POST', DUONG_DANG, than)
    if (luot.loai !== 'het_tran') kq.soPostDangViec += 1
    if (phaiDung(luot.loai)) return dong()
    if (luot.loai !== 'ok') {
      if (luot.loai === 'loi' && luot.khongRo) {
        // Dịch vụ có thể đã nhận và tính tiền: nhớ lại để hôm nay không đăng lần hai.
        for (const t of lo) {
          const moi: ViecCho = { ma: `${CHUA_RO_MA}${t.ma}:${ngay}`, nguon: NGUON_DATAFORSEO, mucTieu: t.ma, tuKhoa: t.ten, ngayDang: ngay, luc: new Date().toISOString() }
          await soViec.them(moi)
          cho.push(moi)
        }
        bao(`${tenLo}: chưa rõ DataForSEO đã nhận hay chưa nên hôm nay không đăng lại, để không trả tiền hai lần.`)
      }
      continue
    }
    const viec = mang(luot.than.tasks)
    const daKhop = new Set<string>()
    for (const [viTri, v] of viec.entries()) {
      const tag = laDoiTuong(v.data) ? chu(v.data.tag) : ''
      const t = (tag && lo.find((x) => x.ma === tag)) || lo[viTri]
      if (!t || daKhop.has(t.ma)) continue
      daKhop.add(t.ma)
      const ma = soHoacNull(v.status_code)
      const id = chu(v.id).trim()
      if ((ma === 20100 || ma === 20000) && id !== '') {
        // Ghi sổ việc chờ NGAY sau khi đăng: máy tắt giữa chừng thì lần sau vẫn lấy được, không đăng lại.
        const moi: ViecCho = { ma: id, nguon: NGUON_DATAFORSEO, mucTieu: t.ma, tuKhoa: t.ten, ngayDang: ngay, luc: new Date().toISOString() }
        await soViec.them(moi)
        cho.push(moi)
      } else {
        bao(`"${t.ten}": DataForSEO không nhận việc này (mã ${ma ?? 'không rõ'}: ${chu(v.status_message).slice(0, 160)}). Bỏ mục này.`)
      }
    }
    for (const t of lo) {
      if (!daKhop.has(t.ma)) bao(`"${t.ten}": DataForSEO không trả mã việc cho cụm này. Bỏ mục này.`)
    }
  }

  // ---- Lượt tìm hằng tháng: mỗi tháng lịch tối đa một lần ----
  if (luotTimToiLuot && mucLuotTim) {
    const tatCa = [...new Set(cumDangChay.map((t) => t.ten.trim().toLowerCase()))].filter((x) => x !== '')
    const hopLe = tatCa.filter(cumHopLeLuotTim)
    const boDai = tatCa.filter((x) => !cumHopLeLuotTim(x))
    if (boDai.length > 0) {
      bao(`Lượt tìm: bỏ ${boDai.length} cụm dài quá ${CAU_HINH_KHO.dataforseoKyTuMoiCum} ký tự hoặc ${CAU_HINH_KHO.dataforseoTuMoiCum} từ: ${boDai.slice(0, 5).map((x) => `"${x.slice(0, 40)}"`).join(', ')}.`)
    }
    const gui = hopLe.slice(0, CAU_HINH_KHO.dataforseoToiDaCumLuotTim)
    if (hopLe.length > gui.length) bao(`Lượt tìm: chỉ gửi ${gui.length} cụm đầu, ${hopLe.length - gui.length} cụm còn lại để lượt sau.`)
    if (gui.length === 0) {
      bao('Lượt tìm: chưa có cụm tìm DataForSEO nào đang chạy nên không gọi. Thêm mục tiêu "cụm tìm Google Shopping" trước.')
      daXong += 1
    } else {
      const luot = await goiTinhTien(mucLuotTim.ma, 'Lượt tìm hằng tháng', 'POST', DUONG_LUOT_TIM, [
        { keywords: gui, location_code: CAU_HINH_KHO.dataforseoMaVung, language_code: CAU_HINH_KHO.dataforseoNgonNgu },
      ])
      if (phaiDung(luot.loai)) return dong()
      if (luot.loai === 'ok') {
        const viec = mang(luot.than.tasks)[0]
        const maViec = soHoacNull(viec?.status_code)
        if (viec && maViec !== null && maViec !== 20000) {
          bao(`Lượt tìm: DataForSEO trả mã ${maViec} (${chu(viec.status_message).slice(0, 160)}). Chưa ghi file, lượt sau thử lại.`)
        } else {
          const cacDong = docLuotTimDataForSeo(viec)
          if (cacDong.length === 0) {
            bao(`Lượt tìm: DataForSEO không trả số tháng nào cho ${gui.length} cụm đã gửi. Không ghi file.`)
          } else {
            const duongDan = `tu-khoa/quang-cao-dataforseo-${ngay}.csv`
            await writer.ghi(duongDan, ghiCsv(COT_FILE_LUOT_TIM, cacDong))
            kq.file.push(duongDan)
            bao(`Lượt tìm: ${cacDong.length} dòng tháng của ${new Set(cacDong.map((x) => x.tuKhoa)).size} cụm.`)
          }
          daXong += 1
          await so.danhDauDaThu(mucLuotTim.ma, ngay)
        }
      }
    }
  }

  // ---- Chờ việc sẵn rồi lấy về ----
  const daThu = new Set<string>()
  let daCho = 0
  let loiHoi = 0
  while (cho.some((v) => !daThu.has(v.ma))) {
    const hoi = await goiCoHan(fetcher, `${goc}${DUONG_SAN}`, { method: 'GET', headers }, hanMs)
    let san = new Set<string>()
    if (hoi.loai === 'tra') {
      const body = laDoiTuong(hoi.than) ? hoi.than : null
      const chan = nguyenNhanChanDataForSeo(hoi.status, soHoacNull(body?.status_code))
      if (chan) {
        // tasks_ready không tính tiền, nhưng bị từ chối ở đây vẫn phải để lại dấu trong sổ.
        const v = cho.find((x) => !daThu.has(x.ma)) as ViecCho
        const id = await so.ghiTruoc({ ngay, nguon: NGUON_DATAFORSEO, mucTieu: v.mucTieu, trangThai: 'giu_cho', luc: new Date().toISOString() })
        await so.capNhat(id, trangThaiChan(chan))
        bao(`${CAU_CHAN[chan]} ${cauDung(chan, ngay)}`)
        kq.trangThai = trangThaiChan(chan)
        break
      }
      const xong = mang(body?.tasks).flatMap((t) => mang(t.result))
      san = new Set(xong.map((r) => chu(r.id).trim()))
      for (const v of cho) {
        if (!v.ma.startsWith(CHUA_RO_MA)) continue
        const that = xong.find((r) => chu(r.tag) === v.mucTieu && !cho.some((x) => x.ma === chu(r.id).trim()))
        if (!that) continue
        await soViec.xoa(v.ma)
        v.ma = chu(that.id).trim()
        await soViec.them(v)
      }
      if (!hoi.ok || body === null) loiHoi += 1
    } else {
      loiHoi += 1
    }

    let dung = false
    for (const v of cho) {
      if (daThu.has(v.ma) || !san.has(v.ma)) continue
      daThu.add(v.ma)
      const luot = await goiTinhTien(v.mucTieu, `"${v.tuKhoa}"`, 'GET', `${DUONG_LAY}${encodeURIComponent(v.ma)}`)
      if (phaiDung(luot.loai)) {
        dung = true
        break
      }
      if (luot.loai !== 'ok') continue // việc vẫn nằm trong sổ chờ, lần chạy sau lấy lại
      const viec = mang(luot.than.tasks)[0]
      const maViec = soHoacNull(viec?.status_code)
      if (maViec === 40601 || maViec === 40602) {
        bao(`"${v.tuKhoa}": DataForSEO báo việc chưa xong (mã ${maViec}). Giữ trong sổ chờ, lần chạy sau lấy tiếp.`)
        continue
      }
      if (maViec !== null && maViec >= 40400 && maViec < 40500) {
        await soViec.xoa(v.ma)
        bao(`"${v.tuKhoa}": DataForSEO không còn việc này (mã ${maViec}). Bỏ khỏi sổ chờ, cụm này được đăng lại.`)
        continue
      }
      if (!viec || (maViec !== null && maViec !== 20000)) {
        bao(`"${v.tuKhoa}": DataForSEO trả mã ${maViec ?? 'không rõ'} cho việc này (${chu(viec?.status_message).slice(0, 160)}). Giữ trong sổ chờ.`)
        continue
      }
      const doc = docKetQuaShopping(viec, v.tuKhoa)
      const bo = [
        doc.boKhacTien > 0 ? `${doc.boKhacTien} dòng giá không tính bằng USD` : null,
        doc.boThieuGia > 0 ? `${doc.boThieuGia} dòng thiếu giá` : null,
        doc.boThieuMa > 0 ? `${doc.boThieuMa} dòng thiếu mã sản phẩm` : null,
      ].filter(Boolean)
      if (doc.dong.length === 0) {
        bao(`"${v.tuKhoa}": Google Shopping không có dòng nào dùng được${bo.length ? ` (bỏ ${bo.join(', ')})` : ''}. Không ghi file.`)
      } else {
        const duongDan = `tim-kiem/${ngay}/${SAN_GOOGLE_SHOPPING}--${slugHoa(v.tuKhoa) || slugHoa(v.mucTieu)}.csv`
        await writer.ghi(duongDan, ghiCsv(COT_FILE_TIM_KIEM_CO_SAN, doc.dong))
        kq.file.push(duongDan)
        if (bo.length) bao(`"${v.tuKhoa}": bỏ ${bo.join(', ')}; ghi ${doc.dong.length} dòng.`)
      }
      await soViec.xoa(v.ma)
      await so.danhDauDaThu(v.mucTieu, ngay)
      daXong += 1
    }
    if (dung) break
    if (!cho.some((v) => !daThu.has(v.ma))) break
    if (daCho + hoiLaiMs > tranChoMs) break
    await nghi(hoiLaiMs)
    daCho += hoiLaiMs
  }

  const chuaSan = (await soViec.danhSach(NGUON_DATAFORSEO)).length
  if (chuaSan > 0 && kq.trangThai === 'xong') {
    bao(
      `Còn ${chuaSan} việc DataForSEO chưa lấy được sau ${Math.round(daCho / 1000)} giây chờ${loiHoi > 0 ? ` (${loiHoi} lượt hỏi không đọc được)` : ''}. Đã nhớ lại: lần chạy sau lấy tiếp, KHÔNG đăng lại nên không trả tiền lần hai.`,
    )
  }
  return dong()
}
