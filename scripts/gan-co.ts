// npm run gan-co
// Đọc thuong-hieu.txt, gắn cờ thuong_hieu cho mọi cụm từ khớp NGUYÊN TỪ, các cụm khác là sach.
import { readFile } from 'node:fs/promises'
import { moKho } from '../src/lib/db'
import { docDanhSachThuongHieu, ganCoMoiCum } from '../src/lib/kho/phanTich'
import { StorePrisma } from '../src/lib/kho/storePrisma'
import { fileThuongHieu } from '../src/lib/thuongHieuFile'

async function main(): Promise<number> {
  // Bài 8 đặt file ở gốc project: thấy thì dời vào thi-truong-tho/ để đi theo sao lưu.
  const file = await fileThuongHieu(process.cwd())
  if (!file) {
    console.error(
      'Không thấy thi-truong-tho/thuong-hieu.txt. ' +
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
