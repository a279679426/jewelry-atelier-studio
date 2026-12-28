@echo off
setlocal
cd /d "%~dp0"
if not exist ".env.local" (
  echo Missing .env.local. Extract the complete private deployment package first.
  pause
  exit /b 1
)
echo PRIVATE FILE: do not share its contents or screenshots.
start /wait notepad.exe ".env.local"
echo Saved changes apply to model requests immediately. Restart for server settings.
pause
