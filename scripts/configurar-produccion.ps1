# Ayuda a cargar los SECRETOS de producción sin escribirlos a mano ni mostrarlos.
# Lee .env.produccion (no se sube a GitHub) y copia al portapapeles, paso a paso:
#   1. El SQL para darle contraseña al rol dueño en Supabase.
#   2. Las variables secretas para Render (formato .env, para "Add from .env").
# Uso:  powershell -ExecutionPolicy Bypass -File scripts\configurar-produccion.ps1
$ErrorActionPreference = 'Stop'
$raiz = Split-Path $PSScriptRoot -Parent
$archivo = Join-Path $raiz '.env.produccion'
if (-not (Test-Path $archivo)) { throw "No existe $archivo" }

$v = @{}
foreach ($l in Get-Content $archivo) {
  if ($l -match '^\s*([A-Z_]+)=(.*)$') { $v[$Matches[1]] = $Matches[2].Trim() }
}
$ref = $v['SUPABASE_PROYECTO']

Write-Host ''
Write-Host '=== PASO 1 · Supabase ===' -ForegroundColor Cyan
Write-Host "Abre: https://supabase.com/dashboard/project/$ref/sql/new"
Set-Clipboard -Value "ALTER ROLE coc_owner WITH LOGIN PASSWORD '$($v['DB_OWNER_PASSWORD'])';"
Write-Host 'Ya copié el SQL al portapapeles. Pégalo en el editor y presiona Run.'
Read-Host 'Cuando diga "Success", presiona Enter'

Write-Host ''
Write-Host '=== PASO 2 · Host del pooler de Supabase ===' -ForegroundColor Cyan
Write-Host 'En Supabase: botón "Connect" (arriba) > "Session pooler". Copia solo el host,'
Write-Host 'algo como: aws-0-us-east-1.pooler.supabase.com'
$hostPooler = Read-Host 'Pega el host (Enter = aws-0-us-east-1.pooler.supabase.com)'
if (-not $hostPooler) { $hostPooler = 'aws-0-us-east-1.pooler.supabase.com' }
$hostPooler = $hostPooler.Trim()
if ($hostPooler -notmatch '^[a-z0-9.-]+\.supabase\.com$') { throw 'Ese host no parece de Supabase.' }

Write-Host ''
Write-Host '=== PASO 3 · URL de Vercel ===' -ForegroundColor Cyan
$web = Read-Host 'Pega la URL de tu proyecto en Vercel (ej. https://coc-panel.vercel.app)'
$web = $web.Trim().TrimEnd('/')
if ($web -notmatch '^https://[a-z0-9.-]+$') { throw 'La URL debe empezar con https:// y no llevar rutas.' }

$secretos = @(
  "DATABASE_URL=postgresql://coc_owner.$($ref):$($v['DB_OWNER_PASSWORD'])@$($hostPooler):5432/postgres",
  "DB_APP_PASSWORD=$($v['DB_APP_PASSWORD'])",
  "CLAVE_CIFRADO=$($v['CLAVE_CIFRADO'])",
  "ADMIN_CONTRASENA=$($v['ADMIN_CONTRASENA'])",
  "ORIGENES_PERMITIDOS=$web"
) -join "`n"
Set-Clipboard -Value $secretos

Write-Host ''
Write-Host '=== PASO 4 · Render ===' -ForegroundColor Cyan
Write-Host 'Abre: https://dashboard.render.com/web/srv-dc6r86s9v7es73eu2kv0/env'
Write-Host 'Clic en "Edit" > "Add from .env", pega (Ctrl+V) y guarda con "Save, rebuild, and deploy".'
Write-Host 'Ya copié las 5 variables al portapapeles.'
Read-Host 'Presiona Enter para limpiar el portapapeles'
Set-Clipboard -Value ' '
Write-Host ''
Write-Host "Listo. Tu usuario: $($v['ADMIN_CORREO']). La contraseña temporal está en .env.produccion (ADMIN_CONTRASENA)." -ForegroundColor Green
Write-Host 'Al entrar la primera vez, el sistema te pedirá cambiarla.'
