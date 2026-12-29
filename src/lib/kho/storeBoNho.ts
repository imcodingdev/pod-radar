import type { KetQuaQuyetDinh, QuyetDinhRecord } from './quyetDinh'
import type { KhoStore } from './store'
import type {
  AnhChupSanPhamRecord,
  DemAnhChup,
  DongBiLoaiRecord,
  KiemTayRecord,
  LanNapRecord,
  LocAnhChup,
  LuotTimRecord,
  MucTieuRecord,
  NguonRecord,
  SanPhamTiemRecord,
  ThuHangRecord,
  TiemTheoDoiRecord,
  TuKhoaCoRecord,
  ChuDeRecord,
  CumChuDeRecord,
} from './types'

/** Tên file không kèm thư mục, chấp nhận cả dấu gạch chéo của Windows. */
export function tenFileCuoi(duongDan: string): string {
  const phan = duongDan.replaceAll('\\', '/').split('/')
  return phan[phan.length - 1]
}

/** Bản KhoStore giữ mọi thứ trong bộ nhớ, dùng cho test. */
export class StoreBoNho implements KhoStore {
  lanNap: LanNapRecord[] = []
  tiem: TiemTheoDoiRecord[] = []
  dongBiLoai: DongBiLoaiRecord[] = []
  anhChup: AnhChupSanPhamRecord[] = []
  sanPhamTiem: SanPhamTiemRecord[] = []
  luotTim: LuotTimRecord[] = []
  thuHang: ThuHangRecord[] = []
  tuKhoaCo: TuKhoaCoRecord[] = []
  kiemTay: KiemTayRecord[] = []
  nguon: NguonRecord[] = []
  quyetDinh: QuyetDinhRecord[] = []
  mucTieu: MucTieuRecord[] = []
  chuDe: ChuDeRecord[] = []
  cumChuDe: CumChuDeRecord[] = []
  private nextId = 1

  async timLanNap(nguon: string, maBam: string) {
    return this.lanNap.find((x) => x.nguon === nguon && x.maBam === maBam) ?? null
  }

  async taoLanNap(data: Omit<LanNapRecord, 'id'>) {
    const moi = { ...data, id: this.nextId++ }
    this.lanNap.push(moi)
    return moi
  }

  async suaLanNap(id: number, data: Partial<Omit<LanNapRecord, 'id'>>) {
    const i = this.lanNap.findIndex((x) => x.id === id)
    if (i < 0) throw new Error(`Không tìm thấy LanNap ${id}`)
    this.lanNap[i] = { ...this.lanNap[i], ...data }
    return this.lanNap[i]
  }

  async danhSachLanNap() {
    return [...this.lanNap]
  }

  async timLanHopLeTruoc(maTiem: string, ngay: string) {
    const hopLe = this.lanNap
      .filter((x) => x.nguon === 'tiem' && x.ketQua === 'ok' && x.ngayThu < ngay)
      .filter((x) => tenFileCuoi(x.file) === `${maTiem}.csv`)
      .sort((a, b) => b.ngayThu.localeCompare(a.ngayThu) || b.id - a.id)
    const gan = hopLe[0]
    return gan ? { ngay: gan.ngayThu, soDong: gan.soDong } : null
  }

  async damBaoTiem(ma: string) {
    if (this.tiem.some((x) => x.ma === ma)) return
    this.tiem.push({ ma, ten: ma, san: 'khac', maNgoai: null, ghiChu: null })
  }

  async danhSachTiem() {
    return [...this.tiem].sort((a, b) => a.ma.localeCompare(b.ma))
  }

  async timTiem(ma: string) {
    return this.tiem.find((x) => x.ma === ma) ?? null
  }

  async luuTiem(data: TiemTheoDoiRecord) {
    const i = this.tiem.findIndex((x) => x.ma === data.ma)
    const motPhan = data.motPhan ?? (i >= 0 ? this.tiem[i].motPhan : undefined)
    const moi = { ...data, ghiChu: data.ghiChu ?? null, ...(motPhan === undefined ? {} : { motPhan }) }
    if (i >= 0) this.tiem[i] = moi
    else this.tiem.push(moi)
    return moi
  }

  async danhSachChuDe() {
    return [...this.chuDe].sort((a, b) => a.id - b.id)
  }

  async taoChuDe(ten: string, taoNgay: string, cum: Omit<CumChuDeRecord, 'chuDeId'>) {
    if (this.chuDe.some((x) => x.ten === ten)) throw new Error(`Tên chủ đề đã có: ${ten}`)
    const cumCu = this.cumChuDe.find((x) => x.cum === cum.cum)
    if (cumCu?.chuDeId !== null && cumCu !== undefined) throw new Error(`Cụm đã thuộc chủ đề ${cumCu.chuDeId}`)
    const moi = { id: this.nextId++, ten, taoNgay }
    this.chuDe.push(moi)
    if (cumCu) Object.assign(cumCu, { hien: cum.hien, chuDeId: moi.id })
    else this.cumChuDe.push({ ...cum, chuDeId: moi.id })
    return moi
  }

  async doiTenChuDe(id: number, ten: string) {
    if (this.chuDe.some((x) => x.id !== id && x.ten === ten)) throw new Error(`Tên chủ đề đã có: ${ten}`)
    const i = this.chuDe.findIndex((x) => x.id === id)
    if (i < 0) throw new Error(`Không tìm thấy chủ đề ${id}`)
    this.chuDe[i] = { ...this.chuDe[i], ten }
  }

  async xoaChuDe(id: number) {
    this.cumChuDe = this.cumChuDe.filter((x) => x.chuDeId !== id)
    this.chuDe = this.chuDe.filter((x) => x.id !== id)
  }

  async danhSachCumChuDe() {
    // So theo mã ký tự, cùng thứ tự với SQLite.
    return [...this.cumChuDe].sort((a, b) => (a.cum < b.cum ? -1 : a.cum > b.cum ? 1 : 0))
  }

  async luuCumChuDe(data: CumChuDeRecord) {
    const i = this.cumChuDe.findIndex((x) => x.cum === data.cum)
    if (i >= 0) this.cumChuDe[i] = { ...data }
    else this.cumChuDe.push({ ...data })
  }

  async xoaCumChuDe(cum: string) {
    this.cumChuDe = this.cumChuDe.filter((x) => x.cum !== cum)
  }

  async themDongBiLoai(data: Omit<DongBiLoaiRecord, 'id'>) {
    const moi = { ...data, id: this.nextId++ }
    this.dongBiLoai.push(moi)
    return moi
  }

  async danhSachDongBiLoai() {
    return [...this.dongBiLoai]
  }

  async xoaDongBiLoai(lanNapId: number) {
    this.dongBiLoai = this.dongBiLoai.filter((x) => x.lanNapId !== lanNapId)
  }

  async xoaSoLieuLanNap(lanNapId: number) {
    const go = this.anhChup.filter((x) => x.lanNapId === lanNapId)
    this.anhChup = this.anhChup.filter((x) => x.lanNapId !== lanNapId)
    this.thuHang = this.thuHang.filter((x) => x.lanNapId !== lanNapId)
    this.luotTim = this.luotTim.filter((x) => x.lanNapId !== lanNapId)
    return go.map(({ ngay, maTiem, maSanPham }) => ({ ngay, maTiem, maSanPham }))
  }

  async xoaSanPhamTiem(maTiem: string, maSanPham: string) {
    this.sanPhamTiem = this.sanPhamTiem.filter((x) => x.maTiem !== maTiem || x.maSanPham !== maSanPham)
  }

  async upsertAnhChup(data: AnhChupSanPhamRecord) {
    const i = this.anhChup.findIndex(
      (x) => x.ngay === data.ngay && x.maTiem === data.maTiem && x.maSanPham === data.maSanPham,
    )
    if (i >= 0) this.anhChup[i] = data
    else this.anhChup.push(data)
    return data
  }

  async danhSachAnhChup(filter?: LocAnhChup) {
    return this.anhChup.filter(
      (x) =>
        (!filter?.maTiem || x.maTiem === filter.maTiem) &&
        (!filter?.ngay || x.ngay === filter.ngay) &&
        (!filter?.tuNgay || x.ngay >= filter.tuNgay) &&
        (!filter?.denNgay || x.ngay <= filter.denNgay),
    )
  }

  async ngayChupLienTruoc(maTiem: string, ngay: string) {
    const cacNgay = this.anhChup
      .filter((x) => x.maTiem === maTiem && x.ngay < ngay)
      .map((x) => x.ngay)
      .sort()
    return cacNgay[cacNgay.length - 1] ?? null
  }

  async demAnhChupTheoNgay() {
    const dem = new Map<string, DemAnhChup>()
    for (const x of this.anhChup) {
      const khoa = `${x.maTiem}|${x.ngay}`
      const cu = dem.get(khoa)
      if (cu) cu.soSanPham += 1
      else dem.set(khoa, { maTiem: x.maTiem, ngay: x.ngay, soSanPham: 1 })
    }
    return [...dem.values()].sort((a, b) => a.maTiem.localeCompare(b.maTiem) || a.ngay.localeCompare(b.ngay))
  }

  async upsertSanPhamTiem(data: SanPhamTiemRecord) {
    const i = this.sanPhamTiem.findIndex((x) => x.maTiem === data.maTiem && x.maSanPham === data.maSanPham)
    if (i >= 0) this.sanPhamTiem[i] = data
    else this.sanPhamTiem.push(data)
    return data
  }

  async danhSachSanPhamTiem(maTiem?: string) {
    return this.sanPhamTiem.filter((x) => !maTiem || x.maTiem === maTiem)
  }

  async upsertLuotTim(data: LuotTimRecord) {
    const i = this.luotTim.findIndex(
      (x) => x.tuKhoa === data.tuKhoa && x.nguon === data.nguon && x.thang === data.thang,
    )
    if (i >= 0) this.luotTim[i] = data
    else this.luotTim.push(data)
    return data
  }

  async danhSachLuotTim() {
    return [...this.luotTim]
  }

  async upsertThuHang(data: ThuHangRecord) {
    const i = this.thuHang.findIndex(
      (x) => x.ngay === data.ngay && x.tuKhoa === data.tuKhoa && x.maSanPham === data.maSanPham,
    )
    if (i >= 0) this.thuHang[i] = data
    else this.thuHang.push(data)
    return data
  }

  async danhSachThuHang() {
    return [...this.thuHang]
  }

  async upsertTuKhoaCo(data: TuKhoaCoRecord) {
    const i = this.tuKhoaCo.findIndex((x) => x.tuKhoa === data.tuKhoa && x.tu === data.tu)
    if (i >= 0) this.tuKhoaCo[i] = data
    else this.tuKhoaCo.push(data)
    return data
  }

  async danhSachTuKhoaCo() {
    return [...this.tuKhoaCo]
  }

  async themKiemTay(data: Omit<KiemTayRecord, 'id'>) {
    const moi = { ...data, id: this.nextId++ }
    this.kiemTay.push(moi)
    return moi
  }

  async danhSachKiemTay() {
    return [...this.kiemTay]
  }

  async danhSachNguon() {
    return [...this.nguon].sort((a, b) => a.ma.localeCompare(b.ma))
  }

  async luuNguon(data: NguonRecord) {
    const i = this.nguon.findIndex((x) => x.ma === data.ma)
    if (i >= 0) this.nguon[i] = { ...data }
    else this.nguon.push({ ...data })
    return data
  }

  async danhSachQuyetDinh() {
    return this.quyetDinh
      .map((q) => ({ ...q, bangChung: q.bangChung.map((b) => ({ ...b })) }))
      .sort((a, b) => a.ngay.localeCompare(b.ngay) || a.ma.localeCompare(b.ma))
  }

  async themQuyetDinh(data: QuyetDinhRecord) {
    if (this.quyetDinh.some((x) => x.ma === data.ma)) throw new Error(`Mã quyết định ${data.ma} đã có.`)
    const moi = { ...data, bangChung: data.bangChung.map((b) => ({ ...b })) }
    this.quyetDinh.push(moi)
    return moi
  }

  async ghiKetQuaQuyetDinh(ma: string, soDon30Ngay: number, ketQua: KetQuaQuyetDinh) {
    const i = this.quyetDinh.findIndex((x) => x.ma === ma)
    if (i < 0) throw new Error(`Không tìm thấy quyết định ${ma}.`)
    this.quyetDinh[i] = { ...this.quyetDinh[i], soDon30Ngay, ketQua }
    return this.quyetDinh[i]
  }

  async danhSachMucTieu() {
    return [...this.mucTieu].sort((a, b) => a.ma.localeCompare(b.ma))
  }

  async luuMucTieu(data: MucTieuRecord) {
    const i = this.mucTieu.findIndex((x) => x.ma === data.ma)
    if (i >= 0) this.mucTieu[i] = { ...data, lanThuCuoi: this.mucTieu[i].lanThuCuoi }
    else this.mucTieu.push({ ...data })
    return i >= 0 ? this.mucTieu[i] : data
  }
}

export function taoStoreBoNho(): StoreBoNho {
  return new StoreBoNho()
}
