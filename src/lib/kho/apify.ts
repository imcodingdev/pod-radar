import { CAU_HINH_KHO } from './cauHinh'
import { ghiCsv } from './csv'
import type { RawWriter } from './etsy'
import { COT_FILE_TIEM } from './kiemDong'
import { nguonDangNgat, xepUuTien, type MucTieuThu, type SoLuotGoi, type TrangThaiLuot } from './nganSach'
import { cheBiMat, chu, doLaRaCent, goiCoHan, laDoiTuong, mang, ngayTuThoiDiem, nghiThat, type HttpFetch, type Json, type KetQuaGoi, type KetQuaThuNguon } from './thuChung'

// Bộ thu Apify: chạy actor trovevault~shopify-products-scraper để đọc toàn bộ sản phẩm của một shop Shopify.
// File này thuần: `fetch`, chỗ ghi file, sổ lượt gọi, hàm nghỉ và đồng hồ đều nhận qua tham số.
// Bộ thu chỉ GHI FILE THÔ vào thi-truong-tho/tiem/; bộ nạp mới là thứ đưa số vào kho.
// Hình dạng trả lời lấy từ tài liệu đọc ngày 28/12/2026, CHƯA kiểm bằng lượt gọi thật: trường thiếu thì để trống.

export const NGUON_APIFY = 'apify'
export const GOC_APIFY = 'https://api.apify.com'
export const ACTOR_SHOPIFY = 'trovevault~shopify-products-scraper'
/** Giá trị cột `san` của tiệm mà bộ thu này đọc được. */
export const SAN_SHOPIFY = 'shopify'

export interface ApifyTarget extends MucTieuThu {
  /** Mã tiệm trong kho: thành tên file và cột maTiem. */
  maTiem: string
  /** Tên miền shop, đã hoặc chưa chuẩn hoá. */
  tenMien: string | null
}

export interface TuyChonThuApify {
  /** Ngày thu, dạng 2026-12-28. */
  ngay: string
  /** Trần số lần chạy actor mỗi ngày. */
  tran?: number
  nghi?: (ms: number) => Promise<void>
  nghiMs?: number
  /** Hạn của một lượt gọi. Lượt chờ giữ kết nối tới 60 giây nên hạn phải dài hơn thế. */
  hanMs?: number
  goc?: string
  /** Tổng thời gian chờ một lần chạy actor. */
  tranChoMs?: number
  /** Trần tiền của một lần chạy (maxTotalChargeUsd). */
  tranUsd?: number
  /** Số sản phẩm tối đa mỗi tiệm (maxProducts). */
  toiDaSanPham?: number
  /** Đồng hồ, tính bằng mili giây. Test thay bằng đồng hồ giả. */
  dongHo?: () => number
}

/** Kiểm token trước khi gọi bất cứ lượt nào. Trả câu báo lỗi, hoặc null nếu có token. */
export function kiemTraTokenApify(token: string | undefined): string | null {
  if (!token || !token.trim()) {
    return 'Chưa có token Apify. Mở file .env và điền APIFY_TOKEN (lấy ở Apify Console, mục Settings, thẻ API & Integrations) rồi chạy lại.'
  }
  return null
}

const NHAN_HOST = /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/

/**
 * Chuẩn hoá ô tên miền shop về `https://<host>`. Nhận `https://ten-shop.com/`, `ten-shop.com`,
 * `www.ten-shop.com/collections/all`. Thứ không phải tên miền hợp lệ thì trả null.
 */
export function chuanHoaTenMien(o: string | null | undefined): string | null {
  let s = (o ?? '').trim().toLowerCase()
  if (s === '' || /\s/.test(s)) return null
  const giaoThuc = s.match(/^([a-z][a-z0-9+.-]*):\/\//)
  if (giaoThuc) {
    if (giaoThuc[1] !== 'http' && giaoThuc[1] !== 'https') return null
    s = s.slice(giaoThuc[0].length)
  }
  const host = s.split(/[/?#]/)[0]
  if (host.includes('@') || host.includes(':')) return null // không nhận tài khoản hay cổng trong địa chỉ
  if (!NHAN_HOST.test(host)) return null
  return `https://${host}`
}

/** Giá của một sản phẩm, tính bằng cent: priceMin, thiếu thì price, thiếu nữa thì giá nhỏ nhất trong variants. */
export function giaSanPhamApify(sp: Json): number | '' {
  const dau = doLaRaCent(sp.priceMin)
  if (dau !== '') return dau
  const hai = doLaRaCent(sp.price)
  if (hai !== '') return hai
  const cacGia = mang(sp.variants)
    .map((v) => doLaRaCent(v.price))
    .filter((g): g is number => g !== '')
  return cacGia.length ? Math.min(...cacGia) : ''
}

export interface KetQuaDocApify {
  dong: Array<Record<string, string | number>>
  /** Sản phẩm không có cả productId lẫn handle. */
  boThieuMa: number
}

/** Đọc mảng dataset ra các dòng file tiệm. Trường thiếu thì để trống, không thành 0. */
export function docSanPhamApify(items: unknown, maTiem: string): KetQuaDocApify {
  const kq: KetQuaDocApify = { dong: [], boThieuMa: 0 }
  const daCo = new Set<string>()
  for (const sp of mang(items)) {
    const ma = chu(sp.productId).trim() || chu(sp.handle).trim()
    if (ma === '') {
      kq.boThieuMa += 1
      continue
    }
    if (daCo.has(ma)) continue
    daCo.add(ma)
    kq.dong.push({
      maTiem,
      maSanPham: ma,
      ten: chu(sp.title),
      gia: giaSanPhamApify(sp),
      soDanhGia: '', // actor không trả số đánh giá: để trống, không ghi 0
      banChay: '',
      luotThich: '',
      url: chu(sp.url),
      tienTe: chu(sp.currency).trim().toUpperCase(),
      ngayDang: ngayTuThoiDiem(sp.publishedAt),
    })
  }
  return kq
}

type NguyenNhan = 'sai_token' | 'het_tien' | 'khong_du_quyen' | 'qua_nhip'

function nguyenNhanChanApify(http: number): NguyenNhan | null {
  if (http === 401) return 'sai_token'
  if (http === 402) return 'het_tien'
  if (http === 403) return 'khong_du_quyen'
  if (http === 429) return 'qua_nhip'
  return null
}

const CAU_CHAN: Record<NguyenNhan, string> = {
  sai_token: 'Apify từ chối vì sai token (mã 401). Xem lại APIFY_TOKEN trong file .env.',
  het_tien: 'Apify báo hết tiền hoặc vượt hạn mức của tài khoản (mã 402). Xem mục Billing trên Apify Console.',
  khong_du_quyen: 'Apify báo token không đủ quyền chạy actor này (mã 403). Tạo token có quyền chạy actor, hoặc mở trang actor trên Apify và bấm dùng thử một lần.',
  qua_nhip: 'Apify báo gọi quá nhịp cho phép (mã 429).',
}

const CON_CHAY = new Set(['READY', 'RUNNING', 'TIMING-OUT', 'ABORTING'])
const HONG = new Set(['FAILED', 'TIMED-OUT', 'ABORTED'])

type KetQuaMuc = { loai: 'file'; duongDan: string } | { loai: 'loi' } | { loai: 'bi_chan' } | { loai: 'bi_tu_choi' }

/**
 * Thu các tiệm Shopify tới lượt và ghi file thô.
 * - Mỗi lần CHẠY actor ghi một dòng sổ TRƯỚC khi gọi và tính vào trần ngày; lượt chờ và lượt lấy dataset không tính.
 * - 429: dừng cả lượt, dòng bi_chan trong sổ là mốc nghỉ tới hết ngày.
 * - 401, 402, 403: dừng cả lượt, ghi bi_tu_choi; sửa xong thì thu lại được ngay trong ngày.
 * - Run không SUCCEEDED, dataset rỗng, hết giờ chờ: KHÔNG ghi file (file rỗng sẽ thành "tiệm gỡ hết hàng"), đi tiếp.
 */
export async function thuApify(
  targets: ApifyTarget[],
  token: string | undefined,
  fetcher: HttpFetch,
  writer: RawWriter,
  so: SoLuotGoi,
  tuyChon: TuyChonThuApify,
): Promise<KetQuaThuNguon> {
  const loiToken = kiemTraTokenApify(token)
  if (loiToken) throw new Error(loiToken)
  const khoa = (token as string).trim()
  const sach = (cau: string) => cheBiMat(cau, [khoa])

  const { ngay } = tuyChon
  const tran = tuyChon.tran ?? CAU_HINH_KHO.apifyTranLuotNgay
  const nghi = tuyChon.nghi ?? nghiThat
  const nghiMs = Math.max(tuyChon.nghiMs ?? CAU_HINH_KHO.nghiGiuaLuotMs, CAU_HINH_KHO.nghiGiuaLuotMs)
  const hanMs = tuyChon.hanMs ?? CAU_HINH_KHO.apifyHanMoiLuotMs
  const goc = tuyChon.goc ?? GOC_APIFY
  const tranChoMs = tuyChon.tranChoMs ?? CAU_HINH_KHO.apifyTranChoMs
  const tranUsd = tuyChon.tranUsd ?? CAU_HINH_KHO.apifyTranUsdMoiRun
  const toiDa = tuyChon.toiDaSanPham ?? CAU_HINH_KHO.toiDaSanPhamMoiTiem
  const dongHo = tuyChon.dongHo ?? (() => Date.now())
  const cho = CAU_HINH_KHO.apifyChoMoiLuotGiay

  const homNay = (await so.luotTrongNgay(ngay)).filter((l) => l.nguon === NGUON_APIFY)
  const daGoiHomNay = new Set(homNay.filter((l) => l.trangThai !== 'bi_tu_choi').map((l) => l.mucTieu))
  const keHoach = xepUuTien(targets.filter((t) => !daGoiHomNay.has(t.ma)))
  const kq: KetQuaThuNguon = { trangThai: 'xong', daGoi: 0, file: [], conCho: keHoach.length, thongBao: [] }
  const bao = (cau: string) => kq.thongBao.push(sach(cau))

  if (nguonDangNgat(homNay).has(NGUON_APIFY)) {
    kq.trangThai = 'bi_chan'
    bao(`Apify đã từ chối một lượt trong ngày ${ngay}. Nghỉ tới hết ngày, không gọi lượt nào. Còn ${keHoach.length} mục chờ.`)
    return kq
  }

  let daDung = homNay.length
  const headers: Record<string, string> = { Authorization: `Bearer ${khoa}`, 'Content-Type': 'application/json' }
  const goi = (method: 'GET' | 'POST', duong: string, than?: unknown): Promise<KetQuaGoi> =>
    goiCoHan(fetcher, `${goc}${duong}`, { method, headers, body: than === undefined ? undefined : JSON.stringify(than) }, hanMs)
  const duLieu = (tra: KetQuaGoi): Json | null => (tra.loai === 'tra' && laDoiTuong(tra.than) && laDoiTuong(tra.than.data) ? tra.than.data : null)

  /** Thu một tiệm. Một dòng sổ cho lần chạy actor; dòng đó chỉ thành 'xong' khi file đã ghi. */
  const thuTiem = async (t: ApifyTarget): Promise<KetQuaMuc> => {
    const tenMien = chuanHoaTenMien(t.tenMien)
    if (tenMien === null) {
      bao(`${t.ten}: tiệm chưa có tên miền shop hợp lệ. Sửa ô địa chỉ web của tiệm ở trang Tiệm theo dõi. Bỏ mục này, không tốn lượt gọi.`)
      return { loai: 'loi' }
    }
    if (kq.daGoi > 0) await nghi(nghiMs)
    const id = await so.ghiTruoc({ ngay, nguon: NGUON_APIFY, mucTieu: t.ma, trangThai: 'giu_cho', luc: new Date().toISOString() })
    daDung += 1
    kq.daGoi += 1
    const dong = async (trangThai: TrangThaiLuot, thongBao?: string): Promise<KetQuaMuc> => {
      await so.capNhat(id, trangThai)
      if (thongBao) bao(thongBao)
      return trangThai === 'bi_chan' || trangThai === 'bi_tu_choi' ? { loai: trangThai } : { loai: 'loi' }
    }
    /** Lỗi của một lượt gọi bất kỳ trong chuỗi chạy → chờ → lấy. null = lượt gọi dùng được. */
    const loiCua = async (tra: KetQuaGoi, viec: string, maRun?: string): Promise<KetQuaMuc | null> => {
      const kem = maRun ? ` Mã run ${maRun}: mở Apify Console, mục Runs, để xem.` : ''
      if (tra.loai === 'loi_mang') return dong('loi', `${t.ten}: không gọi được Apify khi ${viec} (${tra.lyDo}). Bỏ mục này.${kem}`)
      if (tra.loai === 'het_gio') return dong('loi', `${t.ten}: Apify không trả lời trong ${Math.round(hanMs / 1000)} giây khi ${viec}. Bỏ mục này.${kem}`)
      const chan = nguyenNhanChanApify(tra.status)
      if (chan === 'qua_nhip') return dong('bi_chan', `${CAU_CHAN[chan]} Dừng cả lượt Apify, nghỉ tới hết ngày ${ngay}.${kem}`)
      if (chan) return dong('bi_tu_choi', `${CAU_CHAN[chan]} Dừng cả lượt Apify. Sửa xong thì thu lại được ngay.${kem}`)
      if (!tra.ok) return dong('loi', `${t.ten}: Apify trả mã HTTP ${tra.status} khi ${viec}. Bỏ mục này.${kem}`)
      return null
    }

    const batDau = dongHo()
    const chay = await goi(
      'POST',
      `/v2/acts/${ACTOR_SHOPIFY}/runs?waitForFinish=${cho}&maxTotalChargeUsd=${encodeURIComponent(String(tranUsd))}`,
      { domains: [tenMien], maxProducts: toiDa, outputMode: 'product' },
    )
    const loiChay = await loiCua(chay, 'chạy actor')
    if (loiChay) return loiChay
    let run = duLieu(chay)
    const maRun = chu(run?.id).trim()
    if (run === null || maRun === '') return dong('loi', `${t.ten}: Apify không trả mã run. Bỏ mục này.`)

    while (CON_CHAY.has(chu(run?.status))) {
      if (dongHo() - batDau >= tranChoMs) {
        return dong('loi', `${t.ten}: actor chưa chạy xong sau ${Math.round(tranChoMs / 1000)} giây chờ. Chưa ghi file. Mã run ${maRun}: mở Apify Console, mục Runs, để xem nó xong chưa rồi mai thu lại.`)
      }
      const truocHoi = dongHo()
      const hoi = await goi('GET', `/v2/actor-runs/${encodeURIComponent(maRun)}?waitForFinish=${cho}`)
      const loiHoi = await loiCua(hoi, 'chờ actor', maRun)
      if (loiHoi) return loiHoi
      run = duLieu(hoi)
      if (run === null) return dong('loi', `${t.ten}: Apify trả trạng thái run không đọc được. Bỏ mục này. Mã run ${maRun}.`)
      // Apify trả lời ngay thay vì giữ kết nối thì tự nghỉ, không hỏi dồn dập.
      if (CON_CHAY.has(chu(run.status)) && dongHo() - truocHoi < 1000) await nghi(CAU_HINH_KHO.apifyHoiLaiMs)
    }
    const trangThai = chu(run?.status)
    if (HONG.has(trangThai) || trangThai !== 'SUCCEEDED') {
      return dong('loi', `${t.ten}: lần chạy actor kết thúc với trạng thái ${trangThai || 'không rõ'}. Không ghi file. Mã run ${maRun}: mở Apify Console, mục Runs, để xem lý do.`)
    }
    const maDataset = chu(run?.defaultDatasetId).trim()
    if (maDataset === '') return dong('loi', `${t.ten}: run ${maRun} không có dataset. Không ghi file.`)

    const lay = await goi('GET', `/v2/datasets/${encodeURIComponent(maDataset)}/items?format=json&clean=true&limit=${toiDa}`)
    const loiLay = await loiCua(lay, 'lấy kết quả', maRun)
    if (loiLay) return loiLay
    const items = lay.loai === 'tra' && Array.isArray(lay.than) ? lay.than : null
    if (items === null) return dong('loi', `${t.ten}: Apify trả dataset không đọc được. Không ghi file. Mã run ${maRun}.`)
    const doc = docSanPhamApify(items, t.maTiem)
    if (doc.dong.length === 0) {
      return dong('loi', `${t.ten}: actor chạy xong nhưng không trả sản phẩm nào cho ${tenMien}. Không ghi file (file rỗng sẽ bị hiểu là tiệm gỡ hết hàng). Mã run ${maRun}.`)
    }
    const duongDan = `tiem/${ngay}/${t.maTiem}.csv`
    await writer.ghi(duongDan, ghiCsv(COT_FILE_TIEM, doc.dong.slice(0, toiDa)))
    await so.capNhat(id, 'xong')
    if (doc.boThieuMa > 0) bao(`${t.ten}: bỏ ${doc.boThieuMa} sản phẩm không có mã lẫn handle.`)
    if (items.length >= toiDa) bao(`${t.ten}: tiệm có thể nhiều hơn ${toiDa} mẫu, file này chưa đủ.`)
    return { loai: 'file', duongDan }
  }

  for (const t of keHoach) {
    if (daDung >= tran) {
      kq.trangThai = 'het_tran'
      break
    }
    const ra = await thuTiem(t)
    if (ra.loai === 'bi_chan' || ra.loai === 'bi_tu_choi') {
      kq.trangThai = ra.loai
      break
    }
    if (ra.loai === 'loi') continue
    kq.file.push(ra.duongDan)
    kq.conCho -= 1
    await so.danhDauDaThu(t.ma, ngay)
  }

  if (kq.trangThai === 'het_tran') bao(`Đã hết trần ${tran} lần chạy actor Apify của ngày ${ngay}. Còn ${kq.conCho} mục chờ, mai chạy lại.`)
  if (kq.trangThai === 'bi_chan' || kq.trangThai === 'bi_tu_choi') bao(`Còn ${kq.conCho} mục chờ.`)
  return kq
}
