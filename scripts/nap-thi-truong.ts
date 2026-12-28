// npm run nap-thi-truong [-- --den 2026-12-05] [-- --nap-lai] [-- --file tiem/2026-12-05/T01.csv]
// Đọc mọi file thô trong thi-truong-tho/ và nạp vào kho. File đã nạp thì bỏ qua theo mã băm.
import { join } from 'node:path'
import { moKho } from '../src/lib/db'
import { FileSystemSource } from '../src/lib/kho/fileSource'
import { napThiTruong, type KetQuaFile } from '../src/lib/kho/nap'
import { StorePrisma } from '../src/lib/kho/storePrisma'
import { CHO_NAP_MS, voiKhoa } from '../src/lib/khoaFile'

function giaTriCo(args: string[], ten: string): string | undefined {
  const i = args.indexOf(ten)
  return i >= 0 ? args[i + 1] : undefined
}

function motDong(x: KetQuaFile): string {
  if (x.ketQua === 'bo_qua') return `  bỏ qua   ${x.file} (đã nạp rồi)`
  if (x.ketQua === 'ok') return `  đã nạp   ${x.file}: nhận ${x.soDong}, loại ${x.soLoai}`
  if (x.ketQua === 'cho_xem') return `  CHỜ XEM  ${x.file}: ${x.thongBao}`
  return `  LỖI      ${x.file}: ${x.thongBao}`
}

async function main(): Promise<number> {
  const args = process.argv.slice(2)
  const den = giaTriCo(args, '--den')
  if (den !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(den)) {
    console.error('Cờ --den cần một ngày dạng 2026-12-05.')
    return 1
  }
  const thuMuc = join(process.cwd(), 'thi-truong-tho')
  const db = moKho()
  try {
    const tuyChon = { den, napLai: args.includes('--nap-lai'), file: giaTriCo(args, '--file') }
    const kq = await voiKhoa(thuMuc, 'nap', () => napThiTruong(new StorePrisma(db), new FileSystemSource(thuMuc), tuyChon), CHO_NAP_MS)
    if (kq.chiTiet.length === 0) {
      console.log(`Không thấy file thô nào trong ${thuMuc}.`)
      return 0
    }
    for (const x of kq.chiTiet) {
      console.log(motDong(x))
    }
    console.log(
      `Xong: ${kq.daNap} file mới (${kq.soDongAnh} dòng ảnh chụp), ${kq.boQua} file bỏ qua, ` +
        `${kq.choXem} lô chờ xem, ${kq.loi} file lỗi.`,
    )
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
    console.error('Nạp không xong:', loi instanceof Error ? loi.message : loi)
    process.exitCode = 1
  },
)
