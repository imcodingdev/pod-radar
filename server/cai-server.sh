#!/usr/bin/env bash
# Cài kho lên server Ubuntu 22.04 hoặc 24.04. Chạy lại bao nhiêu lần cũng được: không xoá dữ liệu, không ghi đè .env.
#   sudo bash /opt/kho-pod/server/cai-server.sh kho.ten-shop.com
# Lần sau (cập nhật) không cần tên miền: địa chỉ và mật khẩu đã đặt được giữ nguyên.
set -euo pipefail
APP=/opt/kho-pod
CADDY_KHO=/etc/caddy/kho-pod.caddy
MIEN=${1:-}
buoc() { echo; echo "=== $* ==="; }
loi() { echo "LỖI: $*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || loi "Chạy bằng sudo."
[ -f "$APP/package.json" ] || loi "Chưa thấy app ở $APP. Giải nén gói mã nguồn vào đó trước."
. /etc/os-release
[ "${ID:-}" = ubuntu ] || loi "Bộ cài này chỉ thử trên Ubuntu, máy này là ${PRETTY_NAME:-không rõ}."
if [ ! -f "$CADDY_KHO" ]; then
  [ -n "$MIEN" ] || loi "Lần đầu cần tên miền, ví dụ: cai-server.sh kho.ten-shop.com"
  [[ "$MIEN" =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$ ]] || loi "Tên miền chỉ gõ phần tên, không kèm https:// hay dấu /."
fi
RAM=$(awk '/MemTotal|SwapTotal/ {t += $2} END {print int(t / 1024)}' /proc/meminfo)
[ "$RAM" -ge 1800 ] || loi "Server có ${RAM} MB RAM kể cả swap, dựng app cần khoảng 2 GB. Nâng gói server hoặc thêm swap rồi chạy lại."

buoc "1/6 Phần mềm nền"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq curl ca-certificates gnupg sqlite3 >/dev/null
BAN=$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)
if [ "$BAN" = 0 ]; then
  curl -fsSL https://deb.nodesource.com/setup_24.x -o /tmp/node-setup.sh
  bash /tmp/node-setup.sh >/dev/null
  apt-get install -y -qq nodejs >/dev/null
elif [ "$BAN" -lt 24 ]; then
  loi "Server đang có Node $BAN, kho cần Node 24. Có thể web khác đang dùng bản này nên bộ cài không tự đổi."
fi
[ -x /usr/bin/node ] || loi "Node không nằm ở /usr/bin/node. Gỡ bản Node đang có (nvm, snap) hoặc dùng server mới."
if ! command -v caddy >/dev/null; then
  ss -ltn | grep -qE ':(80|443)\s' && loi "Cổng 80 hoặc 443 đang có web khác (nginx, apache). Dùng một server riêng cho kho."
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt -o /etc/apt/sources.list.d/caddy-stable.list
  chmod o+r /usr/share/keyrings/caddy-stable-archive-keyring.gpg /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -qq
  apt-get install -y -qq caddy >/dev/null
fi
echo "Node $(node -v), $(caddy version | cut -d' ' -f1)"

buoc "2/6 Người dùng và quyền"
id khopod >/dev/null 2>&1 || useradd --system --home-dir "$APP" --shell /usr/sbin/nologin khopod
[ -f "$APP/.env" ] || cp "$APP/.env.example" "$APP/.env"
mkdir -p "$APP/thi-truong-tho" /var/backups/kho-pod
chmod 700 /var/backups/kho-pod
chown -R khopod:khopod "$APP"
chmod 600 "$APP/.env"

la_kho() { (cd "$APP" && runuser -u khopod -- env HOME="$APP" "$@"); }
buoc "3/6 Thư viện và bảng"
systemctl stop kho-pod 2>/dev/null || true
la_kho npm ci --no-audit --no-fund --loglevel=error
la_kho npm run --silent db
buoc "4/6 Tự kiểm và dựng bản chạy"
la_kho npm run --silent tu-kiem
la_kho npm run --silent build

buoc "5/6 Chạy nền"
install -m 644 "$APP"/server/*.service "$APP"/server/*.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now kho-pod.service kho-pod-thu.timer kho-pod-sao-luu.timer
systemctl restart kho-pod.service
for _ in $(seq 60); do curl -fs -o /dev/null http://127.0.0.1:3210/ && break; sleep 1; done
curl -fs -o /dev/null http://127.0.0.1:3210/ || { journalctl -u kho-pod -n 30 --no-pager; loi "Kho không mở được."; }

buoc "6/6 HTTPS và mật khẩu"
if [ ! -f "$CADDY_KHO" ]; then
  if [ -z "${KHO_MAT_KHAU:-}" ]; then
    read -rp "Tên đăng nhập vào kho (chữ không dấu): " KHO_TEN
    while :; do
      read -rsp "Mật khẩu (từ 12 ký tự): " KHO_MAT_KHAU; echo
      read -rsp "Gõ lại mật khẩu: " LAI; echo
      [ "$KHO_MAT_KHAU" = "$LAI" ] && [ "${#KHO_MAT_KHAU}" -ge 12 ] && break
      echo "Hai lần gõ không khớp hoặc ngắn hơn 12 ký tự."
    done
  fi
  KHO_TEN=${KHO_TEN:-chu-shop}
  [[ "$KHO_TEN" =~ ^[A-Za-z0-9_-]+$ ]] || loi "Tên đăng nhập chỉ gồm chữ không dấu, số, gạch nối."
  BAM=$(printf '%s\n' "$KHO_MAT_KHAU" | caddy hash-password)
  [[ "$BAM" == \$2* ]] || loi "Không băm được mật khẩu."
  (umask 027; cat > "$CADDY_KHO.moi" <<CADDY
$MIEN {
	encode gzip
	header X-Robots-Tag "noindex, nofollow"
	basic_auth {
		$KHO_TEN $BAM
	}
	reverse_proxy 127.0.0.1:3210
}
CADDY
  )
  chown root:caddy "$CADDY_KHO.moi"
  mv "$CADDY_KHO.moi" "$CADDY_KHO"
  grep -qF "import $CADDY_KHO" /etc/caddy/Caddyfile || printf '\nimport %s\n' "$CADDY_KHO" >> /etc/caddy/Caddyfile
fi
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1 || loi "File /etc/caddy/Caddyfile sai. Chạy: caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile"
systemctl enable caddy >/dev/null 2>&1
systemctl reload-or-restart caddy
DIA_CHI=$(awk 'NR==1 {print $1}' "$CADDY_KHO")
echo
echo "Kho đã chạy trên server: https://$DIA_CHI"
echo "Trình duyệt báo lỗi chứng chỉ thì chờ vài phút; vẫn lỗi thì xem lại bản ghi DNS của tên miền."
