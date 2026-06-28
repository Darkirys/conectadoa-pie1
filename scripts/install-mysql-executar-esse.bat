@echo off
net session >nul 2>&1
if %errorlevel% neq 0 (
  echo Solicitando permissao de administrador...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
echo Executando instalador do MySQL...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install-mysql.ps1"
pause
