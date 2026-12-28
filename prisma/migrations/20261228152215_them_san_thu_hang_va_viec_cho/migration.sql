-- CreateTable
CREATE TABLE "ViecChoThu" (
    "ma" TEXT NOT NULL PRIMARY KEY,
    "nguon" TEXT NOT NULL,
    "mucTieu" TEXT NOT NULL,
    "tuKhoa" TEXT NOT NULL,
    "ngayDang" TEXT NOT NULL,
    "luc" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- AlterTable
-- Prisma sinh ra bước dựng lại cả bảng ThuHang (tạo bảng mới, chép, xoá bảng cũ). Khoá chính không đổi nên
-- thay bằng một lệnh chỉ THÊM cột: dữ liệu cũ nằm yên tại chỗ và nhận giá trị mặc định 'etsy'.
ALTER TABLE "ThuHang" ADD COLUMN "san" TEXT NOT NULL DEFAULT 'etsy';
