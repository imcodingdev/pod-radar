import { kiemTraTokenApify, NGUON_APIFY, thuApify, type ApifyTarget } from './apify'
import { kiemTraKhoaBrightData, NGUON_BRIGHTDATA, thuBrightData, type KhoaBrightData } from './brightdata'
import { CAU_HINH_KHO } from './cauHinh'
import { kiemTraKhoaDataForSeo, NGUON_DATAFORSEO, thuDataForSeo, type DataForSeoTarget, type KetQuaThuDataForSeo, type KhoaDataForSeo } from './dataforseo'
import { kiemTraKhoaEtsy, NGUON_ETSY, type RawWriter } from './etsy'
import { nguonDangNgat, type LuotGoi, type SoLuotGoi, type SoViecCho, type ViecCho } from './nganSach'
import type { HttpFetch, KetQuaThuNguon } from './thuChung'
import type { MucTieuRecord, NguonRecord, TiemTheoDoiRecord } from './types'
import { nguonEtsyMacDinh } from './viewKeHoach'

// Bốn nguồn thu tự động của kho (Etsy, DataForSEO, Apify, Bright Data): khoá đã có chưa, trần ngày từng nguồn,
// và lượt thu của các nguồn trả phí. File thuần: fetch, chỗ ghi file, các sổ đều là tham số.

export const CAC_NGUON_THU = [NGUON_ETSY, NGUON_DATAFORSEO, NGUON_APIFY, NGUON_BRIGHTDATA] as const
export type MaNguonThu = (typeof CAC_NGUON_THU)[number]

export const TEN_NGUON_THU: Record<MaNguonThu, string> = {
  etsy: 'Etsy',
  dataforseo: 'DataForSEO',
  apify: 'Apify',
  brightdata: 'Bright Data',
}

export function laNguonThu(ma: unknown): ma is MaNguonThu {
  return typeof ma === 'string' && (CAC_NGUON_THU as readonly string[]).includes(ma)
}

/**
 * Dòng Nguon mặc định của một nguồn thu, tạo khi người dùng thêm mục tiêu đầu tiên hoặc đổi trần của nguồn đó
 * (MucTieuThu và LuotGoi cần dòng Nguon này).
 */
export function nguonThuMacDinh(ma: MaNguonThu): NguonRecord {
  if (ma === NGUON_ETSY) return nguonEtsyMacDinh()
  const chung = { chiPhiThang: 0, phutMoiTuan: 0, dangDung: true, cachLay: 'tra_phi', nghiGiuaLuotMs: CAU_HINH_KHO.nghiGiuaLuotMs }
  if (ma === NGUON_DATAFORSEO) {
    return {
      ...chung,
      ma,
      ten: 'DataForSEO (Google Shopping, lượt tìm)',
      bangChung: 'ban_chay',
      loaiSo: 'gian_tiep',
      nhip: 'moi_ngay',
      dieuKhoan:
        'Thu qua API của DataForSEO bằng login và mật khẩu API của chính bạn; tiền trừ vào tài khoản DataForSEO của bạn theo từng lượt gọi. Tự đọc điều khoản của DataForSEO rồi chép câu cho phép và ngày đọc vào đây.',
      tranLuotNgay: CAU_HINH_KHO.dataforseoTranLuotNgay,
    }
  }
  if (ma === NGUON_BRIGHTDATA) {
    return {
      ...chung,
      ma,
      ten: 'Bright Data (shop Shopify đối thủ)',
      bangChung: 'cua_hang_khac',
      loaiSo: 'do_duoc',
      nhip: 'moi_ngay',
      dieuKhoan:
        'Thu qua Web Unlocker của Bright Data bằng khoá của chính bạn, đọc danh sách sản phẩm công khai (/products.json) của shop khác; kho không xác nhận điều khoản của từng shop có cho phép hay không. Tự đọc rồi chép câu cho phép và ngày đọc vào đây.',
      tranLuotNgay: CAU_HINH_KHO.brightdataTranLuotNgay,
      nghiGiuaLuotMs: CAU_HINH_KHO.brightdataNghiMs,
    }
  }
  return {
    ...chung,
    ma,
    ten: 'Apify (shop Shopify đối thủ)',
    bangChung: 'cua_hang_khac',
    loaiSo: 'do_duoc',
    nhip: 'moi_ngay',
    dieuKhoan:
      'Thu qua Apify bằng token của chính bạn. Actor trovevault~shopify-products-scraper do bên thứ ba viết và đọc trang công khai của shop khác; kho không xác nhận điều khoản của từng shop có cho phép hay không. Tự đọc rồi chép câu cho phép và ngày đọc vào đây.',
    tranLuotNgay: CAU_HINH_KHO.apifyTranLuotNgay,
  }
}

/** Các biến môi trường chứa khoá. Chỉ file máy chủ và script đọc `process.env` rồi truyền vào đây. */
export interface BienKhoa {
  ETSY_API_KEY?: string
  DATAFORSEO_LOGIN?: string
  DATAFORSEO_PASSWORD?: string
  APIFY_TOKEN?: string
  BRIGHTDATA_API_KEY?: string
  BRIGHTDATA_ZONE?: string
}

export interface TrangThaiKhoa {
  /** Chỉ nói có hay chưa. Không bao giờ mang khoá, dù một phần. */
  co: boolean
  /** Có điền nhưng sai dạng (ví dụ khoá Etsy thiếu phần sau dấu hai chấm, DataForSEO mới điền một trong hai ô). */
  saiDang: boolean
  /** Câu hướng dẫn khi chưa dùng được; null khi khoá dùng được. */
  loi: string | null
  /** Tên các biến trong .env của nguồn này. */
  bien: string[]
}

export function trangThaiKhoa(env: BienKhoa): Record<MaNguonThu, TrangThaiKhoa> {
  const coChu = (x: string | undefined) => (x ?? '').trim() !== ''
  const etsy = kiemTraKhoaEtsy(env.ETSY_API_KEY)
  const dfs = kiemTraKhoaDataForSeo(env.DATAFORSEO_LOGIN, env.DATAFORSEO_PASSWORD)
  const apify = kiemTraTokenApify(env.APIFY_TOKEN)
  const bright = kiemTraKhoaBrightData(env.BRIGHTDATA_API_KEY, env.BRIGHTDATA_ZONE)
  return {
    etsy: { co: etsy === null, saiDang: etsy !== null && coChu(env.ETSY_API_KEY), loi: etsy, bien: ['ETSY_API_KEY'] },
    dataforseo: {
      co: dfs === null,
      saiDang: dfs !== null && (coChu(env.DATAFORSEO_LOGIN) || coChu(env.DATAFORSEO_PASSWORD)),
      loi: dfs,
      bien: ['DATAFORSEO_LOGIN', 'DATAFORSEO_PASSWORD'],
    },
    apify: { co: apify === null, saiDang: false, loi: apify, bien: ['APIFY_TOKEN'] },
    brightdata: {
      co: bright === null,
      saiDang: bright !== null && (coChu(env.BRIGHTDATA_API_KEY) || coChu(env.BRIGHTDATA_ZONE)),
      loi: bright,
      bien: ['BRIGHTDATA_API_KEY', 'BRIGHTDATA_ZONE'],
    },
  }
}

/** Lý do một nguồn không chạy được vì khoá. null = khoá dùng được. Câu này không mang giá trị của khoá. */
export function lyDoBoQua(k: TrangThaiKhoa): string | null {
  if (k.co) return null
  return k.saiDang ? `khoá trong file .env chưa đúng dạng (${k.bien.join(', ')}).` : `chưa có khoá (${k.bien.join(', ')} trong file .env đang trống).`
}

export interface KhoiNguonThu {
  ma: MaNguonThu
  ten: string
  khoa: TrangThaiKhoa
  tran: number
  nghiMs: number
  /** Số lượt gọi có ghi sổ của nguồn này trong ngày (mọi trạng thái đều tính vào trần). */
  daDung: number
  conLai: number
  /** Nguồn này đã bị từ chối một lượt trong ngày: nghỉ tới hết ngày đó. */
  dangNgat: { luc: string; mucTieu: string } | null
  soMucTieu: number
  soDangChay: number
  /** Việc đã đăng (đã trả tiền) mà chưa lấy kết quả về. Chỉ DataForSEO có. */
  viecCho: ViecCho[]
  /** Một lượt gọi tính vào trần của nguồn này là gì. */
  donVi: string
}

const DON_VI: Record<MaNguonThu, string> = {
  etsy: 'lượt gọi',
  dataforseo: 'lượt gọi tính tiền',
  apify: 'lần chạy actor',
  brightdata: 'lượt tải trang',
}

/** Mỗi nguồn một khối trên trang Kế hoạch thu. Trần và số đã dùng tính riêng từng nguồn. */
export function viewNguonThu(
  mucTieu: MucTieuRecord[],
  luotTrongNgay: LuotGoi[],
  nguon: NguonRecord[],
  viecCho: ViecCho[],
  khoa: Record<MaNguonThu, TrangThaiKhoa>,
): KhoiNguonThu[] {
  return CAC_NGUON_THU.map((ma) => {
    const dong = nguon.find((n) => n.ma === ma) ?? nguonThuMacDinh(ma)
    const luot = luotTrongNgay.filter((l) => l.nguon === ma)
    const chan = luot.find((l) => l.trangThai === 'bi_chan')
    const cua = mucTieu.filter((m) => m.nguon === ma)
    return {
      ma,
      ten: TEN_NGUON_THU[ma],
      khoa: khoa[ma],
      tran: dong.tranLuotNgay,
      nghiMs: Math.max(dong.nghiGiuaLuotMs, CAU_HINH_KHO.nghiGiuaLuotMs),
      daDung: luot.length,
      conLai: Math.max(0, dong.tranLuotNgay - luot.length),
      dangNgat: nguonDangNgat(luot).has(ma) && chan ? { luc: chan.luc, mucTieu: chan.mucTieu } : null,
      soMucTieu: cua.length,
      soDangChay: cua.filter((m) => !m.tamDung).length,
      viecCho: viecCho.filter((v) => v.nguon === ma).sort((a, b) => a.ngayDang.localeCompare(b.ngayDang) || a.ma.localeCompare(b.ma)),
      donVi: DON_VI[ma],
    }
  })
}

/** Đổi dòng MucTieuThu thành mục tiêu của bộ thu DataForSEO. Mục tạm dừng vẫn đi theo để việc đã đăng của nó được lấy về. */
export function mucTieuDataForSeo(mucTieu: MucTieuRecord[]): DataForSeoTarget[] {
  return mucTieu
    .filter((m) => m.nguon === NGUON_DATAFORSEO && (m.loai === 'tim-kiem' || m.loai === 'luot-tim'))
    .sort((a, b) => a.ma.localeCompare(b.ma))
    .map((m) => ({
      ma: m.ma,
      nguon: m.nguon,
      ten: m.ten,
      nong: m.nong,
      lanThuCuoi: m.lanThuCuoi,
      loai: m.loai === 'luot-tim' ? ('luot-tim' as const) : ('tim-kiem' as const),
      tamDung: m.tamDung,
    }))
}

/** Đổi dòng MucTieuThu thành mục tiêu của bộ thu đọc shop Shopify (Apify hoặc Bright Data): `ten` là mã tiệm, tên miền nằm ở cột maNgoai của tiệm. */
export function mucTieuApify(mucTieu: MucTieuRecord[], tiem: TiemTheoDoiRecord[], nguon: string = NGUON_APIFY): ApifyTarget[] {
  return mucTieu
    .filter((m) => m.nguon === nguon && m.loai === 'tiem' && !m.tamDung)
    .sort((a, b) => a.ma.localeCompare(b.ma))
    .map((m) => {
      const t = tiem.find((x) => x.ma === m.ten)
      return { ma: m.ma, nguon: m.nguon, ten: t ? `${t.ma} · ${t.ten}` : m.ten, nong: m.nong, lanThuCuoi: m.lanThuCuoi, maTiem: m.ten, tenMien: t?.maNgoai ?? null }
    })
}

export interface DuLieuLuotThuTraPhi {
  mucTieu: MucTieuRecord[]
  tiem: TiemTheoDoiRecord[]
  /** Dòng Nguon của nguồn đang thu: trần và nhịp nghỉ. null thì dùng mặc định trong cauHinh.ts. */
  nguon: NguonRecord | null
}

/** Một lượt thu DataForSEO. Trả null khi chưa có mục tiêu nào của nguồn này (không gọi lượt nào). */
export async function chayLuotThuDataForSeo(
  duLieu: DuLieuLuotThuTraPhi,
  khoa: KhoaDataForSeo,
  fetcher: HttpFetch,
  writer: RawWriter,
  so: SoLuotGoi,
  soViec: SoViecCho,
  ngay: string,
  nghi?: (ms: number) => Promise<void>,
): Promise<KetQuaThuDataForSeo | null> {
  const targets = mucTieuDataForSeo(duLieu.mucTieu)
  if (targets.length === 0) return null
  return thuDataForSeo(targets, khoa, fetcher, writer, so, soViec, {
    ngay,
    tran: duLieu.nguon?.tranLuotNgay ?? CAU_HINH_KHO.dataforseoTranLuotNgay,
    nghiMs: duLieu.nguon?.nghiGiuaLuotMs,
    nghi,
  })
}

/** Một lượt thu Apify. Trả null khi chưa có mục tiêu nào đang chạy của nguồn này (không gọi lượt nào). */
export async function chayLuotThuApify(
  duLieu: DuLieuLuotThuTraPhi,
  token: string | undefined,
  fetcher: HttpFetch,
  writer: RawWriter,
  so: SoLuotGoi,
  ngay: string,
  nghi?: (ms: number) => Promise<void>,
  dongHo?: () => number,
): Promise<KetQuaThuNguon | null> {
  const targets = mucTieuApify(duLieu.mucTieu, duLieu.tiem)
  if (targets.length === 0) return null
  return thuApify(targets, token, fetcher, writer, so, {
    ngay,
    tran: duLieu.nguon?.tranLuotNgay ?? CAU_HINH_KHO.apifyTranLuotNgay,
    nghiMs: duLieu.nguon?.nghiGiuaLuotMs,
    nghi,
    dongHo,
  })
}

/** Một lượt thu Bright Data. Trả null khi chưa có mục tiêu nào đang chạy của nguồn này (không gọi lượt nào). */
export async function chayLuotThuBrightData(
  duLieu: DuLieuLuotThuTraPhi,
  khoa: KhoaBrightData,
  fetcher: HttpFetch,
  writer: RawWriter,
  so: SoLuotGoi,
  ngay: string,
  nghi?: (ms: number) => Promise<void>,
): Promise<KetQuaThuNguon | null> {
  const targets = mucTieuApify(duLieu.mucTieu, duLieu.tiem, NGUON_BRIGHTDATA)
  if (targets.length === 0) return null
  return thuBrightData(targets, khoa, fetcher, writer, so, {
    ngay,
    tran: duLieu.nguon?.tranLuotNgay ?? CAU_HINH_KHO.brightdataTranLuotNgay,
    nghiMs: duLieu.nguon?.nghiGiuaLuotMs,
    nghi,
  })
}

export interface KetQuaMotNguon {
  nguon: MaNguonThu
  ten: string
  /** Lý do nguồn này không chạy (chưa có khoá, khoá sai dạng). null = đã chạy. */
  boQua: string | null
  /** null khi nguồn có khoá nhưng chưa có mục tiêu nào. */
  kq: KetQuaThuNguon | null
  /** Lỗi không lường trước của riêng nguồn này; các nguồn khác vẫn chạy. */
  loi: string | null
}

/** Các dòng in ra cho một nguồn sau một lượt thu: dùng chung cho lệnh npm run thu-thi-truong và nút Thu ngay. */
export function dongBaoCaoNguon(x: KetQuaMotNguon, ngay: string): string[] {
  if (x.boQua !== null) return [`${x.ten}: bỏ qua, ${x.boQua}`]
  if (x.loi !== null) return [`${x.ten}: thu không xong (${x.loi}). Các nguồn khác vẫn chạy.`]
  if (x.kq === null) return [`${x.ten}: đã có khoá nhưng chưa có mục tiêu nào đang chạy. Không gọi lượt nào.`]
  const dau =
    x.kq.trangThai === 'bi_chan'
      ? 'bị từ chối, nghỉ tới hết ngày'
      : x.kq.trangThai === 'bi_tu_choi'
        ? 'bị từ chối, sửa xong thu lại được ngay, ngày'
        : x.kq.trangThai === 'het_tran'
          ? 'chạm trần lượt gọi của ngày'
          : 'xong lượt thu'
  return [
    `${x.ten}: ${dau} ${ngay}: ${x.kq.daGoi} lượt gọi, ${x.kq.file.length} file thô, còn ${x.kq.conCho} mục chờ.`,
    ...x.kq.file.map((f) => `  đã ghi  thi-truong-tho/${f}`),
    ...x.kq.thongBao.map((d) => `  ${d}`),
  ]
}

/** Lời hướng dẫn khi chưa nguồn nào có khoá. */
export const HUONG_DAN_KHOA = [
  'Chưa nguồn nào có khoá nên không thu tự động được. Kho vẫn dùng đủ bằng dán và file CSV.',
  'Muốn thu tự động: mở file .env trong thư mục app bằng Notepad, điền khoá của dịch vụ bạn dùng rồi chạy lại:',
  '  ETSY_API_KEY=keystring:shared_secret',
  '  DATAFORSEO_LOGIN=<login API>  và  DATAFORSEO_PASSWORD=<mật khẩu API>',
  '  APIFY_TOKEN=<token>',
  '  BRIGHTDATA_API_KEY=<API key>  và  BRIGHTDATA_ZONE=<tên zone>',
  'Lấy từng khoá ở đâu: xem mục "Kéo tự động bằng dịch vụ trả phí" trong README.md.',
]
