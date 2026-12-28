import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { PrismaClient } from '../generated/prisma/client'

/** Mở kho SQLite. Script gọi hàm này rồi tự đóng bằng $disconnect() khi xong. */
export function moKho(url: string = process.env.DATABASE_URL ?? 'file:./dev.db'): PrismaClient {
  const adapter = new PrismaBetterSqlite3({ url })
  return new PrismaClient({ adapter })
}

const giuLai = globalThis as unknown as { khoPrisma?: PrismaClient }

/** Một kết nối dùng chung cho các trang web (next dev tải lại code nhiều lần, không mở thêm kết nối). */
export function khoWeb(): PrismaClient {
  if (!giuLai.khoPrisma) giuLai.khoPrisma = moKho()
  return giuLai.khoPrisma
}
