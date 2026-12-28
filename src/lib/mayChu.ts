import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { connection } from 'next/server'
import { khoWeb } from './db'
import { DangBan } from './khoaFile'
import { fileThuongHieu } from './thuongHieuFile'
import { FileSystemSource } from './kho/fileSource'
import { docDanhSachThuongHieu } from './kho/phanTich'
import { StorePrisma } from './kho/storePrisma'

// Những thứ chỉ chạy ở máy chủ mà trang và form dùng chung.

/** Thư mục file thô, cùng chỗ với các lệnh npm run nap-thi-truong và thu-thi-truong. */
export function gocTho(): string {
  return join(process.cwd(), 'thi-truong-tho')
}

export function nguonFileTho(): FileSystemSource {
  return new FileSystemSource(gocTho())
}

export function khoStore(): StorePrisma {
  return new StorePrisma(khoWeb())
}

/**
 * Đọc kho cho một trang. Trả null khi kho chưa đọc được (chưa chạy npm run db), để trang hiện lời hướng dẫn
 * thay cho một trang lỗi.
 */
export async function docKho<T>(doc: (store: StorePrisma) => Promise<T>): Promise<T | null> {
  await connection() // đọc DB khi có người mở trang, không đọc lúc build
  try {
    return await doc(khoStore())
  } catch (loi) {
    console.error('Không đọc được kho:', loi instanceof Error ? loi.message : loi)
    return null
  }
}

/**
 * Danh sách thương hiệu đang dùng, ở thi-truong-tho/thuong-hieu.txt. Giống lệnh npm run gan-co.
 */
export async function docThuongHieu(): Promise<{ danhSach: string[]; coFile: boolean }> {
  try {
    const noi = await fileThuongHieu(process.cwd())
    if (!noi) return { danhSach: [], coFile: false }
    return { danhSach: docDanhSachThuongHieu(await readFile(noi, 'utf8')), coFile: true }
  } catch {
    return { danhSach: [], coFile: false }
  }
}

/** Câu báo cho người dùng khi một thao tác ghi vấp lỗi không lường trước. Chi tiết nằm trong cửa sổ đang chạy app. */
export function loiKhongLuongTruoc(viec: string, loi: unknown): string {
  if (loi instanceof DangBan) return loi.message
  console.error(`${viec} không xong:`, loi)
  const ma = typeof loi === 'object' && loi !== null && 'code' in loi ? String((loi as { code: unknown }).code) : ''
  if (ma === 'EPERM' || ma === 'EBUSY' || ma === 'EACCES') {
    return `${viec} không xong vì file đang bị chương trình khác giữ (thường là bảng tính đang mở file đó). Đóng file rồi bấm lại.`
  }
  return `${viec} không xong. Thử lại một lần; nếu vẫn lỗi, xem dòng báo trong cửa sổ đang chạy app.`
}
