// npm run tu-kiem
// Tạo một file SQLite TẠM (không đụng dev.db), áp migration, nạp bộ mẫu trong mau/market-en
// rồi so từng con số với các bài học. Dòng nào HỎNG thì lệnh thoát với mã 1.
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { moKho } from '../src/lib/db'
import { FileSystemSource } from '../src/lib/kho/fileSource'
import { SoViecChoPrisma, StorePrisma } from '../src/lib/kho/storePrisma'
import { chayTuKiem, inTuKiem } from '../src/lib/kho/tuKiem'

/** Chạy từng file migration.sql theo thứ tự tên thư mục, giống prisma migrate deploy. */
function apMigration(fileDb: string): number {
  const goc = join(process.cwd(), 'prisma', 'migrations')
  const thuMuc = readdirSync(goc, { withFileTypes: true })
    .filter((x) => x.isDirectory())
    .map((x) => x.name)
    .sort()
  const db = new Database(fileDb)
  try {
    for (const ten of thuMuc) {
      db.exec(readFileSync(join(goc, ten, 'migration.sql'), 'utf8'))
    }
  } finally {
    db.close()
  }
  return thuMuc.length
}

async function main(): Promise<number> {
  const mau = join(process.cwd(), 'mau', 'market-en')
  if (!existsSync(mau)) {
    console.error(`Không thấy bộ mẫu ở ${mau}.`)
    return 1
  }
  const thuMucTam = mkdtempSync(join(tmpdir(), 'kho-pod-tu-kiem-'))
  const fileDb = join(thuMucTam, 'tu-kiem.db')
  try {
    const soMigration = apMigration(fileDb)
    console.log(`Kho tạm: ${fileDb} (${soMigration} migration). dev.db không bị đụng tới.`)
    const db = moKho(`file:${fileDb}`)
    try {
      const thuongHieu = readFileSync(join(mau, 'thuong-hieu.txt'), 'utf8')
      // Truyền cả sổ việc chờ để tự kiểm ghi và đọc bảng ViecChoThu và cột ThuHang.san của migration mới.
      const phep = await chayTuKiem(new StorePrisma(db), new FileSystemSource(mau), thuongHieu, new SoViecChoPrisma(db))
      const kq = inTuKiem(phep)
      for (const dong of kq.dong) {
        console.log(dong)
      }
      return kq.soDat === kq.tong ? 0 : 1
    } finally {
      await db.$disconnect()
    }
  } finally {
    rmSync(thuMucTam, { recursive: true, force: true })
  }
}

main().then(
  (ma) => {
    process.exitCode = ma
  },
  (loi) => {
    console.error('Tự kiểm không chạy được:', loi instanceof Error ? loi.message : loi)
    process.exitCode = 1
  },
)
