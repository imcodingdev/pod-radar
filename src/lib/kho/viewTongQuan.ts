import { congNgay, type QuyetDinhRecord } from './quyetDinh'
import type { LanNapRecord, SanPhamTiemRecord, TiemTheoDoiRecord } from './types'
import { sanPhamMoi } from './viewTiem'

// Dữ liệu trang tổng quan và trang lịch sử lần nạp. File thuần.

export interface TongQuanView {
  soTiem: number
  /** Lần nạp gần nhất (theo giờ nạp, không theo ngày mốc); null = chưa nạp lần nào. */
  lanNapGanNhat: { luc: string; file: string; ketQua: string } | null
  soLanNap: number
  soLoChoXem: number
  /** Sản phẩm mới trong 7 ngày tính tới ngày mốc (bài 3: mã thấy lần đầu, không tính lần chụp đầu của tiệm). */
  soSanPhamMoi7Ngay: number
  /** Quyết định làm thử đã tới ngày xem lại mà chưa ghi kết quả. */
  soQuyetDinhToiHan: number
}

/** Quyết định làm thử tới hạn xem lại ở ngày mốc và chưa có kết quả, hạn sớm nhất đứng đầu. */
export function quyetDinhToiHan(quyetDinh: QuyetDinhRecord[], moc: string): QuyetDinhRecord[] {
  return quyetDinh
    .filter((q) => q.hanhDong === 'lam_thu' && q.ketQua === null && q.ngayXemLai !== null && q.ngayXemLai <= moc)
    .sort((a, b) => (a.ngayXemLai ?? '').localeCompare(b.ngayXemLai ?? '') || a.ma.localeCompare(b.ma))
}

export function viewTongQuan(
  tiem: TiemTheoDoiRecord[],
  lanNap: LanNapRecord[],
  sanPham: SanPhamTiemRecord[],
  quyetDinh: QuyetDinhRecord[],
  moc: string,
): TongQuanView {
  const ganNhat = [...lanNap].sort((a, b) => b.napLuc.localeCompare(a.napLuc) || b.id - a.id)[0]
  return {
    soTiem: tiem.length,
    lanNapGanNhat: ganNhat ? { luc: ganNhat.napLuc, file: ganNhat.file, ketQua: ganNhat.ketQua } : null,
    soLanNap: lanNap.length,
    soLoChoXem: lanNap.filter((x) => x.ketQua === 'cho_xem').length,
    soSanPhamMoi7Ngay: sanPhamMoi(sanPham, moc, congNgay(moc, -7)).length,
    soQuyetDinhToiHan: quyetDinhToiHan(quyetDinh, moc).length,
  }
}

export interface DongLanNapView extends LanNapRecord {
  /** Mã tiệm, slug cụm từ hoặc tên file, lấy từ đường dẫn. */
  ten: string
  /** Lý do gốc của lô khi bộ nạp giữ lại (không kèm dấu "đã chấp nhận…"). */
  lyDoLo: string | null
  /** Lúc người dùng bấm Chấp nhận hoặc Từ chối. */
  duyetLuc: string | null
}

const DUYET = /^đã (chấp nhận|từ chối) lúc (\S+) \((.*)\)$/

export function viewLanNap(lanNap: LanNapRecord[]): { choXem: DongLanNapView[]; lichSu: DongLanNapView[] } {
  const dong = lanNap
    .map((x): DongLanNapView => {
      const p = x.file.split('/')
      const duyet = x.thongBaoLoi?.match(DUYET) ?? null
      return {
        ...x,
        ten: p[p.length - 1].replace(/\.csv$/i, ''),
        lyDoLo: duyet ? duyet[3] : x.thongBaoLoi,
        duyetLuc: duyet ? duyet[2] : null,
      }
    })
    .sort((a, b) => b.id - a.id)
  return {
    choXem: dong.filter((x) => x.ketQua === 'cho_xem').sort((a, b) => a.ngayThu.localeCompare(b.ngayThu) || a.id - b.id),
    lichSu: dong,
  }
}
