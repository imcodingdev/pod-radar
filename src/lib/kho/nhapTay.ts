import { docCsv, docCsvThanhBanGhi, ghiCsv, type CsvRow } from './csv'
import { docGiaNhap, docSoDem, laMa, laNgay, nhanLyDoLoai } from './dinhDang'
import { COT_FILE_TIEM, kiemTraDongTiem } from './kiemDong'

// Nhập ảnh chụp sản phẩm bằng tay: đọc ô dán nhiều dòng, đọc form từng dòng,
// gộp vào file thô của ngày. File thuần, chạy được cả trên trình duyệt (bước xem trước).

/**
 * nhan: dòng sẽ vào ảnh chụp.
 * loai_khi_nap: dòng vẫn được ghi vào file thô, bộ nạp sẽ loại và ghi ở trang kiểm (giá sai).
 * bo: dòng không dùng được, không ghi vào file (thiếu cột, thiếu mã, thiếu tên, trùng mã).
 */
export type TrangThaiDongDan = 'nhan' | 'loai_khi_nap' | 'bo'

export interface DongDan {
  /** Dòng thứ mấy trong ô dán, tính từ 1. */
  soDong: number
  nguyenVan: string
  maSanPham: string
  ten: string
  /** Giá đúng như người dùng gõ. */
  giaChu: string
  /** Giá đổi ra cent; null khi không đọc được. */
  gia: number | null
  soDanhGia: number | null
  banChay: boolean | null
  luotThich: number | null
  url: string | null
  trangThai: TrangThaiDongDan
  /** Mã lý do (giống mã của bộ nạp khi có) và câu giải thích. */
  maLyDo: string | null
  lyDo: string | null
  /** Điều kho tự bỏ qua ở dòng này, ví dụ một ô số không đọc được. */
  luuY: string[]
}

export interface KetQuaDocDan {
  phanCach: 'tab' | 'phay'
  boDongTieuDe: boolean
  dong: DongDan[]
  soNhan: number
  soLoaiKhiNap: number
  soBo: number
}

export interface ODong {
  maSanPham: string
  ten: string
  gia: string
  soDanhGia?: string
  banChay?: string
  luotThich?: string
  url?: string
}

function boDau(chu: string): string {
  return chu
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

function docBanChay(chu: string | undefined): { giaTri: boolean | null; la: boolean } {
  const s = boDau(chu ?? '')
  if (s === '') return { giaTri: null, la: false }
  if (['co', 'x', 'yes', 'y', 'true', '1', 'ban chay', 'bestseller'].includes(s)) return { giaTri: true, la: false }
  if (['khong', 'no', 'n', 'false', '0'].includes(s)) return { giaTri: false, la: false }
  return { giaTri: null, la: true }
}

/** Dựng một dòng từ các ô chữ, kiểm bằng đúng phép kiểm của bộ nạp. */
export function docMotDong(o: ODong, maTiem: string, soDong = 1, nguyenVan = ''): DongDan {
  const sach = (s: string | undefined) => (s ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim()
  const maSanPham = sach(o.maSanPham).slice(0, 80)
  const ten = sach(o.ten).slice(0, 300)
  const giaChu = sach(o.gia)
  const gia = docGiaNhap(giaChu)
  const luuY: string[] = []

  const soDanhGia = docSoDem(o.soDanhGia)
  if (soDanhGia === null && sach(o.soDanhGia) !== '') luuY.push('số đánh giá không đọc được nên để trống')
  const luotThich = docSoDem(o.luotThich)
  if (luotThich === null && sach(o.luotThich) !== '') luuY.push('lượt thích không đọc được nên để trống')
  const banChay = docBanChay(o.banChay)
  if (banChay.la) luuY.push('cột bán chạy chỉ nhận "có" hoặc "không" nên để trống')
  let url: string | null = sach(o.url)
  if (url === '') url = null
  else if (!/^https?:\/\/\S+$/i.test(url)) {
    luuY.push('đường dẫn phải bắt đầu bằng http:// hoặc https:// nên để trống')
    url = null
  }

  const dong: DongDan = {
    soDong,
    nguyenVan,
    maSanPham,
    ten,
    giaChu,
    gia,
    soDanhGia,
    banChay: banChay.giaTri,
    luotThich,
    url,
    trangThai: 'nhan',
    maLyDo: null,
    lyDo: null,
    luuY,
  }
  const loai = (trangThai: TrangThaiDongDan, ma: string): DongDan => ({ ...dong, trangThai, maLyDo: ma, lyDo: nhanLyDoLoai(ma) })
  if (maSanPham === '') return loai('bo', 'thieu_ma')
  if (ten === '') return loai('bo', 'thieu_ten')
  const lyDoNap = kiemTraDongTiem(dongThanhCsv(dong, maTiem), maTiem)
  if (lyDoNap) return loai('loai_khi_nap', lyDoNap)
  return dong
}

/** Một dòng của file thô tiệm. Giá không đọc được thì ghi nguyên chữ người dùng gõ để trang kiểm cho thấy. */
export function dongThanhCsv(d: DongDan, maTiem: string): CsvRow {
  return {
    maTiem,
    maSanPham: d.maSanPham,
    ten: d.ten,
    gia: d.gia === null ? d.giaChu : String(d.gia),
    soDanhGia: d.soDanhGia === null ? '' : String(d.soDanhGia),
    banChay: d.banChay === null ? '' : d.banChay ? 'co' : 'khong',
    luotThich: d.luotThich === null ? '' : String(d.luotThich),
    url: d.url ?? '',
    tienTe: '',
  }
}

function tachTab(vanBan: string): string[][] {
  return vanBan
    .split(/\r?\n/)
    .filter((dong) => dong.trim() !== '')
    .map((dong) =>
      dong.split('\t').map((o) => {
        const s = o.trim()
        // Bảng tính bọc ô có ký tự đặc biệt trong ngoặc kép
        return s.length >= 2 && s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1).replaceAll('""', '"') : s
      }),
    )
}

function laDongTieuDe(o: string[]): boolean {
  const dau = boDau(o[0] ?? '')
  return /^(ma( san pham| sp| hang)?|sku|id|code|masanpham|product id|listing id)$/.test(dau) && docGiaNhap(o[2] ?? '') === null
}

/**
 * Đọc ô dán nhiều dòng chép từ bảng tính. Có ký tự tab thì tách theo tab, không thì tách theo dấu phẩy
 * (ô có dấu phẩy phải nằm trong ngoặc kép). Cột: mã sản phẩm, tên, giá, số đánh giá, bán chạy, lượt thích, đường dẫn.
 * Hai dòng trùng mã thì dòng dưới thay dòng trên.
 */
export function docODan(vanBan: string, maTiem: string): KetQuaDocDan {
  const text = vanBan.replace(/^\uFEFF/, '')
  const phanCach: 'tab' | 'phay' = text.includes('\t') ? 'tab' : 'phay'
  let bang = phanCach === 'tab' ? tachTab(text) : docCsv(text).filter((r) => r.some((o) => o.trim() !== ''))
  const boDongTieuDe = bang.length > 0 && laDongTieuDe(bang[0])
  if (boDongTieuDe) bang = bang.slice(1)
  const lech = boDongTieuDe ? 2 : 1

  const dong = bang.map((o, i) => {
    const nguyenVan = o.join(phanCach === 'tab' ? ' | ' : ', ')
    const d = docMotDong(
      { maSanPham: o[0] ?? '', ten: o[1] ?? '', gia: o[2] ?? '', soDanhGia: o[3], banChay: o[4], luotThich: o[5], url: o[6] },
      maTiem,
      i + lech,
      nguyenVan,
    )
    if (o.length < 3) return { ...d, trangThai: 'bo' as const, maLyDo: 'thieu_cot', lyDo: nhanLyDoLoai('thieu_cot') }
    return d
  })

  // Trùng mã: giữ dòng cuối, các dòng trước bị bỏ.
  const cuoi = new Map<string, number>()
  dong.forEach((d, i) => {
    if (d.trangThai !== 'bo') cuoi.set(d.maSanPham, i)
  })
  const ra = dong.map((d, i) =>
    d.trangThai !== 'bo' && cuoi.get(d.maSanPham) !== i
      ? { ...d, trangThai: 'bo' as const, maLyDo: 'trung_ma', lyDo: nhanLyDoLoai('trung_ma') }
      : d,
  )
  return {
    phanCach,
    boDongTieuDe,
    dong: ra,
    soNhan: ra.filter((d) => d.trangThai === 'nhan').length,
    soLoaiKhiNap: ra.filter((d) => d.trangThai === 'loai_khi_nap').length,
    soBo: ra.filter((d) => d.trangThai === 'bo').length,
  }
}

export interface KetQuaGop {
  noiDung: string
  /** Số dòng đã có trong file của ngày trước khi gộp. */
  soDongCu: number
  /** Số dòng mới thay một dòng cũ cùng mã. */
  soThay: number
  /** Số dòng mới thêm hẳn. */
  soThem: number
  tongDong: number
}

/**
 * Gộp các dòng mới vào file thô của tiệm trong ngày, theo mã sản phẩm: dòng mới thay dòng cũ,
 * dòng cũ khác mã giữ nguyên chỗ, dòng mới chưa có thì thêm xuống cuối.
 * `noiDungCu` là null khi hôm nay tiệm chưa có file. Dòng 'bo' không được ghi.
 */
export function gopFileTiem(noiDungCu: string | null, maTiem: string, dongMoi: DongDan[]): KetQuaGop {
  const cu = noiDungCu === null ? [] : docCsvThanhBanGhi(noiDungCu).filter((d) => (d.maSanPham ?? '') !== '')
  const ghi = dongMoi.filter((d) => d.trangThai !== 'bo')
  const moi = new Map<string, CsvRow>()
  for (const d of ghi) {
    moi.set(d.maSanPham, dongThanhCsv(d, maTiem))
  }
  const daCo = new Set(cu.map((d) => d.maSanPham))
  let soThay = 0
  const dong: CsvRow[] = cu.map((d) => {
    const thay = moi.get(d.maSanPham)
    if (!thay) return d
    soThay += 1
    return thay
  })
  let soThem = 0
  for (const [ma, d] of moi) {
    if (daCo.has(ma)) continue
    dong.push(d)
    soThem += 1
  }
  return { noiDung: ghiCsv(COT_FILE_TIEM, dong), soDongCu: cu.length, soThay, soThem, tongDong: dong.length }
}

/** Đường dẫn file thô của một tiệm trong một ngày, tính từ thi-truong-tho/. */
export function duongDanFileTiem(ngay: string, maTiem: string): string {
  if (!laNgay(ngay)) throw new Error('Ngày thu phải có dạng 2026-12-08.')
  if (!laMa(maTiem)) throw new Error('Mã tiệm chỉ gồm chữ không dấu, số và gạch nối.')
  return `tiem/${ngay}/${maTiem}.csv`
}
