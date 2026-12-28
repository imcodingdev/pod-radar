import Link from 'next/link'
import { FormKho } from '../../../components/FormKho'
import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../components/Khung'
import { docMoc, giaHienThi, laNgay, ngayHienThi, soHienThi } from '../../../lib/kho/dinhDang'
import { noiMoc } from '../../../lib/kho/menu'
import type { NguonRecord } from '../../../lib/kho/types'
import { BANG_CHUNG, CACH_LAY, LOAI_SO, NHIP, soTrongKho, viewNguon } from '../../../lib/kho/viewNguon'
import { docKho } from '../../../lib/mayChu'
import { batTatNguon, luuNguon, themNguonThuongDung } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

function LuaChon({ ten, nhan, bang, macDinh }: { ten: string; nhan: string; bang: Record<string, string>; macDinh: string }) {
  return (
    <label className="o">
      {nhan}
      <select name={ten} defaultValue={macDinh}>
        {Object.entries(bang).map(([ma, chu]) => (
          <option key={ma} value={ma}>
            {chu}
          </option>
        ))}
      </select>
    </label>
  )
}

function FormNguon({ nguon }: { nguon: NguonRecord | null }) {
  return (
    <FormKho hanhDong={luuNguon} nut={nguon ? 'Lưu thay đổi' : 'Thêm nguồn'} giuO={nguon !== null}>
      <input type="hidden" name="cheDo" value={nguon ? 'sua' : 'them'} />
      <div className="hang-o">
        <label className="o">
          Mã nguồn
          <input type="text" name="ma" className="vua" defaultValue={nguon?.ma ?? ''} readOnly={nguon !== null} required maxLength={40} placeholder="tiem-theo-doi" />
        </label>
        <label className="o">
          Tên nguồn
          <input type="text" name="ten" className="dai" defaultValue={nguon?.ten ?? ''} required maxLength={120} />
        </label>
        <LuaChon ten="bangChung" nhan="Cho bằng chứng loại nào" bang={BANG_CHUNG} macDinh={nguon?.bangChung ?? 'cua_hang_khac'} />
        <LuaChon ten="cachLay" nhan="Cách lấy" bang={CACH_LAY} macDinh={nguon?.cachLay ?? 'doc_trang_tay'} />
        <LuaChon ten="loaiSo" nhan="Loại số" bang={LOAI_SO} macDinh={nguon?.loaiSo ?? 'do_duoc'} />
        <LuaChon ten="nhip" nhan="Nhịp lấy" bang={NHIP} macDinh={nguon?.nhip ?? 'moi_tuan'} />
        <label className="o">
          Chi phí mỗi tháng (đô la)
          <input type="text" name="chiPhiThang" className="ngan" inputMode="decimal" defaultValue={nguon && nguon.chiPhiThang > 0 ? (nguon.chiPhiThang / 100).toFixed(2) : ''} placeholder="0" />
        </label>
        <label className="o">
          Phút công mỗi tuần
          <input type="text" name="phutMoiTuan" className="ngan" inputMode="numeric" defaultValue={nguon ? String(nguon.phutMoiTuan) : ''} placeholder="0" />
        </label>
        <label className="o">
          Đang dùng
          <select name="dangDung" defaultValue={nguon && !nguon.dangDung ? 'khong' : 'co'}>
            <option value="co">có</option>
            <option value="khong">không</option>
          </select>
        </label>
      </div>
      <div className="hang-o" style={{ marginTop: 10 }}>
        <label className="o" style={{ flex: 1 }}>
          Câu điều khoản cho phép, kèm ngày bạn đọc
          <input type="text" name="dieuKhoan" style={{ width: '100%' }} defaultValue={nguon?.dieuKhoan ?? ''} maxLength={1000} />
          <span className="goi-y">bắt buộc với &quot;Cửa chính thức (API)&quot; và &quot;Đọc trang tự động&quot;</span>
        </label>
      </div>
    </FormKho>
  )
}

export default async function TrangNguon({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const maSua = typeof sp.sua === 'string' ? sp.sua : null
  const kho = await docKho(async (store) => {
    const [nguon, lanNap, luotTim] = await Promise.all([store.danhSachNguon(), store.danhSachLanNap(), store.danhSachLuotTim()])
    return { view: viewNguon(nguon), trongKho: soTrongKho(lanNap, luotTim, moc) }
  })
  const dangSua = kho?.view.dong.find((x) => x.ma === maSua) ?? null

  return (
    <>
      <DauTrang
        tieuDe="Nguồn dữ liệu"
        cauHoi="Mỗi con số trong kho ở đâu ra, lấy bằng cách nào, tốn bao nhiêu tiền và công?"
        duongDan="/thi-truong/nguon"
        moc={moc}
        mocThamSo={mocThamSo}
      />
      {kho === null ? (
        <KhoHong />
      ) : (
        <>
          {kho.view.dong.length === 0 ? (
            <TrangRong>
              <p>
                <strong>Bảng nguồn còn trống.</strong> Bấm nút dưới đây để có sẵn năm nguồn thường dùng (các tiệm theo dõi, hai
                nguồn lượt tìm, trang kết quả tìm, đơn hàng của tiệm mình) rồi sửa cho đúng; hoặc tự thêm từng nguồn ở form
                cuối trang.
              </p>
              <FormKho hanhDong={themNguonThuongDung} nut="Thêm sẵn 5 nguồn thường dùng" />
            </TrangRong>
          ) : (
            <>
              <table className="bang">
                <thead>
                  <tr>
                    <th style={{ width: 150 }}>Mã</th>
                    <th>Tên nguồn</th>
                    <th style={{ width: 150 }}>Cách lấy</th>
                    <th style={{ width: 84 }}>Nhịp</th>
                    <th style={{ width: 96 }} className="so">
                      Tiền/tháng
                    </th>
                    <th style={{ width: 84 }} className="so">
                      Phút/tuần
                    </th>
                    <th style={{ width: 90 }}>Loại số</th>
                    <th style={{ width: 176 }}>Đang dùng</th>
                  </tr>
                </thead>
                <tbody>
                  {kho.view.dong.map((n) => (
                    <tr key={n.ma}>
                      <ODai>{n.ma}</ODai>
                      <td title={[n.ten, BANG_CHUNG[n.bangChung], n.dieuKhoan].filter(Boolean).join(' · ')}>{n.ten}</td>
                      <td title={CACH_LAY[n.cachLay] ?? n.cachLay}>{CACH_LAY[n.cachLay] ?? n.cachLay}</td>
                      <td>{NHIP[n.nhip] ?? n.nhip}</td>
                      <td className="so">{n.chiPhiThang === 0 ? 'miễn phí' : giaHienThi(n.chiPhiThang)}</td>
                      <td className="so">{soHienThi(n.phutMoiTuan)}</td>
                      <td>
                        <Nhan kieu={n.loaiSo === 'do_duoc' ? 'tot' : 'canh-bao'}>{LOAI_SO[n.loaiSo] ?? n.loaiSo}</Nhan>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <FormKho hanhDong={batTatNguon} nut={n.dangDung ? 'có · tắt' : 'không · bật'} kieuNut="phu" nutNho giuO cungHang imXong>
                            <input type="hidden" name="ma" value={n.ma} />
                          </FormKho>
                          <Link href={`${noiMoc(`/thi-truong/nguon?sua=${n.ma}`, mocThamSo)}#form-nguon`} className="nut phu nho">
                            Sửa
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={4}>
                      <strong>Cộng {kho.view.soDangDung} nguồn đang dùng</strong>
                    </td>
                    <td className="so">
                      <strong>{giaHienThi(kho.view.tongChiPhiThang)}</strong>
                    </td>
                    <td className="so">
                      <strong>{soHienThi(kho.view.tongPhutMoiTuan)}</strong>
                    </td>
                    <td colSpan={2}></td>
                  </tr>
                </tbody>
              </table>
              <p className="nho mo">
                Hai số cộng chỉ tính nguồn đang dùng. Trả tiền cho một nguồn không đổi loại số của nó: công cụ ước lượng vẫn
                cho số ước lượng. Rê chuột vào tên nguồn để đọc loại bằng chứng và câu điều khoản.
              </p>
            </>
          )}

          <h2>Kho đang có số từ đâu</h2>
          <table className="bang" style={{ maxWidth: 760 }}>
            <thead>
              <tr>
                <th>Loại số liệu</th>
                <th style={{ width: 110 }} className="so">
                  File đã nhận
                </th>
                <th style={{ width: 110 }} className="so">
                  Dòng đang có
                </th>
                <th style={{ width: 130 }}>Thu gần nhất</th>
              </tr>
            </thead>
            <tbody>
              {kho.trongKho.map((x) => (
                <tr key={x.ma}>
                  <td title={x.ma}>{x.nhan}</td>
                  <td className="so">{x.soFile === 0 ? '—' : soHienThi(x.soFile)}</td>
                  <td className="so">{x.soFile === 0 ? '—' : soHienThi(x.soDong)}</td>
                  <td>{x.ngayThuGanNhat ? ngayHienThi(x.ngayThuGanNhat) : 'chưa có'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="nho mo">Đếm các file hợp lệ có ngày thu tới ngày đang xem. Hai nguồn lượt tìm nằm ở hai dòng riêng và không cộng vào nhau.</p>

          <h2 id="form-nguon">{dangSua ? `Sửa nguồn ${dangSua.ma}` : 'Thêm nguồn'}</h2>
          <div className="hop">
            <FormNguon key={dangSua?.ma ?? 'moi'} nguon={dangSua} />
            {dangSua ? (
              <p className="nho" style={{ marginBottom: 0 }}>
                <Link href={noiMoc('/thi-truong/nguon', mocThamSo)}>Thôi sửa, quay về thêm nguồn mới</Link>
              </p>
            ) : null}
          </div>
        </>
      )}
    </>
  )
}
