'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition, type FormEvent, type ReactNode } from 'react'
import type { KetQuaForm } from '../lib/kho/form'

/** Hiện kết quả của một lần bấm: lỗi màu đỏ hoặc lời báo xong, ngay cạnh form. */
export function BaoKetQua({ ketQua }: { ketQua: KetQuaForm | null }) {
  if (!ketQua || (!ketQua.loi && !ketQua.xong)) return null
  return (
    <div className={ketQua.loi ? 'bao-loi' : 'bao-xong'} role={ketQua.loi ? 'alert' : 'status'}>
      {ketQua.loi ?? ketQua.xong}
      {ketQua.chiTiet && ketQua.chiTiet.length > 0 ? (
        <ul>
          {ketQua.chiTiet.map((dong, i) => (
            <li key={i}>{dong}</li>
          ))}
        </ul>
      ) : null}
      {ketQua.xemTiep ? (
        <>
          {' '}
          <Link href={ketQua.xemTiep.duongDan}>{ketQua.xemTiep.nhan}</Link>
        </>
      ) : null}
    </div>
  )
}

interface Props {
  /** Hàm ghi dữ liệu chạy ở máy chủ. Nó tự kiểm đầu vào và trả câu báo lỗi hoặc lời báo xong. */
  hanhDong: (duLieu: FormData) => Promise<KetQuaForm>
  nut: string
  dangChay?: string
  kieuNut?: 'chinh' | 'phu' | 'nguy'
  nutNho?: boolean
  /** Giữ nguyên các ô sau khi lưu xong (form sửa). Mặc định là xoá trắng để nhập dòng tiếp theo. */
  giuO?: boolean
  /** Câu hỏi lại trước khi làm một việc khó hoàn lại. */
  xacNhan?: string
  /** Kiểm nhanh trên trình duyệt trước khi gửi (máy chủ vẫn kiểm lại). Trả câu báo lỗi hoặc null. */
  kiemTruoc?: (duLieu: FormData) => string | null
  /** Làm xong thì không hiện lời báo (nút nhỏ trong bảng: trang tự đổi là đủ thấy). Lỗi vẫn hiện. */
  imXong?: boolean
  /** Đặt nút cùng hàng với các ô. */
  cungHang?: boolean
  children?: ReactNode
}

/** Form chung của app: gửi dữ liệu cho máy chủ, hiện lỗi cạnh form, không xoá ô khi lỗi. */
export function FormKho({ hanhDong, nut, dangChay, kieuNut = 'chinh', nutNho, giuO, xacNhan, kiemTruoc, imXong, cungHang, children }: Props) {
  const [ketQua, datKetQua] = useState<KetQuaForm | null>(null)
  const [dangGui, chay] = useTransition()
  const [dangHoi, datDangHoi] = useState(false)
  const router = useRouter()

  function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    if (xacNhan && !dangHoi) {
      datDangHoi(true) // bấm lần một chỉ hỏi lại; bấm "Đồng ý" mới gửi
      return
    }
    datDangHoi(false)
    const duLieu = new FormData(form)
    const loiTruoc = kiemTruoc?.(duLieu) ?? null
    if (loiTruoc) {
      datKetQua({ loi: loiTruoc })
      return
    }
    chay(async () => {
      try {
        const kq = await hanhDong(duLieu)
        datKetQua(kq.xong && imXong ? null : kq)
        if (kq.xong) {
          if (!giuO) form.reset()
          router.refresh()
        }
      } catch {
        datKetQua({ loi: 'Không gửi được tới app. Kiểm tra cửa sổ đang chạy app còn mở không rồi bấm lại.' })
      }
    })
  }

  const lop = [kieuNut === 'phu' ? 'phu' : kieuNut === 'nguy' ? 'nguy' : '', nutNho ? 'nho' : ''].join(' ').trim()
  const nutBam = dangHoi ? (
    <span className="hoi-lai" role="alert">
      {xacNhan}{' '}
      <button type="submit" className={lop || undefined}>
        Đồng ý
      </button>{' '}
      <button type="button" className="phu" onClick={() => datDangHoi(false)}>
        Thôi
      </button>
    </span>
  ) : (
    <button type="submit" className={lop || undefined} disabled={dangGui}>
      {dangGui ? (dangChay ?? 'Đang làm…') : nut}
    </button>
  )
  return (
    <form className="form-kho" onSubmit={gui}>
      {cungHang ? (
        <div className="hang-o">
          {children}
          {nutBam}
        </div>
      ) : (
        <>
          {children}
          <div className="hang-nut">{nutBam}</div>
        </>
      )}
      <BaoKetQua ketQua={ketQua} />
    </form>
  )
}
