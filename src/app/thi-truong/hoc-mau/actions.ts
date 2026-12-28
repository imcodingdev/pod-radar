'use server'

import { revalidatePath } from 'next/cache'
import type { KetQuaForm } from '../../../lib/kho/form'
import { ghiFileTho } from '../../../lib/kho/ghiFile'
import { ganCoMoiCum } from '../../../lib/kho/phanTich'
import { chuanHoaThuongHieu } from '../../../lib/kho/viewThuHang'
import { gocTho, khoStore, loiKhongLuongTruoc } from '../../../lib/mayChu'
import { fileThuongHieu } from '../../../lib/thuongHieuFile'

/** Lưu danh sách thương hiệu vào thi-truong-tho/thuong-hieu.txt rồi gắn lại cờ cho mọi cụm từ (như npm run gan-co). */
export async function luuThuongHieu(duLieu: FormData): Promise<KetQuaForm> {
  const vanBan = duLieu.get('danhSach')
  if (typeof vanBan !== 'string') return { loi: 'Không đọc được danh sách.' }
  if (vanBan.length > 100_000) return { loi: 'Danh sách dài quá. Mỗi dòng chỉ một tên thương hiệu.' }
  const { danhSach, noiDung } = chuanHoaThuongHieu(vanBan)
  if (danhSach.some((x) => x.length > 80)) return { loi: 'Có dòng dài quá 80 ký tự. Mỗi dòng chỉ một tên thương hiệu.' }
  try {
    await fileThuongHieu(process.cwd()) // dời file kiểu cũ ở gốc app, để nó không đè lại bản sắp ghi
    await ghiFileTho(gocTho(), 'thuong-hieu.txt', noiDung)
    const store = khoStore()
    const kq = ganCoMoiCum(await store.danhSachLuotTim(), await store.danhSachThuHang(), danhSach, await store.danhSachTuKhoaCo())
    for (const dong of kq.dong) {
      await store.upsertTuKhoaCo(dong)
    }
    revalidatePath('/', 'layout')
    return { xong: `Đã lưu ${danhSach.length} tên thương hiệu. ${kq.thuongHieu.length} trên ${kq.soCum} cụm từ trong kho mang cờ thương hiệu.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu danh sách thương hiệu', loi) }
  }
}
