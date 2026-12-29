import Link from 'next/link'
import { FormKho } from '../../../../components/FormKho'
import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../../components/Khung'
import { docDuLieuChuDe } from '../../../../lib/kho/chuDe'
import { docMoc, giaHienThi, laNgay, ngayHienThi, nhanLoaiSo, nhanNguonLuotTim, soHienThi, thangHienThi } from '../../../../lib/kho/dinhDang'
import { noiMoc } from '../../../../lib/kho/menu'
import { viewMotChuDe, type MotChuDeView } from '../../../../lib/kho/viewChuDe'
import { docKho } from '../../../../lib/mayChu'
import { go, suaTen, them, xoa } from '../actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

const TOI_DA_DONG = 200

function ngayCuaMau(x: MotChuDeView['mau'][number]): string {
  if (x.ngayMoi === null) return 'có từ trước'
  if (x.theoNgayDang) return `đăng ${ngayHienThi(x.ngayMoi)}`
  return x.dungNgay ? ngayHienThi(x.ngayMoi) : `khoảng ${ngayHienThi(x.tuNgay).slice(0, 5)} tới ${ngayHienThi(x.ngayMoi)}`
}

export default async function TrangMotChuDe({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: ThamSo }) {
  const [{ id: idChu }, sp] = await Promise.all([params, searchParams])
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const id = /^\d{1,9}$/.test(idChu) ? Number(idChu) : null
  const kho = await docKho(async (store) => {
    if (id === null) return { view: null }
    const [duLieu, luotTim] = await Promise.all([docDuLieuChuDe(store, moc), store.danhSachLuotTim()])
    return { view: viewMotChuDe(duLieu, id, luotTim, moc) }
  })
  const view = kho?.view ?? null

  return (
    <>
      <DauTrang
        tieuDe={view ? `Chủ đề: ${view.dong.ten}` : 'Chủ đề mẫu'}
        cauHoi="Tiệm nào đang làm chủ đề này, mẫu nào mới lên, bán giá bao nhiêu?"
        duongDan={id === null ? '/thi-truong/chu-de' : `/thi-truong/chu-de/${id}`}
        moc={moc}
        mocThamSo={mocThamSo}
      />
      {kho === null ? (
        <KhoHong />
      ) : view === null ? (
        <TrangRong nut={[{ nhan: 'Về danh sách chủ đề', duongDan: noiMoc('/thi-truong/chu-de', mocThamSo) }]}>
          <p>
            <strong>Chủ đề này không còn trong kho.</strong>
          </p>
          <p>Đường dẫn đã cũ, hoặc chủ đề đã bị xoá.</p>
        </TrangRong>
      ) : (
        <>
          <p>
            <Link href={noiMoc('/thi-truong/chu-de', mocThamSo)}>← Mọi chủ đề</Link>
          </p>
          <div className="luoi-the">
            <div className="the">
              <span className="so">
                {view.dong.soTiemCo}/{view.dong.soTiemTinh}
              </span>
              <span className="nhan">tiệm có mẫu chủ đề này</span>
            </div>
            <div className="the">
              <span className="so">{soHienThi(view.dong.soMauDangCo)}</span>
              <span className="nhan">mẫu đang có</span>
            </div>
            <div className="the">
              <span className="so">{soHienThi(view.dong.moi30)}</span>
              <span className="nhan">mẫu mới 30 ngày qua</span>
            </div>
            <div className="the">
              <span className="so">{giaHienThi(view.gia.trungVi)}</span>
              <span className="nhan">
                giá giữa (thấp {giaHienThi(view.gia.thapNhat)}, cao {giaHienThi(view.gia.caoNhat)})
              </span>
            </div>
          </div>
          <p>
            {view.dong.soSanh ? `Các tiệm so được: ${view.dong.soSanh.truoc} mẫu mới trong 30 ngày trước, ${view.dong.soSanh.nay} mẫu trong 30 ngày qua. ` : 'Chưa đủ tiệm để so với 30 ngày trước. '}
            {view.dong.nhan === 'dang_len' ? <Nhan kieu="tot">đang lên</Nhan> : null}
            {view.dong.nhan === 'co_the_dang_len' ? <Nhan kieu="canh-bao">có thể đang lên</Nhan> : null}
          </p>
          <p className="hang-nut">
            <Link className="nut" href={noiMoc(`/thi-truong/quyet-dinh?chuDe=${view.dong.id}`, mocThamSo) + '#tao'}>
              Ghi quyết định
            </Link>
          </p>

          <h2>Các mẫu, mới nhất trước</h2>
          {view.mau.length === 0 ? (
            <p className="mo">Chưa có mẫu nào khớp. Thêm cụm từ ở mục Cụm của chủ đề bên dưới.</p>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th>Tên mẫu</th>
                  <th style={{ width: 110 }}>Tiệm</th>
                  <th style={{ width: 192 }}>Lên từ</th>
                  <th className="w-gia so">Giá</th>
                  <th style={{ width: 120 }}>Khớp cụm</th>
                </tr>
              </thead>
              <tbody>
                {view.mau.slice(0, TOI_DA_DONG).map((x) => (
                  <tr key={`${x.maTiem}|${x.maSanPham}`}>
                    <td title={`${x.ten} (${x.maSanPham})`}>
                      {x.conBan ? null : <Nhan>đã gỡ</Nhan>}{' '}
                      {x.url ? (
                        <a href={x.url} target="_blank" rel="noreferrer">
                          {x.ten}
                        </a>
                      ) : (
                        x.ten
                      )}
                    </td>
                    <ODai>{view.theoTiem.find((t) => t.maTiem === x.maTiem)?.ten ?? x.maTiem}</ODai>
                    <td>{ngayCuaMau(x)}</td>
                    <td className="so">{giaHienThi(x.gia)}</td>
                    <ODai>{x.khopCum.join(', ')}</ODai>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {view.mau.length > TOI_DA_DONG ? <p className="mo nho">Hiện {TOI_DA_DONG} mẫu mới nhất, còn {soHienThi(view.mau.length - TOI_DA_DONG)} mẫu nữa.</p> : null}

          <div className="hai-cot">
            <div>
              <h2>Theo từng tiệm</h2>
              <table className="bang">
                <thead>
                  <tr>
                    <th>Tiệm</th>
                    <th style={{ width: 100 }} className="so">
                      Mẫu đang có
                    </th>
                    <th style={{ width: 110 }} className="so">
                      Mới 30 ngày
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {view.theoTiem.map((x) => (
                    <tr key={x.maTiem}>
                      <td title={x.ten}>
                        <Link href={noiMoc(`/thi-truong/tiem/${x.maTiem}`, mocThamSo)}>{x.ten}</Link> {x.motPhan ? <Nhan kieu="canh-bao">thấy một phần</Nhan> : null}
                      </td>
                      <td className="so">{soHienThi(x.soMau)}</td>
                      <td className="so">{soHienThi(x.moi30)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <h2>Từ hay đi kèm</h2>
              {view.tuDiKem.length === 0 ? (
                <p className="mo">Chưa có từ nào đi kèm ở từ hai mẫu trở lên.</p>
              ) : (
                <table className="bang">
                  <thead>
                    <tr>
                      <th>Từ</th>
                      <th style={{ width: 100 }} className="so">
                        Số mẫu
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {view.tuDiKem.map((x) => (
                      <tr key={x.tu}>
                        <td>{x.tu}</td>
                        <td className="so">{soHienThi(x.soMau)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          <h2>Lượt tìm của các cụm</h2>
          {view.luotTim.length === 0 ? (
            <p className="mo">Kho chưa có lượt tìm của cụm nào trong chủ đề này.</p>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th>Cụm tìm</th>
                  <th style={{ width: 230 }}>Nguồn</th>
                  <th style={{ width: 90 }}>Tháng</th>
                  <th style={{ width: 100 }} className="so">
                    Lượt tìm
                  </th>
                  <th style={{ width: 100 }}>Loại số</th>
                </tr>
              </thead>
              <tbody>
                {view.luotTim.map((x) => (
                  <tr key={`${x.tuKhoa}|${x.nguon}`}>
                    <ODai>{x.tuKhoa}</ODai>
                    <ODai>{nhanNguonLuotTim(x.nguon)}</ODai>
                    <td>{thangHienThi(x.thang)}</td>
                    <td className="so">{soHienThi(x.luotTim)}</td>
                    <td>{nhanLoaiSo(x.loaiSo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h2>Cụm của chủ đề</h2>
          <p className="cau-hoi">Một mẫu thuộc chủ đề khi tiêu đề có nguyên một trong các cụm này, đúng thứ tự.</p>
          <div className="hop">
            <div className="cac-nut">
              {view.cum.map((x) => (
                <FormKho key={x.cum} hanhDong={go} nut={`Gỡ "${x.hien}"`} kieuNut="phu" nutNho cungHang>
                  <input type="hidden" name="chuDeId" value={view.dong.id} />
                  <input type="hidden" name="cum" value={x.hien} />
                </FormKho>
              ))}
            </div>
            <FormKho hanhDong={them} nut="Thêm cụm" cungHang>
              <input type="hidden" name="chuDeId" value={view.dong.id} />
              <label className="o">
                Cụm mới
                <input type="text" name="cum" className="dai" placeholder="pet loss" required maxLength={80} />
              </label>
            </FormKho>
          </div>
          <div className="hop">
            <FormKho key={view.dong.ten} hanhDong={suaTen} nut="Đổi tên" kieuNut="phu" giuO cungHang>
              <input type="hidden" name="chuDeId" value={view.dong.id} />
              <label className="o">
                Tên chủ đề
                <input type="text" name="ten" className="dai" defaultValue={view.dong.ten} maxLength={80} required />
              </label>
            </FormKho>
            <FormKho hanhDong={xoa} nut="Xoá chủ đề" kieuNut="nguy" nutNho xacNhan="Xoá chủ đề này? Sản phẩm trong kho không bị xoá, các cụm quay lại danh sách gợi ý.">
              <input type="hidden" name="chuDeId" value={view.dong.id} />
            </FormKho>
          </div>
        </>
      )}
    </>
  )
}
