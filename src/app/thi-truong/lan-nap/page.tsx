import Link from 'next/link'
import { FormKho } from '../../../components/FormKho'
import { FormTaiFile } from '../../../components/FormTaiFile'
import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../components/Khung'
import {
  dienGiaiLyDoLo,
  docMoc,
  homNay,
  laNgay,
  ngayGioHienThi,
  ngayHienThi,
  nhanKetQuaNap,
  nhanLyDoLoai,
  nhanNguonTho,
  soHienThi,
} from '../../../lib/kho/dinhDang'
import { noiMoc } from '../../../lib/kho/menu'
import { viewLanNap } from '../../../lib/kho/viewTongQuan'
import { docKho } from '../../../lib/mayChu'
import { chapNhan, napNgay, taiFile, tuChoi } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

const KIEU: Record<string, 'tot' | 'canh-bao' | 'xau' | undefined> = { ok: 'tot', cho_xem: 'canh-bao', loi: 'xau', tu_choi: 'xau' }
const NHAN_NGAN: Record<string, string> = { tiem: 'Tiệm', 'tim-kiem': 'Tìm kiếm', 'tu-khoa': 'Lượt tìm' }
const SO_DONG_LICH_SU = 150

export default async function TrangLanNap({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const xem = typeof sp.xem === 'string' && /^\d+$/.test(sp.xem) ? Number(sp.xem) : null
  const kho = await docKho(async (store) => {
    const [lanNap, tiem, biLoai] = await Promise.all([store.danhSachLanNap(), store.danhSachTiem(), store.danhSachDongBiLoai()])
    return { ...viewLanNap(lanNap), tiem, biLoai }
  })
  const dangXem = kho && xem !== null ? (kho.lichSu.find((x) => x.id === xem) ?? null) : null
  const dongDangXem = kho && dangXem ? kho.biLoai.filter((x) => x.lanNapId === dangXem.id) : []

  return (
    <>
      <DauTrang
        tieuDe="Nạp dữ liệu"
        cauHoi="Kho đã nhận những file nào, file nào hỏng, và lô nào đang chờ bạn quyết?"
        duongDan="/thi-truong/lan-nap"
        moc={moc}
        mocThamSo={mocThamSo}
        khongMoc
      />
      {kho === null ? (
        <KhoHong />
      ) : (
        <>
          <div className="hop">
            <h3 style={{ marginTop: 0 }}>Nạp các file đang nằm trong thư mục thi-truong-tho</h3>
            <p className="nho mo">
              Dùng sau khi bạn chép file vào thư mục đó bằng tay, hoặc sau một lượt thu tự động. File đã nạp rồi thì kho bỏ
              qua, bấm nhiều lần không sinh số trùng.
            </p>
            <FormKho hanhDong={napNgay} nut="Nạp ngay" dangChay="Đang nạp…" />
          </div>

          <h2>Lô chờ bạn xem</h2>
          {kho.choXem.length === 0 ? (
            <p className="mo">Không có lô nào đang chờ. Kho giữ một lô lại khi số liệu của nó khác thường so với lần trước của cùng tiệm.</p>
          ) : (
            <>
              <p className="cau-hoi">
                Kho chưa đưa dòng nào của các lô này vào ảnh chụp. Mở file thô trong thư mục <code>thi-truong-tho</code>, so
                với trang thật của tiệm, rồi chọn. Chấp nhận nghĩa là số liệu đúng (tiệm đổi thật); Từ chối nghĩa là lần thu
                đó hỏng.
              </p>
              {kho.choXem.map((x) => (
                <div className="hop" key={x.id}>
                  <p style={{ marginTop: 0 }}>
                    <strong>Tiệm {x.ten}</strong> · ngày thu {ngayHienThi(x.ngayThu)} · file <code>{x.file}</code>
                  </p>
                  <p>
                    <Nhan kieu="canh-bao">Chờ xem</Nhan> {dienGiaiLyDoLo(x.lyDoLo)}
                  </p>
                  <div className="hang-nut">
                    <FormKho hanhDong={chapNhan} nut="Chấp nhận" dangChay="Đang nạp…" xacNhan={`Chấp nhận lô của tiệm ${x.ten} ngày ${ngayHienThi(x.ngayThu)}? Các dòng của lô sẽ vào ảnh chụp.`}>
                      <input type="hidden" name="lanNapId" value={x.id} />
                    </FormKho>
                    <FormKho hanhDong={tuChoi} nut="Từ chối" kieuNut="nguy" xacNhan={`Từ chối lô của tiệm ${x.ten} ngày ${ngayHienThi(x.ngayThu)}? Không dòng nào của lô vào ảnh chụp.`}>
                      <input type="hidden" name="lanNapId" value={x.id} />
                    </FormKho>
                  </div>
                </div>
              ))}
            </>
          )}

          <h2 id="tai-file">Tải file CSV lên</h2>
          <div className="hop">
            <FormTaiFile hanhDong={taiFile} tiem={kho.tiem.map((t) => ({ ma: t.ma, ten: t.ten }))} homNay={homNay()} />
          </div>

          {dangXem ? (
            <>
              <h2 id="dong-bi-loai">
                Dòng bị loại của lần nạp số {dangXem.id} ({dangXem.file})
              </h2>
              {dongDangXem.length === 0 ? (
                <p className="mo">
                  Lần nạp này không ghi dòng bị loại nào
                  {dangXem.ketQua === 'cho_xem' || dangXem.ketQua === 'tu_choi' ? ' (lô bị giữ lại nên kho chưa ghi từng dòng)' : ''}.
                </p>
              ) : (
                <table className="bang">
                  <thead>
                    <tr>
                      <th className="w-so">Dòng số</th>
                      <th style={{ width: 280 }}>Lý do</th>
                      <th>Nguyên văn trong file</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dongDangXem.map((d) => (
                      <tr key={d.id} className="loai">
                        <td>{d.soDong}</td>
                        <td>{nhanLyDoLoai(d.lyDo)}</td>
                        <ODai>{d.noiDung}</ODai>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="nho">
                <Link href={noiMoc('/thi-truong/lan-nap', mocThamSo)}>Đóng phần này</Link>
              </p>
            </>
          ) : null}

          <h2>Lịch sử lần nạp</h2>
          {kho.lichSu.length === 0 ? (
            <TrangRong nut={[{ nhan: 'Thêm tiệm rồi nhập tay', duongDan: '/thi-truong/tiem' }, { nhan: 'Tải file CSV lên', duongDan: '#tai-file' }]}>
              <p>
                <strong>Kho chưa nạp file nào.</strong> Có ba đường đưa số vào kho: nhập tay ở trang của từng tiệm, tải file CSV
                ở form phía trên, hoặc chép file vào thư mục <code>thi-truong-tho</code> rồi bấm Nạp ngay.
              </p>
            </TrangRong>
          ) : (
            <>
              <table className="bang">
                <thead>
                  <tr>
                    <th style={{ width: 132 }}>Nạp lúc</th>
                    <th className="w-ngay">Ngày thu</th>
                    <th style={{ width: 84 }}>Loại</th>
                    <th>File</th>
                    <th style={{ width: 56 }} className="so">
                      Nhận
                    </th>
                    <th style={{ width: 56 }} className="so">
                      Loại
                    </th>
                    <th style={{ width: 138 }}>Kết quả</th>
                    <th style={{ width: 96 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {kho.lichSu.slice(0, SO_DONG_LICH_SU).map((x) => {
                    const ghiChu =
                      x.ketQua === 'loi'
                        ? (x.thongBaoLoi ?? '')
                        : x.duyetLuc
                          ? `${x.ketQua === 'ok' ? 'Bạn chấp nhận' : 'Bạn từ chối'} lúc ${ngayGioHienThi(x.duyetLuc)}. Lý do kho giữ lại: ${dienGiaiLyDoLo(x.lyDoLo)}`
                          : x.ketQua === 'cho_xem'
                            ? dienGiaiLyDoLo(x.lyDoLo)
                            : (x.thongBaoLoi ?? '')
                    return (
                      <tr key={x.id} className={x.ketQua === 'loi' ? 'loai' : x.ketQua === 'cho_xem' ? 'luu-y' : undefined}>
                        <td>{ngayGioHienThi(x.napLuc)}</td>
                        <td>{ngayHienThi(x.ngayThu)}</td>
                        <td title={nhanNguonTho(x.nguon)}>{NHAN_NGAN[x.nguon] ?? x.nguon}</td>
                        <ODai>{x.file}</ODai>
                        <td className="so">{x.ketQua === 'ok' ? soHienThi(x.soDong) : '—'}</td>
                        <td className="so">{x.ketQua === 'loi' || x.ketQua === 'da_thay' ? '—' : soHienThi(x.soLoai)}</td>
                        <td title={ghiChu || undefined}>
                          <Nhan kieu={KIEU[x.ketQua]}>{nhanKetQuaNap(x.ketQua)}</Nhan>
                          {x.duyetLuc && x.ketQua === 'ok' ? ' *' : ''}
                        </td>
                        <td>
                          {x.soLoai > 0 && x.ketQua === 'ok' ? (
                            <Link href={`${noiMoc(`/thi-truong/lan-nap?xem=${x.id}`, mocThamSo)}#dong-bi-loai`}>dòng bị loại</Link>
                          ) : (
                            ''
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              <p className="nho mo">
                Rê chuột vào cột Kết quả để đọc lý do. Dấu * là lô bạn đã chấp nhận sau khi kho giữ lại.
                {kho.lichSu.length > SO_DONG_LICH_SU ? ` Đang hiện ${SO_DONG_LICH_SU} lần nạp gần nhất trên tổng ${soHienThi(kho.lichSu.length)}.` : ''}
              </p>
            </>
          )}
        </>
      )}
    </>
  )
}
