import { CAU_HINH_KHO } from './cauHinh'
import { chuanHoaCum, cacCum, tachDoan } from './tieuDe'
import { TU_LOAI_HANG } from './tuLoaiHang'
import { khoangCuaNgay, ngayAnhCuoiTheoTiem, ngayMoi, tinhTrangTiem, type DuLieuChuDe } from './chuDe'

export interface CumGoiY {
  cum: string
  hien: string
  soTiem: number
  soMau: number
  moi30: number
  thuongHieu: string | null
}

export interface GoiY {
  /** Cụm 1–3 từ nói về chủ đề, đã bỏ các từ chỉ loại hàng. */
  cum: CumGoiY[]
  quaChung: CumGoiY[]
}

interface ThongKeCum {
  cum: string
  /** Số thứ tự các mẫu có cụm này, tăng dần. */
  mau: number[]
  hien: Map<string, number>
  mauTheoTiem: Map<string, number>
  moi30: number
}

function chuoiTu(cum: string): string[] {
  return cum ? cum.split(' ') : []
}

function coDayCon(dayLon: string[], dayNho: string[]): boolean {
  if (dayNho.length === 0 || dayNho.length > dayLon.length) return false
  for (let i = 0; i + dayNho.length <= dayLon.length; i += 1) {
    if (dayNho.every((x, j) => x === dayLon[i + j])) return true
  }
  return false
}

function chuKyHienThi(hien: Map<string, number>): string {
  return [...hien.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? ''
}

/** Khớp thương hiệu theo dạng chuẩn hoá, nhưng trả lại chữ người dùng đã khai. */
export function thuongHieuCuaCum(hien: string, cum: string, danhSach: string[]): string | null {
  const dangGoc = [hien, cum].map((x) => tachDoan(x).flat().map((tu) => tu.goc))
  const dangChuan = [chuanHoaCum(hien), chuanHoaCum(cum)].filter(Boolean).map(chuoiTu)
  for (const thuongHieu of danhSach) {
    const khoa = chuanHoaCum(thuongHieu)
    if (!khoa) continue
    const tuThuongHieu = chuoiTu(khoa)
    const thuongHieuGoc = tachDoan(thuongHieu).flat().map((tu) => tu.goc)
    if (dangChuan.some((x) => coDayCon(x, tuThuongHieu)) || dangGoc.some((x) => coDayCon(x, thuongHieuGoc))) return thuongHieu
  }
  return null
}

function cacCumGoiY(ten: string): Map<string, string> {
  const ra = cacCum(ten, 3, TU_LOAI_HANG)
  // Một từ Latin dưới 3 chữ ("la", "ii") hầu như không bao giờ là chủ đề.
  for (const cum of ra.keys()) if (/^[a-z0-9]{1,2}$/.test(cum)) ra.delete(cum)
  return ra
}

/**
 * Ẩn cụm đã bỏ qua (đúng cụm đó), cụm đang theo dõi, và cụm dài hơn chứa một cụm từ hai từ trở lên đang theo dõi.
 * Theo dõi một từ rộng như "nurse" thì vẫn gợi ý "icu nurse", vì đó là chủ đề hẹp hơn đáng xem riêng.
 */
function laCumBiAn(cum: string, dangTheoDoi: Set<string>, daBoQua: Set<string>): boolean {
  if (daBoQua.has(cum)) return true
  if (dangTheoDoi.has(cum)) return true
  const tu = chuoiTu(cum)
  for (let i = 0; i < tu.length; i += 1) {
    for (let j = i + 2; j <= tu.length; j += 1) if (dangTheoDoi.has(tu.slice(i, j).join(' '))) return true
  }
  return false
}

function sapXep(a: CumGoiY, b: CumGoiY): number {
  return b.soTiem - a.soTiem || b.moi30 - a.moi30 || b.soMau - a.soMau || a.cum.localeCompare(b.cum)
}

export function goiYChuDe(d: DuLieuChuDe, thuongHieu: string[], moc: string): GoiY {
  const tinh = new Map(tinhTrangTiem(d, moc).filter((x) => x.conTinh).map((x) => [x.maTiem, x]))
  const dangTinh = [...ngayAnhCuoiTheoTiem(d, moc)].filter(([maTiem]) => tinh.has(maTiem))
  const tongTheoTiem = new Map(dangTinh.map(([maTiem, anh]) => [maTiem, anh.length]))

  // Lượt một chỉ đếm: hầu hết cụm xuất hiện một hai lần, gom chi tiết cho chúng là phí thời gian và bộ nhớ.
  const demNhanh = new Map<string, { soMau: number; tiemCuoi: string; soTiem: number }>()
  for (const [maTiem, anh] of dangTinh) {
    for (const x of anh) {
      for (const cum of cacCumGoiY(x.ten).keys()) {
        const k = demNhanh.get(cum)
        if (!k) demNhanh.set(cum, { soMau: 1, tiemCuoi: maTiem, soTiem: 1 })
        else {
          k.soMau += 1
          if (k.tiemCuoi !== maTiem) {
            k.tiemCuoi = maTiem
            k.soTiem += 1
          }
        }
      }
    }
  }
  const dangTheoDoi = new Set(d.cum.filter((x) => x.chuDeId !== null).map((x) => x.cum))
  const daBoQua = new Set(d.cum.filter((x) => x.chuDeId === null).map((x) => x.cum))
  const thongKe = new Map<string, ThongKeCum>()
  for (const [cum, k] of demNhanh) {
    if (k.soTiem < CAU_HINH_KHO.goiYTiemToiThieu || k.soMau < CAU_HINH_KHO.goiYMauToiThieu || laCumBiAn(cum, dangTheoDoi, daBoQua)) continue
    thongKe.set(cum, { cum, mau: [], hien: new Map(), mauTheoTiem: new Map(), moi30: 0 })
  }
  const maMoi = new Map<string, string>()
  for (const sp of d.sanPham) {
    const tt = tinh.get(sp.maTiem)
    if (tt && sp.lanDauThay <= moc && khoangCuaNgay(ngayMoi(sp, tt.ngayDau), moc) === 'nay') maMoi.set(`${sp.maTiem}|${sp.maSanPham}`, sp.ten)
  }
  let soThuTu = 0
  for (const [maTiem, anh] of dangTinh) {
    for (const x of anh) {
      soThuTu += 1
      const moi = maMoi.delete(`${maTiem}|${x.maSanPham}`)
      for (const [cum, hien] of cacCumGoiY(x.ten)) {
        const k = thongKe.get(cum)
        if (!k) continue
        k.mau.push(soThuTu)
        if (moi) k.moi30 += 1
        k.hien.set(hien, (k.hien.get(hien) ?? 0) + 1)
        k.mauTheoTiem.set(maTiem, (k.mauTheoTiem.get(maTiem) ?? 0) + 1)
      }
    }
  }
  // Còn lại là mẫu mới nhưng đã gỡ trước lần chụp gần nhất: vẫn tính là mẫu mới.
  for (const ten of maMoi.values()) {
    for (const cum of cacCumGoiY(ten).keys()) {
      const k = thongKe.get(cum)
      if (k) k.moi30 += 1
    }
  }
  const giu = new Map<string, ThongKeCum>()
  const theoChuKy = new Map<string, ThongKeCum[]>()
  for (const x of thongKe.values()) {
    const chuKy = x.mau.join(',')
    const ds = theoChuKy.get(chuKy)
    if (ds) ds.push(x)
    else theoChuKy.set(chuKy, [x])
  }
  for (const ds of theoChuKy.values()) {
    // Cùng một tập mẫu: chỉ bỏ cụm nằm TRONG một cụm dài hơn; hai cụm khác hẳn nhau thì giữ cả hai.
    for (const x of ds) {
      const tu = chuoiTu(x.cum)
      if (!ds.some((y) => y !== x && chuoiTu(y.cum).length > tu.length && coDayCon(chuoiTu(y.cum), tu))) giu.set(x.cum, x)
    }
  }
  // Cụm dài gần như trùng cụm ngắn nằm trong nó ("labor delivery nurse" trong "labor delivery"): giữ cụm ngắn, vì theo dõi nó là bắt được cả hai.
  for (const x of [...giu.values()]) {
    const tu = chuoiTu(x.cum)
    for (let i = 0; i < tu.length && giu.has(x.cum); i += 1) {
      for (let j = i + 1; j <= tu.length; j += 1) {
        const ngan = j - i === tu.length ? undefined : giu.get(tu.slice(i, j).join(' '))
        if (ngan && x.mau.length >= CAU_HINH_KHO.goiYGanTrung * ngan.mau.length) {
          giu.delete(x.cum)
          break
        }
      }
    }
  }
  const ketQua: CumGoiY[] = []
  for (const x of giu.values()) {
    ketQua.push({ cum: x.cum, hien: chuKyHienThi(x.hien), soTiem: x.mauTheoTiem.size, soMau: x.mau.length, moi30: x.moi30, thuongHieu: thuongHieuCuaCum(chuKyHienThi(x.hien), x.cum, thuongHieu) })
  }
  const quaChung = ketQua.filter((x) => {
    const k = giu.get(x.cum)
    if (!k) return false
    const tiLe = [...tinh.keys()].map((ma) => {
      const tong = tongTheoTiem.get(ma) ?? 0
      return tong === 0 ? 0 : (k.mauTheoTiem.get(ma) ?? 0) / tong
    })
    return tiLe.length > 0 && tiLe.reduce((a, b) => a + b, 0) / tiLe.length > CAU_HINH_KHO.goiYQuaChung
  })
  const cum = ketQua.filter((x) => !quaChung.includes(x)).sort(sapXep).slice(0, CAU_HINH_KHO.goiYToiDaDong)
  quaChung.sort(sapXep)
  return { cum, quaChung: quaChung.slice(0, CAU_HINH_KHO.goiYToiDaDong) }
}
