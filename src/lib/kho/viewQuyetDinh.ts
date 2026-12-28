import { CAU_HINH_KHO } from './cauHinh'
import { docSoDem, laNgay, ngayHienThi, nhanNguonLuotTim, phanTramHienThi, soHienThi, thangHienThi } from './dinhDang'
import { coThuongHieu, soCu } from './phanTich'
import {
  congNgay,
  kiemTraQuyetDinh,
  SO_NGAY_XEM_LAI,
  taoQuyetDinh,
  thongKeCachChon,
  type BangChungInput,
  type HanhDong,
  type QuyetDinhRecord,
  type ThongKeNhom,
} from './quyetDinh'
import type { LuotTimRecord, SanPhamTiemRecord, ThuHangRecord } from './types'
import { NHAN_CHIEU, viewLuotTim } from './viewLuotTim'
import { BANG_CHUNG, LOAI_SO } from './viewNguon'
import { viewThuHang } from './viewThuHang'
import { quyetDinhToiHan } from './viewTongQuan'

// Trang /thi-truong/quyet-dinh (bài 9): gợi ý bằng chứng từ kho, kiểm form, ba phần của trang. File thuần.

export interface DuLieuBangChung {
  luotTim: LuotTimRecord[]
  thuHang: ThuHangRecord[]
  sanPham: SanPhamTiemRecord[]
}

function coDuTu(ten: string, cum: string): boolean {
  const chu = ten.toLowerCase()
  return cum
    .toLowerCase()
    .split(/\s+/)
    .filter((x) => x !== '')
    .every((tu) => chu.includes(tu))
}

const SO_NGAY_SAN_PHAM_MOI = 30

/**
 * Các dòng bằng chứng kho đang có cho một cụm từ (hoặc một mã sản phẩm) ở ngày mốc.
 * Mỗi dòng là một câu có con số, kèm loại số, nguồn và ngày thu, để người dùng sửa câu chữ rồi CHÉP vào quyết định.
 * Kho không có gì thì trả mảng rỗng, không bịa.
 */
export function goiYBangChung(doiTuong: string, kho: DuLieuBangChung, moc: string): BangChungInput[] {
  const cum = doiTuong.replace(/\s+/g, ' ').trim()
  if (cum === '') return []
  const ra: BangChungInput[] = []

  // Lượt tìm: mỗi nguồn một dòng, không cộng.
  const dongLuotTim = viewLuotTim(kho.luotTim, moc).dong.find((x) => x.tuKhoa === cum.toLowerCase())
  for (const o of Object.values(dongLuotTim?.nguon ?? {})) {
    const chieu = o.chieu && o.phanTram !== null ? `, ${NHAN_CHIEU[o.chieu]} ${phanTramHienThi(o.phanTram)} so với tháng ${thangHienThi(o.thangDau)}` : ''
    ra.push({
      loai: 'luot_tim',
      moTa: `Tháng ${thangHienThi(o.thang)}: ${soHienThi(o.luotTim)} lượt tìm theo ${nhanNguonLuotTim(o.nguon)}${chieu}`,
      loaiSo: o.loaiSo,
      nguon: o.nguon,
      ngayThu: o.ngayThu,
    })
  }

  // Cửa hàng khác: tiệm theo dõi vừa lên mẫu có đủ các từ của cụm trong tên, hoặc đúng mã sản phẩm đó.
  const tu = congNgay(moc, -SO_NGAY_SAN_PHAM_MOI)
  const moi = kho.sanPham.filter(
    (x) =>
      x.lanChupTruoc !== null &&
      x.lanDauThay <= moc &&
      x.lanDauThay > tu &&
      (coDuTu(x.ten, cum) || x.maSanPham.toLowerCase() === cum.toLowerCase()),
  )
  if (moi.length > 0) {
    const soTiemTheoDoi = new Set(kho.sanPham.filter((x) => x.lanDauThay <= moc).map((x) => x.maTiem)).size
    const cacNgay = moi.map((x) => x.lanDauThay).sort()
    const khoang = cacNgay[0] === cacNgay[cacNgay.length - 1] ? `ngày ${ngayHienThi(cacNgay[0])}` : `từ ${ngayHienThi(cacNgay[0])} tới ${ngayHienThi(cacNgay[cacNgay.length - 1])}`
    ra.push({
      loai: 'cua_hang_khac',
      moTa: `${new Set(moi.map((x) => x.maTiem)).size} trong ${soTiemTheoDoi} tiệm theo dõi lên mẫu mới ${khoang}: ${moi
        .slice(0, 6)
        .map((x) => `${x.maSanPham} (${x.maTiem})`)
        .join(', ')}`,
      loaiSo: 'do_duoc',
      nguon: 'tiem-theo-doi',
      ngayThu: cacNgay[cacNgay.length - 1],
    })
  }

  // Bán chạy (gián tiếp): mẫu leo vị trí tự nhiên nhiều nhất trong các lần chụp trang tìm kiếm của cụm.
  const hang = viewThuHang(kho.thuHang, cum.toLowerCase(), moc)
  let totNhat: { ma: string; tu: number; toi: number; soNgay: number; danhGia: number | null } | null = null
  for (const m of hang.mau) {
    const tuNhien = m.lichSu.filter((x) => x.viTriTuNhien != null)
    if (tuNhien.length < 2) continue
    const dau = tuNhien[0].viTriTuNhien as number
    const cuoi = tuNhien[tuNhien.length - 1].viTriTuNhien as number
    if (dau - cuoi <= 0) continue
    if (totNhat === null || dau - cuoi > totNhat.tu - totNhat.toi) {
      const danhGia = m.danhGiaDau !== null && m.danhGiaCuoi !== null ? m.danhGiaCuoi - m.danhGiaDau : null
      totNhat = { ma: m.maSanPham, tu: dau, toi: cuoi, soNgay: tuNhien.length, danhGia }
    }
  }
  if (totNhat) {
    const danhGia = totNhat.danhGia !== null && totNhat.danhGia > 0 ? `, đánh giá +${totNhat.danhGia}` : ''
    ra.push({
      loai: 'ban_chay',
      moTa: `${totNhat.ma} lên vị trí tự nhiên từ ${totNhat.tu} tới ${totNhat.toi} trong ${totNhat.soNgay} lần chụp${danhGia}`,
      loaiSo: 'gian_tiep',
      nguon: 'tim-kiem',
      ngayThu: hang.cacNgay[hang.cacNgay.length - 1],
    })
  }
  return ra
}

export interface CumDangXem {
  tuKhoa: string
  bangChung: BangChungInput[]
  soLoai: number
}

/**
 * "Đáng xem tuần này": cụm có ít nhất hai LOẠI bằng chứng còn mới (thu trong 45 ngày), không mang cờ thương hiệu,
 * và chưa có quyết định nào trong 30 ngày qua. Chỉ là gợi ý: trang không tự tạo quyết định.
 */
export function cumDangXem(kho: DuLieuBangChung, quyetDinh: QuyetDinhRecord[], thuongHieu: string[], moc: string): CumDangXem[] {
  const cacCum = [...new Set([...kho.luotTim.map((x) => x.tuKhoa), ...kho.thuHang.map((x) => x.tuKhoa)])].sort()
  const tu = congNgay(moc, -30)
  const vuaQuyet = new Set(quyetDinh.filter((q) => q.ngay > tu && q.ngay <= moc).map((q) => q.tuKhoa.toLowerCase()))
  return cacCum.flatMap((tuKhoa) => {
    if (coThuongHieu(tuKhoa, thuongHieu) || vuaQuyet.has(tuKhoa.toLowerCase())) return []
    const bangChung = goiYBangChung(tuKhoa, kho, moc).filter((b) => !soCu(b.ngayThu, moc))
    const soLoai = new Set(bangChung.map((b) => b.loai)).size
    return soLoai >= 2 ? [{ tuKhoa, bangChung, soLoai }] : []
  })
}

/** Mã quyết định kế tiếp theo dạng QD-001, QD-002… */
export function maQuyetDinhKeTiep(quyetDinh: Array<{ ma: string }>): string {
  const so = quyetDinh.map((q) => q.ma.match(/^QD-(\d+)$/)).flatMap((m) => (m ? [Number(m[1])] : []))
  return `QD-${String((so.length ? Math.max(...so) : 0) + 1).padStart(3, '0')}`
}

export interface OQuyetDinh {
  ma: string
  ngay: string
  tuKhoa: string
  hanhDong: string
  ghiChu: string
  nguongDat: string
  ngayXemLai: string
  bangChung: Array<{ loai: string; moTa: string; loaiSo: string; nguon: string; ngayThu: string }>
}

export type KetQuaKiemQuyetDinh = { ok: true; quyetDinh: QuyetDinhRecord } | { ok: false; loi: string }

/**
 * Kiểm form tạo quyết định ở máy chủ rồi dựng bản ghi (bằng chứng được chép lại).
 * Quyết định làm thử phải có ngưỡng đạt VÀ ngày xem lại, viết trước khi biết kết quả.
 */
export function kiemTraFormQuyetDinh(o: OQuyetDinh, maDaCo: string[] = []): KetQuaKiemQuyetDinh {
  const loi = (cau: string): KetQuaKiemQuyetDinh => ({ ok: false, loi: cau })
  const ma = o.ma.trim()
  if (!/^[A-Za-z0-9][A-Za-z0-9-]{0,39}$/.test(ma)) return loi('Mã quyết định chỉ gồm chữ không dấu, số và gạch nối. Ví dụ: QD-009.')
  if (maDaCo.includes(ma)) return loi(`Mã ${ma} đã có trong sổ. Quyết định đã ghi thì không ghi đè: dùng mã khác.`)
  if (o.hanhDong !== 'lam_thu' && o.hanhDong !== 'bo_qua' && o.hanhDong !== 'cho_them') return loi('Chọn hành động: làm thử, bỏ qua, hoặc chờ thêm bằng chứng.')
  const hanhDong: HanhDong = o.hanhDong
  if (!laNgay(o.ngay)) return loi('Chọn ngày quyết định.')
  if (o.tuKhoa.trim().length > 200) return loi('Cụm từ hoặc tên sản phẩm dài quá 200 ký tự.')
  if (o.ghiChu.length > 1000) return loi('Ghi chú dài quá 1.000 ký tự.')

  let nguongDat: number | null = null
  let ngayXemLai: string | null = null
  if (hanhDong === 'lam_thu') {
    nguongDat = docSoDem(o.nguongDat)
    if (nguongDat === null) return loi('Quyết định làm thử phải ghi trước ngưỡng đạt: bao nhiêu đơn trong 30 ngày thì gọi là đạt.')
    if (!laNgay(o.ngayXemLai)) return loi('Quyết định làm thử phải ghi trước ngày xem lại.')
    if (o.ngayXemLai <= o.ngay) return loi('Ngày xem lại phải sau ngày quyết định.')
    ngayXemLai = o.ngayXemLai
  }

  const bangChung: BangChungInput[] = []
  for (const [i, b] of o.bangChung.entries()) {
    const moTa = b.moTa.replace(/\s+/g, ' ').trim()
    if (moTa === '') continue
    const thu = `Dòng bằng chứng thứ ${i + 1}`
    if (moTa.length > 500) return loi(`${thu}: câu mô tả dài quá 500 ký tự.`)
    if (!(b.loai in BANG_CHUNG)) return loi(`${thu}: chọn loại bằng chứng.`)
    if (!(b.loaiSo in LOAI_SO)) return loi(`${thu}: chọn loại số (đo được, ước lượng hay gián tiếp).`)
    const nguon = b.nguon.trim()
    if (nguon === '' || nguon.length > 60) return loi(`${thu}: chọn nguồn cho ra con số.`)
    if (!laNgay(b.ngayThu)) return loi(`${thu}: chọn ngày thu của con số.`)
    bangChung.push({ loai: b.loai, moTa, loaiSo: b.loaiSo, nguon, ngayThu: b.ngayThu })
  }
  if (hanhDong === 'lam_thu' && bangChung.length === 0) {
    return loi('Quyết định làm thử cần ít nhất một dòng bằng chứng: bạn dựa vào đâu để làm mẫu này?')
  }

  const dauVao = { ma, ngay: o.ngay, tuKhoa: o.tuKhoa, hanhDong, ghiChu: o.ghiChu, nguongDat, ngayXemLai }
  const loiChung = kiemTraQuyetDinh(dauVao)
  if (loiChung) return loi(loiChung)
  return { ok: true, quyetDinh: taoQuyetDinh(dauVao, bangChung) }
}

export interface QuyetDinhView {
  /** Làm thử, tới ngày xem lại, chưa có kết quả. */
  toiHan: QuyetDinhRecord[]
  /** Làm thử, chưa tới ngày xem lại. */
  dangCho: QuyetDinhRecord[]
  /** "Cách chọn của tôi đúng tới đâu": phần trăm chỉ có khi nhóm đủ 5 quyết định. */
  thongKe: ThongKeNhom[]
  /** Mọi quyết định tới ngày mốc, mới nhất đứng đầu. */
  tatCa: QuyetDinhRecord[]
  maKeTiep: string
  ngayXemLaiMacDinh: string
}

export function viewQuyetDinh(quyetDinh: QuyetDinhRecord[], moc: string): QuyetDinhView {
  const toiMoc = quyetDinh.filter((q) => q.ngay <= moc)
  const toiHan = quyetDinhToiHan(toiMoc, moc)
  return {
    toiHan,
    dangCho: toiMoc
      .filter((q) => q.hanhDong === 'lam_thu' && q.ketQua === null && q.ngayXemLai !== null && q.ngayXemLai > moc)
      .sort((a, b) => (a.ngayXemLai ?? '').localeCompare(b.ngayXemLai ?? '')),
    thongKe: thongKeCachChon(toiMoc),
    tatCa: [...toiMoc].sort((a, b) => b.ngay.localeCompare(a.ngay) || b.ma.localeCompare(a.ma)),
    maKeTiep: maQuyetDinhKeTiep(quyetDinh),
    ngayXemLaiMacDinh: congNgay(moc, SO_NGAY_XEM_LAI),
  }
}

export const NHAN_HANH_DONG: Record<HanhDong, string> = { lam_thu: 'làm thử', bo_qua: 'bỏ qua', cho_them: 'chờ thêm' }
export const QUYET_DINH_TOI_THIEU = CAU_HINH_KHO.quyetDinhToiThieu
