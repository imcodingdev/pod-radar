# Đưa kho lên server để dùng qua mạng

Mặc định kho chạy trên máy tính của bạn và chỉ máy đó mở được. Làm theo bài này khi bạn cần một trong các việc sau:

- Mở kho từ điện thoại, máy khác, hoặc cho người trong nhóm cùng xem.
- Kho tự thu dữ liệu mỗi sáng mà máy tính của bạn không phải bật.

Một mình dùng trên một máy thì không cần server: đỡ tiền thuê và đỡ một chỗ phải trông.

Làm lần đầu mất khoảng một giờ, phần lớn là chờ.

## Trên server có những gì

```
Trình duyệt của bạn
   │  https://kho.ten-shop.com  (hỏi tên và mật khẩu)
   ▼
Caddy        lo HTTPS và mật khẩu, đứng ngoài cùng
   ▼
Website      app kho, chỉ nghe trong server, tự bật lại khi server khởi động
   ▼
Database     file dev.db (SQLite), nằm cùng server
```

**App kho không có trang đăng nhập riêng.** Mật khẩu nằm ở Caddy. Đừng mở cổng 3210 ra ngoài và đừng bỏ phần mật khẩu: ai vào được kho thì xem và sửa được mọi số.

**Vì sao database là một file?** Kho có một chủ hoặc một nhóm nhỏ dùng, SQLite chạy tốt cho cỡ đó và bạn không phải thuê thêm máy chủ database. Hệ quả: phải dùng server có ổ đĩa riêng (VPS). Vercel, Netlify và các nơi tương tự không giữ file giữa các lần chạy, nên kho đặt ở đó sẽ mất dữ liệu.

## Chuẩn bị

| Thứ cần | Chọn thế nào |
|---|---|
| VPS | Ubuntu 24.04, 2 GB RAM trở lên, 20 GB ổ đĩa, một địa chỉ IP riêng. Dùng server mới, chưa chạy web khác |
| Tên miền | Một tên phụ của tên miền bạn đang có, ví dụ `kho.ten-shop.com` |
| Máy Windows đang chạy kho | Để đóng gói app và dữ liệu |

Trong bài, thay `IP-SERVER` bằng địa chỉ IP của server và `kho.ten-shop.com` bằng tên của bạn.

## Bước 1: Trỏ tên miền về server

Vào nơi quản lý tên miền, thêm một bản ghi:

| Loại | Tên | Giá trị |
|---|---|---|
| A | `kho` | IP-SERVER |

Dùng Cloudflare thì để bản ghi ở chế độ "DNS only" (đám mây xám) cho tới khi cài xong.

Kiểm: mở PowerShell, gõ `nslookup kho.ten-shop.com`. Thấy đúng IP của server mới làm tiếp.

## Bước 2: Đóng gói trên máy Windows

1. Đóng cửa sổ đen đang chạy kho.
2. Bấm đúp `dong-goi.cmd`.

Hai file hiện ra trong thư mục `goi-len-server` nằm trong thư mục kho:

- `kho-pod-ma-nguon.tgz`: app, không có dữ liệu và khoá.
- `kho-pod-du-lieu.tgz`: `dev.db` và `thi-truong-tho`, không có khoá.

## Bước 3: Chép lên server

Mở PowerShell ở thư mục `goi-len-server`:

```powershell
scp kho-pod-ma-nguon.tgz kho-pod-du-lieu.tgz root@IP-SERVER:/root/
```

Nhà cung cấp cho tài khoản khác `root` (ví dụ `ubuntu`) thì đổi thành `ubuntu@IP-SERVER:` và ở các bước sau dùng đường dẫn `/home/ubuntu/` thay cho `/root/`.

## Bước 4: Cài

Vào server:

```powershell
ssh root@IP-SERVER
```

Từ đây các lệnh gõ trong server:

```bash
sudo mkdir -p /opt/kho-pod
sudo tar -xzf /root/kho-pod-ma-nguon.tgz -C /opt/kho-pod --no-same-owner
sudo bash /opt/kho-pod/server/cai-server.sh kho.ten-shop.com
```

Bộ cài chạy sáu bước, cuối cùng hỏi tên đăng nhập và mật khẩu cho trang kho. Đặt mật khẩu từ 12 ký tự, không dùng lại mật khẩu ở nơi khác.

Xong khi thấy dòng `Kho chạy đúng: N/N phép kiểm.` (hai số bằng nhau) và `Kho đã chạy trên server: https://kho.ten-shop.com`.

## Bước 5: Đưa dữ liệu từ máy lên

```bash
sudo bash /opt/kho-pod/server/phuc-hoi.sh /root/kho-pod-du-lieu.tgz
```

Lệnh in ra số tiệm và số dòng ảnh chụp. So với kho trên máy bạn.

Từ lúc này **chỉ nhập số trên server**. Kho trên máy và kho trên server là hai bản riêng, không tự gộp với nhau.

## Bước 6: Điền khoá

Khoá không đi theo gói, phải điền lại trên server:

```bash
sudo nano /opt/kho-pod/.env
sudo systemctl restart kho-pod
```

Trong `nano`: sửa xong bấm Ctrl+O, Enter để lưu, Ctrl+X để thoát. Giữ nguyên dòng `DATABASE_URL`.

## Bước 7: Kiểm trước khi dùng thật

1. Mở `https://kho.ten-shop.com`: trình duyệt phải hỏi tên và mật khẩu. Vào thẳng được mà không hỏi thì dừng lại, báo người hỗ trợ.
2. Mở `http://IP-SERVER:3210` từ máy bạn: phải **không** mở được.
3. Thêm một tiệm thử, tải lại trang, tiệm vẫn còn.
4. Khởi động lại server bằng `sudo reboot`, chờ hai phút, mở lại trang.
5. Sao lưu thử: `sudo bash /opt/kho-pod/server/sao-luu.sh`.

Bật tường lửa nếu nhà cung cấp chưa có. Dòng đầu giữ đường SSH cho bạn; server của bạn đổi cổng SSH thì thay `OpenSSH` bằng số cổng đó, sai dòng này là tự khoá mình ở ngoài:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80,443/tcp
sudo ufw enable
```

## Kho tự làm gì mỗi ngày

| Giờ Việt Nam | Việc |
|---|---|
| 02:30 | Sao lưu dữ liệu vào `/var/backups/kho-pod`, giữ 14 bản |
| 06:00 | Thu dữ liệu từ các nguồn có khoá rồi nạp vào kho. **Lượt này trừ tiền** ở dịch vụ bạn đã điền khoá, theo trần ở trang Kế hoạch thu |

Không muốn tự thu mỗi sáng:

```bash
sudo systemctl disable --now kho-pod-thu.timer
```

## Sao lưu ra ngoài server

Bản sao lưu nằm cùng server thì mất server là mất cả hai. Mỗi tuần kéo bản mới nhất về máy, gõ trong PowerShell trên máy bạn:

```powershell
scp "root@IP-SERVER:/var/backups/kho-pod/du-lieu-*.tgz" .
```

Lấy lại dữ liệu từ một bản sao lưu:

```bash
sudo ls /var/backups/kho-pod
sudo bash /opt/kho-pod/server/phuc-hoi.sh /var/backups/kho-pod/du-lieu-20261228-023000.tgz
```

Lệnh tự sao lưu dữ liệu đang có trước khi thay. Khoá trong `.env` không nằm trong bản sao lưu: cất riêng ở trình quản lý mật khẩu.

## Cập nhật bản app mới

Bấm `dong-goi.cmd` trong thư mục bản mới, chép riêng `kho-pod-ma-nguon.tgz` lên, rồi:

```bash
sudo bash /opt/kho-pod/server/cap-nhat.sh /root/kho-pod-ma-nguon.tgz
```

Lệnh sao lưu trước, giữ nguyên dữ liệu, khoá và mật khẩu trang. Kho tạm nghỉ vài phút trong lúc cập nhật. Bản đang chạy được cất vào `/var/backups/kho-pod/ma-nguon-*.tgz` trước khi thay; bản mới có lỗi thì chạy lại lệnh này với gói đó để quay về.

## Lỗi hay gặp

| Thấy gì | Làm gì |
|---|---|
| Trình duyệt báo chứng chỉ không hợp lệ | Tên miền chưa trỏ đúng IP, hoặc cổng 80 và 443 bị chặn ở trang quản lý VPS. Xem lý do: `sudo journalctl -u caddy -n 50` |
| Trang báo 502 | App chưa chạy. Xem lý do: `sudo journalctl -u kho-pod -n 50` |
| Bộ cài báo thiếu RAM | Nâng gói VPS lên 2 GB |
| Bộ cài báo cổng 80 hoặc 443 đang có web khác | Dùng một VPS riêng cho kho |
| Sáng ra không có số mới | `sudo journalctl -u kho-pod-thu -n 50`: thường là hết tiền, sai khoá, hoặc chưa đặt mục tiêu |
| Quên mật khẩu trang | `sudo rm /etc/caddy/kho-pod.caddy` rồi chạy lại `cai-server.sh kho.ten-shop.com` để đặt mật khẩu mới. Dữ liệu không đổi |

## Mỗi tháng một lần

- Cập nhật Ubuntu: `sudo apt update && sudo apt upgrade`, rồi `sudo reboot` nếu máy báo cần.
- Mở một bản sao lưu đã kéo về máy, xem có `dev.db` bên trong.
- Xem còn trống bao nhiêu ổ đĩa: `df -h /`.
