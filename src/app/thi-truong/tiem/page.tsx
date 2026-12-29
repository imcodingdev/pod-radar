import Link from 'next/link'
import { FormKho } from '../../../components/FormKho'
import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../components/Khung'
import { docMoc, laNgay, ngayHienThi, nhanSan, soHienThi } from '../../../lib/kho/dinhDang'
import { noiMoc } from '../../../lib/kho/menu'
import type { TiemTheoDoiRecord } from '../../../lib/kho/types'
import { sanPhamMoi, tomTatNgayThieu, viewDanhSachTiem } from '../../../lib/kho/viewTiem'
import { docKho } from '../../../lib/mayChu'
import { luuTiem } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

function FormTiem({ tiem }: { tiem: TiemTheoDoiRecord | null }) {
  return (
    <FormKho hanhDong={luuTiem} nut={tiem ? 'Lưu thay đổi' : 'Thêm tiệm'} giuO={tiem !== null}>
      <input type="hidden" name="cheDo" value={tiem ? 'sua' : 'them'} />
      <div className="hang-o">
        <label className="o">
          Mã tiệm
          <input type="text" name="ma" className="ngan" defaultValue={tiem?.ma ?? ''} readOnly={tiem !== null} required maxLength={40} placeholder="T01" />
          <span className="goi-y">chữ không dấu, số, gạch nối</span>
        </label>
        <label className="o">
          Tên tiệm
          <input type="text" name="ten" className="vua" defaultValue={tiem?.ten ?? ''} required maxLength={120} />
          <span className="goi-y">tên bạn dễ nhận ra</span>
        </label>
        <label className="o">
          Tiệm bán ở đâu
          <select name="san" defaultValue={tiem?.san ?? 'khac'}>
            <option value="etsy">Etsy</option>
            <option value="amazon">Amazon</option>
            <option value="shopify">Shopify (web riêng dựng bằng Shopify)</option>
            <option value="khac">Web riêng / khác</option>
          </select>
          <span className="goi-y">&nbsp;</span>
        </label>
        <label className="o">
          Tên shop hoặc địa chỉ web
          <input type="text" name="maNgoai" className="dai" defaultValue={tiem?.maNgoai ?? ''} maxLength={300} placeholder="TenShopEtsy hoặc ten-shop.com" />
          <span className="goi-y">với Etsy: đúng tên shop trên Etsy · với Shopify: tên miền của shop</span>
        </label>
      </div>
      <div className="hang-o" style={{ marginTop: 10 }}>
        <label className="o" style={{ flex: 1 }}>
          Ghi chú
          <input type="text" name="ghiChu" style={{ width: '100%' }} defaultValue={tiem?.ghiChu ?? ''} maxLength={500} placeholder="Vì sao theo dõi tiệm này" />
        </label>
      </div>
      <label className="o" style={{ marginTop: 10 }}>
        <span><input type="checkbox" name="motPhan" value="co" defaultChecked={tiem?.motPhan === true} /> Kho chỉ thấy một phần tiệm này (lấy qua PodMax, hoặc bộ thu báo file chưa đủ)</span>
      </label>
    </FormKho>
  )
}

export default async function TrangTiem({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const maSua = typeof sp.sua === 'string' ? sp.sua : null
  const kho = await docKho(async (store) => {
    const [tiem, dem, sanPham] = await Promise.all([store.danhSachTiem(), store.demAnhChupTheoNgay(), store.danhSachSanPhamTiem()])
    return { tiem, dong: viewDanhSachTiem(tiem, dem, moc), moi: sanPhamMoi(sanPham, moc) }
  })
  const dangSua = kho?.tiem.find((t) => t.ma === maSua) ?? null

  return (
    <>
      <DauTrang
        tieuDe="Tiệm theo dõi"
        cauHoi="Các tiệm bạn đang theo dõi vừa lên sản phẩm gì mới, và tiệm nào đang thiếu số liệu?"
        duongDan="/thi-truong/tiem"
        moc={moc}
        mocThamSo={mocThamSo}
      />
      {kho === null ? (
        <KhoHong />
      ) : (
        <>
          {kho.dong.length === 0 ? (
            <TrangRong>
              <p>
                <strong>Chưa có tiệm nào.</strong> Điền form ngay bên dưới để thêm tiệm đầu tiên. Sau đó bấm vào tên tiệm
                để nhập sản phẩm bằng tay, hoặc tải file ở trang Nạp dữ liệu.
              </p>
            </TrangRong>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th className="w-ma">Mã</th>
                  <th>Tên tiệm</th>
                  <th style={{ width: 120 }}>Nơi bán</th>
                  <th style={{ width: 110 }}>Lần chụp gần nhất</th>
                  <th className="w-so so">Sản phẩm</th>
                  <th style={{ width: 250 }}>Ngày thiếu ảnh chụp</th>
                  <th style={{ width: 150 }}></th>
                </tr>
              </thead>
              <tbody>
                {kho.dong.map((t) => {
                  const thieu = tomTatNgayThieu(t.ngayThieu)
                  return (
                    <tr key={t.ma}>
                      <td title={t.ma}>{t.ma}</td>
                      <td title={[t.ten, t.maNgoai, t.ghiChu].filter(Boolean).join(' · ')}>
                        <Link href={noiMoc(`/thi-truong/tiem/${t.ma}`, mocThamSo)}>{t.ten}</Link>
                      </td>
                      <td>{nhanSan(t.san)}</td>
                      <td>{t.ngayChupGanNhat ? ngayHienThi(t.ngayChupGanNhat) : <Nhan kieu="canh-bao">chưa có ảnh chụp</Nhan>}</td>
                      <td className="so">{soHienThi(t.soSanPham)}</td>
                      <td title={t.ngayThieu.map(ngayHienThi).join(', ')}>
                        {t.ngayChupGanNhat === null
                          ? '—'
                          : t.ngayThieu.length === 0
                            ? 'không thiếu ngày nào'
                            : `${thieu.conLai > 0 ? `${t.ngayThieu.length} ngày, gần nhất ` : ''}${thieu.gan.map(ngayHienThi).join(', ')}`}
                      </td>
                      <td>
                        <Link href={noiMoc(`/thi-truong/tiem/${t.ma}`, mocThamSo)} className="nut phu nho">
                          Mở
                        </Link>{' '}
                        <Link href={noiMoc(`/thi-truong/tiem?sua=${t.ma}`, mocThamSo)} className="nut phu nho">
                          Sửa
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          <p className="nho mo">
            &quot;Ngày thiếu&quot; là ngày không có ảnh chụp, tính từ lần chụp đầu tiên của tiệm tới ngày đang xem. Ngày thiếu nghĩa
            là không biết, không có nghĩa là tiệm không có gì mới.
          </p>

          <h2>Sản phẩm mới</h2>
          {kho.moi.length === 0 ? (
            <p className="mo">
              Chưa thấy sản phẩm mới nào. Sản phẩm trong lần chụp đầu tiên của một tiệm là hàng có từ trước, không tính là
              mới; từ lần chụp thứ hai trở đi, mã nào chưa từng thấy sẽ hiện ở đây.
            </p>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th style={{ width: 230 }}>Mới từ khi nào</th>
                  <th className="w-ma">Tiệm</th>
                  <th className="w-ma">Mã</th>
                  <th>Tên sản phẩm</th>
                </tr>
              </thead>
              <tbody>
                {kho.moi.slice(0, 100).map((x) => (
                  <tr key={`${x.maTiem}/${x.maSanPham}`}>
                    <td>
                      {x.dungNgay
                        ? `mới ngày ${ngayHienThi(x.lanDauThay)}`
                        : `mới trong khoảng ${ngayHienThi(x.tuNgay).slice(0, 5)}–${ngayHienThi(x.lanDauThay)}`}
                    </td>
                    <td>
                      <Link href={noiMoc(`/thi-truong/tiem/${x.maTiem}`, mocThamSo)}>{x.maTiem}</Link>
                    </td>
                    <ODai>{x.maSanPham}</ODai>
                    <ODai>{x.ten}</ODai>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2 id="form-tiem">{dangSua ? `Sửa tiệm ${dangSua.ma}` : 'Thêm tiệm'}</h2>
          <div className="hop">
            <FormTiem key={dangSua?.ma ?? 'moi'} tiem={dangSua} />
            {dangSua ? (
              <p className="nho" style={{ marginBottom: 0 }}>
                <Link href={noiMoc('/thi-truong/tiem', mocThamSo)}>Thôi sửa, quay về thêm tiệm mới</Link>
              </p>
            ) : null}
          </div>
        </>
      )}
    </>
  )
}
