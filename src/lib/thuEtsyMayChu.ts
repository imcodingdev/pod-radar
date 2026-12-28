import type { PrismaClient } from '../generated/prisma/client'
import { NGUON_ETSY, type EtsyFetch, type KetQuaThuEtsy } from './kho/etsy'
import { ghiFileTho } from './kho/ghiFile'
import { SoLuotGoiPrisma, StorePrisma } from './kho/storePrisma'
import { chayLuotThuEtsy } from './kho/viewKeHoach'

// Lượt thu Etsy chạy thật, dùng chung cho lệnh npm run thu-thi-truong và nút "Thu ngay" trên trang kế hoạch.

/** Gọi Etsy bằng fetch của Node. Đây là chỗ duy nhất trong app chạm tới mạng. */
export const goiEtsy: EtsyFetch = async (url, init) => {
  const tra = await fetch(url, { headers: init.headers, signal: init.signal })
  return {
    ok: tra.ok,
    status: tra.status,
    json: () => tra.json(),
  }
}

/**
 * Thu các mục tiêu Etsy tới lượt của ngày `ngay` và ghi file thô vào `goc` (thi-truong-tho/).
 * Trả null khi bảng MucTieuThu chưa có mục nào đang chạy: không gọi lượt nào.
 */
export async function thuEtsyVaoThuMuc(
  db: PrismaClient,
  goc: string,
  apiKey: string | undefined,
  ngay: string,
  fetcher: EtsyFetch = goiEtsy,
): Promise<KetQuaThuEtsy | null> {
  const store = new StorePrisma(db)
  const [mucTieu, tiem, nguon] = await Promise.all([store.danhSachMucTieu(), store.danhSachTiem(), store.danhSachNguon()])
  return chayLuotThuEtsy(
    { mucTieu, tiem, nguonEtsy: nguon.find((x) => x.ma === NGUON_ETSY) ?? null },
    apiKey,
    fetcher,
    {
      ghi: async (duongDan, noiDung) => {
        await ghiFileTho(goc, duongDan, noiDung)
      },
    },
    new SoLuotGoiPrisma(db),
    ngay,
  )
}
