import Link from 'next/link'
import type { ReactNode } from 'react'
import { ngayHienThi } from '../lib/kho/dinhDang'

/** Đầu mỗi trang: tên trang, một dòng nói trang trả lời câu hỏi gì, và ô chọn ngày mốc. */
export function DauTrang({
  tieuDe,
  cauHoi,
  duongDan,
  moc,
  mocThamSo,
  giu,
  khongMoc,
}: {
  tieuDe: string
  cauHoi: string
  duongDan: string
  moc: string
  /** Ngày mốc người dùng đã chọn trên đường dẫn; null khi đang xem theo hôm nay. */
  mocThamSo: string | null
  /** Các tham số khác của trang cần giữ khi đổi ngày mốc. */
  giu?: Record<string, string | undefined>
  khongMoc?: boolean
}) {
  const giuLai = Object.entries(giu ?? {}).filter((x): x is [string, string] => typeof x[1] === 'string' && x[1] !== '')
  const veHomNay = giuLai.length ? `${duongDan}?${new URLSearchParams(giuLai).toString()}` : duongDan
  return (
    <>
      <div className="dau-trang">
        <div>
          <h1>{tieuDe}</h1>
          <p className="cau-hoi">{cauHoi}</p>
        </div>
        {khongMoc ? null : (
          <form method="get" action={duongDan} className="chon-moc">
            {giuLai.map(([ten, giaTri]) => (
              <input key={ten} type="hidden" name={ten} value={giaTri} />
            ))}
            <label htmlFor="o-moc">Xem theo ngày</label>
            <input id="o-moc" type="date" name="moc" defaultValue={moc} />
            <button type="submit" className="phu nho">
              Xem
            </button>
          </form>
        )}
      </div>
      {mocThamSo && !khongMoc ? (
        <p className="bao-moc">
          Đang xem số liệu tính tới ngày <strong>{ngayHienThi(mocThamSo)}</strong>, không phải hôm nay.{' '}
          <Link href={veHomNay}>Về hôm nay</Link>
        </p>
      ) : null}
    </>
  )
}

/** Kho chưa đọc được: thường là chưa chạy lệnh tạo kho ở buổi cài. */
export function KhoHong() {
  return (
    <div className="rong">
      <p>
        <strong>Chưa đọc được kho dữ liệu.</strong>
      </p>
      <p>
        Mở cửa sổ lệnh trong thư mục của app, chạy <code>npm run db</code>, rồi tải lại trang này. Việc này chỉ cần làm
        một lần sau khi cài hoặc sau khi cập nhật app.
      </p>
    </div>
  )
}

/** Trang chưa có dữ liệu: nói bước tiếp theo và đưa nút tới đúng form. */
export function TrangRong({ children, nut }: { children: ReactNode; nut?: Array<{ nhan: string; duongDan: string }> }) {
  return (
    <div className="rong">
      {children}
      {nut && nut.length > 0 ? (
        <div className="hang-nut">
          {nut.map((n, i) => (
            <Link key={n.duongDan} href={n.duongDan} className={i === 0 ? 'nut' : 'nut phu'}>
              {n.nhan}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** Ô bảng có thể dài: cắt bằng dấu ba chấm, rê chuột thấy đủ. */
export function ODai({ children, className }: { children: string | null | undefined; className?: string }) {
  const chu = children ?? ''
  return (
    <td className={className} title={chu || undefined}>
      {chu || '—'}
    </td>
  )
}

export function Nhan({ kieu, children }: { kieu?: 'tot' | 'canh-bao' | 'xau' | 'xanh'; children: ReactNode }) {
  return <span className={kieu ? `nhan-the ${kieu}` : 'nhan-the'}>{children}</span>
}
