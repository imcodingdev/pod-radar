import { mkdir, open, readFile, rm, stat } from 'node:fs/promises'
import { join } from 'node:path'

// Khoá giữa các tiến trình cùng dùng một kho: trang web, lệnh trong terminal, lịch tự thu trên server.
// Khoá là một file trong thi-truong-tho/. Tiến trình giữ khoá đã chết, hoặc khoá quá cũ, thì khoá được lấy lại.

const QUA_CU_MS = 3 * 60 * 60_000

export class DangBan extends Error {}

function conSong(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (loi) {
    // EPERM: tiến trình có thật nhưng của người dùng khác.
    return typeof loi === 'object' && loi !== null && 'code' in loi && (loi as { code: unknown }).code === 'EPERM'
  }
}

async function boHoang(duong: string): Promise<boolean> {
  try {
    const [chu, tt] = await Promise.all([readFile(duong, 'utf8'), stat(duong)])
    const tuoi = Date.now() - tt.mtimeMs
    if (tuoi > QUA_CU_MS) return true
    const pid = Number(chu)
    // File vừa tạo chưa kịp ghi pid: coi như đang có người giữ.
    if (!Number.isInteger(pid) || pid <= 0) return tuoi > 10_000
    return !conSong(pid)
  } catch {
    return false // vừa được nhả: vòng sau thử lại
  }
}

/**
 * Chạy `viec` khi giữ được khoá `ten`. Có người đang giữ thì chờ tới `choMs` rồi ném DangBan.
 * `choMs` = 0: không chờ, dùng cho lượt thu tốn tiền.
 */
export async function voiKhoa<T>(goc: string, ten: 'thu' | 'nap', viec: () => Promise<T>, choMs = 0): Promise<T> {
  await mkdir(goc, { recursive: true })
  const duong = join(goc, `.khoa-${ten}`)
  const han = Date.now() + choMs
  for (let lan = 0; ; lan += 1) {
    try {
      const f = await open(duong, 'wx')
      try {
        await f.writeFile(String(process.pid))
      } finally {
        await f.close()
      }
      break
    } catch (loi) {
      const ma = typeof loi === 'object' && loi !== null && 'code' in loi ? (loi as { code: unknown }).code : ''
      // Windows báo EPERM khi file đang được xoá dở.
      if (ma !== 'EEXIST' && ma !== 'EPERM') throw loi
      if (await boHoang(duong)) {
        await rm(duong, { force: true })
        if (lan < 5) continue
      }
      if (Date.now() >= han) {
        throw new DangBan(ten === 'thu' ? 'Đang có một lượt thu khác chạy. Chờ lượt đó xong rồi bấm lại, để không trả tiền hai lần.' : 'Kho đang nạp dữ liệu ở chỗ khác. Chờ một phút rồi thử lại.')
      }
      await new Promise((xong) => setTimeout(xong, 200))
    }
  }
  try {
    return await viec()
  } finally {
    await rm(duong, { force: true })
  }
}

/** Các thao tác nạp ngắn: chờ nhau thay vì báo bận. */
export const CHO_NAP_MS = 60_000
