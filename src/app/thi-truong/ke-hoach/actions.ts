'use server'

import { revalidatePath } from 'next/cache'
import { khoWeb } from '../../../lib/db'
import { homNay } from '../../../lib/kho/dinhDang'
import { NGUON_ETSY } from '../../../lib/kho/etsy'
import { oChu, type KetQuaForm } from '../../../lib/kho/form'
import { CAC_NGUON_THU, dongBaoCaoNguon, HUONG_DAN_KHOA, laNguonThu, nguonThuMacDinh, TEN_NGUON_THU, trangThaiKhoa } from '../../../lib/kho/luotThu'
import { napThiTruong } from '../../../lib/kho/nap'
import { kiemTraMucTieu, kiemTraTran, trungNguonShopify } from '../../../lib/kho/viewKeHoach'
import { CHO_NAP_MS, voiKhoa } from '../../../lib/khoaFile'
import { gocTho, khoStore, loiKhongLuongTruoc, nguonFileTho } from '../../../lib/mayChu'
import { docBienKhoa, thuMoiNguon } from '../../../lib/thuMayChu'

function loiHaiNguon(m: { ma: string; nguon: string }): string {
  const ten = laNguonThu(m.nguon) ? TEN_NGUON_THU[m.nguon] : m.nguon
  return `Tiệm này đang được thu bằng ${ten} (mục tiêu ${m.ma}). Chạy cả hai nguồn là trả tiền hai lần cho cùng một shop: bấm "dừng" ở mục ${m.ma} trước.`
}

/** Thêm hoặc sửa một mục tiêu thu. Mục tiêu đầu tiên của một nguồn kéo theo dòng Nguon mặc định của nguồn đó. */
export async function luuMucTieu(duLieu: FormData): Promise<KetQuaForm> {
  const cheDo = oChu(duLieu, 'cheDo')
  try {
    const store = khoStore()
    const [tiem, mucTieu, nguon] = await Promise.all([store.danhSachTiem(), store.danhSachMucTieu(), store.danhSachNguon()])
    const loai = oChu(duLieu, 'loai')
    const maNguon = oChu(duLieu, 'nguon') || NGUON_ETSY
    const kiem = kiemTraMucTieu(
      {
        ma: oChu(duLieu, 'ma'),
        nguon: maNguon,
        loai,
        ten: loai === 'tiem' ? oChu(duLieu, 'maTiem') : oChu(duLieu, 'cumTu'),
        nong: duLieu.get('nong') === 'co',
        tamDung: duLieu.get('tamDung') === 'co',
      },
      tiem,
    )
    if (!kiem.ok) return { loi: kiem.loi }
    const moi = kiem.mucTieu
    const cu = mucTieu.find((m) => m.ma === moi.ma)
    if (cheDo !== 'sua' && cu) return { loi: `Mã ${cu.ma} đã dùng cho mục tiêu "${cu.ten}". Chọn mã khác.` }
    if (cheDo === 'sua' && !cu) return { loi: `Không tìm thấy mục tiêu ${moi.ma}.` }
    const trung = mucTieu.find((m) => m.ma !== moi.ma && m.nguon === moi.nguon && m.loai === moi.loai && m.ten === moi.ten)
    if (trung) return { loi: `Mục tiêu ${trung.ma} đã thu đúng thứ này rồi. Thu hai lần chỉ tốn lượt gọi.` }
    const nguonKia = trungNguonShopify(moi, mucTieu)
    if (nguonKia) return { loi: loiHaiNguon(nguonKia) }
    if (laNguonThu(moi.nguon) && !nguon.some((n) => n.ma === moi.nguon)) await store.luuNguon(nguonThuMacDinh(moi.nguon))
    await store.luuMucTieu(moi)
    revalidatePath('/', 'layout')
    return { xong: cheDo === 'sua' ? `Đã lưu mục tiêu ${moi.ma}.` : `Đã thêm mục tiêu ${moi.ma}.` }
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
    const mucTieu = await store.danhSachMucTieu()
    const cu = mucTieu.find((m) => m.ma === ma)
    if (!cu) return { loi: `Không tìm thấy mục tiêu ${ma}.` }
    if (cot !== 'nong' && cot !== 'tamDung') return { loi: 'Không rõ cần đổi gì.' }
    const moi = { ...cu, [cot]: !cu[cot] }
    const nguonKia = trungNguonShopify(moi, mucTieu)
    if (nguonKia) return { loi: loiHaiNguon(nguonKia) }
    await store.luuMucTieu(moi)
    revalidatePath('/', 'layout')
    return { xong: 'Đã đổi.' }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Đổi mục tiêu', loi) }
  }
}

/** Đổi trần lượt gọi mỗi ngày và thời gian nghỉ giữa hai lượt của MỘT nguồn thu. */
export async function luuTran(duLieu: FormData): Promise<KetQuaForm> {
  const maNguon = oChu(duLieu, 'nguon') || NGUON_ETSY
  if (!laNguonThu(maNguon)) return { loi: 'Không rõ đổi trần của nguồn nào.' }
  const kiem = kiemTraTran(oChu(duLieu, 'tran'), oChu(duLieu, 'nghiMs'))
  if (!kiem.ok) return { loi: kiem.loi }
  try {
    const store = khoStore()
    const cu = (await store.danhSachNguon()).find((n) => n.ma === maNguon) ?? nguonThuMacDinh(maNguon)
    await store.luuNguon({ ...cu, tranLuotNgay: kiem.tran, nghiGiuaLuotMs: kiem.nghiMs })
    revalidatePath('/', 'layout')
    return { xong: `Đã lưu cho ${TEN_NGUON_THU[maNguon]}: tối đa ${kiem.tran} lượt gọi mỗi ngày, nghỉ ${kiem.nghiMs} mili giây giữa hai lượt.` }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Lưu trần lượt gọi', loi) }
  }
}

/**
 * Nút "Thu ngay": chạy mọi nguồn có khoá cho hôm nay rồi nạp các file vừa ghi.
 * Chưa nguồn nào có khoá thì từ chối, không gọi mạng. Khoá không bao giờ nằm trong câu trả về.
 */
export async function thuNgay(): Promise<KetQuaForm> {
  const env = docBienKhoa()
  const khoa = trangThaiKhoa(env)
  if (!CAC_NGUON_THU.some((ma) => khoa[ma].co)) return { loi: HUONG_DAN_KHOA[0], chiTiet: HUONG_DAN_KHOA.slice(1) }
  try {
    const ngay = homNay()
    const ketQua = await thuMoiNguon(khoWeb(), gocTho(), env, ngay)
    const daChay = ketQua.filter((x) => x.kq !== null)
    const chiTiet = ketQua.flatMap((x) => dongBaoCaoNguon(x, ngay).map((d) => d.trim()))
    if (daChay.length === 0 && !ketQua.some((x) => x.loi !== null)) {
      return { loi: 'Nguồn có khoá chưa có mục tiêu nào đang chạy. Thêm mục tiêu ở form bên dưới rồi bấm lại.', chiTiet }
    }
    const soFile = daChay.reduce((n, x) => n + (x.kq?.file.length ?? 0), 0)
    const nap = soFile > 0 ? await voiKhoa(gocTho(), 'nap', () => napThiTruong(khoStore(), nguonFileTho()), CHO_NAP_MS) : null
    revalidatePath('/', 'layout')
    if (nap) chiTiet.push(`Đã nạp ${nap.daNap} file mới, ${nap.choXem} lô chờ bạn xem, ${nap.loi} file hỏng.`)
    const biChan = daChay.filter((x) => x.kq?.trangThai === 'bi_chan').map((x) => x.ten)
    const canSua = daChay.filter((x) => x.kq?.trangThai === 'bi_tu_choi').map((x) => x.ten)
    const hetTran = daChay.filter((x) => x.kq?.trangThai === 'het_tran').map((x) => x.ten)
    const dau = [
      'Đã chạy xong lượt thu.',
      biChan.length > 0 ? `${biChan.join(', ')} đã từ chối một lượt: nguồn đó nghỉ tới hết hôm nay.` : null,
      canSua.length > 0 ? `${canSua.join(', ')} từ chối vì khoá, tiền hoặc quyền: xem lý do bên dưới, sửa xong bấm lại được ngay.` : null,
      hetTran.length > 0 ? `${hetTran.join(', ')} đã chạm trần lượt gọi của hôm nay.` : null,
    ]
      .filter(Boolean)
      .join(' ')
    const tongGoi = daChay.reduce((n, x) => n + (x.kq?.daGoi ?? 0), 0)
    const conCho = daChay.reduce((n, x) => n + (x.kq?.conCho ?? 0), 0)
    return {
      xong: `${dau} ${tongGoi} lượt gọi, ${soFile} file thô, còn ${conCho} mục chờ.`,
      chiTiet,
      xemTiep: nap && nap.choXem > 0 ? { nhan: 'Mở trang Nạp dữ liệu để xem lô đang chờ', duongDan: '/thi-truong/lan-nap' } : undefined,
    }
  } catch (loi) {
    return { loi: loiKhongLuongTruoc('Thu dữ liệu', loi) }
  }
}
