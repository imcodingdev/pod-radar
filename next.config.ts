import type { NextConfig } from 'next'

// Các trang số liệu đọc SQLite khi có yêu cầu để hiển thị dữ liệu mới.
// Form tải file CSV nhận file tới 5 MB, nên nới giới hạn thân yêu cầu của server action (mặc định 1 MB).
const config: NextConfig = {
  cacheComponents: false,
  partialPrefetching: false,
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
}

export default config
