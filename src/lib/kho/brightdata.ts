import { chuanHoaTenMien, docSanPhamApify, type ApifyTarget } from './apify'
import { CAU_HINH_KHO } from './cauHinh'
import { ghiCsv } from './csv'
import type { RawWriter } from './etsy'
import { COT_FILE_TIEM } from './kiemDong'
import { nguonDangNgat, xepUuTien, type SoLuotGoi, type TrangThaiLuot } from './nganSach'
import { cheBiMat, chu, goiCoHan, laDoiTuong, nghiThat, soHoacNull, type HttpFetch, type Json, type KetQuaThuNguon } from './thuChung'

// Bộ thu Bright Data (Web Unlocker API): lựa chọn thứ hai cạnh Apify để đọc sản phẩm của một shop Shopify.
// Mỗi shop: một lượt /meta.json (loại tiền, tổng số sản phẩm) rồi từng trang /products.json, 250 sản phẩm mỗi trang.
// File này thuần: `fetch`, chỗ ghi file, sổ lượt gọi và hàm nghỉ đều nhận qua tham số. Bộ thu chỉ GHI FILE THÔ.
// Hình dạng hai file JSON của Shopify đã xem trên một shop thật ngày 28/12/2026; phần trả lời của Bright Data
// viết theo tài liệu đọc cùng ngày, CHƯA kiểm bằng lượt gọi thật.

export const NGUON_BRIGHTDATA = 'brightdata'
export const GOC_BRIGHTDATA = 'https://ub.api.brightdata.com/request'

export type BrightDataTarget = ApifyTarget

export interface KhoaBrightData {
  apiKey: string | undefined
  zone: string | undefined
}

export interface TuyChonThuBrightData {
  /** Ngày thu, dạng 2026-12-28. */
  ngay: string
  /** Trần số lượt tải trang mỗi ngày. */
  tran?: number
  nghi?: (ms: number) => Promise<void>
  nghiMs?: number
  hanMs?: number
  goc?: string
  /** Số trang sản phẩm tối đa mỗi shop. */
  toiDaTrang?: number
}

/** Kiểm khoá trước khi gọi bất cứ lượt nào. Trả câu báo lỗi, hoặc null nếu đủ hai phần. */
export function kiemTraKhoaBrightData(apiKey: string | undefined, zone: string | undefined): string | null {
  if (!apiKey?.trim() || !zone?.trim()) {
    return 'Chưa có khoá Bright Data. Mở file .env và điền BRIGHTDATA_API_KEY, BRIGHTDATA_ZONE (API key và tên zone Web Unlocker, cả hai nằm ở thẻ Overview của zone) rồi chạy lại.'
  }
  return null
}

type KetQuaTrang =
  | { loai: 'ok'; than: Json }
  /** Shop trả lời nhưng không có dữ liệu: đóng danh sách, đặt mật khẩu, không phải Shopify. */
  | { loai: 'khong_mo'; ma: number }
  | { loai: 'loi' }
  | { loai: 'bi_chan' }
  | { loai: 'bi_tu_choi' }
  | { loai: 'het_tran' }

/** Đọc một header không phân biệt hoa thường; giá trị có thể là chuỗi hoặc mảng chuỗi. */
function header(h: unknown, ten: string): string {
  if (!laDoiTuong(h)) return ''
  for (const [k, v] of Object.entries(h)) {
    if (k.toLowerCase() === ten) return chu(Array.isArray(v) ? v[0] : v)
  }
  return ''
}

function docThan(body: unknown): Json | null {
  if (laDoiTuong(body)) return body
  if (typeof body !== 'string') return null
  try {
    const x: unknown = JSON.parse(body)
    return laDoiTuong(x) ? x : null
  } catch {
    return null
  }
}

/**
 * Thu các shop Shopify tới lượt và ghi file thô.
 * - Mỗi lượt tải trang ghi một dòng sổ TRƯỚC khi gọi và tính vào trần ngày.
 * - 429 của Bright Data: dừng cả lượt, nghỉ tới hết ngày. Sai khoá, sai zone, hết tiền: dừng cả lượt, sửa xong thu lại được ngay.
 * - Thiếu bất cứ trang nào thì KHÔNG ghi file: file thiếu nửa shop sẽ thành "tiệm gỡ nửa hàng".
 * - Shop không bán bằng USD thì dừng ngay sau lượt đầu, không tải các trang sản phẩm.
 */
export async function thuBrightData(
  targets: BrightDataTarget[],
  khoa: KhoaBrightData,
  fetcher: HttpFetch,
  writer: RawWriter,
  so: SoLuotGoi,
  tuyChon: TuyChonThuBrightData,
): Promise<KetQuaThuNguon> {
  const loiKhoa = kiemTraKhoaBrightData(khoa.apiKey, khoa.zone)
  if (loiKhoa) throw new Error(loiKhoa)
  const apiKey = (khoa.apiKey as string).trim()
  const zone = (khoa.zone as string).trim()

  const { ngay } = tuyChon
  const tran = tuyChon.tran ?? CAU_HINH_KHO.brightdataTranLuotNgay
  const nghi = tuyChon.nghi ?? nghiThat
  const nghiMs = Math.max(tuyChon.nghiMs ?? CAU_HINH_KHO.brightdataNghiMs, CAU_HINH_KHO.brightdataNghiMs)
  const hanMs = tuyChon.hanMs ?? CAU_HINH_KHO.brightdataHanMoiLuotMs
  const goc = tuyChon.goc ?? GOC_BRIGHTDATA
  const toiDaTrang = tuyChon.toiDaTrang ?? CAU_HINH_KHO.brightdataToiDaTrang
  const moiTrang = CAU_HINH_KHO.brightdataSanPhamMoiTrang

  const homNay = (await so.luotTrongNgay(ngay)).filter((l) => l.nguon === NGUON_BRIGHTDATA)
  const daGoiHomNay = new Set(homNay.filter((l) => l.trangThai !== 'bi_tu_choi').map((l) => l.mucTieu))
  const keHoach = xepUuTien(targets.filter((t) => !daGoiHomNay.has(t.ma)))
  const kq: KetQuaThuNguon = { trangThai: 'xong', daGoi: 0, file: [], conCho: keHoach.length, thongBao: [] }
  const bao = (cau: string) => kq.thongBao.push(cheBiMat(cau, [apiKey]))

  if (nguonDangNgat(homNay).has(NGUON_BRIGHTDATA)) {
    kq.trangThai = 'bi_chan'
    bao(`Bright Data đã báo quá nhịp trong ngày ${ngay}. Nghỉ tới hết ngày, không gọi lượt nào. Còn ${keHoach.length} mục chờ.`)
    return kq
  }

  let daDung = homNay.length
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' }

  /** Tải một địa chỉ qua Bright Data. Lượt mở khoá hỏng (không tính tiền) được thử lại vì mỗi lượt đi đường khác. */
  const taiTrang = async (t: BrightDataTarget, url: string): Promise<KetQuaTrang> => {
    for (let lan = 0; ; lan += 1) {
      if (daDung >= tran) return { loai: 'het_tran' }
      if (kq.daGoi > 0) await nghi(nghiMs)
      const id = await so.ghiTruoc({ ngay, nguon: NGUON_BRIGHTDATA, mucTieu: t.ma, trangThai: 'giu_cho', luc: new Date().toISOString() })
      daDung += 1
      kq.daGoi += 1
      const dong = async <T extends KetQuaTrang>(trangThai: TrangThaiLuot, ra: T, thongBao?: string): Promise<T> => {
        await so.capNhat(id, trangThai)
        if (thongBao) bao(thongBao)
        return ra
      }
      const conThu = lan < CAU_HINH_KHO.brightdataThuLai

      const tra = await goiCoHan(fetcher, goc, { method: 'POST', headers, body: JSON.stringify({ zone, url, format: 'json', country: 'us' }) }, hanMs)
      if (tra.loai !== 'tra') {
        const ly = tra.loai === 'het_gio' ? `không trả lời trong ${Math.round(hanMs / 1000)} giây` : `không gọi được (${tra.lyDo})`
        // Không rõ lượt này đã tính tiền chưa nên không tự thử lại.
        return dong('loi', { loai: 'loi' }, `${t.ten}: Bright Data ${ly}. Chưa ghi file, bỏ mục này.`)
      }
      // Lỗi trước khi tới shop: mã HTTP bên ngoài là mã thật.
      if (tra.status === 429) {
        return dong('bi_chan', { loai: 'bi_chan' }, `Bright Data báo gọi quá nhịp cho phép (mã 429). Dừng cả lượt Bright Data, nghỉ tới hết ngày ${ngay}.`)
      }
      if (tra.status === 401 || tra.status === 407) {
        return dong('bi_tu_choi', { loai: 'bi_tu_choi' }, `Bright Data từ chối vì sai khoá (mã ${tra.status}). Xem lại BRIGHTDATA_API_KEY trong file .env. Dừng cả lượt Bright Data. Sửa xong thì thu lại được ngay.`)
      }
      if (tra.status === 402) {
        return dong('bi_tu_choi', { loai: 'bi_tu_choi' }, 'Bright Data báo tài khoản cần nạp tiền (mã 402). Dừng cả lượt Bright Data. Sửa xong thì thu lại được ngay.')
      }
      if (tra.status === 403) {
        return dong('bi_tu_choi', { loai: 'bi_tu_choi' }, 'Bright Data không nhận zone này (mã 403). BRIGHTDATA_ZONE trong file .env phải đúng tên zone Web Unlocker, và zone phải đang bật. Dừng cả lượt Bright Data. Sửa xong thì thu lại được ngay.')
      }
      if (!tra.ok) return dong('loi', { loai: 'loi' }, `${t.ten}: Bright Data trả mã HTTP ${tra.status}. Chưa ghi file, bỏ mục này.`)

      // Mã lỗi của Bright Data nằm ở header của phản hồi, bên ngoài hoặc trong vỏ JSON: đọc cả hai chỗ.
      const vo = laDoiTuong(tra.than) ? tra.than : null
      const doc = (ten: string) => tra.header(ten) || header(vo?.headers, ten)
      const maLoi = doc('x-brd-error-code') || doc('x-brd-err-code')
      const cauLoi = doc('x-brd-error') || doc('x-brd-err-msg')
      const ma = soHoacNull(vo?.status_code) ?? soHoacNull(tra.header('x-brd-status-code')) ?? 200
      if (vo === null && maLoi === '' && cauLoi === '') return dong('loi', { loai: 'loi' }, `${t.ten}: Bright Data trả về thứ không đọc được. Chưa ghi file, bỏ mục này.`)
      if (maLoi === 'ub_bad_endpoint_robots') {
        return dong('loi', { loai: 'loi' }, `${t.ten}: tài khoản Bright Data chưa xác minh (KYC) nên không đọc được trang mà robots.txt của shop cấm. Bỏ mục này; dùng Apify hoặc dán tay cho shop này.`)
      }
      if (maLoi !== '' || cauLoi !== '' || ma === 429 || ma >= 500) {
        if (conThu && ma !== 400 && ma !== 403) {
          await so.capNhat(id, 'loi')
          continue
        }
        const chiTiet = [maLoi, cauLoi.slice(0, 160)].filter(Boolean).join(': ')
        return dong('loi', { loai: 'loi' }, `${t.ten}: Bright Data không mở được trang của shop (mã ${ma}${chiTiet ? `, ${chiTiet}` : ''}). Chưa ghi file, bỏ mục này.`)
      }
      const than = ma >= 200 && ma < 300 ? docThan(vo?.body) : null
      if (than === null) return dong('xong', { loai: 'khong_mo', ma })
      return dong('xong', { loai: 'ok', than })
    }
  }

  const khongMo = (t: BrightDataTarget, tenMien: string, ma: number): 'loi' => {
    bao(`${t.ten}: ${tenMien} không mở danh sách sản phẩm công khai (mã ${ma}): shop đã đóng, đặt mật khẩu, hoặc không dựng bằng Shopify. Không ghi file; thử thu shop này bằng Apify hoặc dán tay.`)
    return 'loi'
  }

  const thuTiem = async (t: BrightDataTarget): Promise<{ file: string } | 'loi' | 'bi_chan' | 'bi_tu_choi' | 'het_tran'> => {
    const tenMien = chuanHoaTenMien(t.tenMien)
    if (tenMien === null) {
      bao(`${t.ten}: tiệm chưa có tên miền shop hợp lệ. Sửa ô địa chỉ web của tiệm ở trang Tiệm theo dõi. Bỏ mục này, không tốn lượt gọi.`)
      return 'loi'
    }
    const meta = await taiTrang(t, `${tenMien}/meta.json`)
    if (meta.loai === 'khong_mo') return khongMo(t, tenMien, meta.ma)
    if (meta.loai !== 'ok') return meta.loai
    const tienTe = chu(meta.than.currency).trim().toUpperCase()
    if (tienTe !== 'USD') {
      bao(`${t.ten}: ${tienTe === '' ? 'không đọc được loại tiền của shop' : `shop bán bằng ${tienTe}, không phải USD`}. Kho không đổi tiền nên không ghi file.`)
      return 'loi'
    }
    const tong = soHoacNull(meta.than.published_products_count)
    const canTrang = tong === null ? 1 : Math.min(toiDaTrang, Math.max(1, Math.ceil(tong / moiTrang)))
    // Không đủ lượt cho cả shop thì đừng tải nửa chừng rồi bỏ.
    if (daDung + canTrang > tran) return 'het_tran'

    const sanPham: Json[] = []
    let het = false
    for (let trang = 1; trang <= toiDaTrang && !het; trang += 1) {
      const luot = await taiTrang(t, `${tenMien}/products.json?limit=${moiTrang}&page=${trang}`)
      if (luot.loai === 'khong_mo') return khongMo(t, tenMien, luot.ma)
      if (luot.loai !== 'ok') return luot.loai
      if (!Array.isArray(luot.than.products)) return khongMo(t, tenMien, 200)
      const dong = luot.than.products.filter(laDoiTuong)
      sanPham.push(...dong)
      het = dong.length < moiTrang || (tong !== null && sanPham.length >= tong)
    }

    const doc = docSanPhamApify(
      sanPham.map((p) => ({ productId: p.id, handle: p.handle, title: p.title, variants: p.variants, currency: tienTe, publishedAt: p.published_at, url: chu(p.handle) ? `${tenMien}/products/${chu(p.handle)}` : '' })),
      t.maTiem,
    )
    if (doc.dong.length === 0) {
      bao(`${t.ten}: ${tenMien} trả danh sách trống. Không ghi file (file rỗng sẽ bị hiểu là tiệm gỡ hết hàng).`)
      return 'loi'
    }
    const file = `tiem/${ngay}/${t.maTiem}.csv`
    await writer.ghi(file, ghiCsv(COT_FILE_TIEM, doc.dong))
    if (doc.boThieuMa > 0) bao(`${t.ten}: bỏ ${doc.boThieuMa} sản phẩm không có mã lẫn handle.`)
    if (!het) bao(`${t.ten}: tiệm nhiều hơn ${toiDaTrang * moiTrang} mẫu${tong === null ? '' : ` (shop ghi ${tong})`}, file này chưa đủ.`)
    return { file }
  }

  for (const t of keHoach) {
    const ra = daDung >= tran ? 'het_tran' : await thuTiem(t)
    if (ra === 'loi') continue
    if (typeof ra === 'string') {
      kq.trangThai = ra
      break
    }
    kq.file.push(ra.file)
    kq.conCho -= 1
    await so.danhDauDaThu(t.ma, ngay)
  }

  if (kq.trangThai === 'het_tran') bao(`Không còn đủ lượt cho shop kế tiếp dưới trần ${tran} lượt tải trang Bright Data của ngày ${ngay}. Còn ${kq.conCho} mục chờ, mai chạy lại.`)
  if (kq.trangThai === 'bi_chan' || kq.trangThai === 'bi_tu_choi') bao(`Còn ${kq.conCho} mục chờ.`)
  return kq
}
