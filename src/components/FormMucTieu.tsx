'use client'

import { useState } from 'react'
import type { KetQuaForm } from '../lib/kho/form'
import { FormKho } from './FormKho'

interface TiemChon {
  ma: string
  ten: string
  maNgoai: string | null
}

interface NguonChon {
  ma: string
  ten: string
  /** Chỉ là có hay chưa: form không bao giờ nhận khoá. */
  coKhoa: boolean
  loai: Array<{ loai: string; nhan: string }>
}

/** Form thêm mục tiêu thu: chọn nguồn trước, rồi chọn loại hợp với nguồn đó, rồi chọn tiệm hoặc gõ cụm từ. */
export function FormMucTieu({
  hanhDong,
  nguon,
  tiemEtsy,
  tiemShopify,
  maMacDinh,
  nguonMacDinh,
  loaiMacDinh,
  tenMacDinh,
}: {
  hanhDong: (duLieu: FormData) => Promise<KetQuaForm>
  nguon: NguonChon[]
  tiemEtsy: TiemChon[]
  tiemShopify: TiemChon[]
  maMacDinh: string
  nguonMacDinh: string
  loaiMacDinh: string
  tenMacDinh: string
}) {
  const [maNguon, datNguon] = useState<string>(nguonMacDinh)
  const [loaiChon, datLoai] = useState<string>(loaiMacDinh)
  const dangChon = nguon.find((n) => n.ma === maNguon) ?? nguon[0]
  // Đổi nguồn mà loại đang chọn không hợp nguồn mới thì về loại đầu tiên của nguồn đó.
  const loai = dangChon.loai.some((x) => x.loai === loaiChon) ? loaiChon : dangChon.loai[0].loai
  const laShopify = dangChon.ma === 'apify' || dangChon.ma === 'brightdata'
  const cacTiem = laShopify ? tiemShopify : tiemEtsy
  const tenSan = laShopify ? 'Shopify' : 'Etsy'
  const dungMacDinh = maNguon === nguonMacDinh && loai === loaiMacDinh
  return (
    <FormKho hanhDong={hanhDong} nut="Thêm mục tiêu">
      <input type="hidden" name="cheDo" value="them" />
      <div className="hang-o">
        <label className="o">
          Mã mục tiêu
          <input type="text" name="ma" className="ngan" defaultValue={maMacDinh} required maxLength={40} />
        </label>
        <label className="o">
          Thu bằng nguồn nào
          <select name="nguon" value={dangChon.ma} onChange={(e) => datNguon(e.target.value)}>
            {nguon.map((n) => (
              <option key={n.ma} value={n.ma}>
                {n.ten}
                {n.coKhoa ? '' : ' (chưa có khoá)'}
              </option>
            ))}
          </select>
        </label>
        <label className="o">
          Cần thu gì
          <select name="loai" value={loai} onChange={(e) => datLoai(e.target.value)}>
            {dangChon.loai.map((x) => (
              <option key={x.loai} value={x.loai}>
                {x.nhan}
              </option>
            ))}
          </select>
        </label>
        {loai === 'tiem' ? (
          <label className="o">
            Tiệm {tenSan}
            <select key={dangChon.ma} name="maTiem" defaultValue={dungMacDinh && tenMacDinh !== '' ? tenMacDinh : (cacTiem[0]?.ma ?? '')}>
              {cacTiem.length === 0 ? <option value="">(chưa có tiệm {tenSan} nào)</option> : null}
              {cacTiem.map((t) => (
                <option key={t.ma} value={t.ma}>
                  {t.ma} · {t.ten}
                  {t.maNgoai ? '' : laShopify ? ' (chưa có tên miền)' : ' (chưa có tên shop)'}
                </option>
              ))}
            </select>
          </label>
        ) : loai === 'tim-kiem' ? (
          <label className="o">
            {dangChon.ma === 'dataforseo' ? 'Cụm tìm trên Google Shopping' : 'Cụm từ'}
            <input type="text" name="cumTu" className="dai" defaultValue={loaiMacDinh === 'tim-kiem' ? tenMacDinh : ''} maxLength={120} placeholder="canvas wall art" />
          </label>
        ) : null}
        {loai === 'luot-tim' ? null : (
          <label className="o">
            Ưu tiên
            <select name="nong" defaultValue="khong">
              <option value="khong">xoay vòng, lâu chưa thu thì đi trước</option>
              <option value="co">thu mỗi ngày</option>
            </select>
          </label>
        )}
      </div>
      {loai === 'tiem' && cacTiem.length === 0 ? (
        <p className="nho mo" style={{ marginBottom: 0 }}>
          {laShopify
            ? 'Nguồn này chỉ lấy được tiệm dựng bằng Shopify. Vào trang Tiệm theo dõi, thêm tiệm với nơi bán là Shopify và điền tên miền của shop.'
            : 'Bộ thu Etsy chỉ lấy được tiệm bán trên Etsy. Vào trang Tiệm theo dõi, thêm tiệm với nơi bán là Etsy và điền đúng tên shop.'}
        </p>
      ) : null}
      {loai === 'luot-tim' ? (
        <p className="nho mo" style={{ marginBottom: 0 }}>
          Mỗi tháng lịch kho gọi một lượt, gửi mọi cụm tìm Google Shopping đang chạy và ghi lượt tìm từng tháng vào trang Lượt tìm. Một kho chỉ cần một mục tiêu loại này.
        </p>
      ) : null}
      {dangChon.ma === 'dataforseo' && loai === 'tim-kiem' ? (
        <p className="nho mo" style={{ marginBottom: 0 }}>
          Mỗi cụm mỗi ngày là một việc tính tiền trên DataForSEO. Thứ hạng lấy từ Google Shopping hiện riêng ở trang Thứ hạng, không trộn với thứ hạng Etsy của cùng cụm.
        </p>
      ) : null}
      {laShopify && loai === 'tiem' ? (
        <p className="nho mo" style={{ marginBottom: 0 }}>
          {dangChon.ma === 'brightdata'
            ? 'Mỗi lần thu một tiệm tốn vài lượt tải trang trên Bright Data. Tiệm đang thu bằng Apify thì dừng mục Apify trước.'
            : 'Mỗi lần thu một tiệm là một lần chạy actor tính tiền trên Apify, có trần tiền cho từng lần chạy.'}
        </p>
      ) : null}
    </FormKho>
  )
}
