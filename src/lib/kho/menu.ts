// Các mục của menu trái. File thuần.

export interface MucMenu {
  duongDan: string
  nhan: string
}

export const CAC_MUC_MENU: Array<{ nhom: string; muc: MucMenu[] }> = [
  {
    nhom: 'Hằng ngày',
    muc: [
      { duongDan: '/', nhan: 'Tổng quan' },
      { duongDan: '/thi-truong/tiem', nhan: 'Tiệm theo dõi' },
      { duongDan: '/thi-truong/lan-nap', nhan: 'Nạp dữ liệu' },
      { duongDan: '/thi-truong/kiem', nhan: 'Kiểm dữ liệu' },
    ],
  },
  {
    nhom: 'Đọc thị trường',
    muc: [
      { duongDan: '/thi-truong/chu-de', nhan: 'Chủ đề mẫu' },
      { duongDan: '/thi-truong/luot-tim', nhan: 'Lượt tìm' },
      { duongDan: '/thi-truong/thu-hang', nhan: 'Thứ hạng' },
      { duongDan: '/thi-truong/hoc-mau', nhan: 'Học mẫu bán chạy' },
      { duongDan: '/thi-truong/quyet-dinh', nhan: 'Quyết định' },
    ],
  },
  {
    nhom: 'Nguồn và chi phí',
    muc: [
      { duongDan: '/thi-truong/nguon', nhan: 'Nguồn dữ liệu' },
      { duongDan: '/thi-truong/ke-hoach', nhan: 'Kế hoạch thu' },
      { duongDan: '/thi-truong/chi-phi', nhan: 'Chi phí' },
    ],
  },
]

/** Nối ngày mốc vào một đường dẫn trong app khi người dùng đang xem theo ngày mốc. */
export function noiMoc(duongDan: string, moc: string | null | undefined): string {
  if (!moc) return duongDan
  return `${duongDan}${duongDan.includes('?') ? '&' : '?'}moc=${encodeURIComponent(moc)}`
}
