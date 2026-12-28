// npm run gan-co
// Đọc thuong-hieu.txt, gắn cờ thuong_hieu cho mọi cụm từ khớp NGUYÊN TỪ, các cụm khác là sach.
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { moKho } from '../src/lib/db'
import { docDanhSachThuongHieu, ganCoMoiCum } from '../src/lib/kho/phanTich'
import { StorePrisma } from '../src/lib/kho/storePrisma'

/** Bài 8 đặt file ở gốc project; bộ mẫu đặt trong thi-truong-tho/. Nhận cả hai, ưu tiên gốc project. */
function timFileThuongHieu(): string | null {
  const noi = [join(process.cwd(), 'thuong-hieu.txt'), join(process.cwd(), 'thi-truong-tho', 'thuong-hieu.txt')]
  return noi.find((p) => existsSync(p)) ?? null
}

async function main(): Promise<number> {
  const file = timFileThuongHieu()
  if (!file) {
    console.error(
      'Không thấy thuong-hieu.txt ở gốc project hay trong thi-truong-tho/. ' +
        'Tạo file đó (mỗi dòng một tên thương hiệu) rồi chạy lại.',
    )
    return 1
  }
  const danhSach = docDanhSachThuongHieu(await readFile(file, 'utf8'))
  const db = moKho()
  try {
    const store = new StorePrisma(db)
    const luotTim = await store.danhSachLuotTim()
    const thuHang = await store.danhSachThuHang()
    const coHienCo = await store.danhSachTuKhoaCo()
    const kq = ganCoMoiCum(luotTim, thuHang, danhSach, coHienCo)
    for (const dong of kq.dong) {
      await store.upsertTuKhoaCo(dong)
    }
    console.log(`Đọc ${danhSach.length} tên thương hiệu từ ${file}.`)
    console.log(`Đã gắn cờ ${kq.soCum} cụm từ, trong đó ${kq.thuongHieu.length} cụm mang cờ thương hiệu.`)
    for (const cum of kq.thuongHieu) {
      console.log(`  thuong_hieu  ${cum}`)
    }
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
    console.error('Gắn cờ không xong:', loi instanceof Error ? loi.message : loi)
    process.exitCode = 1
  },
)
