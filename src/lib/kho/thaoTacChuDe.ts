// Các thao tác của trang Chủ đề mẫu. Đầu vào sai thì trả câu báo; lỗi của kho thì ném ra để server action báo chung.

import { chuanHoaCum } from './tieuDe'
import { thuongHieuCuaCum } from './goiYChuDe'
import { oChu, type KetQuaForm } from './form'
import type { KhoStore } from './store'

const loi = (message: string): KetQuaForm => ({ loi: message })
const xong = (message: string): KetQuaForm => ({ xong: message })

function tenHien(ten: string): string {
  return ten.replace(/\s+/g, ' ').trim()
}

function docCum(ten: string): { hien: string; cum: string } | { loi: string } {
  const hien = tenHien(ten)
  if (hien === '') return { loi: 'Gõ một cụm từ chủ đề.' }
  if (hien.length > 80) return { loi: 'Cụm từ dài quá 80 ký tự.' }
  const cum = chuanHoaCum(hien)
  if (cum === '') return { loi: 'Cụm này chỉ có từ nối hoặc số đo. Gõ thêm từ nói về chủ đề, ví dụ memorial dog.' }
  return { hien, cum }
}

async function timChuDe(store: KhoStore, id: number) {
  return (await store.danhSachChuDe()).find((x) => x.id === id) ?? null
}

async function tenChuDeCuaCum(store: KhoStore, cum: string): Promise<string | null> {
  const dong = (await store.danhSachCumChuDe()).find((x) => x.cum === cum)
  if (!dong || dong.chuDeId === null) return null
  return (await timChuDe(store, dong.chuDeId))?.ten ?? `mã ${dong.chuDeId}`
}

/** Theo dõi một cụm và tạo chủ đề cùng tên. Cụm đã bỏ qua sẽ được dùng lại. */
export async function theoDoiCum(store: KhoStore, ten: string, thuongHieu: string[], ngay: string): Promise<KetQuaForm> {
  const d = docCum(ten)
  if ('loi' in d) return loi(d.loi)
  if (thuongHieuCuaCum(d.hien, d.cum, thuongHieu) !== null) return loi('Cụm này có tên thương hiệu. Bỏ qua cụm đó thay vì theo dõi.')
  const topics = await store.danhSachChuDe()
  const trung = topics.find((x) => x.ten.toLocaleLowerCase() === d.hien.toLocaleLowerCase())
  if (trung) return loi(`Chủ đề "${trung.ten}" đã có trong kho.`)
  const daCo = (await store.danhSachCumChuDe()).find((x) => x.cum === d.cum)
  if (daCo?.chuDeId !== null && daCo !== undefined) {
    const tenCu = await tenChuDeCuaCum(store, d.cum)
    return loi(`Cụm "${d.hien}" đã thuộc chủ đề "${tenCu ?? 'khác'}".`)
  }
  await store.taoChuDe(d.hien, ngay, { cum: d.cum, hien: d.hien })
  return xong(`Đã theo dõi chủ đề "${d.hien}".`)
}

export async function themCum(store: KhoStore, chuDeId: number, ten: string, thuongHieu: string[]): Promise<KetQuaForm> {
  const d = docCum(ten)
  if ('loi' in d) return loi(d.loi)
  if (thuongHieuCuaCum(d.hien, d.cum, thuongHieu) !== null) return loi('Cụm này có tên thương hiệu. Không thêm vào chủ đề.')
  const topic = await timChuDe(store, chuDeId)
  if (!topic) return loi('Không tìm thấy chủ đề này. Có thể chủ đề đã bị xoá.')
  const cu = (await store.danhSachCumChuDe()).find((x) => x.cum === d.cum)
  if (cu?.chuDeId !== null && cu !== undefined && cu.chuDeId !== chuDeId) {
    const tenCu = await tenChuDeCuaCum(store, d.cum)
    return loi(`Cụm "${d.hien}" đã thuộc chủ đề "${tenCu ?? 'khác'}".`)
  }
  await store.luuCumChuDe({ cum: d.cum, hien: d.hien, chuDeId })
  return xong(`Đã thêm cụm "${d.hien}" vào chủ đề "${topic.ten}".`)
}

/** Như themCum nhưng nhận tên chủ đề, không phân biệt hoa thường. */
export async function gopCum(store: KhoStore, tenChuDe: string, cum: string, thuongHieu: string[]): Promise<KetQuaForm> {
  const ten = tenHien(tenChuDe).toLocaleLowerCase()
  const chuDe = (await store.danhSachChuDe()).find((x) => x.ten.toLocaleLowerCase() === ten)
  if (!chuDe) return loi(`Không có chủ đề nào tên "${tenHien(tenChuDe)}". Chọn một tên trong danh sách gợi ý của ô.`)
  return themCum(store, chuDe.id, cum, thuongHieu)
}

export async function boQuaCum(store: KhoStore, ten: string): Promise<KetQuaForm> {
  const d = docCum(ten)
  if ('loi' in d) return loi(d.loi)
  const cu = (await store.danhSachCumChuDe()).find((x) => x.cum === d.cum)
  if (cu?.chuDeId !== null && cu !== undefined) return loi(`Cụm này đã thuộc chủ đề "${(await tenChuDeCuaCum(store, d.cum)) ?? 'khác'}".`)
  await store.luuCumChuDe({ cum: d.cum, hien: d.hien, chuDeId: null })
  return xong(`Đã bỏ qua cụm "${d.hien}".`)
}

export async function layLaiCum(store: KhoStore, ten: string): Promise<KetQuaForm> {
  const d = docCum(ten)
  if ('loi' in d) return loi(d.loi)
  const cu = (await store.danhSachCumChuDe()).find((x) => x.cum === d.cum)
  if (!cu || cu.chuDeId !== null) return loi('Cụm này không nằm trong danh sách đã bỏ qua.')
  await store.xoaCumChuDe(d.cum)
  return xong(`Đã lấy lại cụm "${d.hien}".`)
}

export async function goCum(store: KhoStore, chuDeId: number, ten: string): Promise<KetQuaForm> {
  const d = docCum(ten)
  if ('loi' in d) return loi(d.loi)
  const topic = await timChuDe(store, chuDeId)
  if (!topic) return loi('Không tìm thấy chủ đề này. Có thể chủ đề đã bị xoá.')
  const cu = (await store.danhSachCumChuDe()).find((x) => x.cum === d.cum)
  if (!cu || cu.chuDeId !== chuDeId) return loi('Cụm này không thuộc chủ đề đang mở.')
  const all = (await store.danhSachCumChuDe()).filter((x) => x.chuDeId === chuDeId)
  if (all.length <= 1) return loi('Chủ đề chỉ còn cụm này. Hãy xoá cả chủ đề nếu không muốn theo dõi nữa.')
  await store.xoaCumChuDe(d.cum)
  return xong(`Đã gỡ cụm "${d.hien}" khỏi chủ đề.`)
}

export async function doiTen(store: KhoStore, chuDeId: number, ten: string): Promise<KetQuaForm> {
  const hien = tenHien(ten)
  if (hien === '') return loi('Tên chủ đề không được để trống.')
  if (hien.length > 80) return loi('Tên chủ đề dài quá 80 ký tự.')
  const topic = await timChuDe(store, chuDeId)
  if (!topic) return loi('Không tìm thấy chủ đề này. Có thể chủ đề đã bị xoá.')
  const trung = (await store.danhSachChuDe()).find((x) => x.id !== chuDeId && x.ten.toLocaleLowerCase() === hien.toLocaleLowerCase())
  if (trung) return loi(`Tên chủ đề đã trùng với "${trung.ten}".`)
  await store.doiTenChuDe(chuDeId, hien)
  return xong('Đã đổi tên chủ đề.')
}

export async function xoaChuDe(store: KhoStore, chuDeId: number): Promise<KetQuaForm> {
  const topic = await timChuDe(store, chuDeId)
  if (!topic) return loi('Không tìm thấy chủ đề này. Có thể chủ đề đã bị xoá.')
  await store.xoaChuDe(chuDeId)
  return xong(`Đã xoá chủ đề "${topic.ten}". Các sản phẩm trong kho không bị xoá.`)
}

/** Đọc mã chủ đề từ form; null khi không phải số nguyên dương. */
export function docId(form: FormData, ten = 'chuDeId'): number | null {
  const v = oChu(form, ten)
  if (!/^\d+$/.test(v)) return null
  const n = Number(v)
  return Number.isSafeInteger(n) && n > 0 ? n : null
}
