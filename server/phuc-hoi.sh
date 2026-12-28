#!/usr/bin/env bash
# Đưa dữ liệu vào kho trên server: từ một bản sao lưu, hoặc từ gói dữ liệu chép từ máy Windows sang.
#   sudo bash /opt/kho-pod/server/phuc-hoi.sh /var/backups/kho-pod/du-lieu-20261228-023000.tgz
# Dữ liệu đang có được sao lưu trước khi thay.
set -euo pipefail
APP=/opt/kho-pod
GOI=${1:-}
[ "$(id -u)" = 0 ] || { echo "Chạy bằng sudo."; exit 1; }
[ -f "$GOI" ] || { echo "Cần đường dẫn tới gói dữ liệu .tgz. Các bản đang có:"; ls -1t /var/backups/kho-pod/du-lieu-*.tgz 2>/dev/null || true; exit 1; }
TAM=$(mktemp -d)
trap 'rm -rf "$TAM"' EXIT
tar -xzf "$GOI" -C "$TAM"
[ -f "$TAM/dev.db" ] || { echo "Gói này không có dev.db, không đổi gì."; exit 1; }
KIEM=$(sqlite3 "$TAM/dev.db" 'PRAGMA integrity_check;')
[ "$KIEM" = ok ] || { echo "dev.db trong gói bị hỏng ($KIEM), không đổi gì."; exit 1; }
if [ -f "$APP/dev.db" ]; then bash "$APP/server/sao-luu.sh"; fi
systemctl stop kho-pod kho-pod-thu.timer kho-pod-thu.service 2>/dev/null || true
rm -f "$APP/dev.db" "$APP/dev.db-wal" "$APP/dev.db-shm" "$APP/dev.db-journal"
cp "$TAM/dev.db" "$APP/dev.db"
if [ -d "$TAM/thi-truong-tho" ]; then
  rm -rf "$APP/thi-truong-tho"
  cp -r "$TAM/thi-truong-tho" "$APP/thi-truong-tho"
  rm -f "$APP"/thi-truong-tho/.khoa-*
fi
chown -R khopod:khopod "$APP/dev.db" "$APP/thi-truong-tho" 2>/dev/null || true
# Gói từ bản app cũ hơn: áp các bảng còn thiếu.
(cd "$APP" && runuser -u khopod -- env HOME="$APP" npm run --silent db)
systemctl start kho-pod kho-pod-thu.timer
echo "Đã đưa dữ liệu vào kho: $(sqlite3 "$APP/dev.db" 'select count(*) from TiemTheoDoi') tiệm, $(sqlite3 "$APP/dev.db" 'select count(*) from AnhChupSanPham') dòng ảnh chụp."
