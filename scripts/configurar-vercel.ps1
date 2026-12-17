# Copia al portapapeles, una por una y SIN mostrarlas, las 2 variables secretas
# que Vercel necesita. Lee coc-panel\.env.neon (no está en Git).
# Uso: powershell -ExecutionPolicy Bypass -File scripts\configurar-vercel.ps1

$ErrorActionPreference = 'Stop'
$archivo = Join-Path $PSScriptRoot '..\.env.neon'
if (-not (Test-Path $archivo)) { throw "No existe $archivo" }

$valores = @{}
foreach ($linea in Get-Content $archivo) {
  if ($linea -match '^\s*([A-Z_]+)=(.*)$') { $valores[$Matches[1]] = $Matches[2] }
}

Write-Host ''
Write-Host 'Abre: https://vercel.com -> proyecto coc-panel-hn -> Settings -> Environment Variables' -ForegroundColor Cyan
Write-Host 'Para cada variable: Add New -> Key (abajo) -> Value: Ctrl+V -> marca Sensitive -> Production y Preview -> Save.'
Write-Host ''

$pasos = @(
  @{ Clave = 'DATABASE_URL';  Valor = $valores['DATABASE_URL_APP']; Nota = 'conexión del rol coc_app (sin privilegios) por el pooler de Neon' },
  @{ Clave = 'CLAVE_CIFRADO'; Valor = $valores['CLAVE_CIFRADO'];    Nota = 'cifra las contraseñas GPS; respáldala aparte' }
)

foreach ($paso in $pasos) {
  if (-not $paso.Valor) { throw "Falta un valor para $($paso.Clave) en .env.neon" }
  Set-Clipboard -Value $paso.Valor
  Write-Host "Key: $($paso.Clave)" -ForegroundColor Yellow -NoNewline
  Write-Host "   ($($paso.Nota)) -> valor copiado al portapapeles."
  Read-Host 'Pégalo en Vercel y presiona Enter para seguir'
}

Set-Clipboard -Value ' '
Write-Host ''
Write-Host 'Listo. Portapapeles limpiado. En Vercel: Deployments -> ... -> Redeploy.' -ForegroundColor Green
Write-Host 'Contraseña temporal del usuario global: está en .env.neon (ADMIN_CONTRASENA). Al entrar pedirá cambiarla.'
