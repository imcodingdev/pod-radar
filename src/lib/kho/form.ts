// Kết quả mà mọi form của app trả về cho trình duyệt. File thuần.

export interface KetQuaForm {
  /** Câu báo lỗi tiếng Việt, hiện ngay cạnh nút bấm. */
  loi?: string
  /** Câu báo đã làm xong. */
  xong?: string
  /** Vài dòng chi tiết đi kèm (ví dụ từng file vừa nạp). */
  chiTiet?: string[]
  /** Nơi nên xem tiếp. */
  xemTiep?: { nhan: string; duongDan: string }
}

export function baoLoi(loi: string): KetQuaForm {
  return { loi }
}

/** Lấy một ô chữ của form, đã cắt khoảng trắng hai đầu. Ô không có thì là chuỗi rỗng. */
export function oChu(form: { get(ten: string): unknown }, ten: string): string {
  const v = form.get(ten)
  return typeof v === 'string' ? v.trim() : ''
}
