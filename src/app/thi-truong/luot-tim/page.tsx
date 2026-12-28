import { FormKho } from '../../../components/FormKho'
import { DauTrang, KhoHong, Nhan, TrangRong } from '../../../components/Khung'
import {
  docMoc,
  laNgay,
  motChuSoHienThi,
  ngayHienThi,
  nhanLoaiSo,
  nhanNguonLuotTim,
  phanTramHienThi,
  soHienThi,
  thangHienThi,
} from '../../../lib/kho/dinhDang'
import { coThuongHieu } from '../../../lib/kho/phanTich'
import { NGUON_QUANG_CAO, NGUON_SAN, NHAN_CHIEU, NHAN_XAC_NHAN, SO_NGAY_CU, viewLuotTim, type OLuotTim } from '../../../lib/kho/viewLuotTim'
import { docKho, docThuongHieu } from '../../../lib/mayChu'
import { themLuotTim } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

function OSo({ o }: { o: OLuotTim | undefined }) {
  if (!o) return <td className="xuong-dong mo">— chưa có số</td>
  return (
    <td className="xuong-dong">
      <strong>{soHienThi(o.luotTim)}</strong> <span className="mo nho">tháng {thangHienThi(o.thang)}</span>
      <br />
      <Nhan kieu={o.loaiSo === 'do_duoc' ? 'tot' : 'canh-bao'}>{nhanLoaiSo(o.loaiSo)}</Nhan>{' '}
      {o.cu ? <Nhan kieu="xau">cũ, thu {ngayHienThi(o.ngayThu)}</Nhan> : <span className="mo nho">thu {ngayHienThi(o.ngayThu)}</span>}
    </td>
  )
}

function OChieu({ o }: { o: OLuotTim | undefined }) {
  if (!o) return <td className="mo">—</td>
  if (o.chieu === null || o.phanTram === null) {
    return (
      <td className="xuong-dong mo nho" title={`Cần số của tháng ${thangHienThi(o.thangDau)} để so`}>
        chưa đủ số ba tháng
      </td>
    )
  }
  return (
    <td className="xuong-dong" title={`Tháng ${thangHienThi(o.thangDau)}: ${soHienThi(o.luotTimDau)} → tháng ${thangHienThi(o.thang)}: ${soHienThi(o.luotTim)}`}>
      <Nhan kieu={o.chieu === 'tang' ? 'tot' : o.chieu === 'giam' ? 'xau' : undefined}>{NHAN_CHIEU[o.chieu]}</Nhan>{' '}
      {o.phanTram >= 0 ? '+' : '−'}
      {phanTramHienThi(o.phanTram)}
    </td>
  )
}

export default async function TrangLuotTim({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const kho = await docKho(async (store) => viewLuotTim(await store.danhSachLuotTim(), moc))
  const thuongHieu = (await docThuongHieu()).danhSach

  return (
    <>
      <DauTrang
        tieuDe="Lượt tìm"
        cauHoi="Người mua có đang tìm cụm từ này không, đang tăng hay giảm, và hai nguồn có nói cùng một điều không?"
        duongDan="/thi-truong/luot-tim"
        moc={moc}
        mocThamSo={mocThamSo}
      />
      {kho === null ? (
        <KhoHong />
      ) : (
        <>
          {kho.dong.length === 0 ? (
            <TrangRong nut={[{ nhan: 'Thêm lượt tìm bằng tay', duongDan: '#them-luot-tim' }, { nhan: 'Tải file lượt tìm lên', duongDan: '/thi-truong/lan-nap#tai-file' }]}>
              <p>
                <strong>Kho chưa có con số lượt tìm nào{mocThamSo ? ` thu tới ngày ${ngayHienThi(moc)}` : ''}.</strong> Gõ từng con số ở
                form bên dưới, hoặc tải file xuất từ công cụ từ khoá ở trang Nạp dữ liệu.
              </p>
            </TrangRong>
          ) : (
            <>
              <table className="bang">
                <thead>
                  <tr>
                    <th>Cụm từ</th>
                    <th style={{ width: 178 }} title={nhanNguonLuotTim(NGUON_QUANG_CAO)}>
                      Nguồn quảng cáo
                    </th>
                    <th style={{ width: 112 }}>Ba tháng</th>
                    <th style={{ width: 178 }} title={nhanNguonLuotTim(NGUON_SAN)}>
                      Nguồn sàn
                    </th>
                    <th style={{ width: 112 }}>Ba tháng</th>
                    <th style={{ width: 118 }}>Hai nguồn</th>
                    <th style={{ width: 128 }}>Mùa</th>
                  </tr>
                </thead>
                <tbody>
                  {kho.dong.map((d) => {
                    const th = coThuongHieu(d.tuKhoa, thuongHieu)
                    const qc = d.nguon[NGUON_QUANG_CAO]
                    const san = d.nguon[NGUON_SAN]
                    return (
                      <tr key={d.tuKhoa}>
                        <td className="xuong-dong" title={d.tuKhoa}>
                          {d.tuKhoa}
                          {th ? (
                            <>
                              <br />
                              <Nhan kieu="xau">có tên thương hiệu &quot;{th}&quot;</Nhan>
                            </>
                          ) : null}
                        </td>
                        <OSo o={qc} />
                        <OChieu o={qc} />
                        <OSo o={san} />
                        <OChieu o={san} />
                        <td className="xuong-dong">
                          <Nhan kieu={d.xacNhan === 'cung_chieu' ? 'tot' : d.xacNhan === 'chua_xac_nhan' ? 'canh-bao' : undefined}>
                            {NHAN_XAC_NHAN[d.xacNhan]}
                          </Nhan>
                        </td>
                        <td className="xuong-dong">
                          {d.muaCaoNhat ? (
                            <>
                              {d.theoMua ? <Nhan kieu="xanh">theo mùa</Nhan> : null} cao nhất {motChuSoHienThi(d.muaCaoNhat.chiSo)} lần ở tháng{' '}
                              {d.muaCaoNhat.thang.slice(5)}
                            </>
                          ) : (
                            <span className="mo nho">chưa đủ 12 tháng</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <p className="nho mo">
                Hai nguồn nằm ở hai cột riêng và không bao giờ cộng lại: mỗi nơi đếm một nhóm người khác nhau. &quot;Ba tháng&quot; so
                tháng mới nhất với hai tháng trước đó của cùng nguồn; đổi dưới 10% là đi ngang. Chỉ số mùa là tháng cao nhất so
                với trung bình 12 tháng gần nhất của cùng nguồn; từ 2 lần trở lên thì cụm mang nhãn theo mùa. Con số thu quá{' '}
                {SO_NGAY_CU} ngày so với ngày đang xem mang nhãn cũ.
              </p>
            </>
          )}

          <h2 id="them-luot-tim">Thêm lượt tìm bằng tay</h2>
          <div className="hop">
            <FormKho hanhDong={themLuotTim} nut="Lưu con số" dangChay="Đang lưu…">
              <div className="hang-o">
                <label className="o">
                  Cụm từ
                  <input type="text" name="tuKhoa" className="dai" required maxLength={120} placeholder="canvas wall art" />
                </label>
                <label className="o">
                  Con số lấy từ đâu
                  <select name="nguon" defaultValue={NGUON_QUANG_CAO}>
                    <option value={NGUON_QUANG_CAO}>{nhanNguonLuotTim(NGUON_QUANG_CAO)}</option>
                    <option value={NGUON_SAN}>{nhanNguonLuotTim(NGUON_SAN)}</option>
                  </select>
                </label>
                <label className="o">
                  Tháng con số nói tới
                  <input type="month" name="thang" required />
                </label>
                <label className="o">
                  Lượt tìm trong tháng
                  <input type="text" name="luotTim" className="ngan" required inputMode="numeric" placeholder="2400" />
                </label>
                <label className="o">
                  Loại số
                  <select name="loaiSo" defaultValue="do_duoc">
                    <option value="do_duoc">đo được (nơi đó tự đếm)</option>
                    <option value="uoc_luong">ước lượng (công cụ tự tính)</option>
                    <option value="gian_tiep">gián tiếp (suy từ dấu hiệu khác)</option>
                  </select>
                </label>
              </div>
            </FormKho>
            <p className="nho mo" style={{ marginBottom: 0 }}>
              Ngày thu được ghi là hôm nay. Nhập lại cùng cụm, cùng nguồn, cùng tháng thì con số mới thay con số cũ. Không biết
              số của một tháng thì bỏ qua tháng đó, đừng điền 0.
            </p>
          </div>
        </>
      )}
    </>
  )
}
