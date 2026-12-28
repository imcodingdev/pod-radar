'use server'

import { revalidatePath } from 'next/cache'
import { laMa, laNgay } from '../../../lib/kho/dinhDang'
import { oChu, type KetQuaForm } from '../../../lib/kho/form'
import { khoStore, loiKhongLuongTruoc } from '../../../lib/mayChu'

/** Ghi kết quả soi lại một dòng ảnh chụp bằng mắt: khớp hoặc lệch so với trang thật. */
export async function ghiKiemTay(duLieu: FormData): Promise<KetQuaForm> {
  const ngay = oChu(duLieu, 'ngay')
  const maTiem = oChu(duLieu, 'maTiem')
  const maSanPham = oChu(duLieu, 'maSanPham')
  const ketQua = oChu(duLieu, 'ketQua')
  if (!laNgay(ngay) || !laMa(maTiem) || maSanPham === '') return { loi: 'Không rõ dòng nào vừa được soi.' }
  if (ketQua !== 'khop' && ketQua !== 'lech') return { loi: 'Chọn Khớp hoặc Lệch.' }
  try {
    const store = khoStore()
    const anh = (await store.danhSachAnhChup({ maTiem, ngay })).find((x) => x.maSanPham === maSanPham)
    if (!anh) return { loi: 'Kho không còn dòng ảnh chụp này. Tải lại trang để lấy mẫu mới.' }
    await store.themKiemTay({ lanNapId: anh.lanNapId, soDong: 0, maSanPham, ketQua, nguoi: 'chủ tiệm', luc: new Date().toISOString() })
    revalidatePath('/', 'layout')
    return { xong: ketQua === 'khop' ? 'Đã ghi: khớp.' : 'Đã ghi: lệch. Mở file thô của ngày đó để xem lần thu sai ở đâu.' }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Ghi kết quả kiểm tay', loi) }
  }
}
