import { chuanHoaTenMien } from './apify'
import { nguonThuMacDinh, viewNguonThu, trangThaiKhoa } from './luotThu'
import { demChuDe, docDuLieuChuDe } from './chuDe'
import { chapNhanLo, napThiTruong, tuChoiLo } from './nap'
import type { SoViecCho } from './nganSach'
import { boQuaCum, gopCum, theoDoiCum, xoaChuDe } from './thaoTacChuDe'
import { capNhatKetQua } from './quyetDinh'
import { kiemTraMucTieu, nguonEtsyMacDinh, viewKeHoach } from './viewKeHoach'
import { viewThuHang } from './viewThuHang'
import { NGUON_THUONG_DUNG, soTrongKho, viewNguon } from './viewNguon'
import { goiYBangChung, kiemTraFormQuyetDinh, viewQuyetDinh } from './viewQuyetDinh'
import { viewChiTietTiem } from './viewTiem'
import { viewTongQuan } from './viewTongQuan'
import {
  chiSoMuaCuaCum,
  demTuTrongTieuDe,
  docDanhSachThuongHieu,
  ganCoMoiCum,
  khoangGia,
  lichSuCuaMau,
  luotTimTheoNguon,
  mauTuNhienGanNhat,
  thayDoiLuotTim,
} from './phanTich'
import type { KhoStore } from './store'
import type { FileSource } from './types'

// Tự kiểm: nạp bộ mẫu kèm trong app (mau/market-en) vào một kho TRỐNG rồi so từng con số
// với con số các bài học đã nêu. Kho trả đúng các số này thì bộ nạp và các phép tính đang chạy đúng.

export interface PhepKiem {
  ten: string
  mongDoi: string
  thayDuoc: string
  dat: boolean
}

const CUM = 'beeswax candle'
const CUM_MUA = 'christmas gift candle'
const NGUON_QUANG_CAO = 'tu-khoa-quang-cao'
const NGUON_SAN = 'tu-khoa-san'

function motChuSo(x: number | null | undefined): string {
  return x === null || x === undefined ? 'không tính được' : x.toFixed(1)
}

/**
 * Chạy toàn bộ phép kiểm trên một kho trống.
 * `store` phải chưa có dữ liệu; `source` trỏ vào bộ mẫu market-en; `thuongHieu` là nội dung thuong-hieu.txt.
 * `soViec` là sổ việc đang chờ của kho đó (bảng ViecChoThu): có thì kiểm cả lớp ghi của bảng này.
 */
export async function chayTuKiem(store: KhoStore, source: FileSource, thuongHieu = '', soViec?: SoViecCho): Promise<PhepKiem[]> {
  const ra: PhepKiem[] = []
  const kiem = (ten: string, mongDoi: string | number, thayDuoc: string | number | null | undefined) => {
    const a = String(mongDoi)
    const b = thayDuoc === null || thayDuoc === undefined ? 'không có' : String(thayDuoc)
    ra.push({ ten, mongDoi: a, thayDuoc: b, dat: a === b })
  }

  // Bài 3: nạp 01/12 tới 05/12
  const lan1 = await napThiTruong(store, source, { den: '2026-12-05' })
  const fileTiem = lan1.chiTiet.filter((x) => x.nguon === 'tiem' && x.ketQua === 'ok')
  kiem('Nạp tới 05/12: số file tiệm', 14, fileTiem.length)
  kiem('Nạp tới 05/12: số dòng ảnh chụp', 106, (await store.danhSachAnhChup()).length)
  const sanPham = await store.danhSachSanPhamTiem()
  const lanDau = (ma: string) => sanPham.find((x) => x.maSanPham === ma)?.lanDauThay
  kiem('Sản phẩm mới P109: ngày thấy lần đầu', '2026-12-02', lanDau('P109'))
  kiem('Sản phẩm mới P207: ngày thấy lần đầu', '2026-12-04', lanDau('P207'))
  kiem('Sản phẩm mới P308: ngày thấy lần đầu', '2026-12-05', lanDau('P308'))
  const moi = sanPham
    .filter((x) => x.lanChupTruoc !== null)
    .map((x) => x.maSanPham)
    .sort()
  kiem('Chỉ ba sản phẩm được tính là mới', 'P109, P207, P308', moi.join(', '))

  // Nạp lại lần hai: mọi file bị bỏ qua theo mã băm
  const lan2 = await napThiTruong(store, source, { den: '2026-12-05' })
  kiem('Nạp lần hai: số file nạp thêm', 0, lan2.daNap + lan2.loi + lan2.choXem)
  kiem('Nạp lần hai: số file bị bỏ qua', lan1.chiTiet.length, lan2.boQua)
  kiem('Nạp lần hai: số dòng ảnh chụp không đổi', 106, (await store.danhSachAnhChup()).length)

  // Bài 4 và 5: nạp nốt tới 08/12
  await napThiTruong(store, source, { den: '2026-12-08' })
  const lanNap = (await store.danhSachLanNap()).filter((x) => x.nguon === 'tiem')
  const ngay6 = lanNap.filter((x) => x.ngayThu === '2026-12-06')
  kiem(
    'Ngày 06/12: số dòng nhận',
    21,
    ngay6.reduce((n, x) => n + x.soDong, 0),
  )
  kiem(
    'Ngày 06/12: số dòng loại',
    3,
    ngay6.reduce((n, x) => n + x.soLoai, 0),
  )
  const lyDo = (await store.danhSachDongBiLoai()).map((x) => `dòng ${x.soDong} ${x.lyDo}`)
  kiem('Ngày 06/12: lý do loại', 'dòng 4 gia_duoi_nguong, dòng 6 gia_tren_nguong, dòng 10 khac_tiem', lyDo.join(', '))
  const cuaFile = (ngay: string, tiem: string) =>
    lanNap.find((x) => x.ngayThu === ngay && x.file.endsWith(`/${tiem}.csv`))
  const t03 = cuaFile('2026-12-07', 'T03')
  kiem('File T03 ngày 07/12 (trang chặn)', 'loi: không phải bảng số', t03 ? `${t03.ketQua}: ${t03.thongBaoLoi}` : null)
  const anhT03 = await store.danhSachAnhChup({ maTiem: 'T03', ngay: '2026-12-07' })
  kiem('File T03 ngày 07/12: số dòng ảnh chụp', 0, anhT03.length)
  const t01 = cuaFile('2026-12-07', 'T01')
  kiem('Lô T01 ngày 07/12 bị giữ lại', 'cho_xem', t01?.ketQua)
  kiem('Lô T01 ngày 07/12: lý do', 'so_dong_tut: 8 dòng xuống 3 dòng', t01?.thongBaoLoi)
  const anhT01 = await store.danhSachAnhChup({ maTiem: 'T01', ngay: '2026-12-07' })
  kiem('Lô T01 ngày 07/12: số dòng ảnh chụp', 0, anhT01.length)
  const t02 = cuaFile('2026-12-08', 'T02')
  kiem('Lô T02 ngày 08/12 bị giữ lại', 'cho_xem', t02?.ketQua)
  kiem('Lô T02 ngày 08/12: lý do', 'trung_vi_nhay: soDanhGia từ 61 lên 744', t02?.thongBaoLoi)

  // Bài 6: lượt tìm hai nguồn, không cộng
  const luotTim = await store.danhSachLuotTim()
  const thang10 = luotTimTheoNguon(luotTim, CUM, '2026-10')
  kiem(`"${CUM}" tháng 10: số dòng (mỗi nguồn một dòng, không có dòng cộng)`, 2, thang10.length)
  kiem(`"${CUM}" tháng 10, nguồn quảng cáo`, 2400, thang10.find((x) => x.nguon === NGUON_QUANG_CAO)?.luotTim)
  kiem(`"${CUM}" tháng 10, nguồn sàn`, 1900, thang10.find((x) => x.nguon === NGUON_SAN)?.luotTim)
  const tangQuangCao = thayDoiLuotTim(luotTim, CUM, NGUON_QUANG_CAO, '2026-08', '2026-10')
  const tangSan = thayDoiLuotTim(luotTim, CUM, NGUON_SAN, '2026-08', '2026-10')
  kiem(`"${CUM}" tháng 8 → 10, quảng cáo: tăng %`, '20.0', motChuSo(tangQuangCao?.phanTram))
  kiem(`"${CUM}" tháng 8 → 10, sàn: tăng %`, '26.7', motChuSo(tangSan?.phanTram))
  const mua = chiSoMuaCuaCum(luotTim, CUM_MUA, NGUON_QUANG_CAO, '2025-12')
  kiem(`Chỉ số mùa tháng 12 của "${CUM_MUA}"`, '5.5', motChuSo(mua))

  // Bài 7: lịch sử thứ hạng
  const thuHang = await store.danhSachThuHang()
  const p109 = lichSuCuaMau(thuHang, CUM, 'P109').filter((x) => x.trangThai !== 'ngoai_10_o')
  const khoang = p109.length ? `${p109[0].ngay} tới ${p109[p109.length - 1].ngay}` : null
  kiem('P109: các ngày có mặt', '2026-12-02 tới 2026-12-07', khoang)
  kiem('P109: ô theo ngày', '9, 8, 6, 6, 5, 4', p109.map((x) => x.o).join(', '))
  kiem('P109: vị trí tự nhiên theo ngày', '9, 8, 6, 5, 4, 3', p109.map((x) => x.viTriTuNhien).join(', '))
  const p308 = lichSuCuaMau(thuHang, CUM, 'P308').filter((x) => x.trangThai !== 'ngoai_10_o')
  kiem('P308: số lần xuất hiện', 3, p308.length)
  kiem('P308: số lần là quảng cáo', 3, p308.filter((x) => x.trangThai === 'quang_cao').length)

  // Bài 8: học mẫu
  const ganNhat = mauTuNhienGanNhat(thuHang, CUM)
  kiem('Lần chụp tìm kiếm gần nhất', '2026-12-07', ganNhat.ngay)
  kiem('Ngày 07/12: số mẫu tự nhiên', 9, ganNhat.mau.length)
  const dem = demTuTrongTieuDe(ganNhat.mau, ['pure', 'honeycomb', 'handmade'])
  for (const tu of ['pure', 'honeycomb', 'handmade']) {
    kiem(`Tiêu đề có "${tu}": số mẫu`, 3, dem.find((x) => x.cum === tu)?.soMau)
  }
  kiem('Ngày 07/12: giá trung vị (cent)', 1850, khoangGia(ganNhat.mau).trungVi)
  const co = ganCoMoiCum(luotTim, thuHang, docDanhSachThuongHieu(thuongHieu))
  kiem('Cụm mang cờ thương hiệu', 'duskglow scented candle', co.thuongHieu.join(', '))

  // ---- Các trang và form (vòng 2): chạy trên chính kho này, nên cũng kiểm lớp ghi của kho thật ----
  const tongQuan = viewTongQuan(await store.danhSachTiem(), await store.danhSachLanNap(), sanPham, [], '2026-12-08')
  kiem('Tổng quan ngày 08/12: tiệm, lô chờ xem, sản phẩm mới 7 ngày', '3, 2, 3', `${tongQuan.soTiem}, ${tongQuan.soLoChoXem}, ${tongQuan.soSanPhamMoi7Ngay}`)
  const trongKho = soTrongKho(await store.danhSachLanNap(), luotTim, '2026-12-08')
  kiem(
    'Dòng lượt tìm đang có, hai nguồn không cộng',
    '72 và 18',
    `${trongKho.find((x) => x.ma === NGUON_QUANG_CAO)?.soDong} và ${trongKho.find((x) => x.ma === NGUON_SAN)?.soDong}`,
  )

  // Duyệt lô chờ xem (bài 5)
  if (t01) await chapNhanLo(store, source, t01.id)
  if (t02) await tuChoiLo(store, t02.id)
  const demNgay = await store.demAnhChupTheoNgay()
  kiem('Chấp nhận lô T01 ngày 07/12: số dòng vào ảnh chụp', 3, demNgay.find((x) => x.maTiem === 'T01' && x.ngay === '2026-12-07')?.soSanPham)
  const saoDuyet = await store.danhSachLanNap()
  kiem('Từ chối lô T02 ngày 08/12: kết quả', 'tu_choi', saoDuyet.find((x) => x.id === t02?.id)?.ketQua)
  kiem('Từ chối lô T02 ngày 08/12: số dòng ảnh chụp', 0, (await store.danhSachAnhChup({ maTiem: 'T02', ngay: '2026-12-08' })).length)
  const napLai = await napThiTruong(store, source, { den: '2026-12-08' })
  kiem('Nạp lại sau khi duyệt: không hỏi lại lô nào', 0, napLai.choXem + napLai.daNap)
  const anhTuan = await store.danhSachAnhChup({ tuNgay: '2026-12-07', denNgay: '2026-12-08' })
  kiem('Ảnh chụp trong khoảng 07/12 tới 08/12', 26, anhTuan.length)
  const chiTiet = viewChiTietTiem('T01', await store.danhSachAnhChup({ maTiem: 'T01' }), await store.danhSachSanPhamTiem('T01'), saoDuyet, '2026-12-06')
  kiem('Trang tiệm T01 ngày 06/12: chưa kết luận sản phẩm nào biến mất', 0, chiTiet.bienMat.length)

  // Form tiệm, mẫu kiểm tay, bảng nguồn
  await store.luuTiem({ ma: 'tu-kiem-web', ten: 'Tiệm web riêng (tự kiểm)', san: 'khac', maNgoai: 'https://vi-du.test', ghiChu: 'dòng thử của tự kiểm' })
  const tiemMoi = await store.timTiem('tu-kiem-web')
  kiem('Thêm tiệm sàn khác: đọc lại', 'khac | https://vi-du.test | dòng thử của tự kiểm', tiemMoi ? `${tiemMoi.san} | ${tiemMoi.maNgoai} | ${tiemMoi.ghiChu}` : null)
  const motAnh = anhTuan[0]
  await store.themKiemTay({ lanNapId: motAnh.lanNapId, soDong: 0, maSanPham: motAnh.maSanPham, ketQua: 'khop', nguoi: 'tự kiểm', luc: '2026-12-08T02:00:00.000Z' })
  const kiemTay = await store.danhSachKiemTay()
  kiem('Ghi một lần kiểm tay: đọc lại', `${motAnh.maSanPham} khop`, kiemTay.length === 1 ? `${kiemTay[0].maSanPham} ${kiemTay[0].ketQua}` : `${kiemTay.length} dòng`)
  for (const n of [...NGUON_THUONG_DUNG, nguonEtsyMacDinh()]) {
    await store.luuNguon(n)
  }
  await store.luuNguon({ ...nguonEtsyMacDinh(), dangDung: false, tranLuotNgay: 6 })
  const bangNguon = viewNguon(await store.danhSachNguon())
  kiem('Năm nguồn tiết kiệm đang dùng: cent mỗi tháng và phút mỗi tuần', '0 và 45', `${bangNguon.tongChiPhiThang} và ${bangNguon.tongPhutMoiTuan}`)
  kiem('Bảng nguồn: số dòng, số đang dùng', '6, 5', `${bangNguon.dong.length}, ${bangNguon.soDangDung}`)

  // Sổ quyết định (bài 9): bằng chứng chép từ kho, kết quả tính từ ngưỡng viết trước
  const bangChung = goiYBangChung(CUM, { luotTim, thuHang, sanPham: await store.danhSachSanPhamTiem() }, '2026-12-08')
  kiem('Bằng chứng kho có cho "' + CUM + '": các loại', 'luot_tim, luot_tim, cua_hang_khac, ban_chay', bangChung.map((b) => b.loai).join(', '))
  kiem('Bằng chứng bán chạy', 'P109 lên vị trí tự nhiên từ 9 tới 3 trong 6 lần chụp, đánh giá +10', bangChung.find((b) => b.loai === 'ban_chay')?.moTa)
  const form = { ma: 'QD-009', ngay: '2026-12-08', tuKhoa: CUM, hanhDong: 'lam_thu', ghiChu: 'Làm thử một mẫu', nguongDat: '10', ngayXemLai: '2027-01-07', bangChung }
  const thieu = kiemTraFormQuyetDinh({ ...form, nguongDat: '' })
  kiem('Quyết định làm thử thiếu ngưỡng đạt', 'bị từ chối', thieu.ok ? 'được nhận' : 'bị từ chối')
  const du = kiemTraFormQuyetDinh(form)
  if (du.ok) {
    await store.themQuyetDinh(du.quyetDinh)
    const toiHan = viewQuyetDinh(await store.danhSachQuyetDinh(), '2027-01-10').toiHan
    kiem('Ngày 10/01/2027: quyết định tới hạn xem lại', 'QD-009, 4 dòng bằng chứng', toiHan.map((q) => `${q.ma}, ${q.bangChung.length} dòng bằng chứng`).join('; '))
    const sau = capNhatKetQua(du.quyetDinh, 13)
    const luu = await store.ghiKetQuaQuyetDinh('QD-009', 13, sau.ketQua ?? 'khong_dat')
    kiem('Điền 13 đơn với ngưỡng 10', 'dat, ngưỡng vẫn 10', `${luu.ketQua}, ngưỡng vẫn ${luu.nguongDat}`)
  } else {
    kiem('Ghi quyết định QD-009', 'được nhận', du.loi)
  }

  // Mục tiêu thu (bài 10)
  await store.luuMucTieu({ ma: 'M01', nguon: 'etsy', ten: CUM, loai: 'tim-kiem', nong: true, lanThuCuoi: '2026-12-07', tamDung: false })
  await store.luuMucTieu({ ma: 'M02', nguon: 'etsy', ten: CUM_MUA, loai: 'tim-kiem', nong: false, lanThuCuoi: null, tamDung: false })
  await store.luuMucTieu({ ma: 'M01', nguon: 'etsy', ten: CUM, loai: 'tim-kiem', nong: true, lanThuCuoi: null, tamDung: true })
  const mucTieu = await store.danhSachMucTieu()
  const keHoach = viewKeHoach(mucTieu, [], (await store.danhSachNguon()).find((n) => n.ma === 'etsy') ?? null)
  kiem('Sửa mục tiêu không đổi ngày thu xong gần nhất', '2026-12-07', mucTieu.find((m) => m.ma === 'M01')?.lanThuCuoi)
  kiem('Kế hoạch thu: trần và các mục được gọi (mục tạm dừng bị bỏ)', '6: M02', `${keHoach.tran}: ${keHoach.keHoach.map((m) => m.ma).join(', ')}`)

  // ---- Hai bộ thu trả phí (vòng 3): cột sàn của thứ hạng, tiệm Shopify, nguồn và mục tiêu mới, sổ việc chờ ----
  const ngayCuoi = '2026-12-07'
  const truocGoogle = viewThuHang(await store.danhSachThuHang(), CUM, ngayCuoi)
  const lanTimKiem = (await store.danhSachLanNap()).find((x) => x.nguon === 'tim-kiem')
  await store.upsertThuHang({ ngay: ngayCuoi, tuKhoa: CUM, maSanPham: 'gs-tu-kiem-1', maTiem: 'tiem-google', ten: 'Dòng thử Google Shopping', o: 1, quangCao: false, viTriTuNhien: 1, gia: 2100, soDanhGia: null, lanNapId: lanTimKiem?.id ?? 1, san: 'google-shopping' })
  const thuHangSau = await store.danhSachThuHang()
  const dongGoogle = thuHangSau.find((x) => x.maSanPham === 'gs-tu-kiem-1')
  kiem('Dòng thứ hạng Google Shopping: cột sàn đọc lại', 'google-shopping', dongGoogle?.san)
  const etsySau = viewThuHang(thuHangSau, CUM, ngayCuoi)
  const googleSau = viewThuHang(thuHangSau, CUM, ngayCuoi, 'google-shopping')
  kiem('Thứ hạng Etsy của cụm không đổi khi có dòng Google Shopping', `etsy: ${truocGoogle.mau.length} mẫu`, `${etsySau.san}: ${etsySau.mau.length} mẫu`)
  kiem('Thứ hạng Google Shopping của cụm đứng riêng', 'google-shopping: gs-tu-kiem-1', `${googleSau.san}: ${googleSau.mau.map((m) => m.maSanPham).join(', ')}`)
  kiem('Dòng thứ hạng cũ không ghi sàn', 0, thuHangSau.filter((x) => x.maSanPham !== 'gs-tu-kiem-1' && (x.san ?? 'etsy') !== 'etsy').length)

  await store.luuTiem({ ma: 'tu-kiem-shopify', ten: 'Tiệm Shopify (tự kiểm)', san: 'shopify', maNgoai: chuanHoaTenMien('www.vi-du-shop.test/collections/all'), ghiChu: null })
  const tiemShopify = await store.timTiem('tu-kiem-shopify')
  kiem('Thêm tiệm sàn shopify: đọc lại', 'shopify | https://www.vi-du-shop.test', tiemShopify ? `${tiemShopify.san} | ${tiemShopify.maNgoai}` : null)
  await store.luuNguon(nguonThuMacDinh('dataforseo'))
  await store.luuNguon(nguonThuMacDinh('apify'))
  await store.luuNguon(nguonThuMacDinh('brightdata'))
  const cacTiem = await store.danhSachTiem()
  const mucMoi = [
    kiemTraMucTieu({ ma: 'M03', nguon: 'dataforseo', loai: 'tim-kiem', ten: CUM, nong: false, tamDung: false }, cacTiem),
    kiemTraMucTieu({ ma: 'M04', nguon: 'dataforseo', loai: 'luot-tim', ten: '', nong: false, tamDung: false }, cacTiem),
    kiemTraMucTieu({ ma: 'M05', nguon: 'apify', loai: 'tiem', ten: 'tu-kiem-shopify', nong: false, tamDung: false }, cacTiem),
    kiemTraMucTieu({ ma: 'M07', nguon: 'brightdata', loai: 'tiem', ten: 'tu-kiem-shopify', nong: false, tamDung: true }, cacTiem),
  ]
  for (const m of mucMoi) {
    if (m.ok) await store.luuMucTieu(m.mucTieu)
  }
  const mucSau = await store.danhSachMucTieu()
  kiem('Mục tiêu của ba nguồn trả phí: đọc lại', 'M03 dataforseo tim-kiem, M04 dataforseo luot-tim, M05 apify tiem, M07 brightdata tiem', mucSau.filter((m) => m.nguon !== 'etsy').map((m) => `${m.ma} ${m.nguon} ${m.loai}`).join(', '))
  kiem('Tiệm không khai là Shopify không đặt được làm mục tiêu Apify', 'bị từ chối', kiemTraMucTieu({ ma: 'M06', nguon: 'apify', loai: 'tiem', ten: 'tu-kiem-web', nong: false, tamDung: false }, cacTiem).ok ? 'được nhận' : 'bị từ chối')
  const viecCho = { ma: 'viec-tu-kiem', nguon: 'dataforseo', mucTieu: 'M03', tuKhoa: CUM, ngayDang: '2026-12-08', luc: '2026-12-08T03:00:00.000Z' }
  if (soViec) {
    await soViec.them(viecCho)
    await soViec.them(viecCho)
    const doc = await soViec.danhSach('dataforseo')
    kiem('Sổ việc chờ: ghi hai lần một việc, đọc lại', 'viec-tu-kiem M03 2026-12-08', doc.map((v) => `${v.ma} ${v.mucTieu} ${v.ngayDang}`).join('; '))
  }
  const khoi = viewNguonThu(mucSau, [], await store.danhSachNguon(), soViec ? await soViec.danhSach('dataforseo') : [], trangThaiKhoa({}))
  kiem(
    'Bốn khối nguồn thu khi chưa có khoá nào: trần ngày và số mục tiêu',
    'etsy chưa khoá 6 (2 mục), dataforseo chưa khoá 100 (2 mục), apify chưa khoá 10 (1 mục), brightdata chưa khoá 100 (1 mục)',
    khoi.map((k) => `${k.ma} ${k.khoa.co ? 'có khoá' : 'chưa khoá'} ${k.tran} (${k.soMucTieu} mục)`).join(', '),
  )
  if (soViec) {
    await soViec.xoa('viec-tu-kiem')
    kiem('Sổ việc chờ: lấy xong thì xoá', 0, (await soViec.danhSach('dataforseo')).length)
  }

  // Chủ đề mẫu: số mong đợi đếm tay từ lần chụp gần nhất của ba tiệm mẫu (T01 08/12, T02 07/12, T03 08/12).
  const doChuDe = async () => {
    const [d] = demChuDe(await docDuLieuChuDe(store, '2026-12-08'), '2026-12-08').dong
    return d ? `${d.ten}: ${d.soTiemCo}/${d.soTiemTinh} tiệm, ${d.soMauDangCo} mẫu, ${d.moi30} mới, giữa ${d.giaGiua}` : 'không có chủ đề nào'
  }
  await theoDoiCum(store, 'scented candles', [], '2026-12-08')
  kiem('Chủ đề "scented candles": số tiệm, số mẫu, mẫu mới, giá giữa', 'scented candles: 3/3 tiệm, 13 mẫu, 0 mới, giữa 1650', await doChuDe())
  await boQuaCum(store, CUM)
  await gopCum(store, 'Scented Candles', CUM, [])
  kiem('Gộp "' + CUM + '" (đang bị bỏ qua) vào chủ đề', 'scented candles: 3/3 tiệm, 16 mẫu, 3 mới, giữa 1675', await doChuDe())
  const lanHai = await theoDoiCum(store, 'Beeswax Candles', [], '2026-12-08')
  kiem('Theo dõi một cụm đã thuộc chủ đề khác', 'bị từ chối', lanHai.loi ? 'bị từ chối' : 'được nhận')
  const chuDe = (await store.danhSachChuDe())[0]
  if (chuDe) await xoaChuDe(store, chuDe.id)
  kiem('Xoá chủ đề: chủ đề và cụm còn lại', '0 và 0', `${(await store.danhSachChuDe()).length} và ${(await store.danhSachCumChuDe()).length}`)
  await store.luuTiem({ ma: 'tu-kiem-web', ten: 'Tiệm web riêng (tự kiểm)', san: 'khac', maNgoai: null, motPhan: true })
  await store.luuTiem({ ma: 'tu-kiem-web', ten: 'Tiệm web riêng (tự kiểm)', san: 'khac', maNgoai: null })
  kiem('Dấu "chỉ thấy một phần" còn sau khi lưu tiệm lần nữa', 'true', String((await store.timTiem('tu-kiem-web'))?.motPhan))
  const mau = (await store.danhSachSanPhamTiem('T01'))[0]
  if (mau) await store.upsertSanPhamTiem({ ...mau, ngayDang: '2026-11-20' })
  kiem('Ngày đăng của một sản phẩm: đọc lại', '2026-11-20', (await store.danhSachSanPhamTiem('T01'))[0]?.ngayDang)

  return ra
}

/** In kết quả thành từng dòng OK / HỎNG, dòng cuối là tổng kết. */
export function inTuKiem(phep: PhepKiem[]): { dong: string[]; soDat: number; tong: number } {
  const dong = phep.map((p) => {
    if (p.dat) return `OK    ${p.ten}: ${p.thayDuoc}`
    return `HỎNG  ${p.ten}: thấy ${p.thayDuoc}, phải là ${p.mongDoi}`
  })
  const soDat = phep.filter((p) => p.dat).length
  dong.push(`Kho chạy đúng: ${soDat}/${phep.length} phép kiểm.`)
  return { dong, soDat, tong: phep.length }
}
