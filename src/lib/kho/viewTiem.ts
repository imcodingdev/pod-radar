import { congNgay } from './quyetDinh'
import { soNgayGiua } from './phanTich'
import type {
  AnhChupSanPhamRecord,
  DemAnhChup,
  LanNapRecord,
  SanPhamTiemRecord,
  TiemTheoDoiRecord,
} from './types'

// Dữ liệu của trang /thi-truong/tiem và /thi-truong/tiem/[ma]. File thuần: nhận dòng từ kho, trả thứ trang hiện.

export interface DongTiemView {
  ma: string
  ten: string
  san: string
  maNgoai: string | null
  ghiChu: string | null
  /** null = tới ngày mốc tiệm chưa có ảnh chụp nào. */
  ngayChupGanNhat: string | null
  soSanPham: number | null
  /** Các ngày không có ảnh chụp, từ lần chụp đầu tới ngày mốc, xếp tăng dần. */
  ngayThieu: string[]
}

/** Mỗi tiệm một dòng: ngày chụp gần nhất, số sản phẩm của lần chụp đó, các ngày thiếu (bài 3). */
export function viewDanhSachTiem(tiem: TiemTheoDoiRecord[], dem: DemAnhChup[], moc: string): DongTiemView[] {
  return [...tiem]
    .sort((a, b) => a.ma.localeCompare(b.ma))
    .map((t) => {
      const cuaTiem = dem.filter((x) => x.maTiem === t.ma && x.ngay <= moc).sort((a, b) => a.ngay.localeCompare(b.ngay))
      const cuoi = cuaTiem[cuaTiem.length - 1]
      const co = new Set(cuaTiem.map((x) => x.ngay))
      const ngayThieu: string[] = []
      if (cuaTiem.length > 0) {
        for (let d = cuaTiem[0].ngay; d <= moc; d = congNgay(d, 1)) {
          if (!co.has(d)) ngayThieu.push(d)
        }
      }
      return {
        ma: t.ma,
        ten: t.ten,
        san: t.san,
        maNgoai: t.maNgoai,
        ghiChu: t.ghiChu ?? null,
        ngayChupGanNhat: cuoi?.ngay ?? null,
        soSanPham: cuoi?.soSanPham ?? null,
        ngayThieu,
      }
    })
}

export interface SanPhamMoiView {
  maTiem: string
  maSanPham: string
  ten: string
  lanDauThay: string
  /** true: biết đúng ngày; false: chỉ biết trong một khoảng vì giữa hai lần chụp có ngày thiếu. */
  dungNgay: boolean
  /** Đầu khoảng (ngày sau lần chụp liền trước). Bằng lanDauThay khi biết đúng ngày. */
  tuNgay: string
}

/**
 * Sản phẩm mới (bài 3): mã có lanChupTruoc. Mã thấy ở lần chụp đầu tiên của tiệm có lanChupTruoc trống,
 * là hàng có từ trước khi theo dõi, không tính là mới. `tu` để lọc "mới trong N ngày qua" (lanDauThay > tu).
 */
export function sanPhamMoi(sanPham: SanPhamTiemRecord[], moc: string, tu?: string): SanPhamMoiView[] {
  return sanPham
    .filter((x) => x.lanChupTruoc !== null && x.lanDauThay <= moc && (!tu || x.lanDauThay > tu))
    .map((x) => {
      const tuNgay = congNgay(x.lanChupTruoc as string, 1)
      return {
        maTiem: x.maTiem,
        maSanPham: x.maSanPham,
        ten: x.ten,
        lanDauThay: x.lanDauThay,
        dungNgay: tuNgay === x.lanDauThay,
        tuNgay,
      }
    })
    .sort((a, b) => b.lanDauThay.localeCompare(a.lanDauThay) || a.maSanPham.localeCompare(b.maSanPham))
}

/** Các ngày tiệm có lô hợp lệ (ketQua ok) tới ngày mốc, xếp tăng dần. */
export function cacNgayLoHopLe(lanNap: LanNapRecord[], maTiem: string, moc: string): string[] {
  const ngay = lanNap
    .filter((x) => x.nguon === 'tiem' && x.ketQua === 'ok' && x.ngayThu <= moc && x.file.endsWith(`/${maTiem}.csv`))
    .map((x) => x.ngayThu)
  return [...new Set(ngay)].sort()
}

export interface SanPhamBienMatView {
  maSanPham: string
  ten: string
  lanCuoiThay: string
  /** Lô hợp lệ đầu tiên không còn thấy sản phẩm. */
  khongConThayTu: string
}

export interface DiemLichSu {
  ngay: string
  gia: number
  luotThich: number | null
  soDanhGia: number | null
}

export interface LichSuSanPhamView {
  maSanPham: string
  ten: string
  diem: DiemLichSu[]
  giaDau: number
  giaCuoi: number
  /** Số lần giá đổi giữa hai lần chụp liền nhau. */
  soLanDoiGia: number
  luotThichDau: number | null
  luotThichCuoi: number | null
}

export interface ChiTietTiemView {
  ngayChupGanNhat: string | null
  /** Sản phẩm trong lần chụp gần nhất, kèm giá của lần chụp liền trước nếu khác. */
  sanPham: Array<AnhChupSanPhamRecord & { giaTruoc: number | null }>
  moi: SanPhamMoiView[]
  bienMat: SanPhamBienMatView[]
  lichSu: LichSuSanPhamView[]
  cacNgayHopLe: string[]
  ngayThieu: string[]
}

/**
 * Trang một tiệm. `anhChup`, `sanPham` là dòng của riêng tiệm này.
 * Sản phẩm biến mất (bài 5): vắng mặt trong HAI lô hợp lệ liên tiếp gần nhất. Lô lỗi, chờ xem, từ chối không tính.
 * Dòng bị loại vì giá vẫn dời lanCuoiThay nên sản phẩm đó không bị coi là biến mất.
 */
export function viewChiTietTiem(
  maTiem: string,
  anhChup: AnhChupSanPhamRecord[],
  sanPham: SanPhamTiemRecord[],
  lanNap: LanNapRecord[],
  moc: string,
): ChiTietTiemView {
  const anh = anhChup.filter((x) => x.maTiem === maTiem && x.ngay <= moc).sort((a, b) => a.ngay.localeCompare(b.ngay))
  const cacNgayAnh = [...new Set(anh.map((x) => x.ngay))]
  const ngayChupGanNhat = cacNgayAnh[cacNgayAnh.length - 1] ?? null
  const ngayTruoc = cacNgayAnh[cacNgayAnh.length - 2] ?? null

  const theoMa = new Map<string, AnhChupSanPhamRecord[]>()
  for (const x of anh) {
    const ds = theoMa.get(x.maSanPham)
    if (ds) ds.push(x)
    else theoMa.set(x.maSanPham, [x])
  }

  const sanPhamGanNhat = anh
    .filter((x) => x.ngay === ngayChupGanNhat)
    .sort((a, b) => a.maSanPham.localeCompare(b.maSanPham))
    .map((x) => {
      const truoc = ngayTruoc ? theoMa.get(x.maSanPham)?.find((y) => y.ngay === ngayTruoc) : undefined
      return { ...x, giaTruoc: truoc && truoc.gia !== x.gia ? truoc.gia : null }
    })

  const cuaTiem = sanPham.filter((x) => x.maTiem === maTiem)
  const cacNgayHopLe = [...new Set([...cacNgayLoHopLe(lanNap, maTiem, moc), ...cacNgayAnh])].sort()
  const bienMat: SanPhamBienMatView[] = []
  if (cacNgayHopLe.length >= 2) {
    const apChot = cacNgayHopLe[cacNgayHopLe.length - 2]
    for (const sp of cuaTiem) {
      if (sp.lanDauThay > moc) continue
      const cuaMa = theoMa.get(sp.maSanPham) ?? []
      const anhCuoi = cuaMa[cuaMa.length - 1]?.ngay ?? sp.lanDauThay
      const cuoi = sp.lanCuoiThay <= moc && sp.lanCuoiThay > anhCuoi ? sp.lanCuoiThay : anhCuoi
      if (cuoi >= apChot) continue
      const tu = cacNgayHopLe.find((d) => d > cuoi)
      if (tu) bienMat.push({ maSanPham: sp.maSanPham, ten: sp.ten, lanCuoiThay: cuoi, khongConThayTu: tu })
    }
  }
  bienMat.sort((a, b) => b.khongConThayTu.localeCompare(a.khongConThayTu) || a.maSanPham.localeCompare(b.maSanPham))

  const lichSu: LichSuSanPhamView[] = [...theoMa.entries()]
    .map(([maSanPham, ds]) => {
      const diem = ds.map((x) => ({ ngay: x.ngay, gia: x.gia, luotThich: x.luotThich, soDanhGia: x.soDanhGia }))
      let soLanDoiGia = 0
      for (let i = 1; i < diem.length; i += 1) {
        if (diem[i].gia !== diem[i - 1].gia) soLanDoiGia += 1
      }
      const coThich = diem.filter((x) => x.luotThich !== null)
      return {
        maSanPham,
        ten: ds[ds.length - 1].ten,
        diem,
        giaDau: diem[0].gia,
        giaCuoi: diem[diem.length - 1].gia,
        soLanDoiGia,
        luotThichDau: coThich[0]?.luotThich ?? null,
        luotThichCuoi: coThich[coThich.length - 1]?.luotThich ?? null,
      }
    })
    .sort((a, b) => a.maSanPham.localeCompare(b.maSanPham))

  const co = new Set(cacNgayAnh)
  const ngayThieu: string[] = []
  if (cacNgayAnh.length > 0) {
    for (let d = cacNgayAnh[0]; d <= moc; d = congNgay(d, 1)) {
      if (!co.has(d)) ngayThieu.push(d)
    }
  }

  return {
    ngayChupGanNhat,
    sanPham: sanPhamGanNhat,
    moi: sanPhamMoi(cuaTiem, moc),
    bienMat,
    lichSu,
    cacNgayHopLe,
    ngayThieu,
  }
}

/** "3 ngày thiếu" gọn cho bảng: tối đa ba ngày gần nhất, còn lại gộp thành số đếm. */
export function tomTatNgayThieu(ngayThieu: string[], toiDa = 3): { gan: string[]; conLai: number } {
  const gan = ngayThieu.slice(-toiDa)
  return { gan, conLai: ngayThieu.length - gan.length }
}

/** Số ngày từ lần chụp gần nhất tới ngày mốc; null khi chưa chụp lần nào. */
export function soNgayTuLanChup(ngayChupGanNhat: string | null, moc: string): number | null {
  return ngayChupGanNhat === null ? null : soNgayGiua(moc, ngayChupGanNhat)
}
