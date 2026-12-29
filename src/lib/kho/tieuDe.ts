import { TU_BO } from './viewThuHang'

const BANG_SO_IT: Record<string, string> = {
  canvases: 'canvas',
  hoodies: 'hoodie',
  cookies: 'cookie',
  movies: 'movie',
  zombies: 'zombie',
  selfies: 'selfie',
}

/** Đưa một từ về dạng số ít đủ ổn định để so tiêu đề. */
export function dangSoIt(tu: string): string {
  let x = tu.toLocaleLowerCase().replace(/[’']s$/u, '')
  if (BANG_SO_IT[x]) return BANG_SO_IT[x]
  if (x.length <= 3) return x
  if (/(?:ss|us|is|as)$/u.test(x)) return x
  if (/ies$/u.test(x)) return `${x.slice(0, -3)}y`
  if (/(?:ches|shes|xes|sses)$/u.test(x)) return x.slice(0, -2)
  return x.endsWith('s') ? x.slice(0, -1) : x
}

function laSoDo(tu: string): boolean {
  if (/^x?\d+$/u.test(tu)) return true // "16", và "x20" còn lại của 16"x20"
  return /^\d+(?:[.,]\d+)?(?:x\d+(?:[.,]\d+)?)+(?:g|kg|ml|l|oz|lb|in|inch|cm|mm|ft|pcs|pack)?$/iu.test(tu)
    || /^\d+(?:[.,]\d+)?(?:g|kg|ml|l|oz|lb|in|inch|cm|mm|ft|pcs|pack)$/iu.test(tu)
}

const DON_VI = new Set(['g', 'kg', 'ml', 'l', 'oz', 'lb', 'in', 'inch', 'cm', 'mm', 'ft', 'pcs', 'pack'])

// Vốn từ của tiêu đề nhỏ hơn số tiêu đề rất nhiều: nhớ kết quả từng từ để không chạy lại các phép so mẫu.
const NHO_TU = new Map<string, string>()

/** Dạng để so của một từ; '' khi từ bị bỏ (từ nối, số đo, một chữ cái). */
function tuDeSo(goc: string): string {
  const co = NHO_TU.get(goc)
  if (co !== undefined) return co
  let so = goc.length > 1 && !laSoDo(goc) && !TU_BO.has(goc) ? dangSoIt(goc) : ''
  // Soát lại sau khi gộp số ít: "sets" thành "set" là từ nối. Nhờ vậy chuẩn hoá hai lần vẫn ra một kết quả.
  if (TU_BO.has(so)) so = ''
  if (NHO_TU.size > 100_000) NHO_TU.clear()
  NHO_TU.set(goc, so)
  return so
}

function cacTuTrongDoan(doan: string): Array<{ goc: string; so: string }> {
  const khongSoHuu = doan.toLocaleLowerCase().replace(/[’']s\b/gu, '')
  const tu = khongSoHuu.match(/[\p{L}\p{N}]+/gu) ?? []
  const ra: Array<{ goc: string; so: string }> = []
  for (let i = 0; i < tu.length; i += 1) {
    if (i > 0 && DON_VI.has(tu[i]) && /^\d/u.test(tu[i - 1])) continue // "16 inch"
    const so = tuDeSo(tu[i])
    if (so !== '') ra.push({ goc: tu[i], so })
  }
  return ra
}

/** Tách tiêu đề thành các đoạn và các từ dạng để so. */
export function tachDoan(tieuDe: string): Array<Array<{ goc: string; so: string }>> {
  return tieuDe
    .normalize('NFC')
    .split(/[,|/()[\]{}:]+|(?:\s+[-–—]\s+)/u)
    .map(cacTuTrongDoan)
    .filter((x) => x.length > 0)
}

/** Chuẩn hoá một cụm người dùng gõ. */
export function chuanHoaCum(cum: string): string {
  return tachDoan(cum).flat().map((x) => x.so).join(' ')
}

/** Mọi cụm 1..toiDaTu trong tiêu đề, không bắc qua đoạn. Từ nằm trong `ngat` cũng cắt đoạn và không vào cụm nào. */
export function cacCum(tieuDe: string, toiDaTu = 3, ngat?: ReadonlySet<string>): Map<string, string> {
  const out = new Map<string, string>()
  for (const doan of tachDoan(tieuDe)) {
    for (let i = 0; i < doan.length; i += 1) {
      let khoa = ''
      let hien = ''
      for (let j = i; j < doan.length && j < i + toiDaTu; j += 1) {
        if (ngat?.has(doan[j].so)) break
        khoa = j === i ? doan[j].so : `${khoa} ${doan[j].so}`
        hien = j === i ? doan[j].goc : `${hien} ${doan[j].goc}`
        if (!out.has(khoa)) out.set(khoa, hien)
      }
    }
  }
  return out
}

/** Kiểm tra cụm (đã qua chuanHoaCum) có nằm liền nhau trong một đoạn hay không. */
export function khopCum(doan: ReturnType<typeof tachDoan>, cum: string): boolean {
  if (cum === '') return false
  const can = cum.split(' ')
  return doan.some((motDoan) => {
    for (let i = 0; i + can.length <= motDoan.length; i += 1) {
      if (motDoan.slice(i, i + can.length).every((x, j) => x.so === can[j])) return true
    }
    return false
  })
}
