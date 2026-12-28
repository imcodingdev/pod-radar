import Link from 'next/link'
import { FormKho } from '../../../components/FormKho'
import { FormMucTieu } from '../../../components/FormMucTieu'
import { DauTrang, KhoHong, Nhan, ODai, TrangRong } from '../../../components/Khung'
import { khoWeb } from '../../../lib/db'
import { NGUON_APIFY, SAN_SHOPIFY } from '../../../lib/kho/apify'
import { NGUON_BRIGHTDATA } from '../../../lib/kho/brightdata'
import { CAU_HINH_KHO } from '../../../lib/kho/cauHinh'
import { NGUON_DATAFORSEO } from '../../../lib/kho/dataforseo'
import { docMoc, homNay, laNgay, ngayGioHienThi, ngayHienThi, soHienThi } from '../../../lib/kho/dinhDang'
import { NGUON_ETSY } from '../../../lib/kho/etsy'
import { CAC_NGUON_THU, laNguonThu, TEN_NGUON_THU, trangThaiKhoa, viewNguonThu } from '../../../lib/kho/luotThu'
import { noiMoc } from '../../../lib/kho/menu'
import { SoLuotGoiPrisma, SoViecChoPrisma } from '../../../lib/kho/storePrisma'
import type { MucTieuRecord } from '../../../lib/kho/types'
import { goiYMucTieu, LOAI_THEO_NGUON, maMucTieuKeTiep, viewKeHoach } from '../../../lib/kho/viewKeHoach'
import { docKho } from '../../../lib/mayChu'
import { docBienKhoa } from '../../../lib/thuMayChu'
import { doiMucTieu, luuMucTieu, luuTran, thuNgay } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

const NHAN_LUOT: Record<string, string> = { giu_cho: 'đang gọi dở', xong: 'xong', loi: 'lỗi', bi_chan: 'bị chặn', bi_tu_choi: 'bị từ chối' }
const KIEU_LUOT: Record<string, 'tot' | 'canh-bao' | 'xau' | undefined> = { xong: 'tot', loi: 'canh-bao', bi_chan: 'xau', bi_tu_choi: 'xau' }

/** Mỗi nguồn cần điền gì vào .env. Chỉ là tên biến và dạng mẫu, không phải giá trị đang có. */
const CACH_DIEN: Record<string, string> = {
  [NGUON_ETSY]: 'ETSY_API_KEY=keystring:shared_secret',
  [NGUON_DATAFORSEO]: 'DATAFORSEO_LOGIN=… và DATAFORSEO_PASSWORD=… (login và mật khẩu API ở thẻ API Access, không phải mật khẩu tài khoản)',
  [NGUON_APIFY]: 'APIFY_TOKEN=… (Apify Console, mục Settings, thẻ API & Integrations)',
  [NGUON_BRIGHTDATA]: 'BRIGHTDATA_API_KEY=… và BRIGHTDATA_ZONE=… (API key và tên zone Web Unlocker, ở thẻ Overview của zone)',
}

const THU_GI: Record<string, string> = {
  [NGUON_ETSY]: 'Sản phẩm của tiệm Etsy và trang kết quả tìm trên Etsy.',
  [NGUON_DATAFORSEO]: 'Trang kết quả Google Shopping của một cụm tìm (ai đang hiện, giá bao nhiêu) và lượt tìm hằng tháng của Google Ads. Trả tiền theo từng lượt gọi.',
  [NGUON_APIFY]: 'Toàn bộ sản phẩm của một shop Shopify đối thủ, qua một actor của bên thứ ba. Trả tiền theo số sản phẩm đọc được.',
  [NGUON_BRIGHTDATA]: 'Lựa chọn thứ hai cạnh Apify để đọc sản phẩm của shop Shopify đối thủ. Trả tiền theo số trang tải, mỗi trang tới 250 sản phẩm. Mỗi shop chỉ cần một trong hai nguồn.',
}

function nhanLoai(m: Pick<MucTieuRecord, 'nguon' | 'loai'>): string {
  if (m.loai === 'luot-tim') return 'Lượt tìm hằng tháng'
  if (m.nguon === NGUON_DATAFORSEO) return 'Cụm tìm Google Shopping'
  if (m.nguon === NGUON_APIFY || m.nguon === NGUON_BRIGHTDATA) return 'Tiệm Shopify'
  return m.loai === 'tiem' ? 'Tiệm Etsy' : 'Cụm từ Etsy'
}

export default async function TrangKeHoach({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const laHomNay = moc === homNay()
  const nguonGoiY = laNguonThu(sp.nguon) ? sp.nguon : NGUON_ETSY
  const loaiGoiY = LOAI_THEO_NGUON[nguonGoiY].some((x) => x.loai === sp.loai) ? String(sp.loai) : LOAI_THEO_NGUON[nguonGoiY][0].loai
  const tenGoiY = typeof sp.ten === 'string' ? sp.ten.slice(0, 120) : ''
  // Trang chỉ biết mỗi nguồn ĐÃ CÓ khoá hay chưa. Giá trị của khoá không rời khỏi máy chủ, dù một phần.
  const khoa = trangThaiKhoa(docBienKhoa())
  const kho = await docKho(async (store) => {
    const [mucTieu, tiem, nguon, luotTim, thuHang] = await Promise.all([
      store.danhSachMucTieu(),
      store.danhSachTiem(),
      store.danhSachNguon(),
      store.danhSachLuotTim(),
      store.danhSachThuHang(),
    ])
    const luot = await new SoLuotGoiPrisma(khoWeb()).luotTrongNgay(moc)
    const viecCho = await new SoViecChoPrisma(khoWeb()).danhSach(NGUON_DATAFORSEO)
    return {
      view: viewKeHoach(mucTieu, luot, nguon.find((n) => n.ma === NGUON_ETSY) ?? null),
      khoi: viewNguonThu(mucTieu, luot, nguon, viecCho, khoa),
      tiem,
      goiY: goiYMucTieu(mucTieu, tiem, luotTim, thuHang),
      maKeTiep: maMucTieuKeTiep(mucTieu),
    }
  })
  const tenTiem = new Map((kho?.tiem ?? []).map((t) => [t.ma, t]))
  const coKhoa = CAC_NGUON_THU.filter((ma) => khoa[ma].co)
  const seChay = (kho?.khoi ?? []).filter((k) => k.khoa.co && !k.dangNgat && (k.soDangChay > 0 || k.viecCho.length > 0))
  const tenNguon = (ma: string) => (laNguonThu(ma) ? TEN_NGUON_THU[ma] : ma)

  return (
    <>
      <DauTrang
        tieuDe="Kế hoạch thu"
        cauHoi="Hôm nay các bộ thu tự động lấy những gì, mỗi nguồn đã dùng bao nhiêu lượt gọi, và có nguồn nào đang bị chặn không?"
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
              <span className="so">{soHienThi(kho.view.luotHomNay.length)}</span>
              <span className="nhan">lượt gọi có ghi sổ ngày {ngayHienThi(moc)}, cộng mọi nguồn</span>
            </div>
            <div className={kho.khoi.some((k) => k.dangNgat) ? 'the can-xem' : 'the'}>
              <span className="so" style={{ fontSize: 18 }}>
                {kho.khoi.some((k) => k.dangNgat)
                  ? `${kho.khoi
                      .filter((k) => k.dangNgat)
                      .map((k) => k.ten)
                      .join(', ')} nghỉ tới hết ${ngayHienThi(moc)}`
                  : 'không nguồn nào bị chặn'}
              </span>
              <span className="nhan">mốc nghỉ của các bộ thu</span>
            </div>
            <div className="the">
              <span className="so">{soHienThi(kho.view.mucTieu.filter((m) => !m.tamDung).length)}</span>
              <span className="nhan">mục tiêu đang chạy</span>
            </div>
          </div>

          <h2>Nguồn thu</h2>
          {kho.khoi.map((k) => (
            <div className="hop" key={k.ma} id={`nguon-${k.ma}`} style={{ marginBottom: 12 }}>
              <h3 style={{ marginTop: 0 }}>
                {k.ten}{' '}
                {k.khoa.co ? <Nhan kieu="tot">đã có khoá</Nhan> : k.khoa.saiDang ? <Nhan kieu="xau">khoá chưa đúng dạng</Nhan> : <Nhan kieu="canh-bao">chưa có khoá</Nhan>}
              </h3>
              <p className="nho mo" style={{ marginTop: 0 }}>
                {THU_GI[k.ma]}
              </p>
              <p>
                Ngày {ngayHienThi(moc)}: đã dùng{' '}
                <strong>
                  {soHienThi(k.daDung)} / {soHienThi(k.tran)}
                </strong>{' '}
                {k.donVi} · {soHienThi(k.soDangChay)} mục tiêu đang chạy
                {k.soMucTieu > k.soDangChay ? `, ${soHienThi(k.soMucTieu - k.soDangChay)} tạm dừng` : ''} ·{' '}
                {k.dangNgat ? (
                  <Nhan kieu="xau">
                    bị từ chối lúc {ngayGioHienThi(k.dangNgat.luc)} ở mục {k.dangNgat.mucTieu}, nghỉ tới hết {ngayHienThi(moc)}
                  </Nhan>
                ) : (
                  'không bị chặn'
                )}
              </p>
              {!k.khoa.co ? (
                <p>
                  Muốn dùng nguồn này: mở file <code>.env</code> trong thư mục của app bằng Notepad, điền <code>{CACH_DIEN[k.ma]}</code>, lưu, tắt cửa sổ đang chạy app rồi mở
                  lại. Chưa có khoá thì nguồn này bị bỏ qua, các nguồn khác và đường dán, file CSV vẫn dùng bình thường.
                </p>
              ) : null}
              {k.ma === NGUON_DATAFORSEO ? (
                k.viecCho.length === 0 ? (
                  <p className="nho mo">Không có việc DataForSEO nào đang chờ lấy.</p>
                ) : (
                  <>
                    <p>
                      <strong>{soHienThi(k.viecCho.length)} việc đã đăng (đã tính tiền) đang chờ lấy kết quả.</strong> Lượt thu kế tiếp lấy các việc này trước và không đăng lại cụm
                      đó. Việc quá {CAU_HINH_KHO.dataforseoGiuViecNgay} ngày chưa lấy thì DataForSEO xoá, kho bỏ khỏi sổ và đăng lại.
                    </p>
                    <table className="bang" style={{ maxWidth: 620 }}>
                      <thead>
                        <tr>
                          <th className="w-ma">Mục tiêu</th>
                          <th>Cụm tìm</th>
                          <th style={{ width: 120 }}>Đăng ngày</th>
                        </tr>
                      </thead>
                      <tbody>
                        {k.viecCho.map((v) => (
                          <tr key={v.ma}>
                            <td>{v.mucTieu}</td>
                            <ODai>{v.tuKhoa}</ODai>
                            <td>{ngayHienThi(v.ngayDang)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </>
                )
              ) : null}
              <FormKho hanhDong={luuTran} nut="Lưu" giuO cungHang>
                <input type="hidden" name="nguon" value={k.ma} />
                <label className="o">
                  Tối đa bao nhiêu {k.donVi} mỗi ngày
                  <input type="text" name="tran" className="ngan" defaultValue={String(k.tran)} required inputMode="numeric" />
                </label>
                <label className="o">
                  Nghỉ giữa hai lượt (mili giây)
                  <input type="text" name="nghiMs" className="ngan" defaultValue={String(k.nghiMs)} required inputMode="numeric" />
                </label>
              </FormKho>
              {k.ma === NGUON_BRIGHTDATA ? (
                <p className="nho mo" style={{ marginBottom: 0 }}>
                  Mỗi shop tốn một lượt đọc thông tin shop cộng một lượt cho mỗi 250 sản phẩm, tối đa {soHienThi(CAU_HINH_KHO.brightdataToiDaTrang * CAU_HINH_KHO.brightdataSanPhamMoiTrang)} sản
                  phẩm mỗi shop. Chỉ đọc được shop còn mở danh sách sản phẩm công khai.
                </p>
              ) : null}
              {k.ma === NGUON_APIFY ? (
                <p className="nho mo" style={{ marginBottom: 0 }}>
                  Mỗi lần chạy actor có trần ${CAU_HINH_KHO.apifyTranUsdMoiRun.toFixed(2)} và đọc tối đa {soHienThi(CAU_HINH_KHO.toiDaSanPhamMoiTiem)} sản phẩm mỗi tiệm. Hai số này
                  nằm trong file <code>src/lib/kho/cauHinh.ts</code>.
                </p>
              ) : null}
            </div>
          ))}
          <p className="nho mo">
            Lượt lỗi và lượt bị từ chối vẫn tính vào trần của nguồn đó. Hết trần thì nguồn đó dừng, không mượn lượt của ngày mai. Một nguồn bị từ chối không làm dừng nguồn
            khác.
          </p>

          <h2>Thu ngay</h2>
          <div className="hop">
            {coKhoa.length === 0 ? (
              <p style={{ margin: 0 }}>
                <strong>App chưa có khoá của nguồn nào nên chưa thu tự động được.</strong> Mọi trang khác vẫn dùng bình thường với nhập tay và file CSV. Cách điền khoá của từng
                nguồn nằm ở các khối phía trên.
              </p>
            ) : !laHomNay ? (
              <p style={{ margin: 0 }}>
                Đang xem sổ của ngày {ngayHienThi(moc)}. Bộ thu chỉ chạy cho hôm nay: <Link href="/thi-truong/ke-hoach">về hôm nay</Link> để bấm Thu ngay.
              </p>
            ) : seChay.length === 0 ? (
              <p style={{ margin: 0 }}>
                {kho.khoi.some((k) => k.khoa.co && k.dangNgat)
                  ? 'Nguồn có khoá đã bị từ chối một lượt trong hôm nay và nghỉ tới hết ngày. Sáng mai thử lại một lần; bấm thêm hôm nay chỉ làm tình hình xấu đi.'
                  : `Nguồn đã có khoá (${coKhoa.map(tenNguon).join(', ')}) chưa có mục tiêu nào đang chạy. Thêm mục tiêu ở form bên dưới.`}
              </p>
            ) : (
              <>
                <p style={{ marginTop: 0 }}>
                  Lượt này chạy lần lượt: {seChay.map((k) => `${k.ten} (còn ${soHienThi(k.conLai)} ${k.donVi} dưới trần)`).join(', ')}.
                  {CAC_NGUON_THU.length > coKhoa.length ? ` Bỏ qua vì chưa có khoá: ${CAC_NGUON_THU.filter((ma) => !khoa[ma].co).map(tenNguon).join(', ')}.` : ''} Thu xong app tự nạp
                  các file vừa ghi. DataForSEO, Apify và Bright Data phải chờ dịch vụ chạy xong nên có thể mất vài phút.
                </p>
                <FormKho hanhDong={thuNgay} nut="Thu ngay" dangChay="Đang thu, có thể mất vài phút…" />
              </>
            )}
          </div>

          <h2>Mục tiêu thu</h2>
          {kho.view.mucTieu.length === 0 ? (
            <TrangRong nut={[{ nhan: 'Thêm mục tiêu', duongDan: '#them' }]}>
              <p>
                <strong>Chưa có mục tiêu nào.</strong> Mục tiêu là một tiệm hoặc một cụm từ mà bộ thu sẽ tự lấy số: tiệm Etsy và cụm từ Etsy qua khoá Etsy, cụm tìm Google
                Shopping và lượt tìm qua DataForSEO, tiệm Shopify qua Apify hoặc Bright Data. Tiệm Amazon không thu tự động được: số của các tiệm đó đi qua nhập tay và file CSV.
              </p>
            </TrangRong>
          ) : (
            <table className="bang">
              <thead>
                <tr>
                  <th className="w-ma">Mã</th>
                  <th style={{ width: 110 }}>Nguồn</th>
                  <th style={{ width: 170 }}>Loại</th>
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
                      <td>{tenNguon(m.nguon)}</td>
                      <td>{nhanLoai(m)}</td>
                      <ODai>{ten}</ODai>
                      <td>
                        {m.loai === 'luot-tim' ? (
                          <span className="mo">mỗi tháng một lần</span>
                        ) : (
                          <FormKho hanhDong={doiMucTieu} nut={m.nong ? 'mỗi ngày · đổi' : 'xoay vòng · đổi'} kieuNut="phu" nutNho giuO cungHang imXong>
                            <input type="hidden" name="ma" value={m.ma} />
                            <input type="hidden" name="cot" value="nong" />
                          </FormKho>
                        )}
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
            Mục &quot;mỗi ngày&quot; được gọi trước; phần còn lại xoay vòng, mục lâu chưa thu nhất đi trước. Ngày thu xong chỉ đổi khi thu thành công, nên mục bị lỗi hôm nay
            vẫn đứng đầu hàng ngày mai. Với DataForSEO, một POST đăng nhiều cụm ghi sổ dưới tên mục đầu tiên của lô đó.
          </p>

          <h2 id="them">Thêm mục tiêu</h2>
          <div className="hop">
            <FormMucTieu
              key={`${nguonGoiY}/${loaiGoiY}/${tenGoiY}`}
              hanhDong={luuMucTieu}
              nguon={CAC_NGUON_THU.map((ma) => ({ ma, ten: TEN_NGUON_THU[ma], coKhoa: khoa[ma].co, loai: LOAI_THEO_NGUON[ma] }))}
              tiemEtsy={kho.tiem.filter((t) => t.san === 'etsy').map((t) => ({ ma: t.ma, ten: t.ten, maNgoai: t.maNgoai }))}
              tiemShopify={kho.tiem.filter((t) => t.san === SAN_SHOPIFY).map((t) => ({ ma: t.ma, ten: t.ten, maNgoai: t.maNgoai }))}
              maMacDinh={kho.maKeTiep}
              nguonMacDinh={nguonGoiY}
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
                    <th style={{ width: 130 }}>Loại</th>
                    <th>Tiệm hoặc cụm từ</th>
                    <th style={{ width: 380 }}>Kho đang biết</th>
                    <th style={{ width: 150 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {kho.goiY.slice(0, 30).map((g) => (
                    <tr key={`${g.nguon ?? NGUON_ETSY}/${g.loai}/${g.ten}`}>
                      <td>{g.nguon === NGUON_APIFY ? 'Tiệm Shopify' : g.loai === 'tiem' ? 'Tiệm Etsy' : 'Cụm từ'}</td>
                      <ODai>{g.nhan}</ODai>
                      <ODai>{g.ghiChu}</ODai>
                      <td>
                        <Link href={`${noiMoc(`/thi-truong/ke-hoach?nguon=${g.nguon ?? NGUON_ETSY}&loai=${g.loai}&ten=${encodeURIComponent(g.ten)}`, mocThamSo)}#them`}>điền vào form</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : null}

          <h2>Sổ lượt gọi ngày {ngayHienThi(moc)}</h2>
          {kho.view.luotHomNay.length === 0 ? (
            <p className="mo">Ngày này bộ thu chưa gọi lượt nào.</p>
          ) : (
            <table className="bang" style={{ maxWidth: 720 }}>
              <thead>
                <tr>
                  <th style={{ width: 60 }} className="so">
                    Lượt
                  </th>
                  <th style={{ width: 150 }}>Lúc</th>
                  <th style={{ width: 120 }}>Nguồn</th>
                  <th>Mục tiêu</th>
                  <th style={{ width: 130 }}>Kết quả</th>
                </tr>
              </thead>
              <tbody>
                {kho.view.luotHomNay.map((l, i) => (
                  <tr key={i}>
                    <td className="so">{i + 1}</td>
                    <td>{ngayGioHienThi(l.luc)}</td>
                    <td>{tenNguon(l.nguon)}</td>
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
