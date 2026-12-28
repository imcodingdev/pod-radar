@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Chua co Node.js. Cai Node.js 24 LTS tu https://nodejs.org roi bam dup lai file nay.
  pause
  exit /b 1
)
node scripts\cai-dat.mjs
pause
