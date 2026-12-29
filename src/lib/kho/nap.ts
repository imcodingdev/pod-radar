import { createHash } from 'node:crypto'
import { CAU_HINH_KHO } from './cauHinh'
import { docCsv, docCsvThanhBanGhi } from './csv'
import { docChu, docNgay, docSo, kiemTraDongTiem } from './kiemDong'
import type { KhoStore } from './store'
import type { AnhChupSanPhamRecord, FileSource, KetQuaNap, LanNapRecord, NguonFile, NguonTho } from './types'

export interface NapOptions {
  /** Chỉ nạp file có ngày thu tới ngày này (gồm cả ngày này), dạng 2026-12-05. */
  den?: string
  /** Xử lý lại file đã có dấu, cập nhật dòng LanNap cũ thay vì thêm dòng mới. */
  napLai?: boolean
  /** Chỉ nạp một file: đường dẫn tính từ thư mục thi-truong-tho, hoặc tên file. */
  file?: string
}

export interface KetQuaFile {
  file: string
  nguon: NguonTho
  ngayThu: string
  /** 'bo_qua' = đã nạp rồi (trùng mã băm), không làm gì. */
  ketQua: KetQuaNap | 'bo_qua'
  soDong: number
  soLoai: number
  thongBao: string | null
}

export interface KetQuaNapTong {
  daNap: number
  boQua: number
  loi: number
  choXem: number
  soDongAnh: number
  chiTiet: KetQuaFile[]
}

export const KHONG_PHAI_BANG_SO = 'không phải bảng số'

const TIEU_DE: Record<NguonTho, string[]> = {
  tiem: ['maTiem', 'maSanPham', 'ten', 'gia', 'soDanhGia', 'banChay'],
  'tim-kiem': ['tuKhoa', 'viTri', 'maSanPham', 'maTiem', 'ten', 'gia', 'soDanhGia', 'quangCao'],
  'tu-khoa': ['tuKhoa', 'thang', 'luotTim'],
}

export { docSo, kiemTraDongTiem }

function docCoKhong(o: string | undefined): boolean | null {
  const chu = docChu(o)
  if (chu === 'co') return true
  if (chu === 'khong') return false
  return null
}

function trungVi(xs: number[]): number | null {
  if (xs.length === 0) return null
  const a = [...xs].sort((x, y) => x - y)
  const m = Math.floor(a.length / 2)
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2
}

export function bamNoiDung(noiDung: string): string {
  return createHash('sha256').update(noiDung).digest('hex')
}

/**
 * Mã băm dùng để nhận ra file đã nạp.
 * - tu-khoa: chỉ băm nội dung, đúng như bài 3.
 * - tiem, tim-kiem: băm kèm ngày thu và tên file. Hai ngày liền nhau một tiệm không đổi gì
 *   sẽ cho hai file giống hệt nhau; chỉ băm nội dung thì ngày sau bị bỏ qua và thành "thiếu ảnh chụp".
 */
export function bamFile(file: Pick<NguonFile, 'nguon' | 'ngayThu' | 'ten'>, noiDung: string): string {
  if (file.nguon === 'tu-khoa') return bamNoiDung(noiDung)
  return bamNoiDung(`${file.nguon}/${file.ngayThu}/${file.ten}\n${noiDung}`)
}

/** File có đúng dòng tiêu đề của nguồn không. Trang chặn, trang lỗi sẽ trượt ở đây. */
export function laBangSo(noiDung: string, nguon: NguonTho): boolean {
  const dongDau = docCsv(noiDung)[0] ?? []
  const tieuDe = dongDau.map((x) => x.trim())
  return TIEU_DE[nguon].every((ten, i) => tieuDe[i] === ten)
}

export interface Lo {
  soDong: number
  soLoai: number
  gia: number[]
  soDanhGia: number[]
}

/** Kiểm cả lô (bài 5): so với lô hợp lệ liền trước của cùng tiệm. null = lô ổn. */
export function soSanhLo(truoc: Lo | null, nay: Lo): string | null {
  if (nay.soLoai > CAU_HINH_KHO.tiLeLoaiLo * (nay.soDong + nay.soLoai)) {
    return `loai_qua_nhieu: loại ${nay.soLoai} trên ${nay.soDong + nay.soLoai} dòng`
  }
  if (!truoc || truoc.soDong < CAU_HINH_KHO.dongToiThieuSoSanh) return null
  if (nay.soDong < CAU_HINH_KHO.tiLeGiamLo * truoc.soDong) {
    return `so_dong_tut: ${truoc.soDong} dòng xuống ${nay.soDong} dòng`
  }
  for (const cot of ['gia', 'soDanhGia'] as const) {
    const a = trungVi(truoc[cot])
    const b = trungVi(nay[cot])
    if (a === null || b === null || a <= 0) continue
    if (b > CAU_HINH_KHO.tiLeNhayTrungVi * a) return `trung_vi_nhay: ${cot} từ ${a} lên ${b}`
    if (b < a / CAU_HINH_KHO.tiLeNhayTrungVi) return `trung_vi_nhay: ${cot} từ ${a} xuống ${b}`
  }
  return null
}

interface KetQuaMotFile {
  ketQua: KetQuaNap
  soDong: number
  soLoai: number
  thongBao: string | null
  /** Mã sản phẩm có mặt trong file tiệm, kể cả dòng bị loại vì giá. */
  coMat?: Set<string>
}

const DANG_DO = 'đang nạp dở'

/** Tạo dòng LanNap cho file, hoặc đặt lại dòng cũ khi --nap-lai. */
async function moLanNap(
  store: KhoStore,
  file: NguonFile,
  maBam: string,
  cu: LanNapRecord | null,
): Promise<LanNapRecord> {
  const dau = {
    nguon: file.nguon,
    file: file.duongDan,
    maBam,
    ngayThu: file.ngayThu,
    napLuc: new Date().toISOString(),
    soDong: 0,
    soLoai: 0,
    ketQua: 'loi' as KetQuaNap,
    thongBaoLoi: DANG_DO,
  }
  if (cu) {
    await store.xoaDongBiLoai(cu.id)
    return store.suaLanNap(cu.id, dau)
  }
  return store.taoLanNap(dau)
}

async function dongLanNap(store: KhoStore, id: number, kq: KetQuaMotFile): Promise<KetQuaMotFile> {
  await store.suaLanNap(id, {
    soDong: kq.soDong,
    soLoai: kq.soLoai,
    ketQua: kq.ketQua,
    thongBaoLoi: kq.thongBao,
  })
  return kq
}

/** Chỉ nhận đường dẫn web: ô này thành link bấm được trên trang. */
function docDuongDan(o: string | undefined): string | null {
  const u = docChu(o)
  return u !== null && /^https?:\/\//i.test(u) ? u : null
}

async function napTiem(
  store: KhoStore,
  file: NguonFile,
  noiDung: string,
  lan: LanNapRecord,
  /** Người dùng đã xem lô và bấm Chấp nhận: bỏ phép kiểm cả lô, phép kiểm từng dòng vẫn chạy. */
  boQuaKiemLo = false,
): Promise<KetQuaMotFile> {
  const maTiem = file.ten.replace(/\.csv$/i, '')
  const ngayThu = file.ngayThu
  const kiem = docCsvThanhBanGhi(noiDung).map((d, i) => ({
    d,
    soDong: i + 2, // dòng 1 là tiêu đề
    lyDo: kiemTraDongTiem(d, maTiem),
  }))
  const tot = kiem.filter((x) => x.lyDo === null)
  const xau = kiem.filter((x) => x.lyDo !== null)

  const truoc = await store.timLanHopLeTruoc(maTiem, ngayThu)
  const anhTruoc = truoc ? await store.danhSachAnhChup({ maTiem, ngay: truoc.ngay }) : []
  const loTruoc: Lo | null = truoc
    ? {
        soDong: truoc.soDong,
        soLoai: 0,
        gia: anhTruoc.map((x) => x.gia),
        soDanhGia: anhTruoc.flatMap((x) => (x.soDanhGia === null ? [] : [x.soDanhGia])),
      }
    : null
  const loNay: Lo = {
    soDong: tot.length,
    soLoai: xau.length,
    gia: tot.map((x) => Number(x.d.gia)),
    soDanhGia: tot.flatMap((x) => {
      const n = docSo(x.d.soDanhGia)
      return n === null ? [] : [n]
    }),
  }
  const lyDoLo = boQuaKiemLo ? null : soSanhLo(loTruoc, loNay)
  if (lyDoLo) {
    // Giữ lại chờ người xem: không ghi ảnh chụp, không cập nhật SanPhamTiem.
    return { ketQua: 'cho_xem', soDong: 0, soLoai: xau.length, thongBao: lyDoLo }
  }

  await store.damBaoTiem(maTiem)
  for (const x of xau) {
    await store.themDongBiLoai({
      lanNapId: lan.id,
      soDong: x.soDong,
      noiDung: Object.values(x.d).join(','),
      lyDo: x.lyDo ?? 'khac',
    })
  }

  // Lần chụp liền trước CỦA TIỆM NÀY, lấy trước khi ghi các dòng của file này.
  const ngayTruoc = await store.ngayChupLienTruoc(maTiem, ngayThu)
  const daBiet = new Map((await store.danhSachSanPhamTiem(maTiem)).map((x) => [x.maSanPham, x]))
  // Ngày đăng sớm nhất đã biết của từng mã. Nạp lại file của một ngày đã có ảnh chụp thì số của ngày đó sắp bị thay,
  // nên phải tính lại từ các ngày khác; ngày mới thì mốc trong SanPhamTiem là đủ, khỏi đọc cả lịch sử tiệm.
  const ngayDangCu = new Map<string, string>()
  const giuNgayDang = (maSanPham: string, ngay: string | null | undefined) => {
    const cu = ngayDangCu.get(maSanPham)
    if (ngay && (!cu || ngay < cu)) ngayDangCu.set(maSanPham, ngay)
  }
  if ((await store.danhSachAnhChup({ maTiem, ngay: ngayThu })).length > 0) {
    for (const x of await store.danhSachAnhChup({ maTiem })) {
      if (x.ngay !== ngayThu) giuNgayDang(x.maSanPham, x.ngayDang)
    }
  } else {
    for (const x of daBiet.values()) giuNgayDang(x.maSanPham, x.ngayDang)
  }

  for (const x of tot) {
    const d = x.d
    const anh: AnhChupSanPhamRecord = {
      ngay: ngayThu,
      maTiem,
      maSanPham: d.maSanPham,
      ten: d.ten,
      gia: Number(d.gia),
      soDanhGia: docSo(d.soDanhGia),
      banChay: docCoKhong(d.banChay),
      luotThich: docSo(d.luotThich),
      url: docDuongDan(d.url),
      tienTe: docChu(d.tienTe),
      lanNapId: lan.id,
      ngayDang: docNgay(d.ngayDang),
    }
    await store.upsertAnhChup(anh)
  }

  // Dòng bị loại vì giá vẫn cho biết sản phẩm còn trên tiệm: chỉ dời mốc cuối của mã đã biết.
  const conThay = [
    ...tot.map((x) => ({ d: x.d, duocTao: true })),
    ...xau
      .filter((x) => x.lyDo === 'thieu_gia' || x.lyDo === 'gia_duoi_nguong' || x.lyDo === 'gia_tren_nguong')
      .map((x) => ({ d: x.d, duocTao: false })),
  ]
  for (const { d, duocTao } of conThay) {
    const cu = daBiet.get(d.maSanPham)
    if (!cu && !duocTao) continue
    const moi = cu
      ? {
          ...cu,
          ten: d.ten,
          lanDauThay: ngayThu < cu.lanDauThay ? ngayThu : cu.lanDauThay,
          lanCuoiThay: ngayThu > cu.lanCuoiThay ? ngayThu : cu.lanCuoiThay,
          ngayDang: [ngayDangCu.get(d.maSanPham), docNgay(d.ngayDang)].filter((x): x is string => Boolean(x)).sort()[0] ?? null,
        }
      : {
          maTiem,
          maSanPham: d.maSanPham,
          ten: d.ten,
          lanDauThay: ngayThu,
          lanChupTruoc: ngayTruoc,
          lanCuoiThay: ngayThu,
          ngayDang: docNgay(d.ngayDang),
        }
    await store.upsertSanPhamTiem(moi)
    daBiet.set(d.maSanPham, moi)
  }

  return { ketQua: 'ok', soDong: tot.length, soLoai: xau.length, thongBao: null, coMat: new Set(conThay.map((x) => x.d.maSanPham)) }
}

/**
 * Sàn của một dòng trang kết quả tìm: cột `san` tuỳ chọn trong file thô (bộ thu Google Shopping ghi 'google-shopping').
 * File không có cột này, ô trống, hoặc ô không phải một mã gọn thì là sàn mặc định 'etsy'.
 */
export function docSanTimKiem(o: string | undefined): string {
  const chu = (o ?? '').trim().toLowerCase()
  return /^[a-z0-9][a-z0-9-]{0,39}$/.test(chu) ? chu : 'etsy'
}

async function napTimKiem(store: KhoStore, file: NguonFile, noiDung: string, lan: LanNapRecord): Promise<KetQuaMotFile> {
  const dong = docCsvThanhBanGhi(noiDung)
  let tuNhien = 0
  let soLoai = 0
  let soDong = 0
  for (const d of dong) {
    const o = docSo(d.viTri)
    const gia = docSo(d.gia)
    if (o === null || gia === null || !d.maSanPham || !d.tuKhoa) {
      soLoai += 1
      continue
    }
    const quangCao = d.quangCao === 'co'
    if (!quangCao) tuNhien += 1
    await store.upsertThuHang({
      ngay: file.ngayThu,
      tuKhoa: d.tuKhoa,
      maSanPham: d.maSanPham,
      maTiem: d.maTiem,
      ten: d.ten,
      o,
      quangCao,
      viTriTuNhien: quangCao ? null : tuNhien, // vị trí khi bỏ các ô quảng cáo
      gia,
      soDanhGia: docSo(d.soDanhGia),
      lanNapId: lan.id,
      san: docSanTimKiem(d.san),
    })
    soDong += 1
  }
  return { ketQua: 'ok', soDong, soLoai, thongBao: null }
}

/** File lượt tìm có thể kèm cột loaiSo (form nhập tay ghi); không có thì là số đo được như bài 6. */
const LOAI_SO = ['do_duoc', 'uoc_luong', 'gian_tiep']

/** Nguồn của file lượt tìm lấy từ tên file: quang-cao-*.csv hoặc san-tmdt-*.csv (và mọi tên khác). */
export function nguonLuotTim(tenFile: string): 'tu-khoa-quang-cao' | 'tu-khoa-san' {
  return tenFile.toLowerCase().startsWith('quang-cao') ? 'tu-khoa-quang-cao' : 'tu-khoa-san'
}

async function napTuKhoa(store: KhoStore, file: NguonFile, noiDung: string, lan: LanNapRecord): Promise<KetQuaMotFile> {
  const dong = docCsvThanhBanGhi(noiDung)
  const nguon = nguonLuotTim(file.ten)
  let soDong = 0
  let soLoai = 0
  for (const d of dong) {
    const luotTim = docSo(d.luotTim)
    if (luotTim === null || !d.tuKhoa || !/^\d{4}-\d{2}$/.test(d.thang)) {
      soLoai += 1 // ô trống KHÔNG thành 0 lượt tìm
      continue
    }
    await store.upsertLuotTim({
      tuKhoa: d.tuKhoa,
      nguon,
      thang: d.thang,
      luotTim,
      loaiSo: LOAI_SO.includes(d.loaiSo) ? d.loaiSo : 'do_duoc',
      ngayThu: file.ngayThu,
      lanNapId: lan.id,
    })
    soDong += 1
  }
  return { ketQua: 'ok', soDong, soLoai, thongBao: null }
}

function khopFile(file: NguonFile, canTim: string): boolean {
  const chuan = canTim.replaceAll('\\', '/').replace(/^\.\//, '').replace(/^thi-truong-tho\//, '')
  return file.duongDan === chuan || file.ten === chuan
}

/** Bộ nạp: đọc mọi file thô của nguồn file, bỏ qua file đã nạp theo mã băm, ghi vào kho. */
export async function napThiTruong(store: KhoStore, source: FileSource, options: NapOptions = {}): Promise<KetQuaNapTong> {
  let files = await source.lietKe(options.den)
  if (options.file) {
    const canTim = options.file
    files = files.filter((f) => khopFile(f, canTim))
  }
  files.sort((a, b) => a.ngayThu.localeCompare(b.ngayThu) || a.duongDan.localeCompare(b.duongDan))

  const tong: KetQuaNapTong = { daNap: 0, boQua: 0, loi: 0, choXem: 0, soDongAnh: 0, chiTiet: [] }
  for (const file of files) {
    const noiDung = await source.doc(file.duongDan)
    const maBam = bamFile(file, noiDung)
    const cu = await store.timLanNap(file.nguon, maBam)
    const chung = { file: file.duongDan, nguon: file.nguon, ngayThu: file.ngayThu }
    // Dòng da_thay: file từng có nội dung này, đổi sang nội dung khác, nay quay lại. Dòng dở: lần nạp trước bị ngắt giữa chừng.
    const phaiNapLai = cu !== null && (cu.ketQua === 'da_thay' || (cu.ketQua === 'loi' && cu.thongBaoLoi === DANG_DO))
    if (cu && !options.napLai && !phaiNapLai) {
      tong.boQua += 1
      tong.chiTiet.push({ ...chung, ketQua: 'bo_qua', soDong: cu.soDong, soLoai: cu.soLoai, thongBao: cu.thongBaoLoi })
      continue
    }

    const lan = await moLanNap(store, file, maBam, cu)
    let kq: KetQuaMotFile
    if (!laBangSo(noiDung, file.nguon)) {
      kq = { ketQua: 'loi', soDong: 0, soLoai: 0, thongBao: KHONG_PHAI_BANG_SO }
    } else if (file.nguon === 'tiem') {
      kq = await napTiem(store, file, noiDung, lan)
    } else if (file.nguon === 'tim-kiem') {
      kq = await napTimKiem(store, file, noiDung, lan)
    } else {
      kq = await napTuKhoa(store, file, noiDung, lan)
    }

    // Dọn dòng cũ trước khi đóng biên bản: bị ngắt ở đây thì lần sau làm lại cả hai bước.
    await danhDauLanCu(store, lan.id, file, kq)
    await dongLanNap(store, lan.id, kq)
    if (kq.ketQua === 'ok') {
      tong.daNap += 1
      if (file.nguon === 'tiem') tong.soDongAnh += kq.soDong
    } else if (kq.ketQua === 'cho_xem') {
      tong.choXem += 1
    } else {
      tong.loi += 1
    }
    tong.chiTiet.push({ ...chung, ketQua: kq.ketQua, soDong: kq.soDong, soLoai: kq.soLoai, thongBao: kq.thongBao })
  }
  return tong
}

export const DA_THAY = 'đã thay bằng lần nạp sau của cùng file'

/**
 * Một file thô đổi nội dung (nhập tay thêm dòng, tải file mới đè lên) thì có mã băm mới và một dòng LanNap mới.
 * Dòng LanNap cũ của cùng file chuyển sang da_thay và bỏ các dòng bị loại của nó, để trang kiểm không đếm hai lần.
 * Số liệu chỉ có trong nội dung cũ cũng bị gỡ: tải nhầm file rồi tải lại file đúng thì không còn dòng nhầm.
 * Riêng dòng cũ đang ok thì chỉ thay khi lần mới cũng ok: lô mới còn chờ xem thì ảnh chụp cũ vẫn là số đang dùng.
 */
async function danhDauLanCu(store: KhoStore, idMoi: number, file: NguonFile, kq: KetQuaMotFile): Promise<void> {
  const cu = (await store.danhSachLanNap()).filter(
    (x) => x.id !== idMoi && x.nguon === file.nguon && x.file === file.duongDan && x.ketQua !== 'da_thay',
  )
  for (const x of cu) {
    if (kq.ketQua !== 'ok' && x.ketQua === 'ok') continue
    if (kq.ketQua === 'ok') await goSoLieuCu(store, x, kq.coMat ?? new Set())
    await store.xoaDongBiLoai(x.id)
    await store.suaLanNap(x.id, { ketQua: 'da_thay', thongBaoLoi: DA_THAY })
  }
}

/** Gỡ các dòng số liệu còn mang mã của lần nạp cũ, và sửa lại mốc thấy đầu, thấy cuối của sản phẩm vừa bị gỡ. */
async function goSoLieuCu(store: KhoStore, cu: LanNapRecord, coMat: Set<string>): Promise<void> {
  const daGo = await store.xoaSoLieuLanNap(cu.id)
  for (const maTiem of new Set(daGo.map((x) => x.maTiem))) {
    const anh = await store.danhSachAnhChup({ maTiem })
    const sanPham = new Map((await store.danhSachSanPhamTiem(maTiem)).map((x) => [x.maSanPham, x]))
    for (const { maSanPham, ngay } of daGo.filter((x) => x.maTiem === maTiem && !coMat.has(x.maSanPham))) {
      const sp = sanPham.get(maSanPham)
      if (!sp) continue
      const cacNgay = anh.filter((x) => x.maSanPham === maSanPham).map((x) => x.ngay).sort()
      if (cacNgay.length === 0) {
        await store.xoaSanPhamTiem(maTiem, maSanPham)
        continue
      }
      const lanDauThay = sp.lanDauThay === ngay ? cacNgay[0] : sp.lanDauThay
      await store.upsertSanPhamTiem({
        ...sp,
        lanDauThay,
        lanChupTruoc: lanDauThay === sp.lanDauThay ? sp.lanChupTruoc : await store.ngayChupLienTruoc(maTiem, lanDauThay),
        lanCuoiThay: sp.lanCuoiThay === ngay ? cacNgay[cacNgay.length - 1] : sp.lanCuoiThay,
        ngayDang: anh
          .filter((x) => x.maSanPham === maSanPham)
          .map((x) => x.ngayDang)
          .filter((x): x is string => Boolean(x))
          .sort()[0] ?? null,
      })
    }
  }
}

export type KetQuaDuyetLo = { ok: true; soDong: number; soLoai: number } | { ok: false; loi: string }

/**
 * Người dùng đã mở file thô của một lô chờ xem và bấm Chấp nhận: nạp các dòng của lô vào ảnh chụp.
 * Phép kiểm từng dòng vẫn chạy; chỉ phép kiểm cả lô được bỏ qua.
 */
export async function chapNhanLo(store: KhoStore, source: FileSource, lanNapId: number, luc: Date = new Date()): Promise<KetQuaDuyetLo> {
  const lan = (await store.danhSachLanNap()).find((x) => x.id === lanNapId)
  if (!lan) return { ok: false, loi: 'Không tìm thấy lần nạp này.' }
  if (lan.ketQua !== 'cho_xem' || lan.nguon !== 'tiem') return { ok: false, loi: 'Lô này không còn ở trạng thái chờ xem.' }
  const p = lan.file.split('/')
  const file: NguonFile = { duongDan: lan.file, nguon: 'tiem', ngayThu: lan.ngayThu, ten: p[p.length - 1] }
  let noiDung: string
  try {
    noiDung = await source.doc(lan.file)
  } catch {
    return { ok: false, loi: `Không còn thấy file thô ${lan.file}. Đặt lại file rồi bấm Nạp ngay.` }
  }
  if (bamFile(file, noiDung) !== lan.maBam) {
    return { ok: false, loi: 'File thô đã đổi sau lần nạp này. Bấm Nạp ngay để kho đọc lại file mới.' }
  }
  const lyDo = lan.thongBaoLoi ?? ''
  const kq = await napTiem(store, file, noiDung, lan, true)
  await danhDauLanCu(store, lan.id, file, kq)
  await dongLanNap(store, lan.id, kq)
  await store.suaLanNap(lan.id, { thongBaoLoi: `đã chấp nhận lúc ${luc.toISOString()} (${lyDo})` })
  return { ok: true, soDong: kq.soDong, soLoai: kq.soLoai }
}

/** Từ chối một lô chờ xem: không dòng nào vào ảnh chụp. File đã có dấu nên lần nạp sau bỏ qua, không hỏi lại. */
export async function tuChoiLo(store: KhoStore, lanNapId: number, luc: Date = new Date()): Promise<KetQuaDuyetLo> {
  const lan = (await store.danhSachLanNap()).find((x) => x.id === lanNapId)
  if (!lan) return { ok: false, loi: 'Không tìm thấy lần nạp này.' }
  if (lan.ketQua !== 'cho_xem') return { ok: false, loi: 'Lô này không còn ở trạng thái chờ xem.' }
  await store.suaLanNap(lan.id, {
    ketQua: 'tu_choi',
    thongBaoLoi: `đã từ chối lúc ${luc.toISOString()} (${lan.thongBaoLoi ?? ''})`,
  })
  return { ok: true, soDong: 0, soLoai: lan.soLoai }
}

export const napKho = napThiTruong
