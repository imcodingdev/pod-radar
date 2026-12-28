'use client'

import { useState } from 'react'
import type { KetQuaForm } from '../lib/kho/form'
import { GIOI_HAN_FILE } from '../lib/kho/taiFile'
import { FormKho } from './FormKho'

/** Form tải file CSV: ô chọn tiệm và ô chọn nơi cho ra lượt tìm chỉ hiện khi loại dữ liệu cần tới. */
export function FormTaiFile({
  hanhDong,
  tiem,
  homNay,
}: {
  hanhDong: (duLieu: FormData) => Promise<KetQuaForm>
  tiem: Array<{ ma: string; ten: string }>
  homNay: string
}) {
  const [nguon, datNguon] = useState('tiem')
  const kiemCo = (duLieu: FormData) => {
    const file = duLieu.get('file')
    return file instanceof File && file.size > GIOI_HAN_FILE ? 'File lớn hơn 5 MB. Chia file thành các phần nhỏ hơn rồi tải lại.' : null
  }
  return (
    <FormKho hanhDong={hanhDong} nut="Tải lên và nạp" dangChay="Đang tải lên…" giuO kiemTruoc={kiemCo}>
      <div className="hang-o">
        <label className="o">
          File này chứa gì
          <select name="nguon" value={nguon} onChange={(e) => datNguon(e.target.value)}>
            <option value="tiem">Sản phẩm của một tiệm</option>
            <option value="tim-kiem">Trang kết quả tìm của một cụm từ</option>
            <option value="tu-khoa">Lượt tìm theo tháng</option>
          </select>
        </label>
        {nguon === 'tiem' ? (
          <label className="o">
            Của tiệm nào
            <select name="maTiem" defaultValue={tiem[0]?.ma ?? ''}>
              {tiem.length === 0 ? <option value="">(chưa có tiệm nào)</option> : null}
              {tiem.map((t) => (
                <option key={t.ma} value={t.ma}>
                  {t.ma} · {t.ten}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {nguon === 'tu-khoa' ? (
          <label className="o">
            Con số lấy từ đâu
            <select name="nguonLuotTim" defaultValue="tu-khoa-quang-cao">
              <option value="tu-khoa-quang-cao">Công cụ từ khoá quảng cáo</option>
              <option value="tu-khoa-san">Báo cáo từ khoá của sàn</option>
            </select>
          </label>
        ) : null}
        <label className="o">
          Ngày thu số liệu
          <input type="date" name="ngayThu" defaultValue={homNay} required />
        </label>
        <label className="o">
          File .csv (tối đa 5 MB)
          <input type="file" name="file" accept=".csv,text/csv" required />
        </label>
      </div>
      <p className="nho mo" style={{ marginBottom: 0 }}>
        {nguon === 'tiem'
          ? 'Dòng đầu của file: maTiem, maSanPham, ten, gia, soDanhGia, banChay (thêm được luotThich, url, tienTe). Giá ghi bằng cent: 1850 là $18.50.'
          : nguon === 'tim-kiem'
            ? 'Dòng đầu của file: tuKhoa, viTri, maSanPham, maTiem, ten, gia, soDanhGia, quangCao. Tên file là cụm từ, ví dụ beeswax-candle.csv.'
            : 'Dòng đầu của file: tuKhoa, thang, luotTim. Tháng ghi dạng 2026-10.'}
      </p>
    </FormKho>
  )
}
