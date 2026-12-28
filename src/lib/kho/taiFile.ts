import { slugHoa } from './csv'
import { laMa, laNgay } from './dinhDang'
import type { NguonTho } from './types'

// Tải file CSV lên từ trình duyệt: tính đường dẫn file thô từ nguồn, ngày thu và tên file. File thuần.

export const GIOI_HAN_FILE = 5 * 1024 * 1024

export const COT_BAT_BUOC: Record<NguonTho, string[]> = {
  tiem: ['maTiem', 'maSanPham', 'ten', 'gia', 'soDanhGia', 'banChay'],
  'tim-kiem': ['tuKhoa', 'viTri', 'maSanPham', 'maTiem', 'ten', 'gia', 'soDanhGia', 'quangCao'],
  'tu-khoa': ['tuKhoa', 'thang', 'luotTim'],
}

export interface YeuCauTaiFile {
  nguon: string
  ngayThu: string
  tenFile: string
  kichThuoc: number
  /** Với nguồn tiem: mã tiệm chọn trên form. */
  maTiem?: string
  /** Với nguồn tu-khoa: 'tu-khoa-quang-cao' hoặc 'tu-khoa-san'. */
  nguonLuotTim?: string
}

export type KetQuaDuongDan = { ok: true; duongDan: string } | { ok: false; loi: string }

/**
 * Đường dẫn file thô (tính từ thi-truong-tho/) cho một file tải lên. Mọi phần của đường dẫn đều do app dựng
 * từ ngày đã kiểm, mã đã kiểm và slug của tên file, nên không thể ghi ra ngoài thi-truong-tho/.
 */
export function duongDanTaiLen(y: YeuCauTaiFile): KetQuaDuongDan {
  if (y.nguon !== 'tiem' && y.nguon !== 'tim-kiem' && y.nguon !== 'tu-khoa') {
    return { ok: false, loi: 'Chọn loại dữ liệu của file: sản phẩm của tiệm, trang kết quả tìm, hoặc lượt tìm.' }
  }
  if (!laNgay(y.ngayThu)) return { ok: false, loi: 'Chọn ngày thu của file.' }
  if (!y.tenFile.toLowerCase().endsWith('.csv')) return { ok: false, loi: 'Chỉ nhận file .csv.' }
  if (y.kichThuoc <= 0) return { ok: false, loi: 'File trống.' }
  if (y.kichThuoc > GIOI_HAN_FILE) return { ok: false, loi: 'File lớn hơn 5 MB. Chia file thành các phần nhỏ hơn rồi tải lại.' }

  const goc = y.tenFile.replaceAll('\\', '/').split('/').pop() ?? ''
  const than = slugHoa(goc.replace(/\.csv$/i, '')).slice(0, 60)
  if (y.nguon === 'tiem') {
    if (!laMa(y.maTiem)) return { ok: false, loi: 'Chọn tiệm mà file này thuộc về.' }
    return { ok: true, duongDan: `tiem/${y.ngayThu}/${y.maTiem}.csv` }
  }
  if (y.nguon === 'tim-kiem') {
    if (than === '') return { ok: false, loi: 'Tên file cần có chữ hoặc số, ví dụ beeswax-candle.csv.' }
    return { ok: true, duongDan: `tim-kiem/${y.ngayThu}/${than}.csv` }
  }
  if (y.nguonLuotTim !== 'tu-khoa-quang-cao' && y.nguonLuotTim !== 'tu-khoa-san') {
    return { ok: false, loi: 'Chọn nơi cho ra con số lượt tìm: công cụ từ khoá quảng cáo hay báo cáo của sàn.' }
  }
  // Bộ nạp nhận ra nguồn lượt tìm từ đầu tên file và ngày thu từ đuôi tên file.
  const dau = y.nguonLuotTim === 'tu-khoa-quang-cao' ? 'quang-cao' : 'san-tmdt'
  const giua = than
    .replace(/(^|-)thu-\d{4}-\d{2}-\d{2}/g, '')
    .replace(/\d{4}-\d{2}-\d{2}/g, '')
    .replace(/^(quang-cao|san-tmdt)/, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return { ok: true, duongDan: `tu-khoa/${dau}${giua ? `-${giua}` : ''}-thu-${y.ngayThu}.csv` }
}

/** File có đúng các cột đầu của nguồn không. Trả câu báo lỗi nêu cột cần có, hoặc null. */
export function kiemTieuDe(dongDau: string[], nguon: NguonTho): string | null {
  const can = COT_BAT_BUOC[nguon]
  const co = dongDau.map((x) => x.trim())
  if (can.every((ten, i) => co[i] === ten)) return null
  return `Dòng đầu của file phải là: ${can.join(', ')}. File này có dòng đầu: ${co.slice(0, 8).join(', ') || '(trống)'}.`
}
