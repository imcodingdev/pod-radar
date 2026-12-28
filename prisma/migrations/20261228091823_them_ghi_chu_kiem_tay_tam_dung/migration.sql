-- AlterTable
ALTER TABLE "KiemTay" ADD COLUMN "maSanPham" TEXT;

-- AlterTable
ALTER TABLE "TiemTheoDoi" ADD COLUMN "ghiChu" TEXT;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_MucTieuThu" (
    "ma" TEXT NOT NULL PRIMARY KEY,
    "nguon" TEXT NOT NULL,
    "ten" TEXT NOT NULL,
    "loai" TEXT NOT NULL,
    "nong" BOOLEAN NOT NULL DEFAULT false,
    "tamDung" BOOLEAN NOT NULL DEFAULT false,
    "lanThuCuoi" TEXT,
    CONSTRAINT "MucTieuThu_nguon_fkey" FOREIGN KEY ("nguon") REFERENCES "Nguon" ("ma") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_MucTieuThu" ("lanThuCuoi", "loai", "ma", "nguon", "nong", "ten") SELECT "lanThuCuoi", "loai", "ma", "nguon", "nong", "ten" FROM "MucTieuThu";
DROP TABLE "MucTieuThu";
ALTER TABLE "new_MucTieuThu" RENAME TO "MucTieuThu";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
