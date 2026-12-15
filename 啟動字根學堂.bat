@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在啟動 RootCraft 字根學堂...
echo 啟動完成後將自動開啟瀏覽器（關閉此視窗即可停止服務）
start "" http://localhost:5173/
npm.cmd run dev -- --port 5173
pause
