import Link from 'next/link'
import { FormKho } from '../../../components/FormKho'
import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../components/Khung'
import { docMoc, giaHienThi, laNgay, ngayHienThi, nhanLyDoLoai, soHienThi } from '../../../lib/kho/dinhDang'
import { noiMoc } from '../../../lib/kho/menu'
import { congNgay } from '../../../lib/kho/quyetDinh'
import { dongBiLoaiTheoLyDo, mauKiemTay } from '../../../lib/kho/viewKiem'
import { docKho } from '../../../lib/mayChu'
import { ghiKiemTay } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

const SO_DONG_MOI_NHOM = 50

export default async function TrangKiem({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const kho = await docKho(async (store) => {
    const [biLoai, lanNap, kiemTay, anhChup] = await Promise.all([
      store.danhSachDongBiLoai(),
      store.danhSachLanNap(),
      store.danhSachKiemTay(),
      store.danhSachAnhChup({ tuNgay: congNgay(moc, -6), denNgay: moc }),
    ])
    return {
      nhom: dongBiLoaiTheoLyDo(biLoai, lanNap, moc),
      mau: mauKiemTay(anhChup, kiemTay, moc),
      soLanNap: lanNap.length,
      soChoXem: lanNap.filter((x) => x.ketQua === 'cho_xem').length,
      soHong: lanNap.filter((x) => x.ketQua === 'loi' && x.ngayThu <= moc).length,
    }
  })
  const tongLoai = kho ? kho.nhom.reduce((n, x) => n + x.soDong, 0) : 0

  return (
    <>
      <DauTrang
        tieuDe="Kiểm dữ liệu"
        cauHoi="Những dòng nào không được vào kho và vì sao, và số trong kho có khớp với trang thật không?"
        duongDan="/thi-truong/kiem"
        moc={moc}
        mocThamSo={mocThamSo}
      />
      {kho === null ? (
        <KhoHong />
      ) : kho.soLanNap === 0 ? (
        <TrangRong nut={[{ nhan: 'Mở trang Nạp dữ liệu', duongDan: '/thi-truong/lan-nap' }, { nhan: 'Thêm tiệm rồi nhập tay', duongDan: '/thi-truong/tiem' }]}>
          <p>
            <strong>Kho chưa nạp file nào nên chưa có gì để kiểm.</strong> Nạp số liệu trước; mỗi dòng không qua phép kiểm sẽ
            hiện ở đây kèm lý do.
          </p>
        </TrangRong>
      ) : (
        <>
          {kho.soChoXem > 0 || kho.soHong > 0 ? (
            <p className="bao-moc">
              {kho.soChoXem > 0 ? (
                <>
                  Có <strong>{kho.soChoXem}</strong> lô đang chờ bạn Chấp nhận hoặc Từ chối.{' '}
                </>
              ) : null}
              {kho.soHong > 0 ? (
                <>
                  Có <strong>{kho.soHong}</strong> file hỏng (không phải bảng số).{' '}
                </>
              ) : null}
              <Link href={noiMoc('/thi-truong/lan-nap', mocThamSo)}>Mở trang Nạp dữ liệu</Link>
            </p>
          ) : null}

          <h2>Dòng bị loại theo lý do</h2>
          {kho.nhom.length === 0 ? (
            <p className="mo">
              Không có dòng nào bị loại. Điều đó chưa nói là file tốt: một file sai đều cả cột vẫn qua được phép kiểm từng
              dòng, nên mới có phép kiểm cả lô và mẫu kiểm tay bên dưới.
            </p>
          ) : (
            <>
              <p>
                <strong>{soHienThi(tongLoai)}</strong> dòng bị loại, chia theo {kho.nhom.length} lý do. Dòng bị loại không vào ảnh
                chụp nhưng được giữ nguyên văn ở đây.
              </p>
              {kho.nhom.map((nhom) => (
                <div key={nhom.lyDo}>
                  <h3>
                    {nhanLyDoLoai(nhom.lyDo)} · {soHienThi(nhom.soDong)} dòng
                  </h3>
                  <table className="bang">
                    <thead>
                      <tr>
                        <th className="w-ngay">Ngày thu</th>
                        <th style={{ width: 250 }}>File</th>
                        <th style={{ width: 70 }} className="so">
                          Dòng số
                        </th>
                        <th>Nguyên văn trong file</th>
                      </tr>
                    </thead>
                    <tbody>
                      {nhom.dong.slice(0, SO_DONG_MOI_NHOM).map((d) => (
                        <tr key={d.id} className="loai">
                          <td>{ngayHienThi(d.ngayThu)}</td>
                          <ODai>{d.file}</ODai>
                          <td className="so">{d.soDong}</td>
                          <ODai>{d.noiDung}</ODai>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {nhom.dong.length > SO_DONG_MOI_NHOM ? <p className="nho mo">Đang hiện {SO_DONG_MOI_NHOM} dòng gần nhất của lý do này.</p> : null}
                </div>
              ))}
            </>
          )}

          <h2>Mẫu kiểm tay của tuần</h2>
          <p className="cau-hoi">
            Tuần {ngayHienThi(kho.mau.tuanTu)}–{ngayHienThi(kho.mau.tuanDen)}: mở trang thật của từng sản phẩm dưới đây, so tên và giá
            với số trong kho, rồi bấm Khớp hoặc Lệch. Năm dòng mỗi tuần là đủ để biết bộ thu còn đọc đúng không.
          </p>
          {kho.mau.muc.length === 0 ? (
            <p className="mo">Bảy ngày tính tới ngày đang xem không có ảnh chụp nào, nên chưa có gì để soi.</p>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th className="w-ngay">Ngày chụp</th>
                  <th className="w-ma">Tiệm</th>
                  <th className="w-ma">Mã</th>
                  <th>Tên trong kho</th>
                  <th className="w-gia so">Giá kho</th>
                  <th style={{ width: 70 }}>Trang</th>
                  <th style={{ width: 190 }}>Kết quả soi</th>
                </tr>
              </thead>
              <tbody>
                {kho.mau.muc.map((m) => (
                  <tr key={`${m.ngay}/${m.maTiem}/${m.maSanPham}`}>
                    <td>{ngayHienThi(m.ngay)}</td>
                    <td>
                      <Link href={noiMoc(`/thi-truong/tiem/${m.maTiem}`, mocThamSo)}>{m.maTiem}</Link>
                    </td>
                    <ODai>{m.maSanPham}</ODai>
                    <ODai>{m.ten}</ODai>
                    <td className="so">{giaHienThi(m.gia)}</td>
                    <td>
                      {m.url ? (
                        <a href={m.url} target="_blank" rel="noreferrer noopener">
                          mở
                        </a>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      {m.ketQua ? (
                        <Nhan kieu={m.ketQua === 'khop' ? 'tot' : 'xau'}>{m.ketQua === 'khop' ? 'khớp' : 'lệch'}</Nhan>
                      ) : (
                        <div style={{ display: 'flex', gap: 6 }}>
                          {(['khop', 'lech'] as const).map((kq) => (
                            <FormKho key={kq} hanhDong={ghiKiemTay} nut={kq === 'khop' ? 'Khớp' : 'Lệch'} kieuNut={kq === 'khop' ? 'phu' : 'nguy'} nutNho giuO cungHang imXong>
                              <input type="hidden" name="ngay" value={m.ngay} />
                              <input type="hidden" name="maTiem" value={m.maTiem} />
                              <input type="hidden" name="maSanPham" value={m.maSanPham} />
                              <input type="hidden" name="ketQua" value={kq} />
                            </FormKho>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="nho mo">
            Mẫu này đã soi {kho.mau.soDaSoi} trên {kho.mau.muc.length} dòng. Từ trước tới nay:{' '}
            {kho.mau.tongKhop + kho.mau.tongLech === 0 ? 'chưa soi dòng nào' : `${soHienThi(kho.mau.tongKhop)} dòng khớp, ${soHienThi(kho.mau.tongLech)} dòng lệch`}.
          </p>
        </>
      )}
    </>
  )
}
