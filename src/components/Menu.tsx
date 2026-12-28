'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { CAC_MUC_MENU } from '../lib/kho/menu'

/** Menu trái. Đang xem theo một ngày mốc thì mọi đường dẫn trong menu giữ ngày mốc đó. */
export function Menu() {
  const duongDan = usePathname()
  const moc = useSearchParams().get('moc')
  return <DanhSachMuc duongDan={duongDan} moc={moc} />
}

export function DanhSachMuc({ duongDan, moc }: { duongDan: string | null; moc: string | null }) {
  const duoi = moc ? `?moc=${encodeURIComponent(moc)}` : ''
  return (
    <nav className="menu" aria-label="Các trang của kho">
      <Link href={`/${duoi}`} className="ten-app">
        Kho thị trường POD
      </Link>
      {CAC_MUC_MENU.map((nhom) => (
        <div key={nhom.nhom}>
          <div className="nhom">{nhom.nhom}</div>
          {nhom.muc.map((m) => {
            const dangXem = m.duongDan === '/' ? duongDan === '/' : (duongDan ?? '').startsWith(m.duongDan)
            return (
              <Link key={m.duongDan} href={`${m.duongDan}${duoi}`} className={dangXem ? 'muc dang-xem' : 'muc'}>
                {m.nhan}
              </Link>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
