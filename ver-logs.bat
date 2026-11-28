@echo off
cd /d "%~dp0"
title COC Panel - Logs
echo Mostrando logs en vivo. Cierra esta ventana o presiona Ctrl+C para salir.
docker compose logs -f --tail 100
