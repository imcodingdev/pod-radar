import { FormKho } from '../../../components/FormKho'
import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../components/Khung'
import { docMoc, giaHienThi, laNgay, ngayHienThi, soHienThi } from '../../../lib/kho/dinhDang'
import { cacCumCoThuHang, cacSanCoThuHang, cumMangCoThuongHieu, nhanSanThuHang, viewHocMau } from '../../../lib/kho/viewThuHang'
import { docKho, docThuongHieu } from '../../../lib/mayChu'
import { luuThuongHieu } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

export default async function TrangHocMau({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const cumChon = typeof sp.cum === 'string' ? sp.cum : null
  const sanChon = typeof sp.san === 'string' ? sp.san : null
  const ngayChon = laNgay(sp.ngay) ? sp.ngay : null
  const thuongHieu = await docThuongHieu()
  const kho = await docKho(async (store) => {
    const [thuHang, luotTim] = await Promise.all([store.danhSachThuHang(), store.danhSachLuotTim()])
    const cacCum = cacCumCoThuHang(thuHang, moc)
    const cum = cumChon !== null && cacCum.includes(cumChon) ? cumChon : (cacCum[0] ?? null)
    return {
      cacCum,
      cum,
      cacSan: cacSanCoThuHang(thuHang, moc),
      view: cum === null ? null : viewHocMau(thuHang, cum, ngayChon, moc, thuongHieu.danhSach, sanChon),
      mangCo: cumMangCoThuongHieu([...thuHang.map((x) => x.tuKhoa), ...luotTim.map((x) => x.tuKhoa)], thuongHieu.danhSach),
    }
  })

  return (
    <>
      <DauTrang
        tieuDe="Học mẫu bán chạy"
        cauHoi="Các mẫu đang đứng tự nhiên trên trang đầu có điểm gì chung về tiêu đề và giá, và cụm từ nào dính tên thương hiệu?"
        duongDan="/thi-truong/hoc-mau"
        moc={moc}
        mocThamSo={mocThamSo}
        giu={{ cum: kho?.cum ?? undefined, san: kho?.view?.san }}
      />
      {kho === null ? (
        <KhoHong />
      ) : (
        <>
          {kho.view === null || kho.cum === null ? (
            <TrangRong nut={[{ nhan: 'Tải file trang kết quả tìm lên', duongDan: '/thi-truong/lan-nap#tai-file' }]}>
              <p>
                <strong>Kho chưa có ảnh chụp trang kết quả tìm nào{mocThamSo ? ` tới ngày ${ngayHienThi(moc)}` : ''}.</strong> Trang này học từ
                các mẫu đứng tự nhiên trong 10 ô đầu của một cụm từ, nên cần ít nhất một file trang kết quả tìm.
              </p>
            </TrangRong>
          ) : (
            <>
              <form method="get" action="/thi-truong/hoc-mau" className="hang-o" style={{ marginBottom: 12 }}>
                {mocThamSo ? <input type="hidden" name="moc" value={mocThamSo} /> : null}
                <label className="o">
                  Cụm từ
                  <select name="cum" defaultValue={kho.cum}>
                    {kho.cacCum.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="o">
                  Sàn
                  <select name="san" defaultValue={kho.view.san}>
                    {kho.cacSan.map((s) => (
                      <option key={s} value={s}>
                        {nhanSanThuHang(s)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="o">
                  Ngày chụp
                  <select name="ngay" defaultValue={kho.view.ngay ?? ''}>
                    {[...kho.view.cacNgay].reverse().map((ng) => (
                      <option key={ng} value={ng}>
                        {ngayHienThi(ng)}
                      </option>
                    ))}
                  </select>
                </label>
                <button type="submit" className="phu">
                  Xem
                </button>
              </form>

              {kho.view.thuongHieu ? (
                <p className="bao-loi">
                  Cụm &quot;{kho.cum}&quot; chứa tên thương hiệu <strong>&quot;{kho.view.thuongHieu}&quot;</strong>. Lượt tìm cao đến đâu cũng không
                  dùng cụm này cho sản phẩm của bạn.
                </p>
              ) : null}
              <p>
                <Nhan kieu={kho.view.san === 'etsy' ? undefined : 'xanh'}>Sàn: {nhanSanThuHang(kho.view.san)}</Nhan>{' '}
                {kho.view.cacSan.length > 1 ? `Cụm này có số của ${kho.view.cacSan.length} sàn; các con số dưới đây chỉ tính trên một sàn.` : ''}
              </p>
              <p>
                Cụm <strong>&quot;{kho.cum}&quot;</strong>, chụp ngày <strong>{ngayHienThi(kho.view.ngay)}</strong>: <strong>{soHienThi(kho.view.mau.length)}</strong>{' '}
                mẫu tự nhiên
                {kho.view.soQuangCao > 0 ? ` (bỏ ra ${kho.view.soQuangCao} ô quảng cáo, không tính vào khuôn chung)` : ''}.
              </p>
              <div className="luoi-the">
                <div className="the">
                  <span className="so">{giaHienThi(kho.view.gia.thapNhat)}</span>
                  <span className="nhan">giá thấp nhất</span>
                </div>
                <div className="the">
                  <span className="so">{giaHienThi(kho.view.gia.trungVi)}</span>
                  <span className="nhan">giá ở giữa (trung vị)</span>
                </div>
                <div className="the">
                  <span className="so">{giaHienThi(kho.view.gia.caoNhat)}</span>
                  <span className="nhan">giá cao nhất</span>
                </div>
              </div>

              <div className="hai-cot">
                <div>
                  <h2>Từ hay gặp trong tiêu đề</h2>
                  {kho.view.tu.length === 0 ? (
                    <p className="mo">Chưa có từ nào xuất hiện ở từ hai mẫu trở lên.</p>
                  ) : (
                    <table className="bang">
                      <thead>
                        <tr>
                          <th>Từ</th>
                          <th style={{ width: 150 }} className="so">
                            Số mẫu có từ này
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {kho.view.tu.slice(0, 25).map((t) => (
                          <tr key={t.tu}>
                            <td>
                              {t.tu} {t.thuocCum ? <span className="mo nho">(nằm trong cụm đang xem)</span> : null}
                            </td>
                            <td className="so">
                              {t.soMau} trên {kho.view?.mau.length}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  <p className="nho mo">Đếm số mẫu có từ đó, không đếm số lần lặp. Điểm chung của nhiều mẫu đáng học hơn một mẫu đứng đầu.</p>
                </div>
                <div>
                  <h2>Các mẫu tự nhiên</h2>
                  <table className="bang">
                    <thead>
                      <tr>
                        <th style={{ width: 44 }} className="so">
                          Ô
                        </th>
                        <th>Tiêu đề</th>
                        <th className="w-gia so">Giá</th>
                        <th style={{ width: 80 }} className="so">
                          Đánh giá
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {kho.view.mau.map((m) => (
                        <tr key={m.maSanPham}>
                          <td className="so">{m.o}</td>
                          <ODai>{m.ten}</ODai>
                          <td className="so">{giaHienThi(m.gia)}</td>
                          <td className="so">{soHienThi(m.soDanhGia)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          <h2 id="thuong-hieu">Danh sách thương hiệu</h2>
          <p className="cau-hoi">
            Cụm từ nào chứa nguyên một tên trong danh sách này sẽ mang cờ thương hiệu ở trang Lượt tìm và trang này. Cờ chỉ
            bắt được tên bạn đã ghi: cụm không mang cờ chưa chắc là dùng được.
          </p>
          {kho.mangCo.length > 0 ? (
            <p>
              Đang mang cờ:{' '}
              {kho.mangCo.map((x) => (
                <span key={x.tuKhoa}>
                  <Nhan kieu="xau">{x.tuKhoa}</Nhan>{' '}
                </span>
              ))}
            </p>
          ) : (
            <p className="mo">Chưa cụm từ nào trong kho mang cờ thương hiệu.</p>
          )}
          <div className="hop">
            <FormKho hanhDong={luuThuongHieu} nut="Lưu danh sách" giuO>
              <label className="o">
                Mỗi dòng một tên thương hiệu
                <textarea name="danhSach" rows={6} defaultValue={thuongHieu.danhSach.join('\n')} placeholder={'disney\nnike'} />
              </label>
            </FormKho>
          </div>
        </>
      )}
    </>
  )
}
