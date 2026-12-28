// Cài kho trên một máy mới: kiểm Node, cài thư viện, tạo bảng, tự kiểm, dựng bản chạy.
// Chạy bằng cách bấm đúp cai-dat.cmd, hoặc: node scripts/cai-dat.mjs
// Chạy lại bao nhiêu lần cũng được: không xoá dev.db, không ghi đè .env đã có.
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync } from 'node:fs'

const NODE_TOI_THIEU = [22, 12]

function dung(loiNhan) {
  console.error(`\nDỪNG: ${loiNhan}`)
  process.exit(1)
}

function buoc(ten, lenh) {
  console.log(`\n=== ${ten} ===`)
  console.log(`> ${lenh}`)
  const ketQua = spawnSync(lenh, { shell: true, stdio: 'inherit' })
  if (ketQua.status !== 0) {
    dung(`bước "${ten}" hỏng (mã ${ketQua.status}). Chụp màn hình phần chữ phía trên và gửi cho người hỗ trợ.`)
  }
}

if (!existsSync('package.json') || !existsSync('prisma/schema.prisma')) {
  dung('phải chạy trong thư mục kho-pod (thư mục có package.json).')
}

const [chinh, phu] = process.versions.node.split('.').map(Number)
const nodeDu = chinh > NODE_TOI_THIEU[0] || (chinh === NODE_TOI_THIEU[0] && phu >= NODE_TOI_THIEU[1])
console.log(`Node ${process.versions.node}`)
if (!nodeDu) {
  dung(`Node quá cũ. Cài Node.js 24 LTS từ https://nodejs.org rồi chạy lại.`)
}

buoc('1/5 Cài thư viện', 'npm install --no-audit --no-fund')

if (existsSync('.env')) {
  console.log('\n.env đã có, giữ nguyên.')
} else {
  copyFileSync('.env.example', '.env')
  console.log('\nĐã tạo .env từ .env.example.')
}

buoc('2/5 Tạo bảng', 'npm run db')
buoc('3/5 Tự kiểm bằng bộ file mẫu', 'npm run tu-kiem')
buoc('4/5 Dựng bản chạy', 'npm run build')

console.log('\n=== 5/5 Xong ===')
console.log('Kho đã cài xong và qua tự kiểm.')
console.log('Mở kho: bấm đúp mo-kho.cmd (hoặc: node scripts/mo-kho.mjs).')
console.log('Dữ liệu của bạn nằm trong file dev.db và thư mục thi-truong-tho. Sao lưu hai thứ đó là đủ.')
