// Phần dùng chung của các bộ thu trả phí (DataForSEO, Apify, Bright Data). File thuần: không tự gọi mạng, không đọc biến môi trường.

export interface HttpTraLoi {
  ok: boolean
  status: number
  json(): Promise<unknown>
  /** Đọc một header của phản hồi, chỉ bộ thu nào cần mới dùng. */
  header?(ten: string): string | null
}

export type HttpFetch = (
  url: string,
  init: { method: 'GET' | 'POST'; headers: Record<string, string>; body?: string; signal?: AbortSignal },
) => Promise<HttpTraLoi>

/** Kết quả một lượt thu của một nguồn. Cùng hình dạng với kết quả của bộ thu Etsy. */
export interface KetQuaThuNguon {
  /** 'xong': chạy hết kế hoạch · 'het_tran': dừng vì hết trần ngày · 'bi_chan': gọi quá nhịp, nghỉ tới hết ngày · 'bi_tu_choi': sai khoá, hết tiền, thiếu quyền; sửa xong thu lại được ngay. */
  trangThai: 'xong' | 'het_tran' | 'bi_chan' | 'bi_tu_choi'
  /** Số lượt gọi có ghi sổ mà lần chạy này đã thực hiện. */
  daGoi: number
  /** Các file thô vừa ghi. */
  file: string[]
  /** Số mục tiêu tới lượt mà chưa thu được trong lần chạy này. */
  conCho: number
  thongBao: string[]
}

export type Json = Record<string, unknown>

export function laDoiTuong(x: unknown): x is Json {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}

export function mang(x: unknown): Json[] {
  return Array.isArray(x) ? x.filter(laDoiTuong) : []
}

export function chu(x: unknown): string {
  if (typeof x === 'string') return x
  if (typeof x === 'number' && Number.isFinite(x)) return String(x)
  return ''
}

/** Đổi chuỗi thời điểm sang ngày UTC. Giá trị không đọc được trả chuỗi rỗng. */
export function ngayTuThoiDiem(x: unknown): string {
  if (typeof x !== 'string' || x.trim() === '') return ''
  const d = new Date(x)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().slice(0, 10)
}

/** Số hữu hạn, nhận cả chuỗi số ("129.5"). Thứ khác là null, KHÔNG thành 0. */
export function soHoacNull(x: unknown): number | null {
  if (typeof x === 'number') return Number.isFinite(x) ? x : null
  if (typeof x === 'string' && /^\s*[-+]?\d+(?:\.\d+)?\s*$/.test(x)) return Number(x)
  return null
}

/** Đô la (số hoặc chuỗi số) ra cent, làm tròn. Không đọc được hoặc số âm thì để trống. */
export function doLaRaCent(x: unknown): number | '' {
  const so = soHoacNull(x)
  if (so === null || so < 0) return ''
  return Math.round(so * 100)
}

/** Xoá mọi khoá, token khỏi một câu trước khi câu đó đi vào thông báo hay log. */
export function cheBiMat(cau: string, biMat: Array<string | undefined>): string {
  let ra = cau
  for (const b of biMat) {
    if (b && b.length >= 4) ra = ra.split(b).join('***')
  }
  return ra
}

export type KetQuaGoi = { loai: 'tra'; status: number; ok: boolean; than: unknown; header: (ten: string) => string } | { loai: 'het_gio' } | { loai: 'loi_mang'; lyDo: string; chuaGui: boolean }

/** Lỗi trước khi nối được tới dịch vụ (mất mạng, sai DNS): chắc chắn yêu cầu chưa tới nơi, chưa tính tiền. */
function laChuaGui(loi: unknown): boolean {
  const nguon = loi instanceof Error && loi.cause !== undefined ? loi.cause : loi
  const ma = laDoiTuong(nguon) || nguon instanceof Error ? chu((nguon as { code?: unknown }).code) : ''
  return ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH', 'UND_ERR_CONNECT_TIMEOUT'].includes(ma)
}

/** Một lượt gọi có hạn giờ. Không ném lỗi: lỗi mạng và hết giờ trả về thành kết quả. Thân không phải JSON thì `than` là null. */
export async function goiCoHan(
  fetcher: HttpFetch,
  url: string,
  init: { method: 'GET' | 'POST'; headers: Record<string, string>; body?: string },
  hanMs: number,
): Promise<KetQuaGoi> {
  const ngat = new AbortController()
  let henGio: ReturnType<typeof setTimeout> | undefined
  const hetGio = new Promise<'het_gio'>((xong) => {
    henGio = setTimeout(() => {
      ngat.abort()
      xong('het_gio')
    }, hanMs)
  })
  try {
    const tra = await Promise.race([fetcher(url, { ...init, signal: ngat.signal }), hetGio])
    if (tra === 'het_gio') return { loai: 'het_gio' }
    let than: unknown = null
    try {
      than = await tra.json()
    } catch {
      than = null
    }
    return { loai: 'tra', status: tra.status, ok: tra.ok, than, header: (ten) => tra.header?.(ten) ?? '' }
  } catch (loi) {
    return { loai: 'loi_mang', lyDo: loi instanceof Error ? loi.message : String(loi), chuaGui: laChuaGui(loi) }
  } finally {
    if (henGio) clearTimeout(henGio)
  }
}

export const nghiThat = (ms: number) => new Promise<void>((xong) => setTimeout(xong, ms))
