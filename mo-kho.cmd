@echo off
cd /d "%~dp0"
node scripts\mo-kho.mjs
if errorlevel 1 pause
