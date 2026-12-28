#!/usr/bin/env bash
# Thay bản app trên server bằng gói mã nguồn mới. Giữ nguyên dev.db, .env, thi-truong-tho.
#   sudo bash /opt/kho-pod/server/cap-nhat.sh /root/kho-pod-ma-nguon.tgz
# Muốn quay lại bản trước: chạy lại lệnh này với gói cũ trong /var/backups/kho-pod/ma-nguon-*.tgz.
set -euo pipefail
main() {
  local APP=/opt/kho-pod GOI=${1:-} DS
  [ "$(id -u)" = 0 ] || { echo "Chạy bằng sudo."; exit 1; }
  [ -f "$GOI" ] || { echo "Cần đường dẫn tới gói mã nguồn .tgz."; exit 1; }
  DS=$(tar -tzf "$GOI" | sed 's#^\./##')
  grep -qx package.json <<<"$DS" || { echo "Gói này không phải mã nguồn của kho, không đổi gì."; exit 1; }
  if grep -qE '^(dev\.db|\.env$|thi-truong-tho/)' <<<"$DS"; then
    echo "Gói này có kèm dữ liệu hoặc khoá, chép đè sẽ mất số trên server. Không đổi gì. Tạo gói bằng dong-goi.cmd."
    exit 1
  fi
  if [ -f "$APP/dev.db" ]; then bash "$APP/server/sao-luu.sh"; fi
  systemctl stop kho-pod
  rm -rf "$APP/src" "$APP/scripts" "$APP/prisma" "$APP/server" "$APP/.next"
  tar -xzf "$GOI" -C "$APP" --no-same-owner
  bash "$APP/server/cai-server.sh"
  cp "$GOI" "/var/backups/kho-pod/ma-nguon-$(date +%Y%m%d-%H%M%S).tgz"
}
# Cả script nằm trong một hàm vì chính nó bị thay giữa chừng.
main "$@"; exit
