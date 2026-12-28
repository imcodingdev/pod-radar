import { CAU_HINH_KHO } from './cauHinh'

// ---------- Bài 9: sổ quyết định ----------

export type HanhDong = 'lam_thu' | 'bo_qua' | 'cho_them'
export type KetQuaQuyetDinh = 'dat' | 'khong_dat'

export interface QuyetDinhInput {
  ma: string
  ngay: string
  tuKhoa: string
  hanhDong: HanhDong
  ghiChu: string
  /** Số đơn trong 30 ngày để gọi là đạt. Bắt buộc khi lam_thu, phải viết TRƯỚC khi biết kết quả. */
  nguongDat?: number | null
  /** Bỏ trống thì máy tự đặt: ngày quyết định + 30 ngày. */
  ngayXemLai?: string | null
}

export interface BangChungInput {
  loai: string // 'cua_hang_khac' | 'luot_tim' | 'ban_chay' | 'cua_minh'
  moTa: string // câu chữ có con số, đúng như trang hiện hôm đó
  loaiSo: string // 'do_duoc' | 'uoc_luong' | 'gian_tiep'
  nguon: string
  ngayThu: string
}

export interface QuyetDinhRecord {
  ma: string
  ngay: string
  tuKhoa: string
  hanhDong: HanhDong
  ghiChu: string
  nguongDat: number | null
  ngayXemLai: string | null
  soDon30Ngay: number | null
  ketQua: KetQuaQuyetDinh | null
  bangChung: BangChungInput[]
}

export const SO_NGAY_XEM_LAI = 30

/** Cộng số ngày vào một ngày dạng 2026-12-08. */
export function congNgay(ngay: string, soNgay: number): string {
  const moc = new Date(`${ngay}T00:00:00Z`)
  moc.setUTCDate(moc.getUTCDate() + soNgay)
  return moc.toISOString().slice(0, 10)
}

/** Trả câu báo lỗi đọc hiểu được, hoặc null nếu quyết định lưu được. */
export function kiemTraQuyetDinh(input: QuyetDinhInput): string | null {
  if (!input.ma.trim()) return 'Thiếu mã quyết định.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.ngay)) return 'Ngày quyết định phải có dạng 2026-12-08.'
  if (!input.tuKhoa.trim()) return 'Thiếu cụm từ của quyết định.'
  if (!input.ghiChu.trim()) return 'Thiếu ghi chú: viết một câu vì sao quyết định như vậy.'
  if (input.hanhDong === 'lam_thu') {
    const nguong = input.nguongDat
    if (nguong === null || nguong === undefined || !Number.isInteger(nguong) || nguong < 0) {
      return 'Quyết định làm thử phải ghi trước ngưỡng đạt: bao nhiêu đơn trong 30 ngày thì gọi là đạt.'
    }
  }
  return null
}

/** Tạo quyết định, CHÉP bằng chứng lại: sửa dữ liệu gốc sau đó không đổi bằng chứng đã lưu. */
export function taoQuyetDinh(input: QuyetDinhInput, bangChung: BangChungInput[] = []): QuyetDinhRecord {
  const loi = kiemTraQuyetDinh(input)
  if (loi) throw new Error(loi)
  const lamThu = input.hanhDong === 'lam_thu'
  return {
    ma: input.ma.trim(),
    ngay: input.ngay,
    tuKhoa: input.tuKhoa.trim(),
    hanhDong: input.hanhDong,
    ghiChu: input.ghiChu.trim(),
    nguongDat: lamThu ? (input.nguongDat ?? null) : null,
    ngayXemLai: lamThu ? (input.ngayXemLai ?? congNgay(input.ngay, SO_NGAY_XEM_LAI)) : null,
    soDon30Ngay: null,
    ketQua: null,
    bangChung: bangChung.map((x) => ({
      loai: x.loai,
      moTa: x.moTa,
      loaiSo: x.loaiSo,
      nguon: x.nguon,
      ngayThu: x.ngayThu,
    })),
  }
}

/** Điền số đơn ở ngày xem lại. Kết quả do máy tính từ ngưỡng đã viết trước. */
export function capNhatKetQua(q: QuyetDinhRecord, soDon30Ngay: number): QuyetDinhRecord {
  if (q.hanhDong !== 'lam_thu' || q.nguongDat === null) {
    throw new Error('Chỉ quyết định làm thử có ngưỡng đạt mới có kết quả.')
  }
  if (!Number.isInteger(soDon30Ngay) || soDon30Ngay < 0) {
    throw new Error('Số đơn trong 30 ngày phải là số nguyên không âm.')
  }
  return {
    ...q,
    bangChung: q.bangChung.map((x) => ({ ...x })),
    soDon30Ngay,
    ketQua: soDon30Ngay >= q.nguongDat ? 'dat' : 'khong_dat',
  }
}

export type NhomCachChon = 'mot_loai' | 'tu_hai_loai'

export interface ThongKeNhom {
  nhom: NhomCachChon
  tong: number
  dat: number
  /** Chỉ có khi nhóm có từ 5 quyết định; dưới đó là null và trang hiện "dat trên tong". */
  phanTram: number | null
}

/**
 * "Cách chọn đúng tới đâu": chia các quyết định làm thử ĐÃ có kết quả thành hai nhóm
 * theo số LOẠI bằng chứng khác nhau (một loại, từ hai loại).
 * Quyết định bo_qua, cho_them, chưa có kết quả hoặc không có bằng chứng thì không tính.
 */
export function thongKeCachChon(
  quyetDinh: QuyetDinhRecord[],
  toiThieu: number = CAU_HINH_KHO.quyetDinhToiThieu,
): ThongKeNhom[] {
  const nhom: Record<NhomCachChon, { tong: number; dat: number }> = {
    mot_loai: { tong: 0, dat: 0 },
    tu_hai_loai: { tong: 0, dat: 0 },
  }
  for (const q of quyetDinh) {
    if (q.hanhDong !== 'lam_thu' || q.ketQua === null) continue
    const soLoai = new Set(q.bangChung.map((b) => b.loai)).size
    if (soLoai === 0) continue
    const o = soLoai === 1 ? nhom.mot_loai : nhom.tu_hai_loai
    o.tong += 1
    if (q.ketQua === 'dat') o.dat += 1
  }
  return (['mot_loai', 'tu_hai_loai'] as const).map((ten) => ({
    nhom: ten,
    tong: nhom[ten].tong,
    dat: nhom[ten].dat,
    phanTram: nhom[ten].tong >= toiThieu ? Math.round((nhom[ten].dat / nhom[ten].tong) * 100) : null,
  }))
}

export interface ChiPhiNguon {
  ma: string
  chiPhiThang: number
  phutMoiTuan: number
  tienTrongKy: number
  quyetDinh: number
  /** null khi nguồn chưa góp vào quyết định nào: không chia cho 0. */
  tienMoiQuyetDinh: number | null
}

/** Bảng chi phí theo nguồn, đặt cạnh số quyết định có dùng bằng chứng từ nguồn đó. */
export function bangChiPhiTheoNguon(
  nguon: Array<{ ma: string; chiPhiThang: number; phutMoiTuan: number; dangDung: boolean }>,
  quyetDinh: Array<{ bangChung: Array<{ nguon: string }> }>,
  soThang = 3,
): ChiPhiNguon[] {
  return nguon
    .filter((n) => n.dangDung)
    .map((n) => {
      const soQuyetDinh = quyetDinh.filter((q) => q.bangChung.some((b) => b.nguon === n.ma)).length
      const tienTrongKy = n.chiPhiThang * soThang
      return {
        ma: n.ma,
        chiPhiThang: n.chiPhiThang,
        phutMoiTuan: n.phutMoiTuan,
        tienTrongKy,
        quyetDinh: soQuyetDinh,
        tienMoiQuyetDinh: soQuyetDinh > 0 ? Math.round(tienTrongKy / soQuyetDinh) : null,
      }
    })
}
