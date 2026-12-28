import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'

// Ghi file thô từ trang web: ghi ra file tạm rồi đổi tên, để bộ nạp không bao giờ đọc phải file viết dở.

const LOI_TAM = new Set(['EPERM', 'EBUSY', 'EACCES'])

function maLoi(loi: unknown): string {
  return typeof loi === 'object' && loi !== null && 'code' in loi ? String((loi as { code: unknown }).code) : ''
}

/** Windows đôi khi khoá file vài chục mili giây (trình diệt virus, bảng tính đang mở): thử lại 10 lần cách 50 ms. */
export async function thuLai<T>(viec: () => Promise<T>, soLan = 10, nghiMs = 50): Promise<T> {
  for (let lan = 1; ; lan += 1) {
    try {
      return await viec()
    } catch (loi) {
      if (lan >= soLan || !LOI_TAM.has(maLoi(loi))) throw loi
      await new Promise((xong) => setTimeout(xong, nghiMs))
    }
  }
}

/** Đường dẫn thật của một file thô. Ném lỗi nếu `tuongDoi` trỏ ra ngoài thư mục gốc. */
export function trongGoc(goc: string, tuongDoi: string): string {
  const gocThat = resolve(goc)
  const dich = resolve(gocThat, tuongDoi)
  if (dich !== gocThat && !dich.startsWith(gocThat + sep)) {
    throw new Error('Đường dẫn file nằm ngoài thư mục dữ liệu thô.')
  }
  if (!/^[A-Za-z0-9._/-]+$/.test(tuongDoi) || tuongDoi.includes('..')) {
    throw new Error('Tên file chỉ được có chữ không dấu, số, gạch nối và dấu chấm.')
  }
  return dich
}

/** Đọc file thô; chưa có file thì trả null. */
export async function docFileTho(goc: string, tuongDoi: string): Promise<string | null> {
  try {
    return await readFile(trongGoc(goc, tuongDoi), 'utf8')
  } catch (loi) {
    if (maLoi(loi) === 'ENOENT') return null
    throw loi
  }
}

let dem = 0

/** Ghi file thô: file tạm cùng thư mục rồi rename (thay hẳn file cũ nếu có). */
export async function ghiFileTho(goc: string, tuongDoi: string, noiDung: string | Uint8Array): Promise<string> {
  const dich = trongGoc(goc, tuongDoi)
  await mkdir(dirname(dich), { recursive: true })
  dem += 1
  const tam = join(dirname(dich), `.dang-ghi-${process.pid}-${Date.now()}-${dem}.tmp`)
  try {
    await thuLai(() => writeFile(tam, noiDung))
    await thuLai(() => rename(tam, dich))
  } catch (loi) {
    await rm(tam, { force: true }).catch(() => undefined)
    throw loi
  }
  return dich
}
