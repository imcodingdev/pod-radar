'use server'

import { revalidatePath } from 'next/cache'
import { docSoDem } from '../../../lib/kho/dinhDang'
import { oChu, type KetQuaForm } from '../../../lib/kho/form'
import { capNhatKetQua } from '../../../lib/kho/quyetDinh'
import { kiemTraFormQuyetDinh } from '../../../lib/kho/viewQuyetDinh'
import { khoStore, loiKhongLuongTruoc } from '../../../lib/mayChu'

const TOI_DA_BANG_CHUNG = 20

/**
 * Ghi một quyết định vào sổ. Các dòng bằng chứng được CHÉP nguyên câu chữ đang hiện trên form:
 * về sau số trong kho đổi thì bằng chứng của quyết định vẫn là thứ người dùng đã thấy hôm đó.
 */
export async function taoQuyetDinh(duLieu: FormData): Promise<KetQuaForm> {
  const so = Math.min(Number(oChu(duLieu, 'bc_so')) || 0, TOI_DA_BANG_CHUNG)
  const bangChung = []
  for (let i = 0; i < so; i += 1) {
    const tuKho = duLieu.get(`bc_tuKho_${i}`) === '1'
    if (tuKho && duLieu.get(`bc_chon_${i}`) !== 'co') continue // dòng gợi ý bị bỏ đánh dấu
    bangChung.push({
      loai: oChu(duLieu, `bc_loai_${i}`),
      moTa: oChu(duLieu, `bc_moTa_${i}`),
      loaiSo: oChu(duLieu, `bc_loaiSo_${i}`),
      nguon: oChu(duLieu, `bc_nguon_${i}`),
      ngayThu: oChu(duLieu, `bc_ngayThu_${i}`),
    })
  }
  try {
    const store = khoStore()
    const daCo = (await store.danhSachQuyetDinh()).map((q) => q.ma)
    const kiem = kiemTraFormQuyetDinh(
      {
        ma: oChu(duLieu, 'ma'),
        ngay: oChu(duLieu, 'ngay'),
        tuKhoa: oChu(duLieu, 'tuKhoa'),
        hanhDong: oChu(duLieu, 'hanhDong'),
        ghiChu: oChu(duLieu, 'ghiChu'),
        nguongDat: oChu(duLieu, 'nguongDat'),
        ngayXemLai: oChu(duLieu, 'ngayXemLai'),
        bangChung,
      },
      daCo,
    )
    if (!kiem.ok) return { loi: kiem.loi }
    await store.themQuyetDinh(kiem.quyetDinh)
    revalidatePath('/', 'layout')
    const q = kiem.quyetDinh
    return {
      xong:
        q.hanhDong === 'lam_thu'
          ? `Đã ghi ${q.ma}: làm thử, đạt là từ ${q.nguongDat} đơn trong 30 ngày, xem lại ngày ${q.ngayXemLai?.split('-').reverse().join('/')}. Đã chép ${q.bangChung.length} dòng bằng chứng.`
          : `Đã ghi ${q.ma} kèm ${q.bangChung.length} dòng bằng chứng.`,
    }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Ghi quyết định', loi) }
  }
}

/** Điền số đơn ở ngày xem lại. Kết quả đạt / không đạt do máy tính từ ngưỡng đã viết trước; ngưỡng không sửa được. */
export async function ghiKetQua(duLieu: FormData): Promise<KetQuaForm> {
  const ma = oChu(duLieu, 'ma')
  const soDon = docSoDem(oChu(duLieu, 'soDon30Ngay'))
  if (soDon === null) return { loi: 'Số đơn trong 30 ngày phải là số nguyên không âm, đếm từ bảng đơn hàng của tiệm.' }
  try {
    const store = khoStore()
    const q = (await store.danhSachQuyetDinh()).find((x) => x.ma === ma)
    if (!q) return { loi: `Không tìm thấy quyết định ${ma}.` }
    if (q.ketQua !== null) return { loi: `Quyết định ${ma} đã có kết quả. Kết quả đã ghi thì không sửa.` }
    let sau
    try {
      sau = capNhatKetQua(q, soDon)
    } catch (loi) {
      return { loi: loi instanceof Error ? loi.message : 'Không ghi được kết quả.' }
    }
    if (sau.ketQua === null) return { loi: 'Không tính được kết quả.' }
    await store.ghiKetQuaQuyetDinh(ma, soDon, sau.ketQua)
    revalidatePath('/', 'layout')
    return { xong: `${ma}: ${soDon} đơn so với ngưỡng ${q.nguongDat} đơn, kết quả ${sau.ketQua === 'dat' ? 'ĐẠT' : 'KHÔNG ĐẠT'}.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Ghi kết quả', loi) }
  }
}
