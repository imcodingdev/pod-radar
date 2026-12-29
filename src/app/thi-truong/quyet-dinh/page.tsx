import Link from 'next/link'
import { FormKho } from '../../../components/FormKho'
import { DauTrang, KhoHong, Nhan, ODai } from '../../../components/Khung'
import { docMoc, laNgay, ngayHienThi, nhanLoaiSo, soHienThi } from '../../../lib/kho/dinhDang'
import { noiMoc } from '../../../lib/kho/menu'
import type { BangChungInput, QuyetDinhRecord } from '../../../lib/kho/quyetDinh'
import { BANG_CHUNG, LOAI_SO, NGUON_THUONG_DUNG } from '../../../lib/kho/viewNguon'
import { cumDangXem, goiYBangChung, NHAN_HANH_DONG, QUYET_DINH_TOI_THIEU, viewQuyetDinh } from '../../../lib/kho/viewQuyetDinh'
import { bangChungChuDe } from '../../../lib/kho/viewChuDe'
import { docDuLieuChuDe } from '../../../lib/kho/chuDe'
import { docKho, docThuongHieu } from '../../../lib/mayChu'
import { ghiKetQua, taoQuyetDinh } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

const SO_DONG_TU_GO = 2

function BangBangChung({ dong }: { dong: BangChungInput[] }) {
  if (dong.length === 0) return <p className="mo nho">Không có dòng bằng chứng nào được chép.</p>
  return (
    <table className="bang">
      <thead>
        <tr>
          <th style={{ width: 130 }}>Loại bằng chứng</th>
          <th>Câu chữ lúc quyết định</th>
          <th style={{ width: 92 }}>Loại số</th>
          <th style={{ width: 160 }}>Nguồn</th>
          <th className="w-ngay">Ngày thu</th>
        </tr>
      </thead>
      <tbody>
        {dong.map((b, i) => (
          <tr key={i}>
            <td>{BANG_CHUNG[b.loai] ?? b.loai}</td>
            <td className="xuong-dong">{b.moTa}</td>
            <td>
              <Nhan kieu={b.loaiSo === 'do_duoc' ? 'tot' : 'canh-bao'}>{nhanLoaiSo(b.loaiSo)}</Nhan>
            </td>
            <ODai>{b.nguon}</ODai>
            <td>{ngayHienThi(b.ngayThu)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function TheQuyetDinh({ q }: { q: QuyetDinhRecord }) {
  return (
    <details className="gap">
      <summary>
        <strong>{q.ma}</strong> · {ngayHienThi(q.ngay)} · &quot;{q.tuKhoa}&quot; · {NHAN_HANH_DONG[q.hanhDong]}
        {q.hanhDong === 'lam_thu' ? ` · đạt là từ ${q.nguongDat} đơn · xem lại ${ngayHienThi(q.ngayXemLai)}` : ''}
        {q.ketQua ? ` · ${q.soDon30Ngay} đơn: ${q.ketQua === 'dat' ? 'ĐẠT' : 'KHÔNG ĐẠT'}` : ''}
      </summary>
      <p>{q.ghiChu}</p>
      <BangBangChung dong={q.bangChung} />
    </details>
  )
}

export default async function TrangQuyetDinh({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const chuDeId = typeof sp.chuDe === 'string' && /^\d{1,9}$/.test(sp.chuDe) ? Number(sp.chuDe) : null
  const cumNhap = typeof sp.cum === 'string' ? sp.cum.replace(/\s+/g, ' ').trim().slice(0, 200) : ''
  const thuongHieu = (await docThuongHieu()).danhSach
  const kho = await docKho(async (store) => {
    const [quyetDinh, luotTim, thuHang, sanPham, nguon, duLieuChuDe] = await Promise.all([
      store.danhSachQuyetDinh(),
      store.danhSachLuotTim(),
      store.danhSachThuHang(),
      store.danhSachSanPhamTiem(),
      store.danhSachNguon(),
      chuDeId === null ? null : docDuLieuChuDe(store, moc),
    ])
    const duLieu = { luotTim, thuHang, sanPham }
    const chuDe = duLieuChuDe?.chuDe.find((x) => x.id === chuDeId) ?? null
    const cum = chuDe?.ten ?? cumNhap
    const bangChung = duLieuChuDe && chuDe ? bangChungChuDe(duLieuChuDe, chuDe.id, duLieu, moc) : { dong: [], soBo: 0 }
    return {
      view: viewQuyetDinh(quyetDinh, moc),
      dangXem: cumDangXem(duLieu, quyetDinh, thuongHieu, moc),
      goiY: chuDe ? bangChung.dong : cum === '' ? [] : goiYBangChung(cum, duLieu, moc),
      soBo: bangChung.soBo,
      cum,
      laChuDe: chuDe !== null,
      cacCum: [...new Set([...luotTim.map((x) => x.tuKhoa), ...thuHang.map((x) => x.tuKhoa)])].sort(),
      maNguon: [...new Set([...nguon.map((n) => n.ma), ...NGUON_THUONG_DUNG.map((n) => n.ma)])].sort(),
    }
  })
  const cum = kho?.cum ?? cumNhap

  return (
    <>
      <DauTrang
        tieuDe="Quyết định"
        cauHoi="Tôi đã quyết làm gì, bỏ gì, dựa vào đâu, và cách chọn của tôi đúng tới đâu?"
        duongDan="/thi-truong/quyet-dinh"
        moc={moc}
        mocThamSo={mocThamSo}
        giu={{ cum: kho?.laChuDe ? undefined : cum || undefined, chuDe: kho?.laChuDe ? String(chuDeId) : undefined }}
      />
      {kho === null ? (
        <KhoHong />
      ) : (
        <>
          <h2>Đến hạn xem lại</h2>
          {kho.view.toiHan.length === 0 ? (
            <p className="mo">
              Không có quyết định làm thử nào tới ngày xem lại
              {kho.view.dangCho.length > 0 ? `. ${kho.view.dangCho.length} quyết định đang chờ, gần nhất là ngày ${ngayHienThi(kho.view.dangCho[0].ngayXemLai)}.` : '.'}
            </p>
          ) : (
            kho.view.toiHan.map((q) => (
              <div className="hop" key={q.ma}>
                <p style={{ marginTop: 0 }}>
                  <strong>{q.ma}</strong> · &quot;{q.tuKhoa}&quot; · quyết định ngày {ngayHienThi(q.ngay)} · xem lại từ {ngayHienThi(q.ngayXemLai)} ·{' '}
                  <strong>đạt là từ {q.nguongDat} đơn trong 30 ngày</strong>
                </p>
                <FormKho hanhDong={ghiKetQua} nut="Ghi kết quả" cungHang>
                  <input type="hidden" name="ma" value={q.ma} />
                  <label className="o">
                    Số đơn trong 30 ngày (đếm từ đơn hàng của tiệm mình)
                    <input type="text" name="soDon30Ngay" className="ngan" required inputMode="numeric" />
                  </label>
                </FormKho>
                <p className="nho mo" style={{ marginBottom: 0 }}>
                  Máy so số đơn với ngưỡng đã viết lúc quyết định rồi ghi đạt hoặc không đạt. Ngưỡng không sửa được.
                </p>
              </div>
            ))
          )}

          <h2>Đáng xem tuần này</h2>
          {kho.dangXem.length === 0 ? (
            <p className="mo">
              Chưa có cụm từ nào có từ hai loại bằng chứng còn mới. Một loại bằng chứng (chỉ lượt tìm, hoặc chỉ tiệm khác lên
              mẫu) chưa đủ để gợi ý.
            </p>
          ) : (
            <>
              <p className="cau-hoi">
                Các cụm có ít nhất hai loại bằng chứng thu trong 45 ngày, không dính tên thương hiệu, chưa có quyết định nào
                trong 30 ngày qua. Đây chỉ là gợi ý: kho không tự quyết thay bạn.
              </p>
              {kho.dangXem.map((x) => (
                <div className="hop" key={x.tuKhoa}>
                  <p style={{ marginTop: 0 }}>
                    <strong>&quot;{x.tuKhoa}&quot;</strong> · {x.soLoai} loại bằng chứng ·{' '}
                    <Link href={`${noiMoc(`/thi-truong/quyet-dinh?cum=${encodeURIComponent(x.tuKhoa)}`, mocThamSo)}#tao`}>Tạo quyết định cho cụm này</Link>
                  </p>
                  <BangBangChung dong={x.bangChung} />
                </div>
              ))}
            </>
          )}

          <h2>Cách chọn của tôi đúng tới đâu</h2>
          <table className="bang" style={{ maxWidth: 760 }}>
            <thead>
              <tr>
                <th>Lúc quyết định có</th>
                <th style={{ width: 160 }} className="so">
                  Đạt trên tổng
                </th>
                <th style={{ width: 280 }}>Tỉ lệ</th>
              </tr>
            </thead>
            <tbody>
              {kho.view.thongKe.map((n) => (
                <tr key={n.nhom}>
                  <td>{n.nhom === 'mot_loai' ? 'một loại bằng chứng' : 'từ hai loại bằng chứng'}</td>
                  <td className="so">{n.tong === 0 ? '—' : `${n.dat} trên ${n.tong}`}</td>
                  <td>{n.phanTram === null ? <span className="mo">chưa đủ {QUYET_DINH_TOI_THIEU} quyết định để nói về tỉ lệ</span> : `${n.phanTram}%`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="nho mo">Chỉ tính quyết định làm thử đã có kết quả. Quyết định bỏ qua và chờ thêm không nằm trong hai nhóm này.</p>

          <h2 id="tao">Tạo quyết định</h2>
          <div className="hop">
            <form method="get" action="/thi-truong/quyet-dinh" className="hang-o">
              {mocThamSo ? <input type="hidden" name="moc" value={mocThamSo} /> : null}
              <label className="o">
                Bước 1: cụm từ hoặc mã sản phẩm cần quyết
                <input type="text" name="cum" className="dai" defaultValue={cum} list="cac-cum" required maxLength={200} placeholder="beeswax candle" />
              </label>
              <datalist id="cac-cum">
                {kho.cacCum.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <button type="submit" className="phu">
                Lấy bằng chứng kho đang có
              </button>
            </form>
          </div>
          {cum === '' ? (
            <p className="mo">Gõ cụm từ rồi bấm nút: kho sẽ điền sẵn các dòng bằng chứng đang có để bạn sửa câu chữ trước khi ghi.</p>
          ) : (
            <div className="hop">
              {kho.soBo > 0 ? <p className="mo">Chủ đề này có nhiều cụm: đã bỏ bớt {kho.soBo} dòng bằng chứng, giữ các dòng có lượt tìm cao nhất.</p> : null}
              <FormKho key={cum} hanhDong={taoQuyetDinh} nut="Ghi vào sổ quyết định" dangChay="Đang ghi…">
                <input type="hidden" name="tuKhoa" value={cum} />
                <input type="hidden" name="bc_so" value={kho.goiY.length + SO_DONG_TU_GO} />
                <p style={{ marginTop: 0 }}>
                  Bước 2: quyết định cho <strong>&quot;{cum}&quot;</strong>
                </p>
                <div className="hang-o">
                  <label className="o">
                    Mã quyết định
                    <input type="text" name="ma" className="ngan" defaultValue={kho.view.maKeTiep} required maxLength={40} />
                  </label>
                  <label className="o">
                    Ngày quyết định
                    <input type="date" name="ngay" defaultValue={moc} required />
                  </label>
                  <label className="o">
                    Hành động
                    <select name="hanhDong" defaultValue="lam_thu">
                      <option value="lam_thu">làm thử một mẫu</option>
                      <option value="bo_qua">bỏ qua</option>
                      <option value="cho_them">chờ thêm bằng chứng</option>
                    </select>
                  </label>
                  <label className="o">
                    Ngưỡng đạt (số đơn trong 30 ngày)
                    <input type="text" name="nguongDat" className="ngan" inputMode="numeric" placeholder="10" />
                    <span className="goi-y">bắt buộc khi làm thử</span>
                  </label>
                  <label className="o">
                    Ngày xem lại
                    <input type="date" name="ngayXemLai" defaultValue={kho.view.ngayXemLaiMacDinh} />
                    <span className="goi-y">bắt buộc khi làm thử</span>
                  </label>
                </div>
                <div className="hang-o" style={{ marginTop: 10 }}>
                  <label className="o" style={{ flex: 1 }}>
                    Ghi chú: vì sao quyết như vậy, và điều gì sẽ không làm
                    <input type="text" name="ghiChu" style={{ width: '100%' }} required maxLength={1000} />
                  </label>
                </div>
                <h3>Bằng chứng sẽ được chép vào quyết định</h3>
                {kho.goiY.length === 0 ? (
                  <p className="mo nho">Kho chưa có bằng chứng nào cho &quot;{cum}&quot; tính tới ngày đang xem. Bạn vẫn có thể tự gõ ở hai dòng dưới.</p>
                ) : null}
                <table className="bang">
                  <thead>
                    <tr>
                      <th style={{ width: 52 }}>Chép</th>
                      <th style={{ width: 150 }}>Loại bằng chứng</th>
                      <th>Câu chữ (sửa được)</th>
                      <th style={{ width: 118 }}>Loại số</th>
                      <th style={{ width: 170 }}>Nguồn</th>
                      <th style={{ width: 150 }}>Ngày thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...kho.goiY, ...Array.from({ length: SO_DONG_TU_GO }, () => null)].map((b, i) => (
                      <tr key={i}>
                        <td>
                          {b ? (
                            <>
                              <input type="hidden" name={`bc_tuKho_${i}`} value="1" />
                              <input type="checkbox" name={`bc_chon_${i}`} value="co" defaultChecked aria-label={`Chép dòng bằng chứng ${i + 1}`} />
                            </>
                          ) : (
                            <span className="mo nho">tự gõ</span>
                          )}
                        </td>
                        <td>
                          <select name={`bc_loai_${i}`} defaultValue={b?.loai ?? 'cua_minh'} style={{ width: '100%' }}>
                            {Object.entries(BANG_CHUNG).map(([ma, chu]) => (
                              <option key={ma} value={ma}>
                                {chu}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input type="text" name={`bc_moTa_${i}`} defaultValue={b?.moTa ?? ''} maxLength={500} style={{ width: '100%' }} placeholder={b ? undefined : 'ví dụ: mẫu cũ của tiệm bán 14 đơn tháng 11'} />
                        </td>
                        <td>
                          <select name={`bc_loaiSo_${i}`} defaultValue={b?.loaiSo ?? 'do_duoc'} style={{ width: '100%' }}>
                            {Object.entries(LOAI_SO).map(([ma, chu]) => (
                              <option key={ma} value={ma}>
                                {chu}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <select name={`bc_nguon_${i}`} defaultValue={b?.nguon ?? 'don-hang'} style={{ width: '100%' }}>
                            {[...new Set([...kho.maNguon, ...(b ? [b.nguon] : [])])].map((ma) => (
                              <option key={ma} value={ma}>
                                {ma}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td>
                          <input type="date" name={`bc_ngayThu_${i}`} defaultValue={b?.ngayThu ?? moc} style={{ width: '100%' }} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="nho mo">
                  Câu chữ ở đây được chép nguyên vào quyết định và không đổi theo kho về sau. Ngưỡng đạt và ngày xem lại viết
                  bây giờ, trước khi biết kết quả; ghi rồi thì không sửa được.
                </p>
              </FormKho>
            </div>
          )}

          <h2>Sổ quyết định</h2>
          {kho.view.tatCa.length === 0 ? (
            <p className="mo">Sổ còn trống{mocThamSo ? ` tính tới ngày ${ngayHienThi(moc)}` : ''}. Quyết định bỏ qua cũng nên ghi: chỉ ghi những lần làm thì không biết mình đã bỏ lỡ gì.</p>
          ) : (
            <>
              <p>{soHienThi(kho.view.tatCa.length)} quyết định. Bấm vào từng dòng để đọc ghi chú và bằng chứng đã chép.</p>
              {kho.view.tatCa.map((q) => (
                <TheQuyetDinh key={q.ma} q={q} />
              ))}
            </>
          )}
        </>
      )}
    </>
  )
}
