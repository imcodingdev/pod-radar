-- CreateTable
CREATE TABLE "Nguon" (
    "ma" TEXT NOT NULL PRIMARY KEY,
    "ten" TEXT NOT NULL,
    "bangChung" TEXT NOT NULL,
    "cachLay" TEXT NOT NULL,
    "loaiSo" TEXT NOT NULL,
    "nhip" TEXT NOT NULL,
    "chiPhiThang" INTEGER NOT NULL DEFAULT 0,
    "phutMoiTuan" INTEGER NOT NULL DEFAULT 0,
    "dieuKhoan" TEXT NOT NULL,
    "dangDung" BOOLEAN NOT NULL DEFAULT true,
    "tranLuotNgay" INTEGER NOT NULL DEFAULT 200,
    "nghiGiuaLuotMs" INTEGER NOT NULL DEFAULT 250
);

-- CreateTable
CREATE TABLE "LanNap" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nguon" TEXT NOT NULL,
    "file" TEXT NOT NULL,
    "maBam" TEXT NOT NULL,
    "ngayThu" TEXT NOT NULL,
    "napLuc" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "soDong" INTEGER NOT NULL,
    "soLoai" INTEGER NOT NULL DEFAULT 0,
    "ketQua" TEXT NOT NULL,
    "thongBaoLoi" TEXT
);

-- CreateTable
CREATE TABLE "TiemTheoDoi" (
    "ma" TEXT NOT NULL PRIMARY KEY,
    "ten" TEXT NOT NULL,
    "san" TEXT NOT NULL DEFAULT 'khac',
    "maNgoai" TEXT
);

-- CreateTable
CREATE TABLE "SanPhamTiem" (
    "maTiem" TEXT NOT NULL,
    "maSanPham" TEXT NOT NULL,
    "ten" TEXT NOT NULL,
    "lanDauThay" TEXT NOT NULL,
    "lanChupTruoc" TEXT,
    "lanCuoiThay" TEXT NOT NULL,

    PRIMARY KEY ("maTiem", "maSanPham"),
    CONSTRAINT "SanPhamTiem_maTiem_fkey" FOREIGN KEY ("maTiem") REFERENCES "TiemTheoDoi" ("ma") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AnhChupSanPham" (
    "ngay" TEXT NOT NULL,
    "maTiem" TEXT NOT NULL,
    "maSanPham" TEXT NOT NULL,
    "ten" TEXT NOT NULL,
    "gia" INTEGER NOT NULL,
    "soDanhGia" INTEGER,
    "banChay" BOOLEAN,
    "luotThich" INTEGER,
    "url" TEXT,
    "tienTe" TEXT,
    "lanNapId" INTEGER NOT NULL,

    PRIMARY KEY ("ngay", "maTiem", "maSanPham"),
    CONSTRAINT "AnhChupSanPham_maTiem_fkey" FOREIGN KEY ("maTiem") REFERENCES "TiemTheoDoi" ("ma") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AnhChupSanPham_lanNapId_fkey" FOREIGN KEY ("lanNapId") REFERENCES "LanNap" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DongBiLoai" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "lanNapId" INTEGER NOT NULL,
    "soDong" INTEGER NOT NULL,
    "noiDung" TEXT NOT NULL,
    "lyDo" TEXT NOT NULL,
    CONSTRAINT "DongBiLoai_lanNapId_fkey" FOREIGN KEY ("lanNapId") REFERENCES "LanNap" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "KiemTay" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "lanNapId" INTEGER NOT NULL,
    "soDong" INTEGER NOT NULL,
    "ketQua" TEXT NOT NULL,
    "nguoi" TEXT NOT NULL,
    "luc" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "LuotTim" (
    "tuKhoa" TEXT NOT NULL,
    "nguon" TEXT NOT NULL,
    "thang" TEXT NOT NULL,
    "luotTim" INTEGER NOT NULL,
    "loaiSo" TEXT NOT NULL,
    "ngayThu" TEXT NOT NULL,
    "lanNapId" INTEGER NOT NULL,

    PRIMARY KEY ("tuKhoa", "nguon", "thang"),
    CONSTRAINT "LuotTim_lanNapId_fkey" FOREIGN KEY ("lanNapId") REFERENCES "LanNap" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ThuHang" (
    "ngay" TEXT NOT NULL,
    "tuKhoa" TEXT NOT NULL,
    "maSanPham" TEXT NOT NULL,
    "maTiem" TEXT NOT NULL,
    "ten" TEXT NOT NULL,
    "o" INTEGER NOT NULL,
    "quangCao" BOOLEAN NOT NULL,
    "viTriTuNhien" INTEGER,
    "gia" INTEGER NOT NULL,
    "soDanhGia" INTEGER,
    "lanNapId" INTEGER NOT NULL,

    PRIMARY KEY ("ngay", "tuKhoa", "maSanPham"),
    CONSTRAINT "ThuHang_lanNapId_fkey" FOREIGN KEY ("lanNapId") REFERENCES "LanNap" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "TuKhoaCo" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tuKhoa" TEXT NOT NULL,
    "tu" TEXT NOT NULL,
    "soMau" INTEGER NOT NULL,
    "giaTrungVi" INTEGER,
    "co" TEXT NOT NULL,
    "thuongHieu" TEXT,
    "lanNapId" INTEGER NOT NULL
);

-- CreateTable
CREATE TABLE "QuyetDinh" (
    "ma" TEXT NOT NULL PRIMARY KEY,
    "ngay" TEXT NOT NULL,
    "tuKhoa" TEXT NOT NULL,
    "hanhDong" TEXT NOT NULL,
    "ghiChu" TEXT NOT NULL,
    "nguongDat" INTEGER,
    "ngayXemLai" TEXT,
    "soDon30Ngay" INTEGER,
    "ketQua" TEXT
);

-- CreateTable
CREATE TABLE "BangChungQuyetDinh" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "quyetDinhMa" TEXT NOT NULL,
    "loai" TEXT NOT NULL,
    "moTa" TEXT NOT NULL,
    "loaiSo" TEXT NOT NULL,
    "nguon" TEXT NOT NULL,
    "ngayThu" TEXT NOT NULL,
    CONSTRAINT "BangChungQuyetDinh_quyetDinhMa_fkey" FOREIGN KEY ("quyetDinhMa") REFERENCES "QuyetDinh" ("ma") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MucTieuThu" (
    "ma" TEXT NOT NULL PRIMARY KEY,
    "nguon" TEXT NOT NULL,
    "ten" TEXT NOT NULL,
    "loai" TEXT NOT NULL,
    "nong" BOOLEAN NOT NULL DEFAULT false,
    "lanThuCuoi" TEXT,
    CONSTRAINT "MucTieuThu_nguon_fkey" FOREIGN KEY ("nguon") REFERENCES "Nguon" ("ma") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "LuotGoi" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "ngay" TEXT NOT NULL,
    "nguon" TEXT NOT NULL,
    "mucTieu" TEXT NOT NULL,
    "trangThai" TEXT NOT NULL,
    "luc" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LuotGoi_nguon_fkey" FOREIGN KEY ("nguon") REFERENCES "Nguon" ("ma") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "LuotGoi_mucTieu_fkey" FOREIGN KEY ("mucTieu") REFERENCES "MucTieuThu" ("ma") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "LanNap_nguon_maBam_key" ON "LanNap"("nguon", "maBam");

-- CreateIndex
CREATE UNIQUE INDEX "TuKhoaCo_tuKhoa_tu_key" ON "TuKhoaCo"("tuKhoa", "tu");
