@echo off
cd /d "%~dp0"
netstat -ano | findstr /r /c:":3210 .*LISTENING" >nul
if not errorlevel 1 (
  echo Kho dang mo. Dong cua so den dang chay kho roi bam lai file nay.
  pause
  exit /b 1
)
tar -czf "..\kho-pod-ma-nguon.tgz" --exclude=./node_modules --exclude=./.next --exclude=./src/generated --exclude=./thi-truong-tho --exclude=./.git --exclude=./.env --exclude=./dev.db* .
if errorlevel 1 goto hong
echo Da tao kho-pod-ma-nguon.tgz (ma nguon, khong co du lieu va khoa).
if not exist dev.db goto xong
if not exist thi-truong-tho mkdir thi-truong-tho
tar -czf "..\kho-pod-du-lieu.tgz" dev.db thi-truong-tho
if errorlevel 1 goto hong
echo Da tao kho-pod-du-lieu.tgz (du lieu, khong co khoa).
:xong
echo Hai file nam canh thu muc nay. Lam tiep theo LEN-SERVER.md.
pause
exit /b 0
:hong
echo Dong goi hong. Chup man hinh nay gui nguoi ho tro.
pause
exit /b 1
