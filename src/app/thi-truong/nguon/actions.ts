'use server'

import { revalidatePath } from 'next/cache'
import { laMa } from '../../../lib/kho/dinhDang'
import { oChu, type KetQuaForm } from '../../../lib/kho/form'
import { kiemTraNguon, NGUON_THUONG_DUNG } from '../../../lib/kho/viewNguon'
import { khoStore, loiKhongLuongTruoc } from '../../../lib/mayChu'

/** Thêm nguồn mới hoặc sửa nguồn đã có. Máy chủ từ chối cách lấy cần điều khoản mà ô điều khoản trống. */
export async function luuNguon(duLieu: FormData): Promise<KetQuaForm> {
  const cheDo = oChu(duLieu, 'cheDo')
  const ma = oChu(duLieu, 'ma')
  try {
    const store = khoStore()
    const cu = laMa(ma) ? ((await store.danhSachNguon()).find((x) => x.ma === ma) ?? null) : null
    const kiem = kiemTraNguon(
      {
        ma,
        ten: oChu(duLieu, 'ten'),
        bangChung: oChu(duLieu, 'bangChung'),
        cachLay: oChu(duLieu, 'cachLay'),
        loaiSo: oChu(duLieu, 'loaiSo'),
        nhip: oChu(duLieu, 'nhip'),
        chiPhiThang: oChu(duLieu, 'chiPhiThang'),
        phutMoiTuan: oChu(duLieu, 'phutMoiTuan'),
        dieuKhoan: oChu(duLieu, 'dieuKhoan'),
        dangDung: duLieu.get('dangDung') === 'co',
      },
      cu,
    )
    if (!kiem.ok) return { loi: kiem.loi }
    if (cheDo !== 'sua' && cu) return { loi: `Mã ${ma} đã dùng cho nguồn "${cu.ten}". Chọn mã khác, hoặc bấm Sửa ở dòng của nguồn đó.` }
    if (cheDo === 'sua' && !cu) return { loi: `Không tìm thấy nguồn mang mã ${ma}.` }
    await store.luuNguon(kiem.nguon)
    revalidatePath('/', 'layout')
    return { xong: cheDo === 'sua' ? `Đã lưu thay đổi của nguồn ${kiem.nguon.ten}.` : `Đã thêm nguồn ${kiem.nguon.ten}.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu nguồn', loi) }
  }
}

/** Nút bật tắt "đang dùng" của một nguồn. */
export async function batTatNguon(duLieu: FormData): Promise<KetQuaForm> {
  const ma = oChu(duLieu, 'ma')
  try {
    const store = khoStore()
    const cu = (await store.danhSachNguon()).find((x) => x.ma === ma)
    if (!cu) return { loi: `Không tìm thấy nguồn mang mã ${ma}.` }
    await store.luuNguon({ ...cu, dangDung: !cu.dangDung })
    revalidatePath('/', 'layout')
    return { xong: cu.dangDung ? `Đã tắt nguồn ${cu.ten}.` : `Đã bật nguồn ${cu.ten}.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Đổi trạng thái nguồn', loi) }
  }
}

/** Thêm năm nguồn của phương án tiết kiệm (bài 2). Nguồn đã có thì giữ nguyên, không ghi đè. */
export async function themNguonThuongDung(): Promise<KetQuaForm> {
  try {
    const store = khoStore()
    const daCo = new Set((await store.danhSachNguon()).map((x) => x.ma))
    const them = NGUON_THUONG_DUNG.filter((x) => !daCo.has(x.ma))
    for (const n of them) {
      await store.luuNguon(n)
    }
    revalidatePath('/', 'layout')
    if (them.length === 0) return { xong: 'Năm nguồn thường dùng đã có sẵn trong bảng.' }
    return { xong: `Đã thêm ${them.length} nguồn. Sửa từng dòng cho đúng với cách bạn lấy số.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Thêm nguồn', loi) }
  }
}
