@echo off
setlocal
cd /d "%~dp0"
title COC Panel - Detener

echo Apagando COC Panel (los datos se conservan)...
docker compose stop
if errorlevel 1 (
  echo [ERROR] No se pudo detener. Esta Docker Desktop abierto?
  pause
  exit /b 1
)
echo Listo. COC Panel apagado.
timeout /t 3 >nul
endlocal
