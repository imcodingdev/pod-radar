'use server'

import { revalidatePath } from 'next/cache'
import { khoWeb } from '../../../lib/db'
import { homNay } from '../../../lib/kho/dinhDang'
import { kiemTraKhoaEtsy, NGUON_ETSY } from '../../../lib/kho/etsy'
import { oChu, type KetQuaForm } from '../../../lib/kho/form'
import { napThiTruong } from '../../../lib/kho/nap'
import { kiemTraMucTieu, kiemTraTran, nguonEtsyMacDinh } from '../../../lib/kho/viewKeHoach'
import { gocTho, khoStore, loiKhongLuongTruoc, nguonFileTho } from '../../../lib/mayChu'
import { thuEtsyVaoThuMuc } from '../../../lib/thuEtsyMayChu'

/** Thêm hoặc sửa một mục tiêu thu. Mục tiêu đầu tiên kéo theo dòng nguồn Etsy mặc định. */
export async function luuMucTieu(duLieu: FormData): Promise<KetQuaForm> {
  const cheDo = oChu(duLieu, 'cheDo')
  try {
    const store = khoStore()
    const [tiem, mucTieu, nguon] = await Promise.all([store.danhSachTiem(), store.danhSachMucTieu(), store.danhSachNguon()])
    const loai = oChu(duLieu, 'loai')
    const kiem = kiemTraMucTieu(
      {
        ma: oChu(duLieu, 'ma'),
        loai,
        ten: loai === 'tiem' ? oChu(duLieu, 'maTiem') : oChu(duLieu, 'cumTu'),
        nong: duLieu.get('nong') === 'co',
        tamDung: duLieu.get('tamDung') === 'co',
      },
      tiem,
    )
    if (!kiem.ok) return { loi: kiem.loi }
    const cu = mucTieu.find((m) => m.ma === kiem.mucTieu.ma)
    if (cheDo !== 'sua' && cu) return { loi: `Mã ${cu.ma} đã dùng cho mục tiêu "${cu.ten}". Chọn mã khác.` }
    if (cheDo === 'sua' && !cu) return { loi: `Không tìm thấy mục tiêu ${kiem.mucTieu.ma}.` }
    const trung = mucTieu.find((m) => m.ma !== kiem.mucTieu.ma && m.loai === kiem.mucTieu.loai && m.ten === kiem.mucTieu.ten)
    if (trung) return { loi: `Mục tiêu ${trung.ma} đã thu đúng thứ này rồi. Thu hai lần chỉ tốn lượt gọi.` }
    if (!nguon.some((n) => n.ma === NGUON_ETSY)) await store.luuNguon(nguonEtsyMacDinh())
    await store.luuMucTieu(kiem.mucTieu)
    revalidatePath('/', 'layout')
    return { xong: cheDo === 'sua' ? `Đã lưu mục tiêu ${kiem.mucTieu.ma}.` : `Đã thêm mục tiêu ${kiem.mucTieu.ma}.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu mục tiêu', loi) }
  }
}

/** Nút bật tắt trong bảng mục tiêu: ưu tiên (thu mỗi ngày) hoặc tạm dừng. */
export async function doiMucTieu(duLieu: FormData): Promise<KetQuaForm> {
  const ma = oChu(duLieu, 'ma')
  const cot = oChu(duLieu, 'cot')
  try {
    const store = khoStore()
    const cu = (await store.danhSachMucTieu()).find((m) => m.ma === ma)
    if (!cu) return { loi: `Không tìm thấy mục tiêu ${ma}.` }
    if (cot !== 'nong' && cot !== 'tamDung') return { loi: 'Không rõ cần đổi gì.' }
    await store.luuMucTieu({ ...cu, [cot]: !cu[cot] })
    revalidatePath('/', 'layout')
    return { xong: 'Đã đổi.' }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Đổi mục tiêu', loi) }
  }
}

/** Đổi trần lượt gọi mỗi ngày và thời gian nghỉ giữa hai lượt của nguồn Etsy. */
export async function luuTran(duLieu: FormData): Promise<KetQuaForm> {
  const kiem = kiemTraTran(oChu(duLieu, 'tran'), oChu(duLieu, 'nghiMs'))
  if (!kiem.ok) return { loi: kiem.loi }
  try {
    const store = khoStore()
    const cu = (await store.danhSachNguon()).find((n) => n.ma === NGUON_ETSY) ?? nguonEtsyMacDinh()
    await store.luuNguon({ ...cu, tranLuotNgay: kiem.tran, nghiGiuaLuotMs: kiem.nghiMs })
    revalidatePath('/', 'layout')
    return { xong: `Đã lưu: tối đa ${kiem.tran} lượt gọi mỗi ngày, nghỉ ${kiem.nghiMs} mili giây giữa hai lượt.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu trần lượt gọi', loi) }
  }
}

/** Nút "Thu ngay": chạy bộ thu Etsy cho hôm nay rồi nạp các file vừa ghi. Chưa có khoá thì từ chối, không gọi mạng. */
export async function thuNgay(): Promise<KetQuaForm> {
  const loiKhoa = kiemTraKhoaEtsy(process.env.ETSY_API_KEY)
  if (loiKhoa) return { loi: loiKhoa }
  try {
    const ngay = homNay()
    const kq = await thuEtsyVaoThuMuc(khoWeb(), gocTho(), process.env.ETSY_API_KEY, ngay)
    if (kq === null) return { loi: 'Chưa có mục tiêu nào đang chạy. Thêm mục tiêu ở form bên dưới rồi bấm lại.' }
    const nap = kq.file.length > 0 ? await napThiTruong(khoStore(), nguonFileTho()) : null
    revalidatePath('/', 'layout')
    const chiTiet = [...kq.thongBao]
    if (nap) chiTiet.push(`Đã nạp ${nap.daNap} file mới, ${nap.choXem} lô chờ bạn xem, ${nap.loi} file hỏng.`)
    const dau =
      kq.trangThai === 'bi_chan'
        ? 'Etsy đã chặn một lượt: bộ thu nghỉ tới hết hôm nay.'
        : kq.trangThai === 'het_tran'
          ? 'Đã chạm trần lượt gọi của hôm nay.'
          : 'Đã thu xong lượt này.'
    return {
      xong: `${dau} ${kq.daGoi} lượt gọi, ${kq.file.length} file thô, còn ${kq.conCho} mục chờ.`,
      chiTiet,
      xemTiep: nap && nap.choXem > 0 ? { nhan: 'Mở trang Nạp dữ liệu để xem lô đang chờ', duongDan: '/thi-truong/lan-nap' } : undefined,
    }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Thu dữ liệu Etsy', loi) }
  }
}
