import type { PrismaClient } from '../../generated/prisma/client'
import type { LuotGoi, SoLuotGoi, SoViecCho, TrangThaiLuot, ViecCho } from './nganSach'
import type { HanhDong, KetQuaQuyetDinh, QuyetDinhRecord } from './quyetDinh'
import type { KhoStore } from './store'
import type {
  AnhChupSanPhamRecord,
  CoTuKhoa,
  DemAnhChup,
  DongBiLoaiRecord,
  KetQuaNap,
  KiemTayRecord,
  LanNapRecord,
  LocAnhChup,
  LuotTimRecord,
  MucTieuRecord,
  NguonRecord,
  NguonTho,
  San,
  SanPhamTiemRecord,
  ThuHangRecord,
  TiemTheoDoiRecord,
  TuKhoaCoRecord,
  ChuDeRecord,
  CumChuDeRecord,
} from './types'

type DongLanNap = Awaited<ReturnType<PrismaClient['lanNap']['findFirstOrThrow']>>
type DongTiem = Awaited<ReturnType<PrismaClient['tiemTheoDoi']['findFirstOrThrow']>>
type DongTuKhoaCo = Awaited<ReturnType<PrismaClient['tuKhoaCo']['findFirstOrThrow']>>
type DongKiemTay = Awaited<ReturnType<PrismaClient['kiemTay']['findFirstOrThrow']>>
type DongMucTieu = Awaited<ReturnType<PrismaClient['mucTieuThu']['findFirstOrThrow']>>
type DongLuotGoi = Awaited<ReturnType<PrismaClient['luotGoi']['findFirstOrThrow']>>

function raLanNap(d: DongLanNap): LanNapRecord {
  return {
    id: d.id,
    nguon: d.nguon as NguonTho,
    file: d.file,
    maBam: d.maBam,
    ngayThu: d.ngayThu,
    napLuc: d.napLuc.toISOString(),
    soDong: d.soDong,
    soLoai: d.soLoai,
    ketQua: d.ketQua as KetQuaNap,
    thongBaoLoi: d.thongBaoLoi,
  }
}

function raTiem(d: DongTiem): TiemTheoDoiRecord {
  return { ma: d.ma, ten: d.ten, san: d.san as San, maNgoai: d.maNgoai, ghiChu: d.ghiChu, motPhan: d.motPhan }
}

function raKiemTay(d: DongKiemTay): KiemTayRecord {
  return {
    id: d.id,
    lanNapId: d.lanNapId,
    soDong: d.soDong,
    maSanPham: d.maSanPham,
    ketQua: d.ketQua === 'lech' ? 'lech' : 'khop',
    nguoi: d.nguoi,
    luc: d.luc.toISOString(),
  }
}

function raMucTieu(d: DongMucTieu): MucTieuRecord {
  return {
    ma: d.ma,
    nguon: d.nguon,
    ten: d.ten,
    loai: d.loai === 'tiem' ? 'tiem' : d.loai === 'luot-tim' ? 'luot-tim' : 'tim-kiem',
    nong: d.nong,
    lanThuCuoi: d.lanThuCuoi,
    tamDung: d.tamDung,
  }
}

function raTuKhoaCo(d: DongTuKhoaCo): TuKhoaCoRecord {
  return {
    tuKhoa: d.tuKhoa,
    tu: d.tu,
    soMau: d.soMau,
    giaTrungVi: d.giaTrungVi,
    co: d.co as CoTuKhoa,
    thuongHieu: d.thuongHieu,
    lanNapId: d.lanNapId,
  }
}

/** Bản KhoStore ghi vào SQLite qua Prisma. Script tạo PrismaClient rồi truyền vào. */
export class StorePrisma implements KhoStore {
  constructor(private readonly db: PrismaClient) {}

  async timLanNap(nguon: string, maBam: string) {
    const d = await this.db.lanNap.findUnique({ where: { nguon_maBam: { nguon, maBam } } })
    return d ? raLanNap(d) : null
  }

  async taoLanNap(data: Omit<LanNapRecord, 'id'>) {
    const d = await this.db.lanNap.create({ data: { ...data, napLuc: new Date(data.napLuc) } })
    return raLanNap(d)
  }

  async suaLanNap(id: number, data: Partial<Omit<LanNapRecord, 'id'>>) {
    const { napLuc, ...conLai } = data
    const d = await this.db.lanNap.update({
      where: { id },
      data: napLuc === undefined ? conLai : { ...conLai, napLuc: new Date(napLuc) },
    })
    return raLanNap(d)
  }

  async danhSachLanNap() {
    const dong = await this.db.lanNap.findMany({ orderBy: { id: 'asc' } })
    return dong.map(raLanNap)
  }

  async timLanHopLeTruoc(maTiem: string, ngay: string) {
    const d = await this.db.lanNap.findFirst({
      where: {
        nguon: 'tiem',
        ketQua: 'ok',
        ngayThu: { lt: ngay },
        file: { endsWith: `/${maTiem}.csv` },
      },
      orderBy: [{ ngayThu: 'desc' }, { id: 'desc' }],
    })
    return d ? { ngay: d.ngayThu, soDong: d.soDong } : null
  }

  async damBaoTiem(ma: string) {
    await this.db.tiemTheoDoi.upsert({
      where: { ma },
      create: { ma, ten: ma },
      update: {},
    })
  }

  async danhSachTiem() {
    const dong = await this.db.tiemTheoDoi.findMany({ orderBy: { ma: 'asc' } })
    return dong.map(raTiem)
  }

  async timTiem(ma: string) {
    const d = await this.db.tiemTheoDoi.findUnique({ where: { ma } })
    return d ? raTiem(d) : null
  }

  async luuTiem(data: TiemTheoDoiRecord) {
    const dong = { ten: data.ten, san: data.san, maNgoai: data.maNgoai, ghiChu: data.ghiChu ?? null, ...(data.motPhan === undefined ? {} : { motPhan: data.motPhan }) }
    const d = await this.db.tiemTheoDoi.upsert({
      where: { ma: data.ma },
      create: { ma: data.ma, ...dong },
      update: dong,
    })
    return raTiem(d)
  }

  async danhSachChuDe(): Promise<ChuDeRecord[]> {
    return this.db.chuDe.findMany({ orderBy: { id: 'asc' } })
  }

  async taoChuDe(ten: string, taoNgay: string, cum: Omit<CumChuDeRecord, 'chuDeId'>): Promise<ChuDeRecord> {
    return this.db.$transaction(async (tx) => {
      const d = await tx.chuDe.create({ data: { ten, taoNgay } })
      const cu = await tx.cumChuDe.findUnique({ where: { cum: cum.cum } })
      if (cu?.chuDeId !== null && cu !== null) throw new Error(`Cụm đã thuộc chủ đề ${cu.chuDeId}`)
      if (cu) await tx.cumChuDe.update({ where: { cum: cum.cum }, data: { hien: cum.hien, chuDeId: d.id } })
      else await tx.cumChuDe.create({ data: { cum: cum.cum, hien: cum.hien, chuDeId: d.id } })
      return d
    })
  }

  async doiTenChuDe(id: number, ten: string): Promise<void> {
    await this.db.chuDe.update({ where: { id }, data: { ten } })
  }

  async xoaChuDe(id: number): Promise<void> {
    await this.db.$transaction(async (tx) => {
      await tx.cumChuDe.deleteMany({ where: { chuDeId: id } })
      await tx.chuDe.deleteMany({ where: { id } })
    })
  }

  async danhSachCumChuDe(): Promise<CumChuDeRecord[]> {
    return this.db.cumChuDe.findMany({ orderBy: { cum: 'asc' } })
  }

  async luuCumChuDe(data: CumChuDeRecord): Promise<void> {
    await this.db.cumChuDe.upsert({
      where: { cum: data.cum },
      create: data,
      update: { hien: data.hien, chuDeId: data.chuDeId },
    })
  }

  async xoaCumChuDe(cum: string): Promise<void> {
    await this.db.cumChuDe.deleteMany({ where: { cum } })
  }

  async themDongBiLoai(data: Omit<DongBiLoaiRecord, 'id'>): Promise<DongBiLoaiRecord> {
    return this.db.dongBiLoai.create({ data })
  }

  async danhSachDongBiLoai(): Promise<DongBiLoaiRecord[]> {
    return this.db.dongBiLoai.findMany({ orderBy: { id: 'asc' } })
  }

  async xoaDongBiLoai(lanNapId: number) {
    await this.db.dongBiLoai.deleteMany({ where: { lanNapId } })
  }

  async xoaSoLieuLanNap(lanNapId: number) {
    const go = await this.db.anhChupSanPham.findMany({ where: { lanNapId }, select: { ngay: true, maTiem: true, maSanPham: true } })
    await this.db.$transaction([
      this.db.anhChupSanPham.deleteMany({ where: { lanNapId } }),
      this.db.thuHang.deleteMany({ where: { lanNapId } }),
      this.db.luotTim.deleteMany({ where: { lanNapId } }),
    ])
    return go
  }

  async xoaSanPhamTiem(maTiem: string, maSanPham: string) {
    await this.db.sanPhamTiem.deleteMany({ where: { maTiem, maSanPham } })
  }

  async upsertAnhChup(data: AnhChupSanPhamRecord): Promise<AnhChupSanPhamRecord> {
    return this.db.anhChupSanPham.upsert({
      where: { ngay_maTiem_maSanPham: { ngay: data.ngay, maTiem: data.maTiem, maSanPham: data.maSanPham } },
      create: data,
      update: data,
    })
  }

  async danhSachAnhChup(filter?: LocAnhChup): Promise<AnhChupSanPhamRecord[]> {
    const khoang = filter?.tuNgay || filter?.denNgay ? { gte: filter.tuNgay, lte: filter.denNgay } : undefined
    return this.db.anhChupSanPham.findMany({
      where: { maTiem: filter?.maTiem, ngay: filter?.ngay ?? khoang },
      orderBy: [{ ngay: 'asc' }, { maTiem: 'asc' }, { maSanPham: 'asc' }],
    })
  }

  async ngayChupLienTruoc(maTiem: string, ngay: string) {
    const d = await this.db.anhChupSanPham.findFirst({
      where: { maTiem, ngay: { lt: ngay } },
      orderBy: { ngay: 'desc' },
      select: { ngay: true },
    })
    return d?.ngay ?? null
  }

  async demAnhChupTheoNgay(): Promise<DemAnhChup[]> {
    const nhom = await this.db.anhChupSanPham.groupBy({
      by: ['maTiem', 'ngay'],
      _count: { _all: true },
      orderBy: [{ maTiem: 'asc' }, { ngay: 'asc' }],
    })
    return nhom.map((x) => ({ maTiem: x.maTiem, ngay: x.ngay, soSanPham: x._count._all }))
  }

  async upsertSanPhamTiem(data: SanPhamTiemRecord): Promise<SanPhamTiemRecord> {
    return this.db.sanPhamTiem.upsert({
      where: { maTiem_maSanPham: { maTiem: data.maTiem, maSanPham: data.maSanPham } },
      create: data,
      update: data,
    })
  }

  async danhSachSanPhamTiem(maTiem?: string): Promise<SanPhamTiemRecord[]> {
    return this.db.sanPhamTiem.findMany({
      where: { maTiem },
      orderBy: [{ maTiem: 'asc' }, { maSanPham: 'asc' }],
    })
  }

  async upsertLuotTim(data: LuotTimRecord): Promise<LuotTimRecord> {
    return this.db.luotTim.upsert({
      where: { tuKhoa_nguon_thang: { tuKhoa: data.tuKhoa, nguon: data.nguon, thang: data.thang } },
      create: data,
      update: data,
    })
  }

  async danhSachLuotTim(): Promise<LuotTimRecord[]> {
    return this.db.luotTim.findMany()
  }

  async upsertThuHang(data: ThuHangRecord): Promise<ThuHangRecord> {
    // Dòng không ghi sàn là sàn mặc định 'etsy', kể cả khi ghi đè một dòng cũ.
    const dong = { ...data, san: data.san ?? 'etsy' }
    return this.db.thuHang.upsert({
      where: { ngay_tuKhoa_maSanPham: { ngay: data.ngay, tuKhoa: data.tuKhoa, maSanPham: data.maSanPham } },
      create: dong,
      update: dong,
    })
  }

  async danhSachThuHang(): Promise<ThuHangRecord[]> {
    return this.db.thuHang.findMany({ orderBy: [{ ngay: 'asc' }, { tuKhoa: 'asc' }, { o: 'asc' }] })
  }

  async upsertTuKhoaCo(data: TuKhoaCoRecord) {
    const dong = {
      tuKhoa: data.tuKhoa,
      tu: data.tu,
      soMau: data.soMau,
      giaTrungVi: data.giaTrungVi,
      co: data.co,
      thuongHieu: data.thuongHieu ?? null,
      lanNapId: data.lanNapId,
    }
    const d = await this.db.tuKhoaCo.upsert({
      where: { tuKhoa_tu: { tuKhoa: data.tuKhoa, tu: data.tu } },
      create: dong,
      update: dong,
    })
    return raTuKhoaCo(d)
  }

  async danhSachTuKhoaCo() {
    const dong = await this.db.tuKhoaCo.findMany({ orderBy: [{ tuKhoa: 'asc' }, { tu: 'asc' }] })
    return dong.map(raTuKhoaCo)
  }

  async themKiemTay(data: Omit<KiemTayRecord, 'id'>) {
    const d = await this.db.kiemTay.create({ data: { ...data, luc: new Date(data.luc) } })
    return raKiemTay(d)
  }

  async danhSachKiemTay() {
    const dong = await this.db.kiemTay.findMany({ orderBy: { id: 'asc' } })
    return dong.map(raKiemTay)
  }

  async danhSachNguon(): Promise<NguonRecord[]> {
    return this.db.nguon.findMany({ orderBy: { ma: 'asc' } })
  }

  async luuNguon(data: NguonRecord): Promise<NguonRecord> {
    const { ma, ...conLai } = data
    return this.db.nguon.upsert({ where: { ma }, create: data, update: conLai })
  }

  async danhSachQuyetDinh() {
    const dong = await this.db.quyetDinh.findMany({
      include: { bangChung: { orderBy: { id: 'asc' } } },
      orderBy: [{ ngay: 'asc' }, { ma: 'asc' }],
    })
    return dong.map(
      (d): QuyetDinhRecord => ({
        ma: d.ma,
        ngay: d.ngay,
        tuKhoa: d.tuKhoa,
        hanhDong: d.hanhDong as HanhDong,
        ghiChu: d.ghiChu,
        nguongDat: d.nguongDat,
        ngayXemLai: d.ngayXemLai,
        soDon30Ngay: d.soDon30Ngay,
        ketQua: d.ketQua as KetQuaQuyetDinh | null,
        bangChung: d.bangChung.map((b) => ({ loai: b.loai, moTa: b.moTa, loaiSo: b.loaiSo, nguon: b.nguon, ngayThu: b.ngayThu })),
      }),
    )
  }

  async themQuyetDinh(data: QuyetDinhRecord) {
    const { bangChung, ...quyetDinh } = data
    await this.db.quyetDinh.create({ data: { ...quyetDinh, bangChung: { create: bangChung } } })
    return data
  }

  async ghiKetQuaQuyetDinh(ma: string, soDon30Ngay: number, ketQua: KetQuaQuyetDinh) {
    await this.db.quyetDinh.update({ where: { ma }, data: { soDon30Ngay, ketQua } })
    const q = (await this.danhSachQuyetDinh()).find((x) => x.ma === ma)
    if (!q) throw new Error(`Không tìm thấy quyết định ${ma}.`)
    return q
  }

  async danhSachMucTieu() {
    const dong = await this.db.mucTieuThu.findMany({ orderBy: { ma: 'asc' } })
    return dong.map(raMucTieu)
  }

  async luuMucTieu(data: MucTieuRecord) {
    const dong = { nguon: data.nguon, ten: data.ten, loai: data.loai, nong: data.nong, tamDung: data.tamDung }
    const d = await this.db.mucTieuThu.upsert({
      where: { ma: data.ma },
      create: { ma: data.ma, ...dong, lanThuCuoi: data.lanThuCuoi },
      update: dong,
    })
    return raMucTieu(d)
  }
}

function raLuotGoi(d: DongLuotGoi): LuotGoi {
  return {
    ngay: d.ngay,
    nguon: d.nguon,
    mucTieu: d.mucTieu,
    trangThai: d.trangThai as TrangThaiLuot,
    luc: d.luc.toISOString(),
  }
}

/** Sổ lượt gọi ghi vào bảng LuotGoi. Dòng giu_cho nằm trong DB trước khi lượt gọi bắt đầu. */
export class SoLuotGoiPrisma implements SoLuotGoi {
  constructor(private readonly db: PrismaClient) {}

  async luotTrongNgay(ngay: string) {
    const dong = await this.db.luotGoi.findMany({ where: { ngay }, orderBy: { id: 'asc' } })
    return dong.map(raLuotGoi)
  }

  async ghiTruoc(luot: LuotGoi) {
    const d = await this.db.luotGoi.create({
      data: {
        ngay: luot.ngay,
        nguon: luot.nguon,
        mucTieu: luot.mucTieu,
        trangThai: luot.trangThai,
        luc: new Date(luot.luc),
      },
    })
    return d.id
  }

  async capNhat(id: number, trangThai: TrangThaiLuot) {
    await this.db.luotGoi.update({ where: { id }, data: { trangThai } })
  }

  async danhDauDaThu(maMucTieu: string, ngay: string) {
    await this.db.mucTieuThu.update({ where: { ma: maMucTieu }, data: { lanThuCuoi: ngay } })
  }
}

/** Sổ việc đang chờ ghi vào bảng ViecChoThu: bền qua các lần chạy, nên việc đã trả tiền không bị đăng lại. */
export class SoViecChoPrisma implements SoViecCho {
  constructor(private readonly db: PrismaClient) {}

  async danhSach(nguon: string): Promise<ViecCho[]> {
    const dong = await this.db.viecChoThu.findMany({ where: { nguon }, orderBy: [{ ngayDang: 'asc' }, { ma: 'asc' }] })
    return dong.map((d) => ({ ma: d.ma, nguon: d.nguon, mucTieu: d.mucTieu, tuKhoa: d.tuKhoa, ngayDang: d.ngayDang, luc: d.luc.toISOString() }))
  }

  async them(viec: ViecCho) {
    const dong = { nguon: viec.nguon, mucTieu: viec.mucTieu, tuKhoa: viec.tuKhoa, ngayDang: viec.ngayDang, luc: new Date(viec.luc) }
    await this.db.viecChoThu.upsert({ where: { ma: viec.ma }, create: { ma: viec.ma, ...dong }, update: dong })
  }

  async xoa(ma: string) {
    await this.db.viecChoThu.deleteMany({ where: { ma } })
  }
}
