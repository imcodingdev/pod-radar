import Link from 'next/link'
import { DauTrang, KhoHong, Nhan } from '../../../components/Khung'
import { docMoc, giaHienThi, laNgay, ngayHienThi, nhanLoaiSo, soHienThi } from '../../../lib/kho/dinhDang'
import { noiMoc } from '../../../lib/kho/menu'
import { CAC_KY, docKy, viewChiPhi } from '../../../lib/kho/viewChiPhi'
import { soTrongKho } from '../../../lib/kho/viewNguon'
import { docKho } from '../../../lib/mayChu'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

export default async function TrangChiPhi({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const ky = docKy(sp.ky)
  const kho = await docKho(async (store) => {
    const [nguon, quyetDinh, lanNap, luotTim] = await Promise.all([
      store.danhSachNguon(),
      store.danhSachQuyetDinh(),
      store.danhSachLanNap(),
      store.danhSachLuotTim(),
    ])
    return { view: viewChiPhi(nguon, quyetDinh, soTrongKho(lanNap, luotTim, moc), moc, ky), soNguon: nguon.length }
  })

  return (
    <>
      <DauTrang
        tieuDe="Chi phí theo nguồn"
        cauHoi="Mỗi nguồn tốn bao nhiêu tiền và công, và đã giúp ra được mấy quyết định?"
        duongDan="/thi-truong/chi-phi"
        moc={moc}
        mocThamSo={mocThamSo}
        giu={{ ky: String(ky) }}
      />
      {kho === null ? (
        <KhoHong />
      ) : (
        <>
          <form method="get" action="/thi-truong/chi-phi" className="hang-o" style={{ marginBottom: 12 }}>
            {mocThamSo ? <input type="hidden" name="moc" value={mocThamSo} /> : null}
            <label className="o">
              Kỳ xem
              <select name="ky" defaultValue={String(ky)}>
                {CAC_KY.map((k) => (
                  <option key={k} value={k}>
                    {k} ngày gần nhất
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="phu">
              Xem kỳ này
            </button>
          </form>
          <p>
            Kỳ {kho.view.ky} ngày, từ {ngayHienThi(kho.view.tuNgay)} tới {ngayHienThi(kho.view.denNgay)}: <strong>{soHienThi(kho.view.soQuyetDinhTrongKy)}</strong>{' '}
            quyết định được ghi, các nguồn đang dùng tốn tổng cộng <strong>{giaHienThi(kho.view.tongTienTrongKy)}</strong>.
          </p>
          {kho.soNguon === 0 ? (
            <p className="bao-moc">
              Bảng nguồn còn trống nên chưa biết chi phí của nguồn nào. <Link href={noiMoc('/thi-truong/nguon', mocThamSo)}>Mở trang Nguồn dữ liệu</Link> để
              khai tiền mỗi tháng và phút công mỗi tuần.
            </p>
          ) : null}
          {kho.view.dong.length === 0 ? (
            <p className="mo">Chưa có nguồn nào và kho chưa có số liệu nào tới ngày đang xem.</p>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th>Nguồn</th>
                  <th style={{ width: 92 }}>Loại số</th>
                  <th style={{ width: 96 }} className="so">
                    Tiền/tháng
                  </th>
                  <th style={{ width: 104 }} className="so">
                    Tiền trong kỳ
                  </th>
                  <th style={{ width: 84 }} className="so">
                    Phút/tuần
                  </th>
                  <th style={{ width: 96 }} className="so" title="Số dòng kho đang có từ nguồn này">
                    Trong kho
                  </th>
                  <th style={{ width: 96 }} className="so">
                    Quyết định
                  </th>
                  <th style={{ width: 200 }}>Tiền mỗi quyết định</th>
                </tr>
              </thead>
              <tbody>
                {kho.view.dong.map((d) => (
                  <tr key={d.ma} className={d.daKhai && d.quyetDinh === 0 && (d.tienTrongKy ?? 0) > 0 ? 'luu-y' : undefined}>
                    <td title={`${d.ten} · mã ${d.ma}`}>
                      {d.ten}
                      {d.daKhai && !d.dangDung ? ' (đang tắt)' : ''}
                    </td>
                    <td>{d.loaiSo ? <Nhan kieu={d.loaiSo === 'do_duoc' ? 'tot' : 'canh-bao'}>{nhanLoaiSo(d.loaiSo)}</Nhan> : '—'}</td>
                    <td className="so">{d.chiPhiThang === null ? 'chưa khai' : d.chiPhiThang === 0 ? 'miễn phí' : giaHienThi(d.chiPhiThang)}</td>
                    <td className="so">{giaHienThi(d.tienTrongKy)}</td>
                    <td className="so">{soHienThi(d.phutMoiTuan)}</td>
                    <td className="so">{soHienThi(d.dongTrongKho)}</td>
                    <td className="so">{soHienThi(d.quyetDinh)}</td>
                    <td className="xuong-dong">
                      {d.quyetDinh === 0 ? 'chưa giúp quyết định nào' : d.tienMoiQuyetDinh === null ? '—' : giaHienThi(d.tienMoiQuyetDinh)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="nho mo">
            &quot;Quyết định&quot; đếm số quyết định trong kỳ có ít nhất một dòng bằng chứng mang mã nguồn đó. Nguồn trả tiền qua một kỳ mà
            chưa giúp quyết định nào (dòng tô màu) là nguồn nên tắt. Dòng &quot;chưa khai&quot; là nơi kho đang có số nhưng bảng nguồn chưa có
            dòng nào cùng mã. Rê chuột vào tên nguồn để thấy mã. Bảng này không quyết thay bạn: một nguồn có thể góp ít quyết định nhưng là quyết định lớn.
          </p>
        </>
      )}
    </>
  )
}
