import { existsSync } from 'node:fs'
import { mkdir, rename } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Đường dẫn file danh sách thương hiệu: thi-truong-tho/thuong-hieu.txt, cùng chỗ với dữ liệu nên đi theo sao lưu.
 * Bản cũ (và bài 8) để file ở gốc app: thấy thì dời vào đây, vì đó là bản người dùng đã sửa. Trả null khi chưa có file.
 */
export async function fileThuongHieu(app: string): Promise<string | null> {
  const tho = join(app, 'thi-truong-tho')
  const dich = join(tho, 'thuong-hieu.txt')
  const cu = join(app, 'thuong-hieu.txt')
  if (existsSync(cu)) {
    await mkdir(tho, { recursive: true })
    await rename(cu, dich)
  }
  return existsSync(dich) ? dich : null
}
