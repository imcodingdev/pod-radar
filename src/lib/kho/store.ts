import type { KetQuaQuyetDinh, QuyetDinhRecord } from './quyetDinh'
import type {
  AnhChupSanPhamRecord,
  DemAnhChup,
  DongBiLoaiRecord,
  FileSource,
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

/** Mọi thứ bộ nạp và các phép tính cần ở kho. Có hai bản: bộ nhớ (test) và Prisma (chạy thật). */
export interface KhoStore {
  timLanNap(nguon: string, maBam: string): Promise<LanNapRecord | null>
  taoLanNap(data: Omit<LanNapRecord, 'id'>): Promise<LanNapRecord>
  suaLanNap(id: number, data: Partial<Omit<LanNapRecord, 'id'>>): Promise<LanNapRecord>
  danhSachLanNap(): Promise<LanNapRecord[]>
  /** Lô hợp lệ liền trước của tiệm: bỏ qua lô loi, cho_xem, tu_choi. */
  timLanHopLeTruoc(maTiem: string, ngay: string): Promise<{ ngay: string; soDong: number } | null>

  /** Tiệm chưa có trong TiemTheoDoi thì thêm với tên bằng mã; tiệm đã có thì giữ nguyên. */
  damBaoTiem(ma: string): Promise<void>
  danhSachTiem(): Promise<TiemTheoDoiRecord[]>
  timTiem(ma: string): Promise<TiemTheoDoiRecord | null>
  /** Thêm tiệm mới hoặc sửa tiệm đã có (theo mã). */
  luuTiem(data: TiemTheoDoiRecord): Promise<TiemTheoDoiRecord>

  danhSachChuDe(): Promise<ChuDeRecord[]>
  taoChuDe(ten: string, taoNgay: string, cum: Omit<CumChuDeRecord, 'chuDeId'>): Promise<ChuDeRecord>
  doiTenChuDe(id: number, ten: string): Promise<void>
  xoaChuDe(id: number): Promise<void>
  danhSachCumChuDe(): Promise<CumChuDeRecord[]>
  luuCumChuDe(data: CumChuDeRecord): Promise<void>
  xoaCumChuDe(cum: string): Promise<void>

  themDongBiLoai(data: Omit<DongBiLoaiRecord, 'id'>): Promise<DongBiLoaiRecord>
  danhSachDongBiLoai(): Promise<DongBiLoaiRecord[]>
  /** Dùng khi --nap-lai: xoá các dòng bị loại cũ của file trước khi kiểm lại. */
  xoaDongBiLoai(lanNapId: number): Promise<void>

  /** Xoá mọi dòng ảnh chụp, thứ hạng, lượt tìm còn mang mã lần nạp này. Trả các dòng ảnh chụp đã xoá. */
  xoaSoLieuLanNap(lanNapId: number): Promise<Array<{ ngay: string; maTiem: string; maSanPham: string }>>
  xoaSanPhamTiem(maTiem: string, maSanPham: string): Promise<void>

  upsertAnhChup(data: AnhChupSanPhamRecord): Promise<AnhChupSanPhamRecord>
  danhSachAnhChup(filter?: LocAnhChup): Promise<AnhChupSanPhamRecord[]>
  /** Ngày chụp liền trước CỦA TIỆM NÀY (không phải "hôm qua" trên lịch). */
  ngayChupLienTruoc(maTiem: string, ngay: string): Promise<string | null>
  /** Mỗi tiệm mỗi ngày chụp một dòng kèm số sản phẩm; trang danh sách tiệm không phải đọc từng ảnh chụp. */
  demAnhChupTheoNgay(): Promise<DemAnhChup[]>

  upsertSanPhamTiem(data: SanPhamTiemRecord): Promise<SanPhamTiemRecord>
  danhSachSanPhamTiem(maTiem?: string): Promise<SanPhamTiemRecord[]>

  upsertLuotTim(data: LuotTimRecord): Promise<LuotTimRecord>
  danhSachLuotTim(): Promise<LuotTimRecord[]>

  upsertThuHang(data: ThuHangRecord): Promise<ThuHangRecord>
  danhSachThuHang(): Promise<ThuHangRecord[]>

  upsertTuKhoaCo(data: TuKhoaCoRecord): Promise<TuKhoaCoRecord>
  danhSachTuKhoaCo(): Promise<TuKhoaCoRecord[]>

  themKiemTay(data: Omit<KiemTayRecord, 'id'>): Promise<KiemTayRecord>
  danhSachKiemTay(): Promise<KiemTayRecord[]>

  danhSachNguon(): Promise<NguonRecord[]>
  /** Thêm nguồn mới hoặc sửa nguồn đã có (theo mã). */
  luuNguon(data: NguonRecord): Promise<NguonRecord>

  danhSachQuyetDinh(): Promise<QuyetDinhRecord[]>
  /** Ghi một quyết định kèm bản chép bằng chứng. Mã đã có thì ném lỗi: quyết định không ghi đè. */
  themQuyetDinh(data: QuyetDinhRecord): Promise<QuyetDinhRecord>
  /** Chỉ hai cột kết quả được sửa sau khi lưu; ngưỡng đạt và bằng chứng không đổi được. */
  ghiKetQuaQuyetDinh(ma: string, soDon30Ngay: number, ketQua: KetQuaQuyetDinh): Promise<QuyetDinhRecord>

  danhSachMucTieu(): Promise<MucTieuRecord[]>
  /** Thêm hoặc sửa mục tiêu thu (theo mã). Không đụng tới lanThuCuoi của mục đã có. */
  luuMucTieu(data: MucTieuRecord): Promise<MucTieuRecord>
}

export function laFileSource(x: unknown): x is FileSource {
  if (!x || typeof x !== 'object') return false
  const nguon = x as Partial<FileSource>
  return typeof nguon.lietKe === 'function' && typeof nguon.doc === 'function'
}
