import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../components/Khung'
import { docMoc, laNgay, ngayHienThi, soHienThi } from '../../../lib/kho/dinhDang'
import { cacCumCoThuHang, cacSanCoThuHang, nhanSanThuHang, viewThuHang } from '../../../lib/kho/viewThuHang'
import { docKho } from '../../../lib/mayChu'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

const SO_NGAY_HIEN = 8

export default async function TrangThuHang({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const cumChon = typeof sp.cum === 'string' ? sp.cum : null
  const sanChon = typeof sp.san === 'string' ? sp.san : null
  const kho = await docKho(async (store) => {
    const thuHang = await store.danhSachThuHang()
    const cacCum = cacCumCoThuHang(thuHang, moc)
    const cum = cumChon !== null && cacCum.includes(cumChon) ? cumChon : (cacCum[0] ?? null)
    return { cacCum, cum, cacSan: cacSanCoThuHang(thuHang, moc), view: cum === null ? null : viewThuHang(thuHang, cum, moc, sanChon) }
  })
  const ngayHien = kho?.view ? kho.view.cacNgay.slice(-SO_NGAY_HIEN) : []
  const lech = kho?.view ? kho.view.cacNgay.length - ngayHien.length : 0

  return (
    <>
      <DauTrang
        tieuDe="Thứ hạng"
        cauHoi="Với một cụm từ, mẫu nào đang leo lên trang đầu, và leo bằng sức mình hay bằng quảng cáo?"
        duongDan="/thi-truong/thu-hang"
        moc={moc}
        mocThamSo={mocThamSo}
        giu={{ cum: kho?.cum ?? undefined, san: kho?.view?.san }}
      />
      {kho === null ? (
        <KhoHong />
      ) : kho.view === null || kho.cum === null ? (
        <TrangRong nut={[{ nhan: 'Tải file trang kết quả tìm lên', duongDan: '/thi-truong/lan-nap#tai-file' }, { nhan: 'Đặt cụm từ cần thu', duongDan: '/thi-truong/ke-hoach' }]}>
          <p>
            <strong>Kho chưa có ảnh chụp trang kết quả tìm nào{mocThamSo ? ` tới ngày ${ngayHienThi(moc)}` : ''}.</strong> Mỗi ảnh chụp là
            một file ghi 10 ô đầu của trang tìm kiếm cho một cụm từ trong một ngày. Tải file lên ở trang Nạp dữ liệu, hoặc để
            bộ thu (Etsy, hoặc Google Shopping qua DataForSEO) tự lấy ở trang Kế hoạch thu.
          </p>
        </TrangRong>
      ) : (
        <>
          <form method="get" action="/thi-truong/thu-hang" className="hang-o" style={{ marginBottom: 12 }}>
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
            <button type="submit" className="phu">
              Xem cụm này
            </button>
          </form>
          <p>
            <Nhan kieu={kho.view.san === 'etsy' ? undefined : 'xanh'}>Sàn: {nhanSanThuHang(kho.view.san)}</Nhan>{' '}
            {sanChon !== null && sanChon !== kho.view.san ? `Cụm này chưa có trang kết quả nào của sàn ${nhanSanThuHang(sanChon)}, nên bảng hiện sàn ${nhanSanThuHang(kho.view.san)}. ` : ''}
            {kho.view.cacSan.length > 1
              ? `Cụm này có số của ${kho.view.cacSan.length} sàn (${kho.view.cacSan.map(nhanSanThuHang).join(', ')}). Bảng dưới chỉ là số của một sàn; thứ hạng hai sàn không trộn và không so trực tiếp với nhau.`
              : 'Mọi số trong bảng dưới thuộc sàn này.'}
          </p>
          <p>
            Cụm <strong>&quot;{kho.cum}&quot;</strong>: {soHienThi(kho.view.cacNgay.length)} ngày có ảnh chụp, từ {ngayHienThi(kho.view.cacNgay[0])} tới{' '}
            {ngayHienThi(kho.view.cacNgay[kho.view.cacNgay.length - 1])} · {soHienThi(kho.view.mau.length)} mẫu từng xuất hiện.
            {kho.view.ngayKhongChup.length > 0 ? ` Không có ảnh chụp các ngày: ${kho.view.ngayKhongChup.map(ngayHienThi).join(', ')}.` : ''}
            {lech > 0 ? ` Bảng hiện ${SO_NGAY_HIEN} ngày chụp gần nhất.` : ''}
          </p>
          <table className="bang">
            <thead>
              <tr>
                <th className="w-ma">Mã</th>
                <th>Tên mẫu</th>
                {ngayHien.map((ng) => (
                  <th key={ng} style={{ width: 66 }} className="so" title={ngayHienThi(ng)}>
                    {ngayHienThi(ng).slice(0, 5)}
                  </th>
                ))}
                <th style={{ width: 92 }} className="so">
                  Tốt nhất
                </th>
                <th style={{ width: 96 }} className="so">
                  Đánh giá
                </th>
              </tr>
            </thead>
            <tbody>
              {kho.view.mau.map((m) => (
                <tr key={m.maSanPham}>
                  <td title={`${m.maSanPham} · tiệm ${m.maTiem}`}>{m.maSanPham}</td>
                  <ODai>{m.ten}</ODai>
                  {m.lichSu.slice(lech).map((x) => (
                    <td key={x.ngay} className="so xuong-dong" title={x.trangThai === 'ngoai_10_o' ? 'Không nằm trong 10 ô đầu' : x.trangThai === 'quang_cao' ? `Ô ${x.o}, ô quảng cáo` : `Ô ${x.o}, vị trí tự nhiên ${x.viTriTuNhien}`}>
                      {x.trangThai === 'ngoai_10_o' ? (
                        <span className="mo">—</span>
                      ) : x.trangThai === 'quang_cao' ? (
                        <>
                          ô {x.o}
                          <br />
                          <Nhan kieu="canh-bao">QC</Nhan>
                        </>
                      ) : (
                        <>
                          ô {x.o}
                          <br />
                          <span className="nho mo">TN {x.viTriTuNhien}</span>
                        </>
                      )}
                    </td>
                  ))}
                  <td className="so">{m.hangTotNhat === null ? <span title="Chỉ xuất hiện ở ô quảng cáo">chỉ QC</span> : m.hangTotNhat}</td>
                  <td className="so">{m.danhGiaDau === null ? '—' : m.danhGiaDau === m.danhGiaCuoi ? soHienThi(m.danhGiaCuoi) : `${soHienThi(m.danhGiaDau)} → ${soHienThi(m.danhGiaCuoi)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="nho mo">
            Mỗi ô ghi hai số: &quot;ô&quot; là chỗ mẫu nằm trên trang (tính cả quảng cáo), &quot;TN&quot; là vị trí tự nhiên, tức vị trí sau khi
            bỏ các ô quảng cáo. Nhãn QC là hôm đó mẫu nằm ở ô quảng cáo. Dấu — là hôm đó mẫu không nằm trong 10 ô đầu; kho không gọi đó là
            hạng 11. Cột Tốt nhất chỉ tính vị trí tự nhiên; mẫu chỉ có mặt nhờ quảng cáo ghi &quot;chỉ QC&quot;. Đứng cao không có
            nghĩa là bán chạy: đây là số gián tiếp.
          </p>
        </>
      )}
    </>
  )
}
