import type { Metadata } from 'next'
import { Suspense, type ReactNode } from 'react'
import { DanhSachMuc, Menu } from '../components/Menu'
import './kho.css'

export const metadata: Metadata = {
  title: 'Kho thị trường POD',
  description: 'Kho dữ liệu thị trường của tiệm: tiệm theo dõi, lượt tìm, thứ hạng và sổ quyết định.',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi">
      <body>
        <div className="khung">
          <Suspense fallback={<DanhSachMuc duongDan={null} moc={null} />}>
            <Menu />
          </Suspense>
          <main className="noi-dung">{children}</main>
        </div>
      </body>
    </html>
  )
}
