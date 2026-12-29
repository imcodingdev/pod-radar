export type NguonTho = 'tiem' | 'tim-kiem' | 'tu-khoa'
/** da_thay: file thô đã đổi nội dung và được nạp lại; dòng biên bản cũ chỉ còn để xem lịch sử. */
export type KetQuaNap = 'ok' | 'loi' | 'cho_xem' | 'tu_choi' | 'da_thay'
export type San = 'etsy' | 'amazon' | 'shopify' | 'khac'

export interface LanNapRecord {
  id: number
  nguon: NguonTho
  file: string
  maBam: string
  ngayThu: string
  napLuc: string
  soDong: number
  soLoai: number
  ketQua: KetQuaNap
  thongBaoLoi: string | null
}

export interface TiemTheoDoiRecord {
  ma: string
  ten: string
  san: San
  maNgoai: string | null
  ghiChu?: string | null
  motPhan?: boolean
}

export interface ChuDeRecord {
  id: number
  ten: string
  taoNgay: string
}

/** `chuDeId` null nghĩa là cụm bị bỏ qua. */
export interface CumChuDeRecord {
  cum: string
  hien: string
  chuDeId: number | null
}

export interface AnhChupSanPhamRecord {
  ngay: string
  maTiem: string
  maSanPham: string
  ten: string
  gia: number
  soDanhGia: number | null
  banChay: boolean | null
  luotThich: number | null
  url: string | null
  tienTe: string | null
  lanNapId: number
  ngayDang?: string | null
}

export interface SanPhamTiemRecord {
  maTiem: string
  maSanPham: string
  ten: string
  lanDauThay: string
  lanChupTruoc: string | null
  lanCuoiThay: string
  ngayDang?: string | null
}

export interface DongBiLoaiRecord {
  id: number
  lanNapId: number
  soDong: number
  noiDung: string
  lyDo: string
}

export interface KiemTayRecord {
  id: number
  lanNapId: number
  soDong: number
  /** Sản phẩm được soi lại bằng mắt; mẫu kiểm tay lấy từ ảnh chụp nên nhận ra bằng mã này. */
  maSanPham: string | null
  ketQua: 'khop' | 'lech'
  nguoi: string
  luc: string
}

export interface LuotTimRecord {
  tuKhoa: string
  nguon: string
  thang: string
  luotTim: number
  loaiSo: string
  ngayThu: string
  lanNapId: number
}

export interface ThuHangRecord {
  ngay: string
  tuKhoa: string
  maSanPham: string
  maTiem: string
  ten: string
  o: number
  quangCao: boolean
  viTriTuNhien: number | null
  gia: number
  soDanhGia: number | null
  lanNapId: number
  /**
   * Trang kết quả này của sàn nào: 'etsy' (mặc định, gồm cả file không ghi sàn) hoặc 'google-shopping'.
   * Thứ hạng của hai sàn KHÔNG trộn với nhau: mọi phép tính lọc theo một sàn.
   */
  san?: string
}

/** Thẻ nguồn (bài 2) kèm hai cột ngân sách (bài 10). chiPhiThang tính bằng cent. */
export interface NguonRecord {
  ma: string
  ten: string
  bangChung: string
  cachLay: string
  loaiSo: string
  nhip: string
  chiPhiThang: number
  phutMoiTuan: number
  dieuKhoan: string
  dangDung: boolean
  tranLuotNgay: number
  nghiGiuaLuotMs: number
}

/**
 * Mục tiêu của bộ thu. loai 'tiem': ten là mã tiệm trong TiemTheoDoi; loai 'tim-kiem': ten là cụm từ;
 * loai 'luot-tim' (chỉ nguồn dataforseo): lượt tìm hằng tháng của mọi cụm tìm đang chạy, ten là nhãn cố định.
 */
export interface MucTieuRecord {
  ma: string
  nguon: string
  ten: string
  loai: 'tiem' | 'tim-kiem' | 'luot-tim'
  nong: boolean
  lanThuCuoi: string | null
  tamDung: boolean
}

/** Lọc ảnh chụp: đúng một tiệm, đúng một ngày, hoặc một khoảng ngày (gồm cả hai đầu). */
export interface LocAnhChup {
  maTiem?: string
  ngay?: string
  tuNgay?: string
  denNgay?: string
}

/** Số sản phẩm có ảnh chụp của một tiệm trong một ngày. */
export interface DemAnhChup {
  maTiem: string
  ngay: string
  soSanPham: number
}

export type CoTuKhoa = 'sach' | 'thuong_hieu' | 'can_xem'

export interface TuKhoaCoRecord {
  tuKhoa: string
  tu: string
  soMau: number
  giaTrungVi: number | null
  co: CoTuKhoa
  thuongHieu?: string | null
  lanNapId: number
}

export interface NguonFile {
  duongDan: string
  nguon: NguonTho
  ngayThu: string
  ten: string
}

export interface FileSource {
  lietKe(den?: string): Promise<NguonFile[]>
  doc(duongDan: string): Promise<string>
}
