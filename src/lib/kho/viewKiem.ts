import { congNgay } from './quyetDinh'
import type { AnhChupSanPhamRecord, DongBiLoaiRecord, KiemTayRecord, LanNapRecord } from './types'

// Trang /thi-truong/kiem: dòng bị loại theo lý do (bài 4), mẫu kiểm tay mỗi tuần (bài 5). File thuần.

export interface DongLoaiView {
  id: number
  lanNapId: number
  file: string
  ngayThu: string
  soDong: number
  lyDo: string
  noiDung: string
}

export interface NhomLyDo {
  lyDo: string
  soDong: number
  dong: DongLoaiView[]
}

/** Dòng bị loại của các file thu tới ngày mốc, gom theo lý do; nhóm nhiều dòng nhất đứng đầu. */
export function dongBiLoaiTheoLyDo(biLoai: DongBiLoaiRecord[], lanNap: LanNapRecord[], moc: string): NhomLyDo[] {
  const theoId = new Map(lanNap.map((x) => [x.id, x]))
  const nhom = new Map<string, DongLoaiView[]>()
  for (const d of biLoai) {
    const lan = theoId.get(d.lanNapId)
    if (!lan || lan.ngayThu > moc) continue
    const dong = { id: d.id, lanNapId: d.lanNapId, file: lan.file, ngayThu: lan.ngayThu, soDong: d.soDong, lyDo: d.lyDo, noiDung: d.noiDung }
    const ds = nhom.get(d.lyDo)
    if (ds) ds.push(dong)
    else nhom.set(d.lyDo, [dong])
  }
  return [...nhom.entries()]
    .map(([lyDo, dong]) => ({
      lyDo,
      soDong: dong.length,
      dong: dong.sort((a, b) => b.ngayThu.localeCompare(a.ngayThu) || a.file.localeCompare(b.file) || a.soDong - b.soDong),
    }))
    .sort((a, b) => b.soDong - a.soDong || a.lyDo.localeCompare(b.lyDo))
}

/** Thứ Hai của tuần chứa ngày mốc: mẫu kiểm tay giữ nguyên trong cả tuần đó. */
export function dauTuan(moc: string): string {
  const thu = new Date(`${moc}T00:00:00Z`).getUTCDay() // 0 = Chủ nhật
  return congNgay(moc, -((thu + 6) % 7))
}

/** Băm chuỗi ra số (FNV-1a 32 bit): dùng để xáo danh sách theo một cách lặp lại được, không cần số ngẫu nhiên. */
export function bamChuoi(chu: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < chu.length; i += 1) {
    h ^= chu.charCodeAt(i)
    h = Math.imul(h, 0x01000193) >>> 0
  }
  return h
}

export interface MucKiemTay {
  lanNapId: number
  ngay: string
  maTiem: string
  maSanPham: string
  ten: string
  gia: number
  soDanhGia: number | null
  url: string | null
  /** Kết quả lần soi gần nhất của dòng này; null = chưa soi. */
  ketQua: 'khop' | 'lech' | null
}

export interface MauKiemTayView {
  tuanTu: string
  tuanDen: string
  muc: MucKiemTay[]
  soDaSoi: number
  /** Tổng mọi lần kiểm tay đã ghi. */
  tongKhop: number
  tongLech: number
}

/**
 * Mẫu kiểm tay của tuần (bài 5): năm dòng ảnh chụp lấy "ngẫu nhiên" trong 7 ngày tính tới ngày mốc.
 * Cách lấy lặp lại được: cùng tuần, cùng dữ liệu thì ra cùng năm dòng, tải lại trang không đổi mẫu.
 * Dòng đã soi luôn được giữ trong mẫu của tuần đó.
 */
export function mauKiemTay(anhChup: AnhChupSanPhamRecord[], kiemTay: KiemTayRecord[], moc: string, soMuc = 5): MauKiemTayView {
  const tuanTu = dauTuan(moc)
  const tuanDen = congNgay(tuanTu, 6)
  const tu = congNgay(moc, -6)
  const ungVien = anhChup.filter((x) => x.ngay >= tu && x.ngay <= moc)
  const khoa = (lanNapId: number, maSanPham: string | null) => `${lanNapId}|${maSanPham ?? ''}`
  // Một dòng ảnh chụp đã soi thì giữ kết quả lần soi gần nhất, dù đang xem theo ngày mốc nào.
  const trongTuan = new Map<string, 'khop' | 'lech'>()
  for (const k of [...kiemTay].sort((a, b) => a.luc.localeCompare(b.luc) || a.id - b.id)) {
    trongTuan.set(khoa(k.lanNapId, k.maSanPham), k.ketQua)
  }
  const xao = [...ungVien].sort(
    (a, b) =>
      bamChuoi(`${tuanTu}|${a.ngay}|${a.maTiem}|${a.maSanPham}`) - bamChuoi(`${tuanTu}|${b.ngay}|${b.maTiem}|${b.maSanPham}`) ||
      a.maSanPham.localeCompare(b.maSanPham),
  )
  const daSoi = xao.filter((x) => trongTuan.has(khoa(x.lanNapId, x.maSanPham)))
  const chuaSoi = xao.filter((x) => !trongTuan.has(khoa(x.lanNapId, x.maSanPham)))
  const chon = [...daSoi, ...chuaSoi].slice(0, Math.max(soMuc, daSoi.length))
  const muc = chon.map((x) => ({
    lanNapId: x.lanNapId,
    ngay: x.ngay,
    maTiem: x.maTiem,
    maSanPham: x.maSanPham,
    ten: x.ten,
    gia: x.gia,
    soDanhGia: x.soDanhGia,
    url: x.url,
    ketQua: trongTuan.get(khoa(x.lanNapId, x.maSanPham)) ?? null,
  }))
  return {
    tuanTu,
    tuanDen,
    muc,
    soDaSoi: muc.filter((x) => x.ketQua !== null).length,
    tongKhop: kiemTay.filter((k) => k.ketQua === 'khop').length,
    tongLech: kiemTay.filter((k) => k.ketQua === 'lech').length,
  }
}
