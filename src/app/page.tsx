import Link from 'next/link'
import { DauTrang, KhoHong, TrangRong } from '../components/Khung'
import { docMoc, laNgay, ngayGioHienThi, nhanKetQuaNap, soHienThi } from '../lib/kho/dinhDang'
import { noiMoc } from '../lib/kho/menu'
import { viewTongQuan } from '../lib/kho/viewTongQuan'
import { demChuDe, docDuLieuChuDe } from '../lib/kho/chuDe'
import { docKho } from '../lib/mayChu'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

export default async function TrangTongQuan({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const kho = await docKho(async (store) => {
    const [tiem, lanNap, sanPham, quyetDinh, chuDe] = await Promise.all([
      store.danhSachTiem(),
      store.danhSachLanNap(),
      store.danhSachSanPhamTiem(),
      store.danhSachQuyetDinh(),
      store.danhSachChuDe(),
    ])
    const soChuDeDangLen = chuDe.length === 0 ? null : demChuDe(await docDuLieuChuDe(store, moc), moc).dong.filter((x) => x.nhan === 'dang_len').length
    return { ...viewTongQuan(tiem, lanNap, sanPham, quyetDinh, moc), soChuDeDangLen }
  })

  return (
    <>
      <DauTrang
        tieuDe="Tổng quan"
        cauHoi="Hôm nay kho đang có gì, và việc nào đang chờ bạn?"
        duongDan="/"
        moc={moc}
        mocThamSo={mocThamSo}
      />
      {kho === null ? (
        <KhoHong />
      ) : (
        <>
          {kho.soTiem === 0 ? (
            <TrangRong nut={[{ nhan: 'Thêm tiệm đầu tiên', duongDan: '/thi-truong/tiem' }]}>
              <p>
                <strong>Kho chưa theo dõi tiệm nào.</strong>
              </p>
              <p>
                Bắt đầu bằng việc thêm một tiệm bạn muốn theo dõi, rồi nhập sản phẩm của tiệm đó bằng tay hoặc tải file
                lên.
              </p>
            </TrangRong>
          ) : null}
          <div className="luoi-the">
            <Link href={noiMoc('/thi-truong/tiem', mocThamSo)} className="the">
              <span className="so">{kho.soTiem === 0 ? '—' : soHienThi(kho.soTiem)}</span>
              <span className="nhan">tiệm đang theo dõi</span>
            </Link>
            <Link href={noiMoc('/thi-truong/lan-nap', mocThamSo)} className="the">
              <span className="so" style={{ fontSize: 18 }}>
                {kho.lanNapGanNhat ? ngayGioHienThi(kho.lanNapGanNhat.luc) : 'chưa nạp lần nào'}
              </span>
              <span className="nhan">
                lần nạp gần nhất
                {kho.lanNapGanNhat ? ` · ${nhanKetQuaNap(kho.lanNapGanNhat.ketQua).toLowerCase()}` : ''}
              </span>
            </Link>
            <Link
              href={noiMoc('/thi-truong/lan-nap', mocThamSo)}
              className={kho.soLoChoXem > 0 ? 'the can-xem' : 'the'}
            >
              <span className="so">{soHienThi(kho.soLoChoXem)}</span>
              <span className="nhan">lô chờ bạn xem</span>
            </Link>
            <Link href={noiMoc('/thi-truong/chu-de', mocThamSo)} className="the">
              <span className="so">{kho.soChuDeDangLen === null ? '—' : soHienThi(kho.soChuDeDangLen)}</span>
              <span className="nhan">chủ đề đang lên</span>
            </Link>
            <Link href={noiMoc('/thi-truong/tiem', mocThamSo)} className="the">
              <span className="so">{soHienThi(kho.soSanPhamMoi7Ngay)}</span>
              <span className="nhan">sản phẩm mới trong 7 ngày qua</span>
            </Link>
            <Link
              href={noiMoc('/thi-truong/quyet-dinh', mocThamSo)}
              className={kho.soQuyetDinhToiHan > 0 ? 'the can-xem' : 'the'}
            >
              <span className="so">{soHienThi(kho.soQuyetDinhToiHan)}</span>
              <span className="nhan">quyết định tới ngày xem lại</span>
            </Link>
          </div>
          <p className="mo nho">
            Bấm vào từng ô để mở trang tương ứng. Kho đã ghi {soHienThi(kho.soLanNap)} lần nạp file.
          </p>
        </>
      )}
    </>
  )
}
