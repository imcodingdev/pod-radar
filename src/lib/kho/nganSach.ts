import { CAU_HINH_KHO } from './cauHinh'

// ---------- Bài 10: trần lượt gọi, xoay vòng, ngắt mạch ----------

/**
 * 'bi_chan': gọi quá nhịp, nguồn nghỉ tới hết ngày.
 * 'bi_tu_choi': sai khoá, hết tiền, thiếu quyền. Dừng lượt đang chạy, nhưng sửa xong thì thu lại được ngay trong ngày.
 */
export type TrangThaiLuot = 'giu_cho' | 'xong' | 'loi' | 'bi_chan' | 'bi_tu_choi'

export interface MucTieuThu {
  ma: string
  nguon: string
  ten: string
  nong: boolean
  /** Chỉ đổi khi thu THÀNH CÔNG. */
  lanThuCuoi: string | null
}

export interface LuotGoi {
  ngay: string
  nguon: string
  mucTieu: string
  trangThai: TrangThaiLuot
  luc: string
}

/** Sổ lượt gọi. Bản thật ghi vào bảng LuotGoi; test dùng bản bộ nhớ. */
export interface SoLuotGoi {
  /** Mọi dòng của ngày đó, mọi nguồn. */
  luotTrongNgay(ngay: string): Promise<LuotGoi[]>
  /** Ghi dòng giu_cho TRƯỚC khi gọi, trả về mã dòng để cập nhật sau. */
  ghiTruoc(luot: LuotGoi): Promise<number>
  capNhat(id: number, trangThai: TrangThaiLuot): Promise<void>
  /** Ghi ngày thu thành công gần nhất của một mục tiêu. */
  danhDauDaThu(maMucTieu: string, ngay: string): Promise<void>
}

/** Cùng một sổ nhưng chỉ nhìn thấy lượt của MỘT nguồn: trần ngày của nguồn nào tính riêng nguồn đó. */
export function soCuaNguon(so: SoLuotGoi, nguon: string): SoLuotGoi {
  return {
    luotTrongNgay: async (ngay) => (await so.luotTrongNgay(ngay)).filter((l) => l.nguon === nguon),
    ghiTruoc: (luot) => so.ghiTruoc(luot),
    capNhat: (id, trangThai) => so.capNhat(id, trangThai),
    danhDauDaThu: (ma, ngay) => so.danhDauDaThu(ma, ngay),
  }
}

/** Sổ lượt gọi trong bộ nhớ: dùng cho test, và để mô phỏng "lần chạy sau" bằng cách dùng lại cùng một sổ. */
export class SoLuotGoiBoNho implements SoLuotGoi {
  dong: LuotGoi[] = []
  daThu: Array<{ ma: string; ngay: string }> = []

  async luotTrongNgay(ngay: string) {
    return this.dong.filter((x) => x.ngay === ngay).map((x) => ({ ...x }))
  }

  async ghiTruoc(luot: LuotGoi) {
    this.dong.push({ ...luot })
    return this.dong.length - 1
  }

  async capNhat(id: number, trangThai: TrangThaiLuot) {
    this.dong[id].trangThai = trangThai
  }

  async danhDauDaThu(ma: string, ngay: string) {
    this.daThu.push({ ma, ngay })
  }
}

/** Một việc đã đăng lên hàng đợi của dịch vụ trả phí (đã tính tiền) mà chưa lấy kết quả về. */
export interface ViecCho {
  /** Mã việc do dịch vụ cấp. */
  ma: string
  nguon: string
  /** Mã mục tiêu thu đã đăng việc này. */
  mucTieu: string
  tuKhoa: string
  /** Ngày đăng, dạng 2026-12-28. */
  ngayDang: string
  luc: string
}

/** Sổ việc đang chờ: bền qua các lần chạy để không đăng (và trả tiền) hai lần. Bản thật ghi vào bảng ViecChoThu. */
export interface SoViecCho {
  danhSach(nguon: string): Promise<ViecCho[]>
  them(viec: ViecCho): Promise<void>
  xoa(ma: string): Promise<void>
}

/** Sổ việc chờ trong bộ nhớ: dùng cho test, dùng lại cùng một sổ để mô phỏng "lần chạy sau". */
export class SoViecChoBoNho implements SoViecCho {
  dong: ViecCho[] = []

  async danhSach(nguon: string) {
    return this.dong.filter((x) => x.nguon === nguon).map((x) => ({ ...x }))
  }

  async them(viec: ViecCho) {
    this.dong = [...this.dong.filter((x) => x.ma !== viec.ma), { ...viec }]
  }

  async xoa(ma: string) {
    this.dong = this.dong.filter((x) => x.ma !== ma)
  }
}

export const TRAN_CHUNG: number = CAU_HINH_KHO.tranLuotNgay

/** Các nguồn đã bị chặn trong ngày: nghỉ tới hết ngày, sáng hôm sau mới gọi lại. */
export function nguonDangNgat(homNay: LuotGoi[]): Set<string> {
  return new Set(homNay.filter((l) => l.trangThai === 'bi_chan').map((l) => l.nguon))
}

/** Xếp thứ tự thu: mục nóng trước, rồi tới mục lâu chưa thu nhất (chưa thu bao giờ đứng đầu). */
export function xepUuTien<T extends MucTieuThu>(mucTieu: T[]): T[] {
  const cuTruoc = (a: T, b: T) => (a.lanThuCuoi ?? '').localeCompare(b.lanThuCuoi ?? '') || a.ma.localeCompare(b.ma)
  const nong = mucTieu.filter((m) => m.nong).sort(cuTruoc)
  const nguoi = mucTieu.filter((m) => !m.nong).sort(cuTruoc)
  return [...nong, ...nguoi]
}

/**
 * Kế hoạch thu của lần chạy này: bỏ mục hôm nay đã gọi, bỏ nguồn đang ngắt,
 * xếp ưu tiên, rồi cắt theo số lượt còn lại dưới trần. Không vượt trần, không mượn ngày mai.
 */
export function lapKeHoachThu<T extends MucTieuThu>(mucTieu: T[], homNay: LuotGoi[], tran: number = TRAN_CHUNG): T[] {
  const daGoi = new Set(homNay.map((l) => l.mucTieu))
  const ngat = nguonDangNgat(homNay)
  const conLai = mucTieu.filter((m) => !daGoi.has(m.ma) && !ngat.has(m.nguon))
  return xepUuTien(conLai).slice(0, Math.max(0, tran - homNay.length))
}

export interface KetQuaLichThu {
  /** Các dòng sổ lần chạy này vừa ghi. */
  daGhi: LuotGoi[]
  /** Số mục tiêu chưa được gọi hôm nay sau lần chạy này. */
  conLai: number
  biChan: string[]
}

export interface TuyChonLichThu {
  ngay: string
  tran?: number
  nghi?: (ms: number) => Promise<void>
  nghiMs?: number
}

/**
 * Chạy một lượt thu mà MỖI MỤC TIÊU LÀ MỘT LƯỢT GỌI (bộ thu của bài 10).
 * Ghi sổ trước khi gọi; gặp bi_chan thì bỏ mọi mục còn lại của nguồn đó.
 */
export async function chayLichThu<T extends MucTieuThu>(
  mucTieu: T[],
  so: SoLuotGoi,
  thu: (m: T) => Promise<'xong' | 'loi' | 'bi_chan'>,
  tuyChon: TuyChonLichThu,
): Promise<KetQuaLichThu> {
  const { ngay } = tuyChon
  const nghi = tuyChon.nghi ?? ((ms: number) => new Promise<void>((xong) => setTimeout(xong, ms)))
  const nghiMs = tuyChon.nghiMs ?? CAU_HINH_KHO.nghiGiuaLuotMs
  const homNay = await so.luotTrongNgay(ngay)
  const keHoach = lapKeHoachThu(mucTieu, homNay, tuyChon.tran ?? TRAN_CHUNG)
  const daGhi: LuotGoi[] = []
  const biChan = new Set<string>()

  for (const m of keHoach) {
    if (biChan.has(m.nguon)) continue // vừa bị chặn trong lượt này: bỏ, không tính lượt
    const luot: LuotGoi = { ngay, nguon: m.nguon, mucTieu: m.ma, trangThai: 'giu_cho', luc: new Date().toISOString() }
    const id = await so.ghiTruoc(luot) // ghi sổ TRƯỚC khi gọi
    daGhi.push(luot)
    let kq: 'xong' | 'loi' | 'bi_chan'
    try {
      kq = await thu(m)
    } catch {
      kq = 'loi'
    }
    luot.trangThai = kq
    await so.capNhat(id, kq)
    if (kq === 'bi_chan') biChan.add(m.nguon)
    if (kq === 'xong') await so.danhDauDaThu(m.ma, ngay)
    await nghi(nghiMs)
  }

  const daGoi = new Set([...homNay, ...daGhi].map((l) => l.mucTieu))
  return {
    daGhi,
    conLai: mucTieu.filter((m) => !daGoi.has(m.ma)).length,
    biChan: [...biChan],
  }
}
