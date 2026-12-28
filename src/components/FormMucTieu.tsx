'use client'

import { useState } from 'react'
import type { KetQuaForm } from '../lib/kho/form'
import { FormKho } from './FormKho'

/** Form thêm mục tiêu thu: chọn tiệm Etsy hoặc gõ cụm từ, tuỳ loại. */
export function FormMucTieu({
  hanhDong,
  tiemEtsy,
  maMacDinh,
  loaiMacDinh,
  tenMacDinh,
}: {
  hanhDong: (duLieu: FormData) => Promise<KetQuaForm>
  tiemEtsy: Array<{ ma: string; ten: string; maNgoai: string | null }>
  maMacDinh: string
  loaiMacDinh: 'tiem' | 'tim-kiem'
  tenMacDinh: string
}) {
  const [loai, datLoai] = useState<string>(loaiMacDinh)
  return (
    <FormKho hanhDong={hanhDong} nut="Thêm mục tiêu">
      <input type="hidden" name="cheDo" value="them" />
      <div className="hang-o">
        <label className="o">
          Mã mục tiêu
          <input type="text" name="ma" className="ngan" defaultValue={maMacDinh} required maxLength={40} />
        </label>
        <label className="o">
          Cần thu gì
          <select name="loai" value={loai} onChange={(e) => datLoai(e.target.value)}>
            <option value="tim-kiem">Trang kết quả tìm của một cụm từ</option>
            <option value="tiem">Sản phẩm của một tiệm Etsy</option>
          </select>
        </label>
        {loai === 'tiem' ? (
          <label className="o">
            Tiệm Etsy
            <select name="maTiem" defaultValue={loaiMacDinh === 'tiem' ? tenMacDinh : (tiemEtsy[0]?.ma ?? '')}>
              {tiemEtsy.length === 0 ? <option value="">(chưa có tiệm Etsy nào)</option> : null}
              {tiemEtsy.map((t) => (
                <option key={t.ma} value={t.ma}>
                  {t.ma} · {t.ten}
                  {t.maNgoai ? '' : ' (chưa có tên shop)'}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label className="o">
            Cụm từ
            <input type="text" name="cumTu" className="dai" defaultValue={loaiMacDinh === 'tim-kiem' ? tenMacDinh : ''} maxLength={120} placeholder="canvas wall art" />
          </label>
        )}
        <label className="o">
          Ưu tiên
          <select name="nong" defaultValue="khong">
            <option value="khong">xoay vòng, lâu chưa thu thì đi trước</option>
            <option value="co">thu mỗi ngày</option>
          </select>
        </label>
      </div>
      {loai === 'tiem' && tiemEtsy.length === 0 ? (
        <p className="nho mo" style={{ marginBottom: 0 }}>
          Bộ thu chỉ lấy được tiệm bán trên Etsy. Vào trang Tiệm theo dõi, thêm tiệm với nơi bán là Etsy và điền đúng tên shop.
        </p>
      ) : null}
    </FormKho>
  )
}
