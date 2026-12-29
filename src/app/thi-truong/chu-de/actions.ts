'use server'

import { revalidatePath } from 'next/cache'
import { docMoc } from '../../../lib/kho/dinhDang'
import { oChu, type KetQuaForm } from '../../../lib/kho/form'
import { boQuaCum, docId, doiTen, goCum, gopCum, layLaiCum, themCum, theoDoiCum, xoaChuDe } from '../../../lib/kho/thaoTacChuDe'
import { docThuongHieu, khoStore, loiKhongLuongTruoc } from '../../../lib/mayChu'

function bao(kq: KetQuaForm): KetQuaForm {
  if (kq.xong) revalidatePath('/', 'layout')
  return kq
}

export async function theoDoi(duLieu: FormData): Promise<KetQuaForm> {
  try {
    return bao(await theoDoiCum(khoStore(), oChu(duLieu, 'cum'), (await docThuongHieu()).danhSach, docMoc(undefined)))
  } catch (e) {
    return { loi: loiKhongLuongTruoc('Theo dõi chủ đề', e) }
  }
}

export async function them(duLieu: FormData): Promise<KetQuaForm> {
  const id = docId(duLieu)
  if (id === null) return { loi: 'Mã chủ đề không hợp lệ.' }
  try {
    return bao(await themCum(khoStore(), id, oChu(duLieu, 'cum'), (await docThuongHieu()).danhSach))
  } catch (e) {
    return { loi: loiKhongLuongTruoc('Thêm cụm vào chủ đề', e) }
  }
}

/** Gộp từ bảng gợi ý: người dùng gõ hoặc chọn tên chủ đề. */
export async function gopVao(duLieu: FormData): Promise<KetQuaForm> {
  try {
    return bao(await gopCum(khoStore(), oChu(duLieu, 'tenChuDe'), oChu(duLieu, 'cum'), (await docThuongHieu()).danhSach))
  } catch (e) {
    return { loi: loiKhongLuongTruoc('Gộp cụm vào chủ đề', e) }
  }
}

export async function boQua(duLieu: FormData): Promise<KetQuaForm> {
  try {
    return bao(await boQuaCum(khoStore(), oChu(duLieu, 'cum')))
  } catch (e) {
    return { loi: loiKhongLuongTruoc('Bỏ qua cụm', e) }
  }
}

export async function layLai(duLieu: FormData): Promise<KetQuaForm> {
  try {
    return bao(await layLaiCum(khoStore(), oChu(duLieu, 'cum')))
  } catch (e) {
    return { loi: loiKhongLuongTruoc('Lấy lại cụm', e) }
  }
}

export async function go(duLieu: FormData): Promise<KetQuaForm> {
  const id = docId(duLieu)
  if (id === null) return { loi: 'Mã chủ đề không hợp lệ.' }
  try {
    return bao(await goCum(khoStore(), id, oChu(duLieu, 'cum')))
  } catch (e) {
    return { loi: loiKhongLuongTruoc('Gỡ cụm khỏi chủ đề', e) }
  }
}

export async function suaTen(duLieu: FormData): Promise<KetQuaForm> {
  const id = docId(duLieu)
  if (id === null) return { loi: 'Mã chủ đề không hợp lệ.' }
  try {
    return bao(await doiTen(khoStore(), id, oChu(duLieu, 'ten')))
  } catch (e) {
    return { loi: loiKhongLuongTruoc('Đổi tên chủ đề', e) }
  }
}

export async function xoa(duLieu: FormData): Promise<KetQuaForm> {
  const id = docId(duLieu)
  if (id === null) return { loi: 'Mã chủ đề không hợp lệ.' }
  try {
    return bao(await xoaChuDe(khoStore(), id))
  } catch (e) {
    return { loi: loiKhongLuongTruoc('Xoá chủ đề', e) }
  }
}
