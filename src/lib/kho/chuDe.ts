import { CAU_HINH_KHO } from './cauHinh'
import { congNgay } from './quyetDinh'
import type { KhoStore } from './store'
import { soCu, trungVi } from './phanTich'
import { cacCum } from './tieuDe'
import type {
  AnhChupSanPhamRecord,
  CumChuDeRecord,
  DemAnhChup,
  SanPhamTiemRecord,
  TiemTheoDoiRecord,
  ChuDeRecord,
} from './types'

export interface DuLieuChuDe {
  tiem: TiemTheoDoiRecord[]
  dem: DemAnhChup[]
  /** Ảnh chụp của ngày chụp gần nhất tới mốc, của mỗi tiệm. */
  anhCuoi: AnhChupSanPhamRecord[]
  sanPham: SanPhamTiemRecord[]
  chuDe: ChuDeRecord[]
  cum: CumChuDeRecord[]
}

export interface TinhTrangTiem {
  maTiem: string
  ngayDau: string
  ngayCuoi: string
  conTinh: boolean
  soSanh: 'ngay_dang' | 'du_moc' | null
  mocThieu: string[]
}

export type NhanLen = 'dang_len' | 'co_the_dang_len' | null

export interface DongChuDe {
  id: number
  ten: string
  soTiemCo: number
  soTiemTinh: number
  soMauDangCo: number
  moi30: number
  soSanh: { truoc: number; nay: number } | null
  nhan: NhanLen
  giaGiua: number | null
}

/** Ảnh chụp của ngày gần nhất tới mốc, theo tiệm. */
export function ngayAnhCuoiTheoTiem(d: DuLieuChuDe, moc: string): Map<string, AnhChupSanPhamRecord[]> {
  const out = new Map<string, AnhChupSanPhamRecord[]>()
  for (const x of d.anhCuoi) {
    if (x.ngay > moc) continue
    const ds = out.get(x.maTiem)
    if (!ds) out.set(x.maTiem, [x])
    else {
      const ngay = ds[0].ngay
      if (x.ngay > ngay) out.set(x.maTiem, [x])
      else if (x.ngay === ngay) ds.push(x)
    }
  }
  return out
}

/** Mỗi tiệm còn được tính không, và được đem so hai khoảng 30 ngày bằng cách nào. */
export function tinhTrangTiem(d: DuLieuChuDe, moc: string): TinhTrangTiem[] {
  const { chuDeSoNgay, chuDeLechMocNgay, chuDeTiLeNgayDang } = CAU_HINH_KHO
  const mocSoSanh = [congNgay(moc, -2 * chuDeSoNgay), congNgay(moc, -chuDeSoNgay), moc]
  const anhCuoi = ngayAnhCuoiTheoTiem(d, moc)
  const ngayChup = new Map<string, string[]>()
  for (const x of d.dem) {
    if (x.ngay > moc) continue
    const ds = ngayChup.get(x.maTiem)
    if (ds) ds.push(x.ngay)
    else ngayChup.set(x.maTiem, [x.ngay])
  }
  return d.tiem.map((tiem) => {
    const cacNgay = (ngayChup.get(tiem.ma) ?? []).sort()
    const ngayDau = cacNgay[0] ?? ''
    const ngayCuoi = cacNgay[cacNgay.length - 1] ?? ''
    const conTinh = ngayCuoi !== '' && !soCu(ngayCuoi, moc)
    const mocThieu = mocSoSanh.filter((m) => !cacNgay.some((x) => x <= m && x >= congNgay(m, -chuDeLechMocNgay)))
    const anh = anhCuoi.get(tiem.ma) ?? []
    const duNgayDang = anh.length > 0 && anh.filter((x) => x.ngayDang).length / anh.length >= chuDeTiLeNgayDang
    let soSanh: TinhTrangTiem['soSanh'] = null
    if (duNgayDang && !mocThieu.includes(moc)) soSanh = 'ngay_dang'
    else if (mocThieu.length === 0) soSanh = 'du_moc'
    return { maTiem: tiem.ma, ngayDau, ngayCuoi, conTinh, soSanh, mocThieu }
  })
}

/**
 * Ngày một sản phẩm được coi là mới; null = hàng có từ trước khi theo dõi.
 * Ngày đăng dùng được thì theo ngày đăng, kể cả mẫu có sẵn từ lần chụp đầu. Ngày đăng muộn hơn lần đầu thấy là
 * ngày đã bị chủ tiệm đặt lại nên bỏ qua. Không có ngày đăng thì mẫu thấy ở ngày chụp đầu của tiệm không phải mẫu mới,
 * kể cả khi lanChupTruoc có giá trị vì một file cũ được nạp muộn.
 */
export function ngayMoi(sp: SanPhamTiemRecord, ngayDauCuaTiem: string): string | null {
  if (sp.ngayDang && sp.ngayDang <= sp.lanDauThay) return sp.ngayDang
  if (sp.lanChupTruoc === null || sp.lanDauThay === ngayDauCuaTiem) return null
  return sp.lanDauThay
}

/** Hai khoảng liền nhau, không chung ngày nào: nay = (moc-30, moc], truoc = (moc-60, moc-30]. */
export function khoangCuaNgay(ngay: string | null, moc: string): 'nay' | 'truoc' | null {
  const n = CAU_HINH_KHO.chuDeSoNgay
  if (ngay === null || ngay > moc || ngay <= congNgay(moc, -2 * n)) return null
  return ngay > congNgay(moc, -n) ? 'nay' : 'truoc'
}

/** "Đang lên" chỉ khi các tiệm thấy đủ đã đạt; phải nhờ tới tiệm chỉ thấy một phần mới đạt thì là "có thể". */
export function xetDangLen(theoTiem: Array<{ motPhan: boolean; truoc: number; nay: number }>): NhanLen {
  const dat = (ds: typeof theoTiem): boolean => {
    const truoc = ds.reduce((a, x) => a + x.truoc, 0)
    const nay = ds.reduce((a, x) => a + x.nay, 0)
    return nay > truoc && nay >= CAU_HINH_KHO.chuDeDangLenMau && ds.filter((x) => x.nay > x.truoc).length >= CAU_HINH_KHO.chuDeDangLenTiem
  }
  if (dat(theoTiem.filter((x) => !x.motPhan))) return 'dang_len'
  return dat(theoTiem) ? 'co_the_dang_len' : null
}

/**
 * Hàm khớp một tiêu đề với mọi chủ đề: trả chủ đề nào khớp, nhờ những cụm nào.
 * Mỗi tiêu đề chỉ tách một lần rồi tra bảng cụm, nên 200 chủ đề không làm chậm gấp 200 lần.
 */
export function taoBoKhop(cum: CumChuDeRecord[]): (ten: string) => Map<number, string[]> {
  const chuDeCuaCum = new Map<string, number>()
  let daiNhat = 0
  for (const x of cum) {
    if (x.chuDeId === null) continue
    chuDeCuaCum.set(x.cum, x.chuDeId)
    daiNhat = Math.max(daiNhat, x.cum.split(' ').length)
  }
  const nho = new Map<string, Map<number, string[]>>()
  return (ten) => {
    const co = nho.get(ten)
    if (co) return co
    const ra = new Map<number, string[]>()
    if (daiNhat > 0) {
      for (const c of cacCum(ten, daiNhat).keys()) {
        const id = chuDeCuaCum.get(c)
        if (id === undefined) continue
        const ds = ra.get(id)
        if (ds) ds.push(c)
        else ra.set(id, [c])
      }
    }
    nho.set(ten, ra)
    return ra
  }
}

const BAC_NHAN = { dang_len: 0, co_the_dang_len: 1 } as const

/** Mỗi chủ đề một dòng. Một mẫu có thể nằm ở nhiều chủ đề nên các dòng KHÔNG cộng được với nhau. */
export function demChuDe(d: DuLieuChuDe, moc: string): { dong: DongChuDe[]; soMauChuaThuoc: number; soMau: number } {
  const tinh = new Map(tinhTrangTiem(d, moc).filter((x) => x.conTinh).map((x) => [x.maTiem, x]))
  const soSanhDuoc = d.tiem.filter((t) => tinh.get(t.ma)?.soSanh)
  const khop = taoBoKhop(d.cum)
  const dem = new Map(d.chuDe.map((x) => [x.id, { tiem: new Set<string>(), gia: [] as number[], moi30: 0, theoTiem: new Map<string, { truoc: number; nay: number }>() }]))

  let soMau = 0
  let soMauChuaThuoc = 0
  for (const [maTiem, anh] of ngayAnhCuoiTheoTiem(d, moc)) {
    if (!tinh.has(maTiem)) continue
    for (const x of anh) {
      soMau += 1
      const cacId = khop(x.ten)
      if (cacId.size === 0) soMauChuaThuoc += 1
      for (const id of cacId.keys()) {
        const c = dem.get(id)
        c?.tiem.add(maTiem)
        c?.gia.push(x.gia)
      }
    }
  }
  for (const sp of d.sanPham) {
    const tt = tinh.get(sp.maTiem)
    if (!tt || sp.lanDauThay > moc) continue
    const khoang = khoangCuaNgay(ngayMoi(sp, tt.ngayDau), moc)
    if (khoang === null) continue
    for (const id of khop(sp.ten).keys()) {
      const c = dem.get(id)
      if (!c) continue
      if (khoang === 'nay') c.moi30 += 1
      if (tt.soSanh === null) continue
      const o = c.theoTiem.get(sp.maTiem) ?? { truoc: 0, nay: 0 }
      o[khoang] += 1
      c.theoTiem.set(sp.maTiem, o)
    }
  }

  const dong = d.chuDe.map((chuDe): DongChuDe => {
    const c = dem.get(chuDe.id)
    const theoTiem = soSanhDuoc.map((t) => ({ motPhan: t.motPhan ?? false, ...(c?.theoTiem.get(t.ma) ?? { truoc: 0, nay: 0 }) }))
    const duSoSanh = theoTiem.length >= CAU_HINH_KHO.chuDeDangLenTiem
    return {
      id: chuDe.id,
      ten: chuDe.ten,
      soTiemCo: c?.tiem.size ?? 0,
      soTiemTinh: tinh.size,
      soMauDangCo: c?.gia.length ?? 0,
      moi30: c?.moi30 ?? 0,
      soSanh: duSoSanh ? { truoc: theoTiem.reduce((a, x) => a + x.truoc, 0), nay: theoTiem.reduce((a, x) => a + x.nay, 0) } : null,
      nhan: duSoSanh ? xetDangLen(theoTiem) : null,
      giaGiua: trungVi(c?.gia ?? []),
    }
  })
  const bac = (x: DongChuDe) => (x.nhan ? BAC_NHAN[x.nhan] : 2)
  dong.sort((a, b) => bac(a) - bac(b) || b.moi30 - a.moi30 || b.soTiemCo - a.soTiemCo || a.ten.localeCompare(b.ten))
  return { dong, soMauChuaThuoc, soMau }
}

/** Đọc ảnh chụp gần nhất của từng tiệm rồi mới nạp phần còn lại của phép tính. */
export async function docDuLieuChuDe(store: KhoStore, moc: string): Promise<DuLieuChuDe> {
  const [tiem, dem, sanPham, chuDe, cum] = await Promise.all([
    store.danhSachTiem(),
    store.demAnhChupTheoNgay(),
    store.danhSachSanPhamTiem(),
    store.danhSachChuDe(),
    store.danhSachCumChuDe(),
  ])
  const anhCuoi = (await Promise.all(tiem.map(async (t) => {
    const cacNgay = dem.filter((x) => x.maTiem === t.ma && x.ngay <= moc).map((x) => x.ngay).sort()
    const ngay = cacNgay[cacNgay.length - 1]
    return ngay ? store.danhSachAnhChup({ maTiem: t.ma, ngay }) : []
  }))).flat()
  return { tiem, dem, anhCuoi, sanPham, chuDe, cum }
}
