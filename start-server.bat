@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 22 or newer, then run this file again.
  pause
  exit /b 1
)
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)"
if errorlevel 1 (
  echo Node.js 22 or newer is required.
  pause
  exit /b 1
)
if not exist ".env.local" (
  echo Missing .env.local. Extract the complete private deployment package first.
  pause
  exit /b 1
)
echo Starting Jewelry Studio. Keep this window open. Press Ctrl+C to stop.
node scripts/server.mjs
pause
