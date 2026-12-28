import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { FileSource, NguonFile } from './types'

const NGAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * Nhận ra file thô từ đường dẫn tính từ thư mục gốc (dùng dấu /):
 *   tiem/<ngày>/<mã tiệm>.csv · tim-kiem/<ngày>/<slug>.csv · tu-khoa/<tên có ngày>.csv
 */
export function nhanDienFile(tuongDoi: string): NguonFile | null {
  const p = tuongDoi.split('/')
  if (!p[p.length - 1].toLowerCase().endsWith('.csv')) return null
  if ((p[0] === 'tiem' || p[0] === 'tim-kiem') && p.length === 3 && NGAY.test(p[1])) {
    return { duongDan: tuongDoi, nguon: p[0], ngayThu: p[1], ten: p[2] }
  }
  if (p[0] === 'tu-khoa' && p.length === 2) {
    const ngay = p[1].match(/(\d{4}-\d{2}-\d{2})/)
    if (!ngay) return null
    return { duongDan: tuongDoi, nguon: 'tu-khoa', ngayThu: ngay[1], ten: p[1] }
  }
  return null
}

async function moiFile(goc: string, con = ''): Promise<string[]> {
  let muc
  try {
    muc = await readdir(join(goc, con), { withFileTypes: true })
  } catch {
    return [] // thư mục chưa có thì coi như không có file nào
  }
  const out: string[] = []
  for (const m of muc) {
    const tuongDoi = con ? `${con}/${m.name}` : m.name
    if (m.isDirectory()) out.push(...(await moiFile(goc, tuongDoi)))
    else out.push(tuongDoi)
  }
  return out
}

/** Nguồn file đọc từ đĩa. `duongDan` của mỗi file tính từ thư mục gốc, luôn dùng dấu /. */
export class FileSystemSource implements FileSource {
  constructor(readonly root: string) {}

  async lietKe(den?: string): Promise<NguonFile[]> {
    const tatCa = await moiFile(this.root)
    return tatCa
      .map(nhanDienFile)
      .filter((x): x is NguonFile => x !== null)
      .filter((x) => !den || x.ngayThu <= den)
  }

  async doc(duongDan: string): Promise<string> {
    return readFile(join(this.root, duongDan), 'utf8')
  }
}

export const taoNguonFile = (root: string) => new FileSystemSource(root)
