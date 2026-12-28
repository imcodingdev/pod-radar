'use server'

import { revalidatePath } from 'next/cache'
import { docCsv } from '../../../lib/kho/csv'
import { oChu, type KetQuaForm } from '../../../lib/kho/form'
import { ghiFileTho } from '../../../lib/kho/ghiFile'
import { chapNhanLo, napThiTruong, tuChoiLo, type KetQuaFile } from '../../../lib/kho/nap'
import { duongDanTaiLen, kiemTieuDe } from '../../../lib/kho/taiFile'
import type { NguonTho } from '../../../lib/kho/types'
import { CHO_NAP_MS, voiKhoa } from '../../../lib/khoaFile'
import { gocTho, khoStore, loiKhongLuongTruoc, nguonFileTho } from '../../../lib/mayChu'
import { cauBaoSauNap } from '../../../lib/nhapTayMayChu'

function motDong(x: KetQuaFile): string {
  if (x.ketQua === 'ok') return `${x.file}: nhận ${x.soDong} dòng, loại ${x.soLoai} dòng`
  if (x.ketQua === 'cho_xem') return `${x.file}: giữ lại chờ bạn xem`
  return `${x.file}: file hỏng (${x.thongBao ?? 'không rõ lý do'})`
}

/** Nút "Nạp ngay": chạy bộ nạp trên toàn bộ thư mục thi-truong-tho/, như lệnh npm run nap-thi-truong. */
export async function napNgay(): Promise<KetQuaForm> {
  try {
    const kq = await voiKhoa(gocTho(), 'nap', () => napThiTruong(khoStore(), nguonFileTho()), CHO_NAP_MS)
    revalidatePath('/', 'layout')
    if (kq.chiTiet.length === 0) {
      return { xong: 'Thư mục thi-truong-tho chưa có file nào. Tải file lên ở form bên dưới, hoặc nhập tay ở trang của từng tiệm.' }
    }
    const moi = kq.chiTiet.filter((x) => x.ketQua !== 'bo_qua')
    if (moi.length === 0) return { xong: `Không có file mới. ${kq.boQua} file đã nạp từ trước được bỏ qua.` }
    return {
      xong: `Đã nạp ${kq.daNap} file mới, ${kq.choXem} lô chờ bạn xem, ${kq.loi} file hỏng; bỏ qua ${kq.boQua} file đã nạp từ trước.`,
      chiTiet: [
        ...moi.filter((x) => x.ketQua !== 'ok').map(motDong),
        ...moi.filter((x) => x.ketQua === 'ok').slice(0, 5).map(motDong),
      ].slice(0, 12),
      xemTiep: { nhan: 'Mọi file đều nằm trong bảng lịch sử bên dưới', duongDan: '/thi-truong/lan-nap' },
    }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Nạp dữ liệu', loi) }
  }
}

/** Tải một file CSV lên: kiểm tên, cỡ, dòng tiêu đề; ghi vào thi-truong-tho/ rồi nạp đúng file đó. */
export async function taiFile(duLieu: FormData): Promise<KetQuaForm> {
  const file = duLieu.get('file')
  if (!(file instanceof File) || file.name === '') return { loi: 'Chọn một file .csv trên máy trước khi bấm Tải lên.' }
  const nguon = oChu(duLieu, 'nguon')
  const maTiem = oChu(duLieu, 'maTiem')
  const dich = duongDanTaiLen({
    nguon,
    ngayThu: oChu(duLieu, 'ngayThu'),
    tenFile: file.name,
    kichThuoc: file.size,
    maTiem,
    nguonLuotTim: oChu(duLieu, 'nguonLuotTim'),
  })
  if (!dich.ok) return { loi: dich.loi }
  try {
    const noiDung = Buffer.from(await file.arrayBuffer())
    const chu = noiDung.toString('utf8')
    const dongDau = chu.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] ?? ''
    const loiTieuDe = kiemTieuDe(docCsv(dongDau)[0] ?? [], nguon as NguonTho)
    if (loiTieuDe) {
      const goiY = dongDau.includes(';')
        ? ' Các cột của file đang cách nhau bằng dấu chấm phẩy: trong bảng tính, lưu lại ở dạng "CSV UTF-8 (phân cách bằng dấu phẩy)".'
        : ''
      return { loi: `${loiTieuDe}${goiY} File chưa được ghi vào kho.` }
    }
    const store = khoStore()
    if (nguon === 'tiem' && !(await store.timTiem(maTiem))) {
      return { loi: `Kho chưa có tiệm mang mã ${maTiem}. Thêm tiệm ở trang Tiệm theo dõi trước.` }
    }
    const kq = await voiKhoa(
      gocTho(),
      'nap',
      async () => {
        await ghiFileTho(gocTho(), dich.duongDan, noiDung)
        return napThiTruong(store, nguonFileTho(), { file: dich.duongDan })
      },
      CHO_NAP_MS,
    )
    revalidatePath('/', 'layout')
    return cauBaoSauNap(kq.chiTiet[0])
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Tải file lên', loi) }
  }
}

function docId(duLieu: FormData): number | null {
  const id = Number(oChu(duLieu, 'lanNapId'))
  return Number.isInteger(id) && id > 0 ? id : null
}

export async function chapNhan(duLieu: FormData): Promise<KetQuaForm> {
  const id = docId(duLieu)
  if (id === null) return { loi: 'Không rõ lô nào cần chấp nhận.' }
  try {
    const kq = await voiKhoa(gocTho(), 'nap', () => chapNhanLo(khoStore(), nguonFileTho(), id), CHO_NAP_MS)
    revalidatePath('/', 'layout')
    if (!kq.ok) return { loi: kq.loi }
    return { xong: `Đã chấp nhận: ${kq.soDong} dòng vào ảnh chụp, ${kq.soLoai} dòng bị loại.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Chấp nhận lô', loi) }
  }
}

export async function tuChoi(duLieu: FormData): Promise<KetQuaForm> {
  const id = docId(duLieu)
  if (id === null) return { loi: 'Không rõ lô nào cần từ chối.' }
  try {
    const kq = await voiKhoa(gocTho(), 'nap', () => tuChoiLo(khoStore(), id), CHO_NAP_MS)
    revalidatePath('/', 'layout')
    if (!kq.ok) return { loi: kq.loi }
    return { xong: 'Đã từ chối: không dòng nào của lô này vào ảnh chụp.' }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Từ chối lô', loi) }
  }
}
