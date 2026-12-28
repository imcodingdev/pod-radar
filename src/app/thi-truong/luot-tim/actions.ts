'use server'

import { revalidatePath } from 'next/cache'
import { homNay } from '../../../lib/kho/dinhDang'
import { oChu, type KetQuaForm } from '../../../lib/kho/form'
import { docFileTho, ghiFileTho } from '../../../lib/kho/ghiFile'
import { laBangSo, napThiTruong } from '../../../lib/kho/nap'
import { duongDanFileLuotTim, gopFileLuotTim, kiemTraLuotTimNhap } from '../../../lib/kho/viewLuotTim'
import { CHO_NAP_MS, voiKhoa } from '../../../lib/khoaFile'
import { gocTho, khoStore, loiKhongLuongTruoc, nguonFileTho } from '../../../lib/mayChu'

/**
 * Thêm một con số lượt tìm bằng tay. Cũng đi qua file thô và bộ nạp như mọi nguồn khác:
 * gộp vào file nhập tay của hôm nay (cùng cụm cùng tháng thì thay), rồi nạp lại file đó.
 */
export async function themLuotTim(duLieu: FormData): Promise<KetQuaForm> {
  try {
    return await voiKhoa(gocTho(), 'nap', () => ghiLuotTim(duLieu), CHO_NAP_MS)
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu lượt tìm', loi) }
  }
}

async function ghiLuotTim(duLieu: FormData): Promise<KetQuaForm> {
  const kiem = kiemTraLuotTimNhap({
    tuKhoa: oChu(duLieu, 'tuKhoa'),
    nguon: oChu(duLieu, 'nguon'),
    thang: oChu(duLieu, 'thang'),
    luotTim: oChu(duLieu, 'luotTim'),
    loaiSo: oChu(duLieu, 'loaiSo'),
  })
  if (!kiem.ok) return { loi: kiem.loi }
  try {
    const goc = gocTho()
    const duongDan = duongDanFileLuotTim(kiem.dong.nguon, homNay())
    let cu = await docFileTho(goc, duongDan)
    if (cu !== null && !laBangSo(cu, 'tu-khoa')) cu = null
    const moi = gopFileLuotTim(cu, kiem.dong)
    if (cu !== null && moi === cu) return { xong: 'Con số này đã có trong kho, không đổi gì.' }
    await ghiFileTho(goc, duongDan, moi)
    const kq = await napThiTruong(khoStore(), nguonFileTho(), { file: duongDan })
    revalidatePath('/', 'layout')
    const x = kq.chiTiet[0]
    if (!x || x.ketQua === 'loi') return { loi: `Kho không đọc được file ${duongDan}: ${x?.thongBao ?? 'không rõ lý do'}.` }
    if (x.ketQua === 'bo_qua') return { xong: 'Con số này đã có trong kho, không đổi gì.' }
    return { xong: `Đã lưu lượt tìm của "${kiem.dong.tuKhoa}" tháng ${kiem.dong.thang.slice(5)}/${kiem.dong.thang.slice(0, 4)}.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu lượt tìm', loi) }
  }
}
