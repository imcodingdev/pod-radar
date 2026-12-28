export type CsvRow = Record<string, string>

/** Đọc CSV tối giản nhưng đầy đủ ngoặc kép, dấu phẩy trong ô, CRLF và BOM. */
export function docCsv(noiDung: string): string[][] {
  const text = noiDung.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i += 1 } else quoted = false
      } else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = '' }
    else cell += ch
  }
  if (cell.length > 0 || row.length > 0) { row.push(cell.replace(/\r$/, '')); rows.push(row) }
  return rows.filter((r) => !(r.length === 1 && r[0] === ''))
}

export function docCsvThanhBanGhi(noiDung: string): CsvRow[] {
  const rows = docCsv(noiDung)
  if (rows.length === 0) return []
  const headers = rows[0].map((x) => x.trim())
  return rows.slice(1).map((row) => Object.fromEntries(headers.map((h, i) => [h, row[i] ?? ''])))
}

export function ghiCsv(headers: string[], rows: Array<Record<string, string | number | boolean | null | undefined>>): string {
  const esc = (value: unknown): string => {
    if (value === null || value === undefined) return ''
    const s = String(value)
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n'
}

export function slugHoa(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}
