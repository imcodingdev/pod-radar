#!/usr/bin/env bash
# Thay bản app trên server bằng gói mã nguồn mới. Giữ nguyên dev.db, .env, thi-truong-tho.
#   sudo bash /opt/kho-pod/server/cap-nhat.sh /root/kho-pod-ma-nguon.tgz
# Bản đang chạy được cất vào /var/backups/kho-pod/ma-nguon-*.tgz trước khi thay: muốn quay lại thì chạy lệnh này với gói đó.
set -Eeuo pipefail
main() {
  local APP=/opt/kho-pod GOI=${1:-} DS CU
  [ "$(id -u)" = 0 ] || { echo "Chạy bằng sudo."; exit 1; }
  [ -f "$GOI" ] || { echo "Cần đường dẫn tới gói mã nguồn .tgz."; exit 1; }
  DS=$(tar -tzf "$GOI" | sed 's#^\./##')
  grep -qx package.json <<<"$DS" || { echo "Gói này không phải mã nguồn của kho, không đổi gì."; exit 1; }
  if grep -qE '^(dev\.db|\.env$|thi-truong-tho/)' <<<"$DS"; then
    echo "Gói này có kèm dữ liệu hoặc khoá, chép đè sẽ mất số trên server. Không đổi gì. Tạo gói bằng dong-goi.cmd."
    exit 1
  fi
  if [ -f "$APP/dev.db" ]; then bash "$APP/server/sao-luu.sh"; fi
  CU="/var/backups/kho-pod/ma-nguon-$(date +%Y%m%d-%H%M%S).tgz"
  mkdir -p /var/backups/kho-pod
  tar -czf "$CU" -C "$APP" --exclude=./node_modules --exclude=./.next --exclude=./src/generated --exclude=./.npm --exclude=./.cache \
    --exclude=./thi-truong-tho --exclude=./.env --exclude='./dev.db*' --exclude=./goi-len-server .
  trap 'echo; echo "Cập nhật hỏng. Quay lại bản cũ: sudo bash $APP/server/cap-nhat.sh $CU (thiếu file này thì: tar -xzf $CU -C $APP rồi bash $APP/server/cai-server.sh)"' ERR
  systemctl stop kho-pod
  rm -rf "$APP/src" "$APP/scripts" "$APP/prisma" "$APP/server" "$APP/.next"
  tar -xzf "$GOI" -C "$APP" --no-same-owner
  bash "$APP/server/cai-server.sh"
  trap - ERR
  echo "Bản cũ được cất ở $CU"
}
# Cả script nằm trong một hàm vì chính nó bị thay giữa chừng.
main "$@"; exit
