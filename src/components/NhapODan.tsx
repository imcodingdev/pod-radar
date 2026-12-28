'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { giaHienThi, soHienThi } from '../lib/kho/dinhDang'
import type { KetQuaForm } from '../lib/kho/form'
import { docODan, type KetQuaDocDan } from '../lib/kho/nhapTay'
import { BaoKetQua } from './FormKho'

const MAU = 'SP-001\tTranh canvas hoa mẫu đơn 40x60\t18,50\t12\tcó\t34\thttps://vi-du.com/sp-001'

/** Ô dán nhiều dòng chép từ bảng tính: Xem trước cho thấy từng dòng được nhận hay bị loại, rồi mới Lưu. */
export function NhapODan({
  maTiem,
  hanhDong,
}: {
  maTiem: string
  hanhDong: (duLieu: FormData) => Promise<KetQuaForm>
}) {
  const [vanBan, datVanBan] = useState('')
  const [xemTruoc, datXemTruoc] = useState<KetQuaDocDan | null>(null)
  const [ketQua, datKetQua] = useState<KetQuaForm | null>(null)
  const [dangGui, chay] = useTransition()
  const router = useRouter()

  function xem() {
    datKetQua(null)
    if (vanBan.trim() === '') {
      datXemTruoc(null)
      datKetQua({ loi: 'Ô dán đang trống. Chép các dòng từ bảng tính rồi dán vào ô phía trên.' })
      return
    }
    datXemTruoc(docODan(vanBan, maTiem))
  }

  function luu() {
    const duLieu = new FormData()
    duLieu.set('maTiem', maTiem)
    duLieu.set('vanBan', vanBan)
    chay(async () => {
      try {
        const kq = await hanhDong(duLieu)
        datKetQua(kq)
        if (kq.xong) {
          datVanBan('')
          datXemTruoc(null)
          router.refresh()
        }
      } catch {
        datKetQua({ loi: 'Không gửi được tới app. Kiểm tra cửa sổ đang chạy app còn mở không rồi bấm lại.' })
      }
    })
  }

  const soGhi = xemTruoc ? xemTruoc.soNhan + xemTruoc.soLoaiKhiNap : 0
  return (
    <div>
      <p className="nho mo">
        Thứ tự cột: mã sản phẩm, tên, giá (đô la), số đánh giá, bán chạy (có / không), lượt thích, đường dẫn. Ba cột
        cuối có thể bỏ; số đánh giá có thể để trống. Chép thẳng từ Excel hoặc Google Sheets là được. Nếu tự gõ và ngăn
        cột bằng dấu phẩy thì ô nào có dấu phẩy phải đặt trong ngoặc kép, ví dụ <code>&quot;18,50&quot;</code>.
      </p>
      <textarea
        rows={8}
        value={vanBan}
        placeholder={MAU}
        aria-label="Dán các dòng sản phẩm vào đây"
        onChange={(e) => {
          datVanBan(e.target.value)
          datXemTruoc(null)
        }}
      />
      <div className="hang-nut">
        <button type="button" className="phu" onClick={xem} disabled={dangGui}>
          Xem trước
        </button>
        <button type="button" onClick={luu} disabled={dangGui || !xemTruoc || soGhi === 0}>
          {dangGui ? 'Đang lưu…' : xemTruoc ? `Lưu ${soGhi} dòng` : 'Lưu'}
        </button>
        {xemTruoc ? null : <span className="nho mo">Bấm Xem trước để mở nút Lưu.</span>}
      </div>
      {xemTruoc ? (
        <div style={{ marginTop: 12 }}>
          <p>
            <strong>{xemTruoc.soNhan}</strong> dòng sẽ vào ảnh chụp hôm nay · <strong>{xemTruoc.soLoaiKhiNap}</strong>{' '}
            dòng sẽ bị kho loại và ghi ở trang Kiểm dữ liệu · <strong>{xemTruoc.soBo}</strong> dòng không được ghi.
            {xemTruoc.boDongTieuDe ? ' Dòng đầu là tên cột nên được bỏ qua.' : ''}
          </p>
          <table className="bang">
            <thead>
              <tr>
                <th style={{ width: 56 }}>Dòng</th>
                <th className="w-ma">Mã</th>
                <th>Tên</th>
                <th className="w-gia so">Giá</th>
                <th className="w-so so">Đánh giá</th>
                <th className="w-so so">Thích</th>
                <th>Kết quả</th>
              </tr>
            </thead>
            <tbody>
              {xemTruoc.dong.map((d) => (
                <tr key={d.soDong} className={d.trangThai === 'nhan' ? undefined : 'loai'}>
                  <td>{d.soDong}</td>
                  <td title={d.maSanPham}>{d.maSanPham || '—'}</td>
                  <td title={d.ten}>{d.ten || '—'}</td>
                  <td className="so" title={d.giaChu}>
                    {d.gia === null ? d.giaChu || '—' : giaHienThi(d.gia)}
                  </td>
                  <td className="so">{soHienThi(d.soDanhGia)}</td>
                  <td className="so">{soHienThi(d.luotThich)}</td>
                  <td className="xuong-dong">
                    {d.trangThai === 'nhan' ? 'Nhận' : d.trangThai === 'loai_khi_nap' ? `Kho sẽ loại: ${d.lyDo}` : `Không ghi: ${d.lyDo}`}
                    {d.luuY.length > 0 ? ` (${d.luuY.join('; ')})` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      <BaoKetQua ketQua={ketQua} />
    </div>
  )
}
