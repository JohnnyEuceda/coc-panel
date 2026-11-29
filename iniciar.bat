@echo off
setlocal
cd /d "%~dp0"
title COC Panel - Iniciar

echo ==============================================
echo   COC Panel - Encendiendo
echo ==============================================

docker info >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Docker no esta corriendo.
  echo         Abre Docker Desktop, espera a que diga "Running" y vuelve a intentar.
  pause
  exit /b 1
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  powershell -NoProfile -Command "$c = Get-Content '.env' -Raw; $c = $c -replace 'cambia_esta_clave_local', ([guid]::NewGuid().ToString('N')); [IO.File]::WriteAllText((Resolve-Path '.env'), $c)"
  echo Se creo el archivo .env con una clave de base de datos aleatoria.
)

rem Genera CLAVE_CIFRADO (32 bytes en hex) si el .env no la tiene o esta vacia.
powershell -NoProfile -Command "$c = Get-Content '.env' -Raw; if ($c -notmatch '(?m)^CLAVE_CIFRADO=[0-9a-fA-F]{64}\s*$') { $b = New-Object byte[] 32; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); $k = -join ($b | ForEach-Object { $_.ToString('x2') }); if ($c -match '(?m)^CLAVE_CIFRADO=.*$') { $c = $c -replace '(?m)^CLAVE_CIFRADO=.*$', ('CLAVE_CIFRADO=' + $k) } else { $c = $c.TrimEnd() + [Environment]::NewLine + 'CLAVE_CIFRADO=' + $k + [Environment]::NewLine }; [IO.File]::WriteAllText((Resolve-Path '.env'), $c); Write-Host 'Se genero CLAVE_CIFRADO en .env (guardala en un lugar seguro).' }"

set "WEB_PORT=8080"
for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
  if /i "%%A"=="WEB_PORT" set "WEB_PORT=%%B"
)

echo Construyendo y levantando contenedores (la primera vez tarda unos minutos)...
docker compose up -d --build
if errorlevel 1 (
  echo [ERROR] No se pudo levantar. Revisa los mensajes de arriba o ejecuta ver-logs.bat
  pause
  exit /b 1
)

echo Esperando a que el panel responda en http://localhost:%WEB_PORT% ...
rem Se usa 127.0.0.1 (no "localhost") porque localhost intenta IPv6 primero y el panel escucha solo en IPv4.
powershell -NoProfile -Command "for($i=0;$i -lt 60;$i++){ try { Invoke-WebRequest 'http://127.0.0.1:%WEB_PORT%/api/salud' -UseBasicParsing -TimeoutSec 3 | Out-Null; exit 0 } catch { Start-Sleep -Seconds 2 } }; exit 1"
if errorlevel 1 (
  echo [AVISO] El panel tarda en responder. Revisa ver-logs.bat
  pause
  exit /b 1
)

echo Listo. Abriendo el navegador...
start "" "http://localhost:%WEB_PORT%"
endlocal
