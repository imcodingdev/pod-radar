// npm run thu-thi-truong [-- --moc 2026-12-28]
// Gọi Etsy Open API cho các mục tiêu tới lượt (bảng MucTieuThu, nguồn 'etsy') và GHI FILE THÔ
// vào thi-truong-tho/. Không ghi thẳng vào kho: chạy npm run nap-thi-truong sau đó để nạp.
import { join } from 'node:path'
import { moKho } from '../src/lib/db'
import { homNay } from '../src/lib/kho/dinhDang'
import { kiemTraKhoaEtsy, NGUON_ETSY } from '../src/lib/kho/etsy'
import { thuEtsyVaoThuMuc } from '../src/lib/thuEtsyMayChu'

async function main(): Promise<number> {
  const args = process.argv.slice(2)
  const iMoc = args.indexOf('--moc')
  const ngay = iMoc >= 0 ? args[iMoc + 1] : homNay()
  if (!ngay || !/^\d{4}-\d{2}-\d{2}$/.test(ngay)) {
    console.error('Cờ --moc cần một ngày dạng 2026-12-28.')
    return 1
  }
  const loiKhoa = kiemTraKhoaEtsy(process.env.ETSY_API_KEY)
  if (loiKhoa) {
    console.error(loiKhoa)
    return 1
  }

  const db = moKho()
  try {
    const kq = await thuEtsyVaoThuMuc(db, join(process.cwd(), 'thi-truong-tho'), process.env.ETSY_API_KEY, ngay)
    if (kq === null) {
      console.log(`Chưa có mục tiêu nào của nguồn "${NGUON_ETSY}" trong bảng MucTieuThu. Không gọi lượt nào.`)
      return 0
    }
    for (const f of kq.file) {
      console.log(`  đã ghi  thi-truong-tho/${f}`)
    }
    for (const dong of kq.thongBao) {
      console.log(`  ${dong}`)
    }
    console.log(`Xong lượt thu ngày ${ngay}: ${kq.daGoi} lượt gọi, ${kq.file.length} file thô, còn ${kq.conCho} mục chờ.`)
    if (kq.file.length > 0) console.log('Chạy tiếp: npm run nap-thi-truong')
    return 0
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
