@echo off
setlocal
cd /d "%~dp0"
title COC Panel - Borrar datos

echo ==============================================
echo   ATENCION: esto BORRA TODA la base de datos
echo   (viajes, detenciones y configuracion).
echo   No se puede deshacer.
echo ==============================================
set /p "RESPUESTA=Escribe BORRAR para confirmar: "
if /i not "%RESPUESTA%"=="BORRAR" (
  echo Cancelado. No se borro nada.
  pause
  exit /b 0
)

docker compose down -v
echo Base de datos borrada. Ejecuta iniciar.bat para empezar de cero.
pause
endlocal
