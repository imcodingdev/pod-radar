import { CAU_HINH_KHO } from './cauHinh'
import { docCsvThanhBanGhi, ghiCsv } from './csv'
import { docSoDem } from './dinhDang'
import { chiSoMua, chieu, cungChieu, phanTramThayDoi, soCu, type Chieu, type XacNhan } from './phanTich'
import type { LuotTimRecord } from './types'

// Trang /thi-truong/luot-tim (bài 6): mỗi cụm một dòng, mỗi nguồn một cột, KHÔNG có cột tổng. File thuần.

export const NGUON_QUANG_CAO = 'tu-khoa-quang-cao'
export const NGUON_SAN = 'tu-khoa-san'
/** Chỉ số mùa từ ngần này trở lên thì cụm mang nhãn "theo mùa". */
export const NGUONG_THEO_MUA = 2

/** Tháng cách `thang` một số tháng: thangCach('2026-10', -2) = '2026-08'. */
export function thangCach(thang: string, soThang: number): string {
  const [nam, th] = thang.split('-').map(Number)
  const tong = nam * 12 + (th - 1) + soThang
  return `${Math.floor(tong / 12)}-${String((tong % 12) + 1).padStart(2, '0')}`
}

export interface OLuotTim {
  nguon: string
  /** Tháng mới nhất nguồn này có số. */
  thang: string
  luotTim: number
  loaiSo: string
  ngayThu: string
  /** Con số thu quá 45 ngày so với ngày mốc. */
  cu: boolean
  /** So tháng mới nhất với hai tháng trước đó; null khi thiếu tháng đó hoặc tháng đó là 0. */
  thangDau: string
  luotTimDau: number | null
  phanTram: number | null
  chieu: Chieu | null
  /** Chỉ số mùa cao nhất trong 12 tháng gần nhất của nguồn này; null khi chưa đủ 12 tháng. */
  muaCaoNhat: { thang: string; chiSo: number } | null
  soThang: number
}

export interface DongLuotTimView {
  tuKhoa: string
  /** Mỗi nguồn một ô riêng; nguồn không có số của cụm này thì không có ô. */
  nguon: Record<string, OLuotTim>
  xacNhan: XacNhan
  theoMua: boolean
  muaCaoNhat: { nguon: string; thang: string; chiSo: number } | null
}

function oCuaNguon(cuaCum: LuotTimRecord[], nguon: string, moc: string): OLuotTim | null {
  const dong = cuaCum.filter((x) => x.nguon === nguon).sort((a, b) => a.thang.localeCompare(b.thang))
  const cuoi = dong[dong.length - 1]
  if (!cuoi) return null
  const thangDau = thangCach(cuoi.thang, -2)
  const dau = dong.find((x) => x.thang === thangDau) ?? null
  const muoiHai = dong.slice(-12)
  let muaCaoNhat: OLuotTim['muaCaoNhat'] = null
  for (const x of muoiHai) {
    const chiSo = chiSoMua(
      muoiHai.map((y) => y.luotTim),
      x.luotTim,
    )
    if (chiSo !== null && (muaCaoNhat === null || chiSo > muaCaoNhat.chiSo)) muaCaoNhat = { thang: x.thang, chiSo }
  }
  return {
    nguon,
    thang: cuoi.thang,
    luotTim: cuoi.luotTim,
    loaiSo: cuoi.loaiSo,
    ngayThu: cuoi.ngayThu,
    cu: soCu(cuoi.ngayThu, moc),
    thangDau,
    luotTimDau: dau?.luotTim ?? null,
    phanTram: dau ? phanTramThayDoi(dau.luotTim, cuoi.luotTim) : null,
    chieu: dau ? chieu(dau.luotTim, cuoi.luotTim) : null,
    muaCaoNhat,
    soThang: dong.length,
  }
}

/** Chỉ dùng các con số đã thu tới ngày mốc. Hai nguồn đặt cạnh nhau, không cộng. */
export function viewLuotTim(luotTim: LuotTimRecord[], moc: string): { cacNguon: string[]; dong: DongLuotTimView[] } {
  const toiMoc = luotTim.filter((x) => x.ngayThu <= moc)
  const khac = [...new Set(toiMoc.map((x) => x.nguon))].filter((n) => n !== NGUON_QUANG_CAO && n !== NGUON_SAN).sort()
  const cacNguon = [NGUON_QUANG_CAO, NGUON_SAN, ...khac]
  const cacCum = [...new Set(toiMoc.map((x) => x.tuKhoa))].sort()
  const dong = cacCum.map((tuKhoa) => {
    const cuaCum = toiMoc.filter((x) => x.tuKhoa === tuKhoa)
    const nguon: Record<string, OLuotTim> = {}
    for (const n of cacNguon) {
      const o = oCuaNguon(cuaCum, n, moc)
      if (o) nguon[n] = o
    }
    let muaCaoNhat: DongLuotTimView['muaCaoNhat'] = null
    for (const o of Object.values(nguon)) {
      if (o.muaCaoNhat && (muaCaoNhat === null || o.muaCaoNhat.chiSo > muaCaoNhat.chiSo)) {
        muaCaoNhat = { nguon: o.nguon, ...o.muaCaoNhat }
      }
    }
    return {
      tuKhoa,
      nguon,
      xacNhan: cungChieu(nguon[NGUON_QUANG_CAO]?.chieu ?? null, nguon[NGUON_SAN]?.chieu ?? null),
      theoMua: muaCaoNhat !== null && muaCaoNhat.chiSo >= NGUONG_THEO_MUA,
      muaCaoNhat,
    }
  })
  return { cacNguon, dong }
}

export const NHAN_XAC_NHAN: Record<XacNhan, string> = {
  cung_chieu: 'cùng chiều',
  di_ngang: 'đi ngang',
  chi_mot_nguon: 'chỉ một nguồn',
  chua_xac_nhan: 'chưa xác nhận',
}

export const NHAN_CHIEU: Record<Chieu, string> = { tang: 'tăng', giam: 'giảm', ngang: 'đi ngang' }

// ---------- Form thêm lượt tìm bằng tay ----------

export interface OLuotTimNhap {
  tuKhoa: string
  nguon: string
  thang: string
  luotTim: string
  loaiSo: string
}

export interface DongLuotTimNhap {
  tuKhoa: string
  nguon: typeof NGUON_QUANG_CAO | typeof NGUON_SAN
  thang: string
  luotTim: number
  loaiSo: string
}

export type KetQuaLuotTimNhap = { ok: true; dong: DongLuotTimNhap } | { ok: false; loi: string }

export function kiemTraLuotTimNhap(o: OLuotTimNhap): KetQuaLuotTimNhap {
  const tuKhoa = o.tuKhoa.replace(/\s+/g, ' ').trim().toLowerCase()
  if (tuKhoa === '') return { ok: false, loi: 'Thiếu cụm từ.' }
  if (tuKhoa.length > 120) return { ok: false, loi: 'Cụm từ dài quá 120 ký tự.' }
  if (o.nguon !== NGUON_QUANG_CAO && o.nguon !== NGUON_SAN) {
    return { ok: false, loi: 'Chọn nơi cho ra con số: công cụ từ khoá quảng cáo hay báo cáo của sàn.' }
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(o.thang)) return { ok: false, loi: 'Chọn tháng mà con số nói tới, dạng 2026-10.' }
  const luotTim = docSoDem(o.luotTim)
  if (luotTim === null) return { ok: false, loi: 'Lượt tìm phải là số nguyên không âm. Không biết thì đừng điền 0: bỏ qua tháng đó.' }
  if (o.loaiSo !== 'do_duoc' && o.loaiSo !== 'uoc_luong' && o.loaiSo !== 'gian_tiep') {
    return { ok: false, loi: 'Chọn loại số: đo được, ước lượng hay gián tiếp.' }
  }
  return { ok: true, dong: { tuKhoa, nguon: o.nguon, thang: o.thang, luotTim, loaiSo: o.loaiSo } }
}

/** File thô của lượt tìm nhập tay trong một ngày. Đầu tên file cho bộ nạp biết nguồn, đuôi cho biết ngày thu. */
export function duongDanFileLuotTim(nguon: string, ngay: string): string {
  return `tu-khoa/${nguon === NGUON_QUANG_CAO ? 'quang-cao' : 'san-tmdt'}-nhap-tay-thu-${ngay}.csv`
}

const COT_LUOT_TIM = ['tuKhoa', 'thang', 'luotTim', 'loaiSo']

/** Gộp một dòng lượt tìm vào file nhập tay của ngày: cùng cụm cùng tháng thì dòng mới thay dòng cũ. */
export function gopFileLuotTim(noiDungCu: string | null, moi: DongLuotTimNhap): string {
  const cu = noiDungCu === null ? [] : docCsvThanhBanGhi(noiDungCu).filter((d) => (d.tuKhoa ?? '') !== '')
  const dongMoi = { tuKhoa: moi.tuKhoa, thang: moi.thang, luotTim: String(moi.luotTim), loaiSo: moi.loaiSo }
  let daThay = false
  const dong = cu.map((d) => {
    if (d.tuKhoa !== moi.tuKhoa || d.thang !== moi.thang) return d
    daThay = true
    return dongMoi
  })
  if (!daThay) dong.push(dongMoi)
  return ghiCsv(COT_LUOT_TIM, dong)
}

export const SO_NGAY_CU = CAU_HINH_KHO.soNgayCu
