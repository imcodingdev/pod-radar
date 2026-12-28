import { CAU_HINH_KHO } from './cauHinh'

// Mọi cách hiện số, giá, ngày của app nằm ở đây. File thuần: trang và trình duyệt đều dùng được.

const NGAY = /^(\d{4})-(\d{2})-(\d{2})$/

/** Chuỗi có đúng dạng 2026-12-08 và là một ngày có thật. */
export function laNgay(chu: unknown): chu is string {
  if (typeof chu !== 'string') return false
  const m = chu.match(NGAY)
  if (!m) return false
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  return d.toISOString().slice(0, 10) === chu
}

/** Hôm nay theo giờ của máy, dạng 2026-12-08. */
export function homNay(luc: Date = new Date()): string {
  const hai = (n: number) => String(n).padStart(2, '0')
  return `${luc.getFullYear()}-${hai(luc.getMonth() + 1)}-${hai(luc.getDate())}`
}

/** Ngày mốc lấy từ ?moc= trên đường dẫn. Thiếu hoặc sai dạng thì dùng hôm nay. */
export function docMoc(giaTri: string | string[] | undefined, macDinh: string = homNay()): string {
  const chu = Array.isArray(giaTri) ? giaTri[0] : giaTri
  return laNgay(chu) ? chu : macDinh
}

/** 2026-12-08 → 08/12/2026. Thiếu thì hiện gạch ngang. */
export function ngayHienThi(ngay: string | null | undefined): string {
  if (!ngay) return '—'
  const m = ngay.match(NGAY)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ngay
}

/** 2026-10 → 10/2026. */
export function thangHienThi(thang: string | null | undefined): string {
  if (!thang) return '—'
  const m = thang.match(/^(\d{4})-(\d{2})$/)
  return m ? `${m[2]}/${m[1]}` : thang
}

/** Giờ và ngày của một mốc thời gian, theo giờ của máy: 15:51 08/12/2026. */
export function ngayGioHienThi(iso: string | Date | null | undefined): string {
  if (!iso) return '—'
  const d = typeof iso === 'string' ? new Date(iso) : iso
  if (Number.isNaN(d.getTime())) return '—'
  const hai = (n: number) => String(n).padStart(2, '0')
  return `${hai(d.getHours())}:${hai(d.getMinutes())} ${hai(d.getDate())}/${hai(d.getMonth() + 1)}/${d.getFullYear()}`
}

/** Giá lưu bằng cent, hiện dạng $18.50. Thiếu thì hiện gạch ngang, không hiện $0.00. */
export function giaHienThi(cent: number | null | undefined): string {
  if (cent === null || cent === undefined || !Number.isFinite(cent)) return '—'
  const am = cent < 0 ? '-' : ''
  const tron = Math.round(Math.abs(cent))
  const dola = String(Math.floor(tron / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return `${am}$${dola}.${String(tron % 100).padStart(2, '0')}`
}

/** Số nguyên có dấu chấm ngăn hàng nghìn: 2.400. Thiếu thì hiện gạch ngang, không hiện 0. */
export function soHienThi(so: number | null | undefined): string {
  if (so === null || so === undefined || !Number.isFinite(so)) return '—'
  return String(Math.round(so)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** Phần trăm một chữ số thập phân, dấu phẩy: 26,7%. */
export function phanTramHienThi(so: number | null | undefined): string {
  if (so === null || so === undefined || !Number.isFinite(so)) return '—'
  return `${Math.abs(so).toFixed(1).replace('.', ',')}%`
}

/** Số thập phân một chữ số, dấu phẩy: 5,5. */
export function motChuSoHienThi(so: number | null | undefined): string {
  if (so === null || so === undefined || !Number.isFinite(so)) return '—'
  return so.toFixed(1).replace('.', ',')
}

/**
 * Đọc ô nhập giá của người dùng ra cent. Nhận 18.5, 18,50, $18.50, 1,234.50, 1.234,50.
 * "1.234" không rõ là một nghìn hay một phẩy hai nên không nhận.
 * Không đọc được thì trả null (không thành 0).
 */
export function docGiaNhap(chu: string | null | undefined): number | null {
  if (chu === null || chu === undefined) return null
  let s = chu.replace(/[\s$]/g, '')
  if (s === '') return null
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(s)) s = s.replaceAll(',', '')
  else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s)) s = s.replaceAll('.', '').replace(',', '.')
  else if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
  return Math.round(Number(s) * 100)
}

/** Đọc một ô số đếm (đánh giá, lượt thích, lượt tìm): số nguyên không âm, cho phép dấu ngăn hàng nghìn. */
export function docSoDem(chu: string | null | undefined): number | null {
  if (chu === null || chu === undefined) return null
  const s = chu.replace(/\s/g, '')
  if (s === '') return null
  if (/^\d+$/.test(s)) return Number(s)
  if (/^\d{1,3}([.,]\d{3})+$/.test(s)) return Number(s.replace(/[.,]/g, ''))
  return null
}

const TEN_CAM = /^(con|prn|aux|nul|com\d|lpt\d)$/i

/** Mã tiệm, mã nguồn, mã mục tiêu: chỉ chữ không dấu, số và gạch nối, tối đa 40 ký tự. Dùng làm tên file được. */
export function laMa(chu: unknown): chu is string {
  return typeof chu === 'string' && /^[A-Za-z0-9][A-Za-z0-9-]{0,39}$/.test(chu) && !TEN_CAM.test(chu)
}

const NHAN_LOAI_SO: Record<string, string> = {
  do_duoc: 'đo được',
  uoc_luong: 'ước lượng',
  gian_tiep: 'gián tiếp',
}

/** Nhãn loại số như trong bài: đo được, ước lượng, gián tiếp. */
export function nhanLoaiSo(ma: string | null | undefined): string {
  return (ma && NHAN_LOAI_SO[ma]) || 'chưa rõ loại số'
}

const NHAN_NGUON_LUOT_TIM: Record<string, string> = {
  'tu-khoa-quang-cao': 'Công cụ từ khoá quảng cáo',
  'tu-khoa-san': 'Báo cáo từ khoá của sàn',
}

export function nhanNguonLuotTim(ma: string): string {
  return NHAN_NGUON_LUOT_TIM[ma] ?? ma
}

const NHAN_SAN: Record<string, string> = { etsy: 'Etsy', amazon: 'Amazon', shopify: 'Shopify', khac: 'Web riêng / khác' }

export function nhanSan(ma: string | null | undefined): string {
  return (ma && NHAN_SAN[ma]) || 'Web riêng / khác'
}

const NHAN_KET_QUA_NAP: Record<string, string> = {
  ok: 'Đã nhận',
  loi: 'File hỏng',
  cho_xem: 'Chờ xem',
  tu_choi: 'Đã từ chối',
  da_thay: 'Đã thay bằng lần sau',
}

export function nhanKetQuaNap(ma: string): string {
  return NHAN_KET_QUA_NAP[ma] ?? ma
}

const NHAN_NGUON_THO: Record<string, string> = {
  tiem: 'Sản phẩm của tiệm',
  'tim-kiem': 'Trang kết quả tìm',
  'tu-khoa': 'Lượt tìm',
}

export function nhanNguonTho(ma: string): string {
  return NHAN_NGUON_THO[ma] ?? ma
}

/** Lý do một dòng bị loại, viết cho người đọc. Mã lạ thì giữ nguyên. */
export function nhanLyDoLoai(ma: string): string {
  const toiThieu = giaHienThi(CAU_HINH_KHO.giaToiThieuCent)
  const toiDa = giaHienThi(CAU_HINH_KHO.giaToiDaCent)
  const nhan: Record<string, string> = {
    thieu_gia: 'Giá trống hoặc không đọc được',
    gia_duoi_nguong: `Giá dưới ${toiThieu}`,
    gia_tren_nguong: `Giá trên ${toiDa}`,
    khac_tiem: 'Dòng của tiệm khác',
    tien_te_khong_phai_USD: 'Giá không tính bằng USD',
    thieu_cot: 'Thiếu cột: cần ít nhất mã sản phẩm, tên và giá',
    thieu_ma: 'Thiếu mã sản phẩm',
    thieu_ten: 'Thiếu tên sản phẩm',
    trung_ma: 'Trùng mã với một dòng phía dưới, kho dùng dòng phía dưới',
  }
  return nhan[ma] ?? ma
}

const TEN_COT: Record<string, string> = { gia: 'giá', soDanhGia: 'số đánh giá' }

/** Lý do một lô bị giữ lại (bài 5), viết thành câu. Con số giữ nguyên như bộ nạp ghi. */
export function dienGiaiLyDoLo(thongBao: string | null | undefined): string {
  if (!thongBao) return '—'
  const i = thongBao.indexOf(': ')
  if (i < 0) return thongBao
  const ma = thongBao.slice(0, i)
  let chiTiet = thongBao.slice(i + 2)
  for (const [cot, ten] of Object.entries(TEN_COT)) {
    if (chiTiet.startsWith(`${cot} `)) chiTiet = `${ten} ${chiTiet.slice(cot.length + 1)}`
  }
  if (ma === 'so_dong_tut') return `Số sản phẩm tụt mạnh so với lần trước: ${chiTiet}`
  if (ma === 'trung_vi_nhay') return `Con số ở giữa nhảy bất thường so với lần trước: ${chiTiet}`
  if (ma === 'loai_qua_nhieu') return `Quá nhiều dòng bị loại: ${chiTiet}`
  return thongBao
}
