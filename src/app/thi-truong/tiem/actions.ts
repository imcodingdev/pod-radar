'use server'

import { revalidatePath } from 'next/cache'
import { chuanHoaTenMien } from '../../../lib/kho/apify'
import { laMa } from '../../../lib/kho/dinhDang'
import { oChu, type KetQuaForm } from '../../../lib/kho/form'
import { docMotDong, docODan } from '../../../lib/kho/nhapTay'
import type { San } from '../../../lib/kho/types'
import { gocTho, khoStore, loiKhongLuongTruoc, nguonFileTho } from '../../../lib/mayChu'
import { luuDongNhapTay } from '../../../lib/nhapTayMayChu'

const SAN: San[] = ['etsy', 'amazon', 'shopify', 'khac']

/** Thêm tiệm mới hoặc sửa tiệm đã có. */
export async function luuTiem(duLieu: FormData): Promise<KetQuaForm> {
  const cheDo = oChu(duLieu, 'cheDo')
  const ma = oChu(duLieu, 'ma')
  const ten = oChu(duLieu, 'ten')
  const san = oChu(duLieu, 'san') as San
  let maNgoai = oChu(duLieu, 'maNgoai')
  const ghiChu = oChu(duLieu, 'ghiChu')
  const motPhan = duLieu.get('motPhan') === 'co'
  if (!laMa(ma)) return { loi: 'Mã tiệm chỉ gồm chữ không dấu, số và gạch nối, tối đa 40 ký tự. Ví dụ: T01 hoặc canvas-nha-may.' }
  if (ten === '') return { loi: 'Thiếu tên tiệm.' }
  if (ten.length > 120) return { loi: 'Tên tiệm dài quá 120 ký tự.' }
  if (!SAN.includes(san)) return { loi: 'Chọn nơi tiệm bán: Etsy, Amazon, Shopify, hoặc web riêng / khác.' }
  if (maNgoai.length > 300) return { loi: 'Tên shop hoặc địa chỉ web dài quá 300 ký tự.' }
  if (ghiChu.length > 500) return { loi: 'Ghi chú dài quá 500 ký tự.' }
  if (san === 'shopify') {
    // Với tiệm Shopify, ô này là tên miền shop: lưu về một dạng duy nhất https://<host> để bộ thu Apify dùng thẳng.
    const tenMien = chuanHoaTenMien(maNgoai)
    if (tenMien === null) {
      return { loi: 'Với tiệm Shopify, ô địa chỉ web phải là tên miền của shop, ví dụ ten-shop.com hoặc https://ten-shop.com. Không gõ tên shop có dấu cách, không kèm cổng hay tài khoản.' }
    }
    maNgoai = tenMien
  }
  try {
    const store = khoStore()
    const daCo = await store.timTiem(ma)
    if (cheDo !== 'sua' && daCo) return { loi: `Mã ${ma} đã dùng cho tiệm "${daCo.ten}". Chọn mã khác, hoặc bấm Sửa ở dòng của tiệm đó.` }
    if (cheDo === 'sua' && !daCo) return { loi: `Không tìm thấy tiệm mang mã ${ma}.` }
    await store.luuTiem({ ma, ten, san, maNgoai: maNgoai === '' ? null : maNgoai, ghiChu: ghiChu === '' ? null : ghiChu, motPhan })
    revalidatePath('/', 'layout')
    return { xong: cheDo === 'sua' ? `Đã lưu thay đổi của tiệm ${ten}.` : `Đã thêm tiệm ${ten}.`, xemTiep: { nhan: 'Nhập sản phẩm của tiệm này', duongDan: `/thi-truong/tiem/${ma}` } }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu tiệm', loi) }
  }
}

/** Form từng dòng: một sản phẩm của một tiệm, chụp hôm nay. */
export async function nhapMotDong(duLieu: FormData): Promise<KetQuaForm> {
  const maTiem = oChu(duLieu, 'maTiem')
  if (!laMa(maTiem)) return { loi: 'Mã tiệm không hợp lệ.' }
  const dong = docMotDong(
    {
      maSanPham: oChu(duLieu, 'maSanPham'),
      ten: oChu(duLieu, 'ten'),
      gia: oChu(duLieu, 'gia'),
      soDanhGia: oChu(duLieu, 'soDanhGia'),
      banChay: oChu(duLieu, 'banChay'),
      luotThich: oChu(duLieu, 'luotThich'),
      url: oChu(duLieu, 'url'),
    },
    maTiem,
  )
  if (dong.trangThai === 'bo') return { loi: `${dong.lyDo}.` }
  if (dong.trangThai === 'loai_khi_nap') {
    return { loi: `${dong.lyDo}. Gõ giá bằng đô la, ví dụ 18.5 hoặc 18,50.` }
  }
  if (dong.luuY.length > 0) return { loi: `Sửa lại rồi lưu: ${dong.luuY.join('; ')}.` }
  try {
    const kq = await luuDongNhapTay(khoStore(), nguonFileTho(), gocTho(), maTiem, [dong])
    revalidatePath('/', 'layout')
    return kq
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu sản phẩm', loi) }
  }
}

/** Ô dán nhiều dòng: máy chủ đọc lại toàn bộ ô dán (không tin bản xem trước của trình duyệt) rồi mới lưu. */
export async function nhapNhieuDong(duLieu: FormData): Promise<KetQuaForm> {
  const maTiem = oChu(duLieu, 'maTiem')
  if (!laMa(maTiem)) return { loi: 'Mã tiệm không hợp lệ.' }
  const vanBan = duLieu.get('vanBan')
  if (typeof vanBan !== 'string' || vanBan.trim() === '') return { loi: 'Ô dán đang trống.' }
  if (vanBan.length > 1_000_000) return { loi: 'Ô dán dài quá. Chia thành nhiều lần dán, mỗi lần vài trăm dòng.' }
  const doc = docODan(vanBan, maTiem)
  if (doc.soNhan + doc.soLoaiKhiNap === 0) {
    return { loi: 'Không dòng nào dùng được. Mỗi dòng cần ít nhất mã sản phẩm, tên và giá.' }
  }
  try {
    const kq = await luuDongNhapTay(khoStore(), nguonFileTho(), gocTho(), maTiem, doc.dong)
    revalidatePath('/', 'layout')
    if (kq.xong && doc.soBo > 0) {
      kq.chiTiet = [...(kq.chiTiet ?? []), `${doc.soBo} dòng trong ô dán không được ghi (thiếu cột, thiếu mã, thiếu tên hoặc trùng mã).`]
    }
    return kq
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu các dòng đã dán', loi) }
  }
}
