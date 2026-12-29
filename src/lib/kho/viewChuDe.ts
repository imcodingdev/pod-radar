import { CAU_HINH_KHO } from './cauHinh'
import { demChuDe, khoangCuaNgay, ngayAnhCuoiTheoTiem, ngayMoi, taoBoKhop, tinhTrangTiem, type DongChuDe, type DuLieuChuDe } from './chuDe'
import { ngayHienThi } from './dinhDang'
import { goiYChuDe, thuongHieuCuaCum, type GoiY } from './goiYChuDe'
import { khoangGia } from './phanTich'
import { congNgay, type BangChungInput } from './quyetDinh'
import { cacCum, chuanHoaCum } from './tieuDe'
import type { LuotTimRecord } from './types'
import { goiYBangChung, type DuLieuBangChung } from './viewQuyetDinh'

// Dữ liệu của trang /thi-truong/chu-de, /thi-truong/chu-de/[id] và bằng chứng gửi sang trang Quyết định. File thuần.

export interface DongChuDeView extends DongChuDe {
  thuongHieu: string | null
}

export interface DanhSachChuDeView {
  dong: DongChuDeView[]
  soMau: number
  soMauChuaThuoc: number
  goiY: GoiY
  daBoQua: DuLieuChuDe['cum']
  soTiemCon: number
  tiemCu: string[]
  soTiemTheoNgayDang: number
  ngaySomNhatCoSoSanh: string | null
  tiemThieuMoc: Array<{ ten: string; moc: string[] }>
}

export interface MotChuDeView {
  dong: DongChuDe
  cum: DuLieuChuDe['cum']
  theoTiem: Array<{ maTiem: string; ten: string; soMau: number; moi30: number; motPhan: boolean }>
  mau: Array<{
    maTiem: string
    maSanPham: string
    ten: string
    url: string | null
    gia: number | null
    ngayMoi: string | null
    dungNgay: boolean
    tuNgay: string | null
    theoNgayDang: boolean
    conBan: boolean
    khopCum: string[]
  }>
  gia: { thapNhat: number | null; trungVi: number | null; caoNhat: number | null }
  tuDiKem: Array<{ tu: string; soMau: number }>
  luotTim: Array<{ tuKhoa: string; nguon: string; thang: string; luotTim: number; loaiSo: string; ngayThu: string }>
}

function thuongHieuCuaChuDe(d: DuLieuChuDe, thuongHieu: string[], id: number, ten: string): string | null {
  for (const x of d.cum) {
    if (x.chuDeId !== id) continue
    const th = thuongHieuCuaCum(x.hien, x.cum, thuongHieu)
    if (th) return th
  }
  return thuongHieuCuaCum(ten, chuanHoaCum(ten), thuongHieu)
}

export function viewDanhSachChuDe(d: DuLieuChuDe, thuongHieu: string[], moc: string): DanhSachChuDeView {
  const dem = demChuDe(d, moc)
  const ten = new Map(d.tiem.map((x) => [x.ma, x.ten]))
  const tatCa = tinhTrangTiem(d, moc)
  const conTinh = tatCa.filter((x) => x.conTinh)
  const chuaSo = conTinh.filter((x) => x.soSanh === null)
  // Còn thiếu mấy tiệm mới đủ để so, và tiệm muộn nhất trong số đó đủ 60 ngày vào hôm nào.
  const conThieu = CAU_HINH_KHO.chuDeDangLenTiem - (conTinh.length - chuaSo.length)
  const ngayDau = chuaSo.map((x) => x.ngayDau).sort()[conThieu - 1]
  const ngayDu = conThieu > 0 && ngayDau ? congNgay(ngayDau, 2 * CAU_HINH_KHO.chuDeSoNgay) : null
  return {
    dong: dem.dong.map((x) => ({ ...x, thuongHieu: thuongHieuCuaChuDe(d, thuongHieu, x.id, x.ten) })),
    soMau: dem.soMau,
    soMauChuaThuoc: dem.soMauChuaThuoc,
    goiY: goiYChuDe(d, thuongHieu, moc),
    daBoQua: d.cum.filter((x) => x.chuDeId === null),
    soTiemCon: conTinh.length,
    tiemCu: tatCa.filter((x) => !x.conTinh && x.ngayCuoi !== '').map((x) => ten.get(x.maTiem) ?? x.maTiem),
    soTiemTheoNgayDang: conTinh.filter((x) => x.soSanh === 'ngay_dang').length,
    // Đã qua ngày đó mà vẫn chưa so được thì lý do là thiếu lần chụp, xem tiemThieuMoc.
    ngaySomNhatCoSoSanh: ngayDu !== null && ngayDu > moc ? ngayDu : null,
    tiemThieuMoc: chuaSo.map((x) => ({ ten: ten.get(x.maTiem) ?? x.maTiem, moc: x.mocThieu })),
  }
}

export function viewMotChuDe(d: DuLieuChuDe, id: number, luotTim: LuotTimRecord[], moc: string): MotChuDeView | null {
  const dong = demChuDe(d, moc).dong.find((x) => x.id === id)
  if (!dong) return null
  const cum = d.cum.filter((x) => x.chuDeId === id)
  const hien = new Map(cum.map((x) => [x.cum, x.hien]))
  const khop = taoBoKhop(cum)
  const cumKhop = (ten: string) => (khop(ten).get(id) ?? []).map((c) => hien.get(c) ?? c)
  // Cùng tập tiệm với bảng danh sách: tiệm quá cũ không góp vào số nào.
  const tinh = new Map(tinhTrangTiem(d, moc).filter((x) => x.conTinh).map((x) => [x.maTiem, x]))

  const anhTheoMa = new Map<string, DuLieuChuDe['anhCuoi'][number]>()
  for (const [maTiem, anh] of ngayAnhCuoiTheoTiem(d, moc)) {
    if (tinh.has(maTiem)) for (const x of anh) anhTheoMa.set(`${maTiem}|${x.maSanPham}`, x)
  }
  const dem = new Map<string, { soMau: number; moi30: number }>([...tinh.keys()].map((ma) => [ma, { soMau: 0, moi30: 0 }]))
  const mau: MotChuDeView['mau'] = []
  const daCo = new Set<string>()
  const them = (maTiem: string, maSanPham: string, ten: string, cacCumKhop: string[], sp: DuLieuChuDe['sanPham'][number] | undefined) => {
    const anh = anhTheoMa.get(`${maTiem}|${maSanPham}`)
    const ngay = sp ? ngayMoi(sp, tinh.get(maTiem)?.ngayDau ?? '') : null
    const theoNgayDang = ngay !== null && ngay === sp?.ngayDang
    const tuNgay = ngay === null ? null : theoNgayDang || !sp?.lanChupTruoc ? ngay : congNgay(sp.lanChupTruoc, 1)
    mau.push({
      maTiem, maSanPham, ten, url: anh?.url ?? null, gia: anh?.gia ?? null, ngayMoi: ngay, dungNgay: ngay !== null && tuNgay === ngay, tuNgay, theoNgayDang, conBan: anh !== undefined, khopCum: cacCumKhop,
    })
  }
  for (const sp of d.sanPham) {
    if (!tinh.has(sp.maTiem) || sp.lanDauThay > moc) continue
    const khoa = `${sp.maTiem}|${sp.maSanPham}`
    const ten = anhTheoMa.get(khoa)?.ten ?? sp.ten
    const k = cumKhop(ten)
    daCo.add(khoa)
    if (k.length > 0) them(sp.maTiem, sp.maSanPham, ten, k, sp)
  }
  for (const [khoa, x] of anhTheoMa) {
    if (daCo.has(khoa)) continue
    const k = cumKhop(x.ten)
    if (k.length > 0) them(x.maTiem, x.maSanPham, x.ten, k, undefined)
  }
  for (const x of mau) {
    const o = dem.get(x.maTiem)
    if (!o) continue
    if (x.conBan) o.soMau += 1
    if (khoangCuaNgay(x.ngayMoi, moc) === 'nay') o.moi30 += 1
  }
  mau.sort((a, b) => (b.ngayMoi ?? '').localeCompare(a.ngayMoi ?? '') || Number(b.conBan) - Number(a.conBan) || a.ten.localeCompare(b.ten))

  const dangCo = mau.filter((x) => x.conBan)
  const tuCuaCum = new Set(cum.flatMap((x) => x.cum.split(' ')))
  const demTu = new Map<string, { hien: string; soMau: number }>()
  for (const x of dangCo) {
    for (const [tu, chu] of cacCum(x.ten, 1)) {
      if (tuCuaCum.has(tu)) continue
      const o = demTu.get(tu)
      if (o) o.soMau += 1
      else demTu.set(tu, { hien: chu, soMau: 1 })
    }
  }

  const moiNhat = new Map<string, LuotTimRecord>()
  for (const x of luotTim) {
    if (x.ngayThu > moc || !hien.has(chuanHoaCum(x.tuKhoa))) continue
    const khoa = `${x.tuKhoa}|${x.nguon}`
    const cu = moiNhat.get(khoa)
    if (!cu || x.thang > cu.thang) moiNhat.set(khoa, x)
  }

  return {
    dong,
    cum,
    theoTiem: d.tiem.flatMap((t) => {
      const o = dem.get(t.ma)
      return o ? [{ maTiem: t.ma, ten: t.ten, ...o, motPhan: t.motPhan ?? false }] : []
    }).sort((a, b) => b.moi30 - a.moi30 || b.soMau - a.soMau || a.ten.localeCompare(b.ten)),
    mau,
    gia: khoangGia(dangCo.flatMap((x) => (x.gia === null ? [] : [{ gia: x.gia }]))),
    tuDiKem: [...demTu.values()].filter((x) => x.soMau >= 2).map((x) => ({ tu: x.hien, soMau: x.soMau })).sort((a, b) => b.soMau - a.soMau || a.tu.localeCompare(b.tu)).slice(0, 25),
    luotTim: [...moiNhat.values()].map(({ tuKhoa, nguon, thang, luotTim: so, loaiSo, ngayThu }) => ({ tuKhoa, nguon, thang, luotTim: so, loaiSo, ngayThu })).sort((a, b) => a.tuKhoa.localeCompare(b.tuKhoa) || a.nguon.localeCompare(b.nguon)),
  }
}

/** Các dòng bằng chứng điền sẵn cho quyết định về một chủ đề: dòng tiệm khác trước, rồi lượt tìm cao nhất, rồi thứ hạng. */
export function bangChungChuDe(d: DuLieuChuDe, id: number, kho: DuLieuBangChung, moc: string): { dong: BangChungInput[]; soBo: number } {
  const so = demChuDe(d, moc).dong.find((x) => x.id === id)
  if (!so) return { dong: [], soBo: 0 }
  const tinh = tinhTrangTiem(d, moc).filter((x) => x.conTinh)
  const dong: BangChungInput[] = []
  if (tinh.length > 0) {
    dong.push({
      loai: 'cua_hang_khac',
      moTa: `${so.soTiemCo} trong ${so.soTiemTinh} tiệm theo dõi có mẫu chủ đề này, ${so.moi30} mẫu mới trong 30 ngày tới ${ngayHienThi(moc)}`,
      loaiSo: 'do_duoc',
      nguon: 'tiem-theo-doi',
      ngayThu: tinh.map((x) => x.ngayCuoi).sort()[tinh.length - 1],
    })
  }
  const cum = new Set(d.cum.filter((x) => x.chuDeId === id).map((x) => x.cum))
  const luotTimCaoNhat = new Map<string, number>()
  for (const x of kho.luotTim) luotTimCaoNhat.set(x.tuKhoa, Math.max(luotTimCaoNhat.get(x.tuKhoa) ?? 0, x.luotTim))
  const them = [...new Set([...kho.luotTim.map((x) => x.tuKhoa), ...kho.thuHang.map((x) => x.tuKhoa)])]
    .filter((tuKhoa) => cum.has(chuanHoaCum(tuKhoa)))
    .sort((a, b) => (luotTimCaoNhat.get(b) ?? 0) - (luotTimCaoNhat.get(a) ?? 0) || a.localeCompare(b))
    // Câu gốc không nêu cụm; một chủ đề có nhiều cụm nên phải ghi rõ số này của cụm nào.
    .flatMap((tuKhoa) => goiYBangChung(tuKhoa, kho, moc).filter((x) => x.loai !== 'cua_hang_khac').map((x) => ({ ...x, moTa: `"${tuKhoa}": ${x.moTa}` })))
    .sort((a, b) => Number(b.loai === 'luot_tim') - Number(a.loai === 'luot_tim'))
  const tatCa = [...dong, ...them]
  return { dong: tatCa.slice(0, CAU_HINH_KHO.goiYBangChungToiDa), soBo: Math.max(0, tatCa.length - CAU_HINH_KHO.goiYBangChungToiDa) }
}
