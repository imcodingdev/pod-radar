#!/usr/bin/env bash
# Sao lưu kho trên server: chụp dev.db bằng lệnh .backup của SQLite (an toàn khi app đang chạy) cùng thư mục file thô.
# Giữ 14 bản gần nhất trong /var/backups/kho-pod. Không chép .env: khoá phải được cất riêng.
set -euo pipefail
APP=/opt/kho-pod
NOI=/var/backups/kho-pod
GIU=14
[ "$(id -u)" = 0 ] || { echo "Chạy bằng sudo."; exit 1; }
[ -f "$APP/dev.db" ] || { echo "Không thấy $APP/dev.db, chưa có gì để sao lưu."; exit 1; }
mkdir -p "$NOI"
chmod 700 "$NOI"
TAM=$(mktemp -d)
trap 'rm -rf "$TAM"' EXIT
sqlite3 "$APP/dev.db" ".timeout 20000" ".backup '$TAM/dev.db'"
KIEM=$(sqlite3 "$TAM/dev.db" 'PRAGMA integrity_check;')
[ "$KIEM" = ok ] || { echo "Bản sao lưu hỏng: $KIEM"; exit 1; }
mkdir -p "$APP/thi-truong-tho"
cp -a "$APP/thi-truong-tho" "$TAM/thi-truong-tho"
TEN="$NOI/du-lieu-$(date +%Y%m%d-%H%M%S).tgz"
tar -czf "$TEN.dang-ghi" -C "$TAM" dev.db thi-truong-tho
mv "$TEN.dang-ghi" "$TEN"
ls -1t "$NOI"/du-lieu-*.tgz | tail -n +$((GIU + 1)) | xargs -r rm -f --
echo "Đã sao lưu: $TEN"
