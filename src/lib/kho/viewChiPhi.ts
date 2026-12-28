import { congNgay, bangChiPhiTheoNguon, type QuyetDinhRecord } from './quyetDinh'
import type { NguonRecord } from './types'
import type { SoTrongKho } from './viewNguon'

// Trang /thi-truong/chi-phi (bài 10): chi phí mỗi nguồn đặt cạnh số quyết định có bằng chứng từ nguồn đó. File thuần.

export const CAC_KY = [30, 90, 180, 360]

export function docKy(giaTri: string | string[] | undefined): number {
  const so = Number(Array.isArray(giaTri) ? giaTri[0] : giaTri)
  return CAC_KY.includes(so) ? so : 90
}

export interface DongChiPhi {
  ma: string
  ten: string
  loaiSo: string | null
  /** false: nguồn có mặt trong kho hoặc trong bằng chứng nhưng chưa khai ở bảng nguồn, nên chưa biết chi phí. */
  daKhai: boolean
  dangDung: boolean
  chiPhiThang: number | null
  tienTrongKy: number | null
  phutMoiTuan: number | null
  /** Số quyết định trong kỳ có ít nhất một dòng bằng chứng mang mã nguồn này. */
  quyetDinh: number
  /** null khi nguồn chưa góp vào quyết định nào (không chia cho 0) hoặc chưa khai chi phí. */
  tienMoiQuyetDinh: number | null
  /** Số dòng kho đang có từ nguồn này; null khi kho không đếm được theo mã nguồn đó. */
  dongTrongKho: number | null
}

export interface ChiPhiView {
  ky: number
  tuNgay: string
  denNgay: string
  soQuyetDinhTrongKy: number
  dong: DongChiPhi[]
  tongTienTrongKy: number
}

/**
 * Kỳ là `ky` ngày tính tới ngày mốc. Tiền trong kỳ = chi phí tháng × (kỳ / 30).
 * Nguồn đang tắt không vào bảng, trừ khi nó vẫn có quyết định trong kỳ.
 */
export function viewChiPhi(nguon: NguonRecord[], quyetDinh: QuyetDinhRecord[], trongKho: SoTrongKho[], moc: string, ky: number): ChiPhiView {
  const tuNgay = congNgay(moc, -ky + 1)
  const trongKy = quyetDinh.filter((q) => q.ngay >= tuNgay && q.ngay <= moc)
  const demQuyetDinh = (ma: string) => trongKy.filter((q) => q.bangChung.some((b) => b.nguon === ma)).length
  const dongKho = new Map(trongKho.map((x) => [x.ma, x]))
  const soThang = ky / 30
  const tinh = new Map(
    bangChiPhiTheoNguon(
      nguon.map((n) => ({ ...n, dangDung: true })),
      trongKy,
      soThang,
    ).map((x) => [x.ma, x]),
  )

  const dong: DongChiPhi[] = nguon
    .filter((n) => n.dangDung || demQuyetDinh(n.ma) > 0)
    .map((n) => {
      const t = tinh.get(n.ma)
      return {
        ma: n.ma,
        ten: n.ten,
        loaiSo: n.loaiSo,
        daKhai: true,
        dangDung: n.dangDung,
        chiPhiThang: n.chiPhiThang,
        tienTrongKy: t ? Math.round(t.tienTrongKy) : 0,
        phutMoiTuan: n.phutMoiTuan,
        quyetDinh: t?.quyetDinh ?? 0,
        tienMoiQuyetDinh: t?.tienMoiQuyetDinh ?? null,
        dongTrongKho: dongKho.get(n.ma)?.soFile ? (dongKho.get(n.ma)?.soDong ?? null) : null,
      }
    })
  const daKhai = new Set(nguon.map((n) => n.ma))
  const chuaKhai = new Set<string>()
  for (const x of trongKho) {
    if (x.soFile > 0 && !daKhai.has(x.ma)) chuaKhai.add(x.ma)
  }
  for (const q of trongKy) {
    for (const b of q.bangChung) {
      if (!daKhai.has(b.nguon)) chuaKhai.add(b.nguon)
    }
  }
  for (const ma of [...chuaKhai].sort()) {
    const kho = dongKho.get(ma)
    dong.push({
      ma,
      ten: kho?.nhan ?? ma,
      loaiSo: null,
      daKhai: false,
      dangDung: false,
      chiPhiThang: null,
      tienTrongKy: null,
      phutMoiTuan: null,
      quyetDinh: demQuyetDinh(ma),
      tienMoiQuyetDinh: null,
      dongTrongKho: kho && kho.soFile > 0 ? kho.soDong : null,
    })
  }
  return {
    ky,
    tuNgay,
    denNgay: moc,
    soQuyetDinhTrongKy: trongKy.length,
    dong,
    tongTienTrongKy: dong.reduce((n, x) => n + (x.dangDung ? (x.tienTrongKy ?? 0) : 0), 0),
  }
}
