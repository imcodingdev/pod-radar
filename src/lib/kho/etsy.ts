import { CAU_HINH_KHO } from './cauHinh'
import { ghiCsv, slugHoa } from './csv'
import { COT_FILE_TIEM } from './kiemDong'
import { nguonDangNgat, xepUuTien, type MucTieuThu, type SoLuotGoi, type TrangThaiLuot } from './nganSach'

// Bộ thu Etsy Open API v3. File này thuần: `fetch`, chỗ ghi file, sổ lượt gọi và hàm nghỉ đều nhận qua tham số.
// Bộ thu chỉ GHI FILE THÔ vào thi-truong-tho/; bộ nạp mới là thứ đưa số vào kho.

export interface EtsyFetchResponse {
  ok: boolean
  status: number
  json(): Promise<unknown>
}

export type EtsyFetch = (
  url: string,
  init: { headers: Record<string, string>; signal?: AbortSignal },
) => Promise<EtsyFetchResponse>

export interface RawWriter {
  /** `duongDan` tính từ thư mục thi-truong-tho, dùng dấu /. */
  ghi(duongDan: string, noiDung: string): Promise<void>
}

export interface EtsyTarget extends MucTieuThu {
  loai: 'tiem' | 'tim-kiem'
  /** Với loai 'tiem': mã tiệm trong kho (thành tên file). Bỏ trống thì lấy slug của `ten`. */
  maTiem?: string
  /** Với loai 'tiem': tên shop trên Etsy. Bỏ trống thì dùng `ten`. */
  maNgoai?: string | null
}

export interface TuyChonThuEtsy {
  /** Ngày thu, dạng 2026-12-28: thành tên thư mục và ngày trong sổ lượt gọi. */
  ngay: string
  /** Trần lượt gọi mỗi ngày của cả kho. */
  tran?: number
  nghi?: (ms: number) => Promise<void>
  nghiMs?: number
  /** Hạn của mỗi lượt gọi. */
  hanMs?: number
  goc?: string
}

export interface KetQuaThuEtsy {
  /** 'xong': chạy hết kế hoạch · 'het_tran': dừng vì hết trần ngày · 'bi_chan': Etsy chặn, nghỉ tới hết ngày. */
  trangThai: 'xong' | 'het_tran' | 'bi_chan'
  /** Số lượt gọi lần chạy này đã thực hiện. */
  daGoi: number
  /** Các file thô vừa ghi. */
  file: string[]
  /** Số mục tiêu tới lượt mà chưa thu được trong lần chạy này. */
  conCho: number
  thongBao: string[]
}

export const GOC_ETSY = 'https://openapi.etsy.com/v3/application'
export const NGUON_ETSY = 'etsy'
export { COT_FILE_TIEM }
export const COT_FILE_TIM_KIEM = ['tuKhoa', 'viTri', 'maSanPham', 'maTiem', 'ten', 'gia', 'soDanhGia', 'quangCao']

/** Kiểm khoá trước khi gọi bất cứ lượt nào. Trả câu báo lỗi, hoặc null nếu khoá dùng được. */
export function kiemTraKhoaEtsy(khoa: string | undefined): string | null {
  if (!khoa || !khoa.trim()) {
    return 'Chưa có khoá Etsy. Mở file .env và thêm dòng ETSY_API_KEY=<keystring>:<shared secret> rồi chạy lại.'
  }
  const [dau, duoi] = khoa.trim().split(':')
  if (!dau || !duoi) {
    return 'Khoá Etsy thiếu phần sau dấu hai chấm. ETSY_API_KEY phải có dạng <keystring>:<shared secret>; thiếu shared secret thì Etsy từ chối mọi lượt gọi.'
  }
  return null
}

type Json = Record<string, unknown>

function laDoiTuong(x: unknown): x is Json {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}

function mang(x: unknown): Json[] {
  return Array.isArray(x) ? x.filter(laDoiTuong) : []
}

function chu(x: unknown): string {
  return x === null || x === undefined ? '' : String(x)
}

/** Giá Etsy là { amount, divisor }: đổi ra cent. Không đọc được thì để trống, không thành 0. */
export function giaCent(price: unknown): number | '' {
  if (!laDoiTuong(price)) return ''
  const amount = Number(price.amount)
  const divisor = Number(price.divisor)
  if (!Number.isFinite(amount) || !Number.isFinite(divisor) || divisor <= 0) return ''
  return Math.round((amount * 100) / divisor)
}

type KetQuaLuot = { loai: 'ok'; than: Json } | { loai: 'loi' } | { loai: 'bi_chan' } | { loai: 'het_tran' }

/**
 * Thu các mục tiêu Etsy tới lượt và ghi file thô.
 * - Mỗi lượt gọi (kể cả mỗi trang sản phẩm) được ghi vào sổ TRƯỚC khi gọi và tính vào trần ngày.
 * - 403 hoặc 429: dừng cả lượt, dòng bi_chan trong sổ là mốc nghỉ tới hết ngày.
 * - Lỗi 5xx, hết giờ, lỗi mạng: bỏ mục đó, đi tiếp, KHÔNG tính là bị chặn.
 */
export async function thuEtsy(
  targets: EtsyTarget[],
  apiKey: string | undefined,
  fetcher: EtsyFetch,
  writer: RawWriter,
  so: SoLuotGoi,
  tuyChon: TuyChonThuEtsy,
): Promise<KetQuaThuEtsy> {
  const loiKhoa = kiemTraKhoaEtsy(apiKey)
  if (loiKhoa) throw new Error(loiKhoa)
  const khoa = (apiKey as string).trim()

  const { ngay } = tuyChon
  const tran = tuyChon.tran ?? CAU_HINH_KHO.tranLuotNgay
  const nghi = tuyChon.nghi ?? ((ms: number) => new Promise<void>((xong) => setTimeout(xong, ms)))
  const nghiMs = Math.max(tuyChon.nghiMs ?? CAU_HINH_KHO.nghiGiuaLuotMs, CAU_HINH_KHO.nghiGiuaLuotMs)
  const hanMs = tuyChon.hanMs ?? CAU_HINH_KHO.hanMoiLuotMs
  const goc = tuyChon.goc ?? GOC_ETSY

  const homNay = await so.luotTrongNgay(ngay)
  const daGoiHomNay = new Set(homNay.map((l) => l.mucTieu))
  const keHoach = xepUuTien(targets.filter((t) => !daGoiHomNay.has(t.ma)))
  const kq: KetQuaThuEtsy = { trangThai: 'xong', daGoi: 0, file: [], conCho: keHoach.length, thongBao: [] }

  if (nguonDangNgat(homNay).has(NGUON_ETSY)) {
    kq.trangThai = 'bi_chan'
    kq.thongBao.push(`Etsy đã chặn một lượt trong ngày ${ngay}. Nghỉ tới hết ngày, không gọi lượt nào. Còn ${keHoach.length} mục chờ.`)
    return kq
  }

  let daDung = homNay.length

  const goiMotLuot = async (t: EtsyTarget, url: string): Promise<KetQuaLuot> => {
    if (daDung >= tran) return { loai: 'het_tran' }
    if (kq.daGoi > 0) await nghi(nghiMs)
    const id = await so.ghiTruoc({
      ngay,
      nguon: NGUON_ETSY,
      mucTieu: t.ma,
      trangThai: 'giu_cho',
      luc: new Date().toISOString(),
    })
    daDung += 1
    kq.daGoi += 1
    const dong = async (trangThai: TrangThaiLuot, thongBao?: string) => {
      await so.capNhat(id, trangThai)
      if (thongBao) kq.thongBao.push(thongBao)
    }

    const ngat = new AbortController()
    let henGio: ReturnType<typeof setTimeout> | undefined
    const hetGio = new Promise<'het_gio'>((xong) => {
      henGio = setTimeout(() => {
        ngat.abort()
        xong('het_gio')
      }, hanMs)
    })
    let traLoi: EtsyFetchResponse | 'het_gio'
    try {
      traLoi = await Promise.race([fetcher(url, { headers: { 'x-api-key': khoa }, signal: ngat.signal }), hetGio])
    } catch (loi) {
      const ly = loi instanceof Error ? loi.message : String(loi)
      await dong('loi', `${t.ten}: không gọi được Etsy (${ly}). Bỏ mục này.`)
      return { loai: 'loi' }
    } finally {
      if (henGio) clearTimeout(henGio)
    }

    if (traLoi === 'het_gio') {
      await dong('loi', `${t.ten}: Etsy không trả lời trong ${Math.round(hanMs / 1000)} giây. Bỏ mục này.`)
      return { loai: 'loi' }
    }
    if (traLoi.status === 403 || traLoi.status === 429) {
      await dong('bi_chan', `Etsy từ chối với mã ${traLoi.status}. Dừng cả lượt, nghỉ tới hết ngày ${ngay}. Mã 403 ngay lượt đầu thường là khoá sai: xem lại ETSY_API_KEY.`)
      return { loai: 'bi_chan' }
    }
    if (!traLoi.ok) {
      await dong('loi', `${t.ten}: Etsy trả mã ${traLoi.status}. Bỏ mục này.`)
      return { loai: 'loi' }
    }
    let than: unknown
    try {
      than = await traLoi.json()
    } catch {
      than = null
    }
    if (!laDoiTuong(than)) {
      await dong('loi', `${t.ten}: Etsy trả về thứ không đọc được. Bỏ mục này.`)
      return { loai: 'loi' }
    }
    await dong('xong')
    return { loai: 'ok', than }
  }

  /** Thu một tiệm. Trả file đã ghi, hoặc lý do dừng. */
  const thuTiem = async (t: EtsyTarget): Promise<string | 'loi' | 'bi_chan' | 'het_tran'> => {
    const tenShop = (t.maNgoai ?? t.ten).trim()
    const maTiem = t.maTiem ?? slugHoa(t.ten)
    const tim = await goiMotLuot(t, `${goc}/shops?shop_name=${encodeURIComponent(tenShop)}`)
    if (tim.loai !== 'ok') return tim.loai
    // Etsy có thể trả tên gần giống trước: chỉ nhận đúng tên shop.
    const ds = mang(tim.than.results)
    const shop = ds.find((s) => chu(s.shop_name).toLowerCase() === tenShop.toLowerCase()) ?? ds.find((s) => s.shop_name === undefined)
    const shopId = shop?.shop_id
    if (shopId === undefined || shopId === null) {
      kq.thongBao.push(`${t.ten}: Etsy không có shop nào tên "${tenShop}". Bỏ mục này.`)
      return 'loi'
    }

    const trang = CAU_HINH_KHO.soKetQuaMoiTrang
    const toiDa = CAU_HINH_KHO.toiDaSanPhamMoiTiem
    const sanPham: Json[] = []
    for (let offset = 0; offset < toiDa; offset += trang) {
      const luot = await goiMotLuot(t, `${goc}/shops/${chu(shopId)}/listings/active?limit=${trang}&offset=${offset}`)
      // Dừng giữa chừng thì KHÔNG ghi file dở: file thiếu nửa tiệm sẽ thành "tiệm gỡ nửa hàng".
      if (luot.loai !== 'ok') return luot.loai
      const dong = mang(luot.than.results)
      sanPham.push(...dong)
      const tong = Number(luot.than.count)
      if (dong.length < trang) break
      if (Number.isFinite(tong) && sanPham.length >= tong) break
    }

    const csv = sanPham.slice(0, toiDa).map((r) => {
      const gia = laDoiTuong(r.price) ? r.price : {}
      return {
        maTiem,
        maSanPham: chu(r.listing_id),
        ten: chu(r.title),
        gia: giaCent(r.price),
        soDanhGia: '', // API không trả số đánh giá từng sản phẩm: để trống, không ghi 0
        banChay: '',
        luotThich: typeof r.num_favorers === 'number' ? r.num_favorers : '',
        url: chu(r.url),
        tienTe: chu(gia.currency_code),
      }
    })
    const duongDan = `tiem/${ngay}/${maTiem}.csv`
    await writer.ghi(duongDan, ghiCsv(COT_FILE_TIEM, csv))
    return duongDan
  }

  /** Thu trang kết quả của một cụm từ. */
  const thuTimKiem = async (t: EtsyTarget): Promise<string | 'loi' | 'bi_chan' | 'het_tran'> => {
    const trang = CAU_HINH_KHO.soKetQuaMoiTrang
    const url = `${goc}/listings/active?keywords=${encodeURIComponent(t.ten)}&limit=${trang}&sort_on=score`
    const luot = await goiMotLuot(t, url)
    if (luot.loai !== 'ok') return luot.loai
    const dong = mang(luot.than.results)
      .slice(0, trang)
      .map((r, i) => ({ r, viTri: i + 1 })) // thứ tự API trả về
    // File tìm kiếm không có cột tiền tệ: giá không phải USD mà ghi vào thì thành số sai.
    const usd = dong.filter(({ r }) => !laDoiTuong(r.price) || chu(r.price.currency_code || 'USD') === 'USD')
    if (usd.length < dong.length) kq.thongBao.push(`"${t.ten}": bỏ ${dong.length - usd.length} dòng giá không tính bằng USD.`)
    const csv = usd
      .map(({ r, viTri }) => ({
        tuKhoa: t.ten,
        viTri,
        maSanPham: chu(r.listing_id),
        maTiem: chu(r.shop_id),
        ten: chu(r.title),
        gia: giaCent(r.price),
        soDanhGia: '',
        quangCao: 'khong', // API không trả ô quảng cáo
      }))
    const duongDan = `tim-kiem/${ngay}/${slugHoa(t.ten)}.csv`
    await writer.ghi(duongDan, ghiCsv(COT_FILE_TIM_KIEM, csv))
    return duongDan
  }

  for (const t of keHoach) {
    if (daDung >= tran) {
      kq.trangThai = 'het_tran'
      break
    }
    const ra = t.loai === 'tiem' ? await thuTiem(t) : await thuTimKiem(t)
    if (ra === 'bi_chan') {
      kq.trangThai = 'bi_chan'
      break
    }
    if (ra === 'het_tran') {
      kq.trangThai = 'het_tran'
      kq.thongBao.push(`${t.ten}: hết trần giữa chừng, chưa ghi file. Mai thu lại từ đầu.`)
      break
    }
    if (ra === 'loi') continue
    kq.file.push(ra)
    kq.conCho -= 1
    await so.danhDauDaThu(t.ma, ngay)
  }

  if (kq.trangThai === 'het_tran') {
    kq.thongBao.push(`Đã hết trần ${tran} lượt gọi của ngày ${ngay}. Còn ${kq.conCho} mục chờ, mai chạy lại.`)
  }
  if (kq.trangThai === 'bi_chan') {
    kq.thongBao.push(`Còn ${kq.conCho} mục chờ.`)
  }
  return kq
}

export const thuThiTruong = thuEtsy
