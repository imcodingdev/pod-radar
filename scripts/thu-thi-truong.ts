// npm run thu-thi-truong [-- --moc 2026-12-28]
// Chạy lần lượt mọi nguồn thu có khoá trong .env (Etsy, DataForSEO, Apify, Bright Data) cho các mục tiêu tới lượt
// (bảng MucTieuThu) và GHI FILE THÔ vào thi-truong-tho/. Không ghi thẳng vào kho: chạy npm run nap-thi-truong
// sau đó để nạp. Nguồn thiếu khoá thì bỏ qua; không nguồn nào có khoá thì in cách điền .env và thoát 0.
import { join } from 'node:path'
import { moKho } from '../src/lib/db'
import { homNay } from '../src/lib/kho/dinhDang'
import { CAC_NGUON_THU, dongBaoCaoNguon, HUONG_DAN_KHOA, lyDoBoQua, TEN_NGUON_THU, trangThaiKhoa } from '../src/lib/kho/luotThu'
import { docBienKhoa, thuMoiNguon } from '../src/lib/thuMayChu'

async function main(): Promise<number> {
  const args = process.argv.slice(2)
  const iMoc = args.indexOf('--moc')
  const ngay = iMoc >= 0 ? args[iMoc + 1] : homNay()
  if (!ngay || !/^\d{4}-\d{2}-\d{2}$/.test(ngay)) {
    console.error('Cờ --moc cần một ngày dạng 2026-12-28.')
    return 1
  }
  const env = docBienKhoa()
  const khoa = trangThaiKhoa(env)
  if (!CAC_NGUON_THU.some((ma) => khoa[ma].co)) {
    for (const ma of CAC_NGUON_THU) {
      console.log(`${TEN_NGUON_THU[ma]}: bỏ qua, ${lyDoBoQua(khoa[ma])}`)
    }
    for (const dong of HUONG_DAN_KHOA) {
      console.log(dong)
    }
    return 0
  }

  const db = moKho()
  try {
    const ketQua = await thuMoiNguon(db, join(process.cwd(), 'thi-truong-tho'), env, ngay)
    let soFile = 0
    let coLoi = false
    for (const x of ketQua) {
      for (const dong of dongBaoCaoNguon(x, ngay)) {
        console.log(dong)
      }
      soFile += x.kq?.file.length ?? 0
      if (x.loi !== null) coLoi = true
    }
    if (soFile > 0) console.log('Chạy tiếp: npm run nap-thi-truong')
    // Nguồn bị bỏ qua hay bị dịch vụ từ chối không làm lệnh thất bại; chỉ lỗi không lường trước mới thoát mã 1.
    return coLoi ? 1 : 0
  } finally {
    await db.$disconnect()
  }
}

main().then(
  (ma) => {
    process.exitCode = ma
  },
  (loi) => {
    console.error('Thu không xong:', loi instanceof Error ? loi.message : loi)
    process.exitCode = 1
  },
)
