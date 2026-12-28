import { homNay, dienGiaiLyDoLo } from './kho/dinhDang'
import type { KetQuaForm } from './kho/form'
import { docFileTho, ghiFileTho } from './kho/ghiFile'
import { laBangSo, napThiTruong, type KetQuaFile } from './kho/nap'
import { duongDanFileTiem, gopFileTiem, type DongDan } from './kho/nhapTay'
import type { KhoStore } from './kho/store'
import type { FileSource } from './kho/types'
import { CHO_NAP_MS, voiKhoa } from './khoaFile'

// Đường đi chung của nhập tay: gộp vào file thô của hôm nay rồi gọi đúng bộ nạp. Không ghi thẳng bảng.

/** Câu báo cho người dùng sau khi bộ nạp xử lý xong một file. */
export function cauBaoSauNap(x: KetQuaFile | undefined, moc?: string | null): KetQuaForm {
  const duoi = moc ? `?moc=${moc}` : ''
  if (!x) return { loi: 'Bộ nạp không thấy file vừa ghi. Bấm lại một lần nữa.' }
  if (x.ketQua === 'bo_qua') return { xong: 'File này kho đã nạp rồi, không có gì mới.' }
  if (x.ketQua === 'ok') {
    if (x.soLoai === 0) return { xong: `Đã lưu. Kho nhận ${x.soDong} dòng của file ${x.file}.` }
    return {
      xong: `Đã lưu. Kho nhận ${x.soDong} dòng và loại ${x.soLoai} dòng của file ${x.file}.`,
      xemTiep: { nhan: 'Xem dòng bị loại ở trang Kiểm dữ liệu', duongDan: `/thi-truong/kiem${duoi}` },
    }
  }
  if (x.ketQua === 'cho_xem') {
    return {
      xong: `Đã ghi file, nhưng kho đang giữ lô này lại chờ bạn xem. ${dienGiaiLyDoLo(x.thongBao)}. Chưa dòng nào vào ảnh chụp.`,
      xemTiep: { nhan: 'Mở trang Nạp dữ liệu để Chấp nhận hoặc Từ chối', duongDan: `/thi-truong/lan-nap${duoi}` },
    }
  }
  return { loi: `Kho không đọc được file ${x.file}: ${x.thongBao ?? 'không rõ lý do'}.` }
}

/**
 * Ghi các dòng nhập tay của một tiệm vào file thô của hôm nay (gộp theo mã sản phẩm, dòng mới thay dòng cũ),
 * rồi nạp lại đúng file đó. Mọi phép kiểm từng dòng và kiểm cả lô vẫn áp dụng.
 */
export async function luuDongNhapTay(
  store: KhoStore,
  source: FileSource,
  goc: string,
  maTiem: string,
  dong: DongDan[],
  ngay: string = homNay(),
): Promise<KetQuaForm> {
  const ghi = dong.filter((d) => d.trangThai !== 'bo')
  if (ghi.length === 0) return { loi: 'Không có dòng nào dùng được để lưu.' }
  const tiem = await store.timTiem(maTiem)
  if (!tiem) return { loi: `Kho chưa có tiệm mang mã ${maTiem}. Thêm tiệm trước rồi nhập sản phẩm.` }

  return voiKhoa(goc, 'nap', () => gopRoiNap(store, source, goc, maTiem, ghi, ngay), CHO_NAP_MS)
}

async function gopRoiNap(store: KhoStore, source: FileSource, goc: string, maTiem: string, ghi: DongDan[], ngay: string): Promise<KetQuaForm> {
  const duongDan = duongDanFileTiem(ngay, maTiem)
  let cu = await docFileTho(goc, duongDan)
  if (cu !== null && !laBangSo(cu, 'tiem')) cu = null // file hỏng của hôm nay: thay bằng file mới
  const gop = gopFileTiem(cu, maTiem, ghi)
  if (cu !== null && gop.noiDung === cu) {
    return { xong: 'Các dòng này giống hệt những gì đã có trong file hôm nay của tiệm, kho không đổi gì.' }
  }
  await ghiFileTho(goc, duongDan, gop.noiDung)
  const kq = await napThiTruong(store, source, { file: duongDan })
  const bao = cauBaoSauNap(kq.chiTiet[0])
  if (bao.xong && gop.soDongCu > 0) {
    bao.chiTiet = [`File hôm nay của tiệm đã có ${gop.soDongCu} dòng: ${gop.soThay} dòng được thay, ${gop.soThem} dòng thêm mới.`]
  }
  return bao
}
