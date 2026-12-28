import type { PrismaClient } from '../generated/prisma/client'
import { NGUON_APIFY } from './kho/apify'
import { NGUON_BRIGHTDATA } from './kho/brightdata'
import { NGUON_DATAFORSEO } from './kho/dataforseo'
import { NGUON_ETSY, type EtsyFetch, type RawWriter } from './kho/etsy'
import { ghiFileTho } from './kho/ghiFile'
import {
  CAC_NGUON_THU,
  chayLuotThuApify,
  chayLuotThuBrightData,
  chayLuotThuDataForSeo,
  lyDoBoQua,
  TEN_NGUON_THU,
  trangThaiKhoa,
  type BienKhoa,
  type KetQuaMotNguon,
  type MaNguonThu,
} from './kho/luotThu'
import { soCuaNguon } from './kho/nganSach'
import { SoLuotGoiPrisma, SoViecChoPrisma, StorePrisma } from './kho/storePrisma'
import type { HttpFetch, KetQuaThuNguon } from './kho/thuChung'
import { chayLuotThuEtsy } from './kho/viewKeHoach'
import { voiKhoa } from './khoaFile'
import { goiEtsy } from './thuEtsyMayChu'

// Lượt thu chạy thật của MỌI nguồn có khoá, dùng chung cho lệnh npm run thu-thi-truong và nút "Thu ngay".
// Cùng với thuEtsyMayChu.ts, đây là chỗ duy nhất trong app chạm tới mạng.

/** Gọi DataForSEO, Apify và Bright Data bằng fetch của Node. */
export const goiHttp: HttpFetch = async (url, init) => {
  const tra = await fetch(url, { method: init.method, headers: init.headers, body: init.body, signal: init.signal })
  return {
    ok: tra.ok,
    status: tra.status,
    json: () => tra.json(),
    header: (ten) => tra.headers.get(ten),
  }
}

/** Chỉ lấy các biến khoá từ môi trường. Giá trị không được in ra ở bất cứ đâu. */
export function docBienKhoa(env: NodeJS.ProcessEnv = process.env): BienKhoa {
  return {
    ETSY_API_KEY: env.ETSY_API_KEY,
    DATAFORSEO_LOGIN: env.DATAFORSEO_LOGIN,
    DATAFORSEO_PASSWORD: env.DATAFORSEO_PASSWORD,
    APIFY_TOKEN: env.APIFY_TOKEN,
    BRIGHTDATA_API_KEY: env.BRIGHTDATA_API_KEY,
    BRIGHTDATA_ZONE: env.BRIGHTDATA_ZONE,
  }
}

export interface TuyChonThuMoiNguon {
  /** Thay fetch thật bằng hàm giả khi chạy thử trên SQLite thật mà không gọi mạng. */
  goiEtsy?: EtsyFetch
  goiHttp?: HttpFetch
  nghi?: (ms: number) => Promise<void>
  dongHo?: () => number
}

/**
 * Thu lần lượt mọi nguồn có khoá của ngày `ngay` và ghi file thô vào `goc` (thi-truong-tho/).
 * Nguồn thiếu khoá bị bỏ qua kèm lý do. Một nguồn bị từ chối hay vấp lỗi không làm dừng nguồn khác.
 * Trần ngày tính riêng từng nguồn. Cả kho chỉ chạy một lượt thu một lúc: đang có lượt khác thì ném DangBan.
 */
export function thuMoiNguon(db: PrismaClient, goc: string, env: BienKhoa, ngay: string, tuyChon: TuyChonThuMoiNguon = {}): Promise<KetQuaMotNguon[]> {
  return voiKhoa(goc, 'thu', () => thuTungNguon(db, goc, env, ngay, tuyChon))
}

async function thuTungNguon(db: PrismaClient, goc: string, env: BienKhoa, ngay: string, tuyChon: TuyChonThuMoiNguon): Promise<KetQuaMotNguon[]> {
  const khoa = trangThaiKhoa(env)
  const store = new StorePrisma(db)
  const so = new SoLuotGoiPrisma(db)
  const writer: RawWriter = {
    ghi: async (duongDan, noiDung) => {
      await ghiFileTho(goc, duongDan, noiDung)
    },
  }
  const chay: Record<MaNguonThu, () => Promise<KetQuaThuNguon | null>> = {
    [NGUON_ETSY]: async () => {
      const [mucTieu, tiem, nguon] = await Promise.all([store.danhSachMucTieu(), store.danhSachTiem(), store.danhSachNguon()])
      return chayLuotThuEtsy({ mucTieu, tiem, nguonEtsy: nguon.find((x) => x.ma === NGUON_ETSY) ?? null }, env.ETSY_API_KEY, tuyChon.goiEtsy ?? goiEtsy, writer, soCuaNguon(so, NGUON_ETSY), ngay, tuyChon.nghi)
    },
    [NGUON_DATAFORSEO]: async () => {
      const [mucTieu, tiem, nguon] = await Promise.all([store.danhSachMucTieu(), store.danhSachTiem(), store.danhSachNguon()])
      return chayLuotThuDataForSeo(
        { mucTieu, tiem, nguon: nguon.find((x) => x.ma === NGUON_DATAFORSEO) ?? null },
        { login: env.DATAFORSEO_LOGIN, password: env.DATAFORSEO_PASSWORD },
        tuyChon.goiHttp ?? goiHttp,
        writer,
        so,
        new SoViecChoPrisma(db),
        ngay,
        tuyChon.nghi,
      )
    },
    [NGUON_APIFY]: async () => {
      const [mucTieu, tiem, nguon] = await Promise.all([store.danhSachMucTieu(), store.danhSachTiem(), store.danhSachNguon()])
      return chayLuotThuApify({ mucTieu, tiem, nguon: nguon.find((x) => x.ma === NGUON_APIFY) ?? null }, env.APIFY_TOKEN, tuyChon.goiHttp ?? goiHttp, writer, so, ngay, tuyChon.nghi, tuyChon.dongHo)
    },
    [NGUON_BRIGHTDATA]: async () => {
      const [mucTieu, tiem, nguon] = await Promise.all([store.danhSachMucTieu(), store.danhSachTiem(), store.danhSachNguon()])
      return chayLuotThuBrightData(
        { mucTieu, tiem, nguon: nguon.find((x) => x.ma === NGUON_BRIGHTDATA) ?? null },
        { apiKey: env.BRIGHTDATA_API_KEY, zone: env.BRIGHTDATA_ZONE },
        tuyChon.goiHttp ?? goiHttp,
        writer,
        so,
        ngay,
        tuyChon.nghi,
      )
    },
  }

  const ra: KetQuaMotNguon[] = []
  for (const ma of CAC_NGUON_THU) {
    const chung = { nguon: ma, ten: TEN_NGUON_THU[ma] }
    const boQua = lyDoBoQua(khoa[ma])
    if (boQua !== null) {
      ra.push({ ...chung, boQua, kq: null, loi: null })
      continue
    }
    try {
      ra.push({ ...chung, boQua: null, kq: await chay[ma](), loi: null })
    } catch (loi) {
      // Câu lỗi của chính các bộ thu đã được che khoá; lỗi lạ (DB, đĩa) thì chỉ lấy phần chữ.
      ra.push({ ...chung, boQua: null, kq: null, loi: loi instanceof Error ? loi.message : String(loi) })
    }
  }
  return ra
}
