import Link from 'next/link'
import { FormKho } from '../../../components/FormKho'
import { DauTrang, KhoHong, Nhan, TrangRong } from '../../../components/Khung'
import { docDuLieuChuDe } from '../../../lib/kho/chuDe'
import { docMoc, giaHienThi, laNgay, ngayHienThi, soHienThi } from '../../../lib/kho/dinhDang'
import type { KetQuaForm } from '../../../lib/kho/form'
import type { CumGoiY } from '../../../lib/kho/goiYChuDe'
import { noiMoc } from '../../../lib/kho/menu'
import { viewDanhSachChuDe, type DongChuDeView } from '../../../lib/kho/viewChuDe'
import { docKho, docThuongHieu } from '../../../lib/mayChu'
import { boQua, gopVao, layLai, theoDoi } from './actions'

type ThamSo = Promise<Record<string, string | string[] | undefined>>

function NutCum({ hanhDong, cum, nut, chinh }: { hanhDong: (duLieu: FormData) => Promise<KetQuaForm>; cum: string; nut: string; chinh?: boolean }) {
  return (
    <FormKho hanhDong={hanhDong} nut={nut} kieuNut={chinh ? 'chinh' : 'phu'} nutNho cungHang>
      <input type="hidden" name="cum" value={cum} />
    </FormKho>
  )
}

function BangGoiY({ dong, coChuDe }: { dong: CumGoiY[]; coChuDe: boolean }) {
  return (
    <table className="bang bang-goi-y">
      <thead>
        <tr>
          <th>Cụm</th>
          <th style={{ width: 58 }} className="so">
            Tiệm
          </th>
          <th style={{ width: 66 }} className="so">
            Mẫu
          </th>
          <th style={{ width: 104 }} className="so">
            Mới 30 ngày
          </th>
          <th style={{ width: 356 }}>Việc cần làm</th>
        </tr>
      </thead>
      <tbody>
        {dong.map((x) => (
          <tr key={x.cum}>
            <td className="xuong-dong">
              {x.hien} {x.thuongHieu ? <Nhan kieu="xau">thương hiệu: {x.thuongHieu}</Nhan> : null}
            </td>
            <td className="so">{x.soTiem}</td>
            <td className="so">{soHienThi(x.soMau)}</td>
            <td className="so">{soHienThi(x.moi30)}</td>
            <td>
              <div className="cac-nut">
                {x.thuongHieu ? null : <NutCum hanhDong={theoDoi} cum={x.hien} nut="Theo dõi" chinh />}
                <NutCum hanhDong={boQua} cum={x.hien} nut="Bỏ qua" />
                {x.thuongHieu || !coChuDe ? null : (
                  <FormKho hanhDong={gopVao} nut="Gộp" kieuNut="phu" nutNho cungHang>
                    <input type="hidden" name="cum" value={x.hien} />
                    <input type="text" name="tenChuDe" list="cac-chu-de" required maxLength={80} placeholder="vào chủ đề…" aria-label={`Gộp "${x.hien}" vào chủ đề`} />
                  </FormKho>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function BangChuDe({ dong, mocThamSo }: { dong: DongChuDeView[]; mocThamSo: string | null }) {
  return (
    <table className="bang">
      <thead>
        <tr>
          <th>Chủ đề</th>
          <th style={{ width: 76 }} className="so">
            Tiệm có
          </th>
          <th style={{ width: 104 }} className="so">
            Mẫu đang có
          </th>
          <th style={{ width: 104 }} className="so">
            Mới 30 ngày
          </th>
          <th style={{ width: 196 }}>30 ngày trước → nay</th>
          <th className="w-gia so">Giá giữa</th>
        </tr>
      </thead>
      <tbody>
        {dong.map((x) => (
          <tr key={x.id}>
            <td className="xuong-dong">
              <Link href={noiMoc(`/thi-truong/chu-de/${x.id}`, mocThamSo)}>{x.ten}</Link> {x.thuongHieu ? <Nhan kieu="xau">thương hiệu: {x.thuongHieu}</Nhan> : null}
            </td>
            <td className="so">
              {x.soTiemCo}/{x.soTiemTinh}
            </td>
            <td className="so">{soHienThi(x.soMauDangCo)}</td>
            <td className="so">{soHienThi(x.moi30)}</td>
            <td>
              {x.soSanh ? `${x.soSanh.truoc} → ${x.soSanh.nay} ` : <span className="mo">—</span>}
              {x.nhan === 'dang_len' ? <Nhan kieu="tot">đang lên</Nhan> : null}
              {x.nhan === 'co_the_dang_len' ? <Nhan kieu="canh-bao">có thể đang lên</Nhan> : null}
            </td>
            <td className="so">{giaHienThi(x.giaGiua)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export default async function TrangChuDe({ searchParams }: { searchParams: ThamSo }) {
  const sp = await searchParams
  const moc = docMoc(sp.moc)
  const mocThamSo = laNgay(sp.moc) ? sp.moc : null
  const thuongHieu = (await docThuongHieu()).danhSach
  const kho = await docKho(async (store) => viewDanhSachChuDe(await docDuLieuChuDe(store, moc), thuongHieu, moc))
  const chuaSoDuoc = kho !== null && kho.soTiemCon - kho.tiemThieuMoc.length < 2

  return (
    <>
      <DauTrang
        tieuDe="Chủ đề mẫu"
        cauHoi="Các tiệm đang cùng đổ vào chủ đề nào, và chủ đề nào mới lộ ra?"
        duongDan="/thi-truong/chu-de"
        moc={moc}
        mocThamSo={mocThamSo}
      />
      {kho === null ? (
        <KhoHong />
      ) : kho.soTiemCon === 0 ? (
        <TrangRong nut={[{ nhan: kho.tiemCu.length > 0 ? 'Mở danh sách tiệm' : 'Thêm tiệm', duongDan: '/thi-truong/tiem' }]}>
          <p>
            <strong>{kho.tiemCu.length > 0 ? 'Mọi tiệm đều đã quá 45 ngày chưa có lần chụp mới.' : 'Chưa có tiệm nào có sản phẩm trong kho.'}</strong>
          </p>
          <p>Trang này gom sản phẩm của các tiệm theo chủ đề trong tiêu đề. Thêm ít nhất hai tiệm rồi nạp sản phẩm để kho bắt đầu gợi ý.</p>
        </TrangRong>
      ) : (
        <>
          <h2>Chủ đề đang theo dõi</h2>
          {kho.dong.length === 0 ? (
            <p className="mo">Chưa theo dõi chủ đề nào. Bấm Theo dõi ở một dòng gợi ý bên dưới, hoặc tự thêm chủ đề.</p>
          ) : (
            <>
              <BangChuDe dong={kho.dong} mocThamSo={mocThamSo} />
              <p>
                {soHienThi(kho.soMauChuaThuoc)} trong {soHienThi(kho.soMau)} mẫu chưa thuộc chủ đề nào. Một mẫu có thể nằm ở nhiều chủ đề, nên đừng cộng các dòng với nhau. <a href="#goi-y">Xem gợi ý chủ đề mới</a>
              </p>
            </>
          )}
          {chuaSoDuoc ? (
            <p className="mo">
              Cột &quot;30 ngày trước → nay&quot; cần ít nhất hai tiệm so được.{' '}
              {kho.ngaySomNhatCoSoSanh
                ? `Sớm nhất ngày ${ngayHienThi(kho.ngaySomNhatCoSoSanh)} mới có số, nếu mỗi tiệm được chụp ít nhất mỗi tuần một lần.`
                : kho.tiemThieuMoc.length > 0
                  ? 'Các tiệm dưới đây thiếu lần chụp ở mốc cần so.'
                  : 'Kho mới có một tiệm.'}
            </p>
          ) : null}
          {kho.tiemThieuMoc.length > 0 && kho.ngaySomNhatCoSoSanh === null ? (
            <p className="mo nho">
              Chưa đem so: {kho.tiemThieuMoc.map((x) => `${x.ten} (thiếu lần chụp quanh ${x.moc.map((m) => ngayHienThi(m)).join(', ')})`).join('; ')}.
            </p>
          ) : null}
          {kho.tiemCu.length > 0 ? <p className="mo nho">Không tính vì quá 45 ngày chưa có lần chụp: {kho.tiemCu.join(', ')}.</p> : null}

          <div className="hop">
            <FormKho hanhDong={theoDoi} nut="Thêm chủ đề" cungHang>
              <label className="o">
                Tự thêm chủ đề
                <input type="text" name="cum" className="dai" required maxLength={80} placeholder="memorial dog" />
              </label>
            </FormKho>
          </div>

          <h2 id="goi-y">Gợi ý từ tiêu đề</h2>
          <datalist id="cac-chu-de">
            {kho.dong.map((x) => (
              <option key={x.id} value={x.ten} />
            ))}
          </datalist>
          <p className="cau-hoi">Các cụm có ở ít nhất hai tiệm và ba mẫu, đã bỏ từ chỉ loại hàng như shirt, canvas, gift. Cụm nào là một chủ đề thì theo dõi, cùng nghĩa với chủ đề đã có thì gộp vào, còn lại bỏ qua.</p>
          {kho.goiY.cum.length === 0 ? (
            <p className="mo">{kho.soTiemCon < 2 ? 'Gợi ý cần ít nhất hai tiệm có sản phẩm. Trong lúc chờ, bạn vẫn tự thêm chủ đề được.' : 'Chưa có cụm nào đủ hai tiệm và ba mẫu.'}</p>
          ) : (
            <BangGoiY dong={kho.goiY.cum} coChuDe={kho.dong.length > 0} />
          )}
          {kho.goiY.quaChung.length > 0 ? (
            <details className="gap">
              <summary>Cụm quá chung ({kho.goiY.quaChung.length})</summary>
              <p className="mo">Có trong hơn 40% số mẫu, tính trung bình các tiệm. Thường là thứ mọi tiệm bạn theo dõi đều làm, nên không giúp chọn mẫu.</p>
              <BangGoiY dong={kho.goiY.quaChung} coChuDe={kho.dong.length > 0} />
            </details>
          ) : null}
          {kho.daBoQua.length > 0 ? (
            <details className="gap">
              <summary>Đã bỏ qua ({kho.daBoQua.length})</summary>
              <div className="cac-nut">
                {kho.daBoQua.map((x) => (
                  <NutCum key={x.cum} hanhDong={layLai} cum={x.hien} nut={`Lấy lại "${x.hien}"`} />
                ))}
              </div>
            </details>
          ) : null}

          <h2>Đọc các số này thế nào</h2>
          <ul className="nho">
            <li>
              Số ở đây cho biết các tiệm đang <strong>lên mẫu gì</strong>, không cho biết mẫu nào <strong>bán được</strong>.
            </li>
            <li>&quot;Đang lên&quot;: 30 ngày qua có từ 3 mẫu mới, nhiều hơn 30 ngày trước đó, và ít nhất hai tiệm cùng tăng. &quot;Có thể đang lên&quot; là khi phải tính cả tiệm kho chỉ thấy một phần mới đủ.</li>
            <li>Cột so sánh có thể nhỏ hơn cột &quot;Mới 30 ngày&quot;, vì chỉ tính các tiệm có đủ lần chụp để so.</li>
            {kho.soTiemTheoNgayDang > 0 ? (
              <li>
                {kho.soTiemTheoNgayDang} tiệm đang tính theo ngày đăng của từng mẫu. Mẫu đã đăng rồi gỡ trước lần thu đầu thì kho không biết, nên số &quot;30 ngày trước&quot; có thể thấp hơn thật và chủ đề trông như đang lên.
              </li>
            ) : null}
            <li>Tiệm lấy qua PodMax chỉ có nhóm bán chạy và nhóm mới nhất, nên &quot;mẫu mới&quot; có thể là mẫu cũ vừa lọt vào nhóm bán chạy. Đánh dấu các tiệm này ở trang Tiệm theo dõi.</li>
            <li>Bộ thu dừng ở 300 sản phẩm mỗi tiệm (Etsy, Apify) hoặc 2.000 (Bright Data). Tiệm lớn hơn thì số mẫu đang có là số tối thiểu.</li>
          </ul>
        </>
      )}
    </>
  )
}
