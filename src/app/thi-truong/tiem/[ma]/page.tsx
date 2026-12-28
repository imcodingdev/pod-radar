import Link from 'next/link'
import { FormKho } from '../../../../components/FormKho'
import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../../components/Khung'
import { NhapODan } from '../../../../components/NhapODan'
import { docMoc, giaHienThi, homNay, laMa, laNgay, ngayHienThi, nhanSan, soHienThi } from '../../../../lib/kho/dinhDang'
import { noiMoc } from '../../../../lib/kho/menu'
import { viewChiTietTiem } from '../../../../lib/kho/viewTiem'
import { docKho } from '../../../../lib/mayChu'
import { nhapMotDong, nhapNhieuDong } from '../actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

export default async function TrangMotTiem({ params, searchParams }: { params: Promise<{ ma: string }>; searchParams: ThamSo }) {
  const { ma: maTho } = await params
  const ma = decodeURIComponent(maTho)
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const duongDan = `/thi-truong/tiem/${ma}`
  const kho = await docKho(async (store) => {
    if (!laMa(ma)) return { tiem: null, view: null }
    const tiem = await store.timTiem(ma)
    if (!tiem) return { tiem: null, view: null }
    const [anhChup, sanPham, lanNap] = await Promise.all([
      store.danhSachAnhChup({ maTiem: ma }),
      store.danhSachSanPhamTiem(ma),
      store.danhSachLanNap(),
    ])
    return { tiem, view: viewChiTietTiem(ma, anhChup, sanPham, lanNap, moc) }
  })

  if (kho === null) {
    return (
      <>
        <h1>Tiệm {ma}</h1>
        <KhoHong />
      </>
    )
  }
  if (kho.tiem === null || kho.view === null) {
    return (
      <>
        <h1>Không có tiệm này</h1>
        <TrangRong nut={[{ nhan: 'Về danh sách tiệm', duongDan: noiMoc('/thi-truong/tiem', mocThamSo) }]}>
          <p>Kho chưa có tiệm nào mang mã &quot;{ma}&quot;. Kiểm lại mã, hoặc thêm tiệm ở trang danh sách.</p>
        </TrangRong>
      </>
    )
  }
  const { tiem, view } = kho
  const coDoi = view.lichSu.filter((x) => x.diem.length > 1)

  return (
    <>
      <DauTrang
        tieuDe={tiem.ten}
        cauHoi="Tiệm này đang bán gì, vừa thêm gì, bỏ gì, và giá đổi thế nào?"
        duongDan={duongDan}
        moc={moc}
        mocThamSo={mocThamSo}
      />
      <p className="mo">
        Mã {tiem.ma} · {nhanSan(tiem.san)}
        {tiem.maNgoai ? ` · ${tiem.maNgoai}` : ''}
        {tiem.ghiChu ? ` · ${tiem.ghiChu}` : ''} ·{' '}
        <Link href={noiMoc(`/thi-truong/tiem?sua=${tiem.ma}`, mocThamSo)}>Sửa thông tin tiệm</Link> ·{' '}
        <Link href={noiMoc('/thi-truong/tiem', mocThamSo)}>Về danh sách tiệm</Link>
      </p>

      <h2>Sản phẩm trong lần chụp gần nhất</h2>
      {view.ngayChupGanNhat === null ? (
        <TrangRong nut={[{ nhan: 'Nhập sản phẩm bằng tay', duongDan: '#nhap-tay' }, { nhan: 'Tải file CSV lên', duongDan: '/thi-truong/lan-nap#tai-file' }]}>
          <p>
            <strong>Tiệm này chưa có ảnh chụp nào{mocThamSo ? ` tính tới ngày ${ngayHienThi(moc)}` : ''}.</strong> Nhập các sản
            phẩm tiệm đang bán ở form bên dưới, hoặc tải một file CSV ở trang Nạp dữ liệu.
          </p>
        </TrangRong>
      ) : (
        <>
          <p>
            Chụp ngày <strong>{ngayHienThi(view.ngayChupGanNhat)}</strong> · <strong>{soHienThi(view.sanPham.length)}</strong> sản
            phẩm
            {view.ngayThieu.length > 0 ? ` · thiếu ảnh chụp ${view.ngayThieu.length} ngày kể từ lần chụp đầu` : ''}
          </p>
          <table className="bang">
            <thead>
              <tr>
                <th className="w-ma">Mã</th>
                <th>Tên sản phẩm</th>
                <th className="w-gia so">Giá</th>
                <th className="w-gia so">Giá lần trước</th>
                <th className="w-so so">Đánh giá</th>
                <th className="w-so so">Lượt thích</th>
                <th style={{ width: 90 }}>Bán chạy</th>
                <th style={{ width: 70 }}>Trang</th>
              </tr>
            </thead>
            <tbody>
              {view.sanPham.map((x) => (
                <tr key={x.maSanPham}>
                  <ODai>{x.maSanPham}</ODai>
                  <ODai>{x.ten}</ODai>
                  <td className="so">{giaHienThi(x.gia)}</td>
                  <td className="so">{x.giaTruoc === null ? '—' : giaHienThi(x.giaTruoc)}</td>
                  <td className="so">{soHienThi(x.soDanhGia)}</td>
                  <td className="so">{soHienThi(x.luotThich)}</td>
                  <td>{x.banChay === null ? '—' : x.banChay ? <Nhan kieu="tot">có</Nhan> : 'không'}</td>
                  <td>
                    {x.url ? (
                      <a href={x.url} target="_blank" rel="noreferrer noopener" title={x.url}>
                        mở
                      </a>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="nho mo">&quot;Giá lần trước&quot; chỉ hiện khi giá khác với lần chụp liền trước.</p>
        </>
      )}

      <div className="hai-cot">
        <div>
          <h2>Sản phẩm mới</h2>
          {view.moi.length === 0 ? (
            <p className="mo">Chưa thấy mã nào mới kể từ lần chụp đầu tiên của tiệm.</p>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th style={{ width: 200 }}>Mới từ khi nào</th>
                  <th className="w-ma">Mã</th>
                  <th>Tên</th>
                </tr>
              </thead>
              <tbody>
                {view.moi.map((x) => (
                  <tr key={x.maSanPham}>
                    <td>
                      {x.dungNgay
                        ? `mới ngày ${ngayHienThi(x.lanDauThay)}`
                        : `trong khoảng ${ngayHienThi(x.tuNgay).slice(0, 5)}–${ngayHienThi(x.lanDauThay)}`}
                    </td>
                    <ODai>{x.maSanPham}</ODai>
                    <ODai>{x.ten}</ODai>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div>
          <h2>Không còn thấy</h2>
          {view.bienMat.length === 0 ? (
            <p className="mo">
              Chưa có sản phẩm nào vắng mặt trong hai lần chụp hợp lệ liên tiếp. Vắng một lần thì chưa kết luận: có thể
              lần đó đọc thiếu.
            </p>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th style={{ width: 190 }}>Tình trạng</th>
                  <th className="w-ma">Mã</th>
                  <th>Tên</th>
                </tr>
              </thead>
              <tbody>
                {view.bienMat.map((x) => (
                  <tr key={x.maSanPham}>
                    <td title={`Thấy lần cuối ngày ${ngayHienThi(x.lanCuoiThay)}`}>không còn thấy từ {ngayHienThi(x.khongConThayTu)}</td>
                    <ODai>{x.maSanPham}</ODai>
                    <ODai>{x.ten}</ODai>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <h2>Lịch sử giá và lượt thích</h2>
      {view.lichSu.length === 0 ? (
        <p className="mo">Chưa có ảnh chụp nào để dựng lịch sử.</p>
      ) : (
        <>
          <table className="bang">
            <thead>
              <tr>
                <th className="w-ma">Mã</th>
                <th>Tên sản phẩm</th>
                <th className="w-so so">Số lần chụp</th>
                <th className="w-gia so">Giá đầu</th>
                <th className="w-gia so">Giá nay</th>
                <th className="w-so so">Lần đổi giá</th>
                <th className="w-so so">Thích đầu</th>
                <th className="w-so so">Thích nay</th>
              </tr>
            </thead>
            <tbody>
              {view.lichSu.map((x) => (
                <tr key={x.maSanPham} className={x.soLanDoiGia > 0 ? 'luu-y' : undefined}>
                  <ODai>{x.maSanPham}</ODai>
                  <ODai>{x.ten}</ODai>
                  <td className="so">{soHienThi(x.diem.length)}</td>
                  <td className="so">{giaHienThi(x.giaDau)}</td>
                  <td className="so">{giaHienThi(x.giaCuoi)}</td>
                  <td className="so">{x.soLanDoiGia === 0 ? '—' : soHienThi(x.soLanDoiGia)}</td>
                  <td className="so">{soHienThi(x.luotThichDau)}</td>
                  <td className="so">{soHienThi(x.luotThichCuoi)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {coDoi.length > 0 ? (
            <details className="gap">
              <summary>Xem từng ngày của từng sản phẩm ({coDoi.length} sản phẩm có từ hai lần chụp)</summary>
              {coDoi.map((x) => (
                <div key={x.maSanPham}>
                  <h3>
                    {x.maSanPham} · {x.ten}
                  </h3>
                  <table className="bang" style={{ maxWidth: 520 }}>
                    <thead>
                      <tr>
                        <th>Ngày chụp</th>
                        <th className="so">Giá</th>
                        <th className="so">Lượt thích</th>
                        <th className="so">Đánh giá</th>
                      </tr>
                    </thead>
                    <tbody>
                      {x.diem.map((d) => (
                        <tr key={d.ngay}>
                          <td>{ngayHienThi(d.ngay)}</td>
                          <td className="so">{giaHienThi(d.gia)}</td>
                          <td className="so">{soHienThi(d.luotThich)}</td>
                          <td className="so">{soHienThi(d.soDanhGia)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </details>
          ) : null}
        </>
      )}

      <h2 id="nhap-tay">Nhập sản phẩm bằng tay</h2>
      <p className="cau-hoi">
        Dùng khi tiệm không có file nào để tải. Mỗi lần lưu được tính là ảnh chụp của <strong>hôm nay ({ngayHienThi(homNay())})</strong>;
        nhập lại một mã trong cùng ngày thì dòng mới thay dòng cũ.
      </p>
      <div className="hop">
        <h3 style={{ marginTop: 0 }}>Từng sản phẩm</h3>
        <FormKho hanhDong={nhapMotDong} nut="Lưu sản phẩm" dangChay="Đang lưu…">
          <input type="hidden" name="maTiem" value={tiem.ma} />
          <div className="hang-o">
            <label className="o">
              Mã sản phẩm
              <input type="text" name="maSanPham" className="ngan" required maxLength={80} placeholder="SP-001" />
            </label>
            <label className="o">
              Tên sản phẩm
              <input type="text" name="ten" className="dai" required maxLength={300} />
            </label>
            <label className="o">
              Giá (đô la)
              <input type="text" name="gia" className="ngan" required inputMode="decimal" placeholder="18,50" />
            </label>
            <label className="o">
              Số đánh giá
              <input type="text" name="soDanhGia" className="ngan" inputMode="numeric" placeholder="để trống nếu không có" />
            </label>
            <label className="o">
              Bán chạy
              <select name="banChay" defaultValue="">
                <option value="">không rõ</option>
                <option value="co">có</option>
                <option value="khong">không</option>
              </select>
            </label>
            <label className="o">
              Lượt thích
              <input type="text" name="luotThich" className="ngan" inputMode="numeric" />
            </label>
            <label className="o">
              Đường dẫn trang sản phẩm
              <input type="text" name="url" className="dai" placeholder="https://…" />
            </label>
          </div>
        </FormKho>
      </div>
      <div className="hop">
        <h3 style={{ marginTop: 0 }}>Dán nhiều dòng từ bảng tính</h3>
        <NhapODan maTiem={tiem.ma} hanhDong={nhapNhieuDong} />
      </div>
    </>
  )
}
