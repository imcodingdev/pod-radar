// Mở kho để dùng hằng ngày: chạy web ở cổng 3210 rồi mở trình duyệt.
// Chạy bằng cách bấm đúp mo-kho.cmd. Đóng cửa sổ đen là tắt kho; dữ liệu vẫn còn.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import net from 'node:net'

const CONG = Number(process.env.PORT ?? 3210)
const DIA_CHI = `http://localhost:${CONG}`

function congDangMo() {
  return new Promise((xong) => {
    const o = net.connect({ port: CONG, host: '127.0.0.1' })
    o.once('connect', () => {
      o.destroy()
      xong(true)
    })
    o.once('error', () => xong(false))
  })
}

function moTrinhDuyet() {
  const lenh = process.platform === 'win32' ? `start "" "${DIA_CHI}"` : process.platform === 'darwin' ? `open "${DIA_CHI}"` : `xdg-open "${DIA_CHI}"`
  spawn(lenh, { shell: true, stdio: 'ignore', detached: true }).unref()
}

if (!existsSync('node_modules') || !existsSync('.env')) {
  console.error('Kho chưa được cài. Bấm đúp cai-dat.cmd trước.')
  process.exit(1)
}

if (await congDangMo()) {
  console.log(`Kho đang chạy sẵn ở ${DIA_CHI}. Mở trình duyệt.`)
  moTrinhDuyet()
  process.exit(0)
}

if (!existsSync('.next/BUILD_ID')) {
  console.log('Chưa có bản chạy, đang dựng (vài phút)...')
  const dung = spawnSync('npm run build', { shell: true, stdio: 'inherit' })
  if (dung.status !== 0) {
    console.error('Dựng bản chạy hỏng. Chụp màn hình phần chữ phía trên và gửi cho người hỗ trợ.')
    process.exit(1)
  }
}

console.log(`Đang mở kho ở ${DIA_CHI} ... (đóng cửa sổ này là tắt kho)`)
// Chỉ nghe trong máy này: app không có đăng nhập, để mặc định thì ai chung Wi-Fi cũng mở được kho.
const web = spawn(`npx next start -H 127.0.0.1 -p ${CONG}`, { shell: true, stdio: 'inherit' })
web.once('exit', (ma) => process.exit(ma ?? 0))

for (let lan = 0; lan < 60; lan++) {
  await new Promise((xong) => setTimeout(xong, 500))
  if (await congDangMo()) {
    moTrinhDuyet()
    break
  }
}
