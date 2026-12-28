import Link from 'next/link'
import { FormKho } from '../../../components/FormKho'
import { FormMucTieu } from '../../../components/FormMucTieu'
import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../components/Khung'
import { khoWeb } from '../../../lib/db'
import { docMoc, homNay, laNgay, ngayGioHienThi, ngayHienThi, soHienThi } from '../../../lib/kho/dinhDang'
import { kiemTraKhoaEtsy, NGUON_ETSY } from '../../../lib/kho/etsy'
import { noiMoc } from '../../../lib/kho/menu'
import { SoLuotGoiPrisma } from '../../../lib/kho/storePrisma'
import { goiYMucTieu, maMucTieuKeTiep, viewKeHoach } from '../../../lib/kho/viewKeHoach'
import { docKho } from '../../../lib/mayChu'
import { doiMucTieu, luuMucTieu, luuTran, thuNgay } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

const NHAN_LUOT: Record<string, string> = { giu_cho: 'đang gọi dở', xong: 'xong', loi: 'lỗi', bi_chan: 'bị chặn' }
const KIEU_LUOT: Record<string, 'tot' | 'canh-bao' | 'xau' | undefined> = { xong: 'tot', loi: 'canh-bao', bi_chan: 'xau' }

export default async function TrangKeHoach({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const laHomNay = moc === homNay()
  const loaiGoiY = sp.loai === 'tiem' ? 'tiem' : 'tim-kiem'
  const tenGoiY = typeof sp.ten === 'string' ? sp.ten.slice(0, 120) : ''
  const coKhoa = kiemTraKhoaEtsy(process.env.ETSY_API_KEY) === null
  const khoaSaiDang = !coKhoa && (process.env.ETSY_API_KEY ?? '').trim() !== ''
  const kho = await docKho(async (store) => {
    const [mucTieu, tiem, nguon, luotTim, thuHang] = await Promise.all([
      store.danhSachMucTieu(),
      store.danhSachTiem(),
      store.danhSachNguon(),
      store.danhSachLuotTim(),
      store.danhSachThuHang(),
    ])
    const luot = await new SoLuotGoiPrisma(khoWeb()).luotTrongNgay(moc)
    return {
      view: viewKeHoach(mucTieu, luot, nguon.find((n) => n.ma === NGUON_ETSY) ?? null),
      tiem,
      goiY: goiYMucTieu(mucTieu, tiem, luotTim, thuHang),
      maKeTiep: maMucTieuKeTiep(mucTieu),
    }
  })
  const tenTiem = new Map((kho?.tiem ?? []).map((t) => [t.ma, t]))

  return (
    <>
      <DauTrang
        tieuDe="Kế hoạch thu"
        cauHoi="Hôm nay bộ thu tự động lấy những gì, đã dùng bao nhiêu lượt gọi, và có đang bị chặn không?"
        duongDan="/thi-truong/ke-hoach"
        moc={moc}
        mocThamSo={mocThamSo}
      />
      {kho === null ? (
        <KhoHong />
      ) : (
        <>
          <div className="luoi-the">
            <div className="the">
              <span className="so">
                {soHienThi(kho.view.daDung)} / {soHienThi(kho.view.tran)}
              </span>
              <span className="nhan">lượt gọi đã dùng ngày {ngayHienThi(moc)}</span>
            </div>
            <div className={kho.view.dangNgat ? 'the can-xem' : 'the'}>
              <span className="so" style={{ fontSize: 18 }}>
                {kho.view.dangNgat ? `nghỉ tới hết ${ngayHienThi(moc)}` : 'không bị chặn'}
              </span>
              <span className="nhan">
                {kho.view.dangNgat ? `Etsy chặn lúc ${ngayGioHienThi(kho.view.dangNgat.luc)} ở mục ${kho.view.dangNgat.mucTieu}` : 'mốc nghỉ của bộ thu Etsy'}
              </span>
            </div>
            <div className="the">
              <span className="so">{soHienThi(kho.view.mucTieu.filter((m) => !m.tamDung).length)}</span>
              <span className="nhan">mục tiêu đang chạy</span>
            </div>
          </div>

          <h2>Thu ngay</h2>
          <div className="hop">
            {!coKhoa ? (
              <>
                <p style={{ marginTop: 0 }}>
                  <strong>{khoaSaiDang ? 'Khoá Etsy trong file .env chưa đúng dạng.' : 'App chưa có khoá Etsy nên chưa thu tự động được.'}</strong> Mọi trang khác
                  vẫn dùng bình thường với nhập tay và file CSV.
                </p>
                <p>Khi đã có khoá của Etsy (xin ở trang dành cho nhà phát triển của Etsy), làm ba bước:</p>
                <ol>
                  <li>
                    Mở file <code>.env</code> trong thư mục của app bằng Notepad.
                  </li>
                  <li>
                    Thêm một dòng: <code>ETSY_API_KEY=keystring:shared_secret</code> (hai phần cách nhau bằng dấu hai chấm, không có dấu cách).
                  </li>
                  <li>Lưu file, tắt cửa sổ đang chạy app rồi mở lại app. Nút Thu ngay sẽ hiện ở đây.</li>
                </ol>
              </>
            ) : !laHomNay ? (
              <p style={{ margin: 0 }}>
                Đang xem sổ của ngày {ngayHienThi(moc)}. Bộ thu chỉ chạy cho hôm nay: <Link href="/thi-truong/ke-hoach">về hôm nay</Link> để bấm Thu ngay.
              </p>
            ) : kho.view.dangNgat ? (
              <p style={{ margin: 0 }}>Etsy đã chặn một lượt trong hôm nay. Bộ thu nghỉ tới hết ngày, sáng mai thử lại một lần; bấm thêm hôm nay chỉ làm tình hình xấu đi.</p>
            ) : kho.view.keHoach.length === 0 ? (
              <p style={{ margin: 0 }}>
                {kho.view.mucTieu.length === 0
                  ? 'Chưa có mục tiêu nào. Thêm mục tiêu ở form bên dưới.'
                  : kho.view.conLai === 0
                    ? 'Hôm nay đã dùng hết trần lượt gọi. Mai bộ thu chạy tiếp từ mục lâu chưa thu nhất.'
                    : 'Mọi mục tiêu đang chạy đều đã được gọi trong hôm nay.'}
              </p>
            ) : (
              <>
                <p style={{ marginTop: 0 }}>
                  Lượt này sẽ gọi theo thứ tự: {kho.view.keHoach.map((m) => m.ma).join(', ')}. Còn {soHienThi(kho.view.conLai)} lượt gọi dưới trần; một tiệm nhiều
                  sản phẩm tốn nhiều lượt. Thu xong app tự nạp các file vừa ghi.
                </p>
                <FormKho hanhDong={thuNgay} nut="Thu ngay" dangChay="Đang thu, có thể mất vài phút…" />
              </>
            )}
          </div>

          <h2>Mục tiêu thu</h2>
          {kho.view.mucTieu.length === 0 ? (
            <TrangRong nut={[{ nhan: 'Thêm mục tiêu', duongDan: '#them' }]}>
              <p>
                <strong>Chưa có mục tiêu nào.</strong> Mục tiêu là một tiệm Etsy hoặc một cụm từ mà bộ thu sẽ tự lấy số. Tiệm bán trên web
                riêng hay Amazon không thu tự động được: số của các tiệm đó đi qua nhập tay và file CSV.
              </p>
            </TrangRong>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th className="w-ma">Mã</th>
                  <th style={{ width: 110 }}>Loại</th>
                  <th>Tiệm hoặc cụm từ</th>
                  <th style={{ width: 150 }}>Ưu tiên</th>
                  <th style={{ width: 120 }}>Thu xong gần nhất</th>
                  <th style={{ width: 130 }}>Ngày {ngayHienThi(moc).slice(0, 5)}</th>
                  <th style={{ width: 130 }}>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {kho.view.mucTieu.map((m) => {
                  const t = m.loai === 'tiem' ? tenTiem.get(m.ten) : undefined
                  const ten = m.loai === 'tiem' ? `${m.ten} · ${t?.ten ?? 'tiệm không còn trong kho'}${t?.maNgoai ? ` (shop ${t.maNgoai})` : ''}` : m.ten
                  return (
                    <tr key={m.ma}>
                      <ODai>{m.ma}</ODai>
                      <td>{m.loai === 'tiem' ? 'Tiệm Etsy' : 'Cụm từ'}</td>
                      <ODai>{ten}</ODai>
                      <td>
                        <FormKho hanhDong={doiMucTieu} nut={m.nong ? 'mỗi ngày · đổi' : 'xoay vòng · đổi'} kieuNut="phu" nutNho giuO cungHang imXong>
                          <input type="hidden" name="ma" value={m.ma} />
                          <input type="hidden" name="cot" value="nong" />
                        </FormKho>
                      </td>
                      <td>{m.lanThuCuoi ? ngayHienThi(m.lanThuCuoi) : 'chưa thu lần nào'}</td>
                      <td>
                        {m.trangThaiHomNay ? (
                          <>
                            <Nhan kieu={KIEU_LUOT[m.trangThaiHomNay]}>{NHAN_LUOT[m.trangThaiHomNay] ?? m.trangThaiHomNay}</Nhan> {m.soLuotHomNay} lượt
                          </>
                        ) : (
                          <span className="mo">chưa gọi</span>
                        )}
                      </td>
                      <td>
                        <FormKho hanhDong={doiMucTieu} nut={m.tamDung ? 'tạm dừng · chạy lại' : 'đang chạy · dừng'} kieuNut="phu" nutNho giuO cungHang imXong>
                          <input type="hidden" name="ma" value={m.ma} />
                          <input type="hidden" name="cot" value="tamDung" />
                        </FormKho>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          <p className="nho mo">
            Mục &quot;mỗi ngày&quot; được gọi trước; phần còn lại xoay vòng, mục lâu chưa thu nhất đi trước. Ngày thu xong chỉ đổi khi thu thành công,
            nên mục bị lỗi hôm nay vẫn đứng đầu hàng ngày mai.
          </p>

          <h2 id="them">Thêm mục tiêu</h2>
          <div className="hop">
            <FormMucTieu
              key={`${loaiGoiY}/${tenGoiY}`}
              hanhDong={luuMucTieu}
              tiemEtsy={kho.tiem.filter((t) => t.san === 'etsy').map((t) => ({ ma: t.ma, ten: t.ten, maNgoai: t.maNgoai }))}
              maMacDinh={kho.maKeTiep}
              loaiMacDinh={loaiGoiY}
              tenMacDinh={tenGoiY}
            />
          </div>
          {kho.goiY.length > 0 ? (
            <>
              <h3>Kho đang có mà chưa đặt mục tiêu</h3>
              <table className="bang">
                <thead>
                  <tr>
                    <th style={{ width: 110 }}>Loại</th>
                    <th>Tiệm hoặc cụm từ</th>
                    <th style={{ width: 380 }}>Kho đang biết</th>
                    <th style={{ width: 150 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {kho.goiY.slice(0, 30).map((g) => (
                    <tr key={`${g.loai}/${g.ten}`}>
                      <td>{g.loai === 'tiem' ? 'Tiệm Etsy' : 'Cụm từ'}</td>
                      <ODai>{g.nhan}</ODai>
                      <ODai>{g.ghiChu}</ODai>
                      <td>
                        <Link href={`${noiMoc(`/thi-truong/ke-hoach?loai=${g.loai}&ten=${encodeURIComponent(g.ten)}`, mocThamSo)}#them`}>điền vào form</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          <h2>Trần lượt gọi</h2>
          <div className="hop">
            <FormKho hanhDong={luuTran} nut="Lưu" giuO cungHang>
              <label className="o">
                Tối đa bao nhiêu lượt gọi Etsy mỗi ngày
                <input type="text" name="tran" className="ngan" defaultValue={String(kho.view.tran)} required inputMode="numeric" />
              </label>
              <label className="o">
                Nghỉ giữa hai lượt (mili giây)
                <input type="text" name="nghiMs" className="ngan" defaultValue={String(kho.view.nghiMs)} required inputMode="numeric" />
              </label>
            </FormKho>
            <p className="nho mo" style={{ marginBottom: 0 }}>
              Lượt lỗi và lượt bị chặn vẫn tính vào trần. Hết trần thì bộ thu dừng, không mượn lượt của ngày mai.
            </p>
          </div>

          <h2>Sổ lượt gọi ngày {ngayHienThi(moc)}</h2>
          {kho.view.luotHomNay.length === 0 ? (
            <p className="mo">Ngày này bộ thu chưa gọi lượt nào.</p>
          ) : (
            <table className="bang" style={{ maxWidth: 620 }}>
              <thead>
                <tr>
                  <th style={{ width: 60 }} className="so">
                    Lượt
                  </th>
                  <th style={{ width: 150 }}>Lúc</th>
                  <th>Mục tiêu</th>
                  <th style={{ width: 130 }}>Kết quả</th>
                </tr>
              </thead>
              <tbody>
                {kho.view.luotHomNay.map((l, i) => (
                  <tr key={i}>
                    <td className="so">{i + 1}</td>
                    <td>{ngayGioHienThi(l.luc)}</td>
                    <ODai>{l.mucTieu}</ODai>
                    <td>
                      <Nhan kieu={KIEU_LUOT[l.trangThai]}>{NHAN_LUOT[l.trangThai] ?? l.trangThai}</Nhan>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </>
  )
}
