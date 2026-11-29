# Completa el .env con los secretos que falten (los genera al azar).
# Lo llama iniciar.bat. Nunca sube nada a ningún lado: solo escribe en .env.
$ErrorActionPreference = 'Stop'
$ruta = Join-Path (Split-Path $PSScriptRoot -Parent) '.env'
$c = [IO.File]::ReadAllText($ruta)

function Nuevo-Hex([int]$bytes) {
  $b = New-Object byte[] $bytes
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  -join ($b | ForEach-Object { $_.ToString('x2') })
}

function Nueva-Contrasena {
  # Letras y números sin caracteres confusos; garantiza al menos una letra y un número.
  $letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz'
  $todos = $letras + '23456789'
  $b = New-Object byte[] 16
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  $s = -join ($b | ForEach-Object { $todos[$_ % $todos.Length] })
  'C' + $s.Substring(0, 13) + '7'
}

function Fijar([string]$clave, [string]$valor) {
  if ($script:c -match "(?m)^$clave=.*$") {
    $script:c = $script:c -replace "(?m)^$clave=.*$", "$clave=$valor"
  } else {
    $script:c = $script:c.TrimEnd() + [Environment]::NewLine + "$clave=$valor" + [Environment]::NewLine
  }
}

if ($c -notmatch '(?m)^CLAVE_CIFRADO=[0-9a-fA-F]{64}\s*$') {
  Fijar 'CLAVE_CIFRADO' (Nuevo-Hex 32)
  Write-Host 'Se genero CLAVE_CIFRADO en .env (guardala en un lugar seguro).'
}
if ($c -notmatch '(?m)^DB_APP_PASSWORD=[0-9a-fA-F]{32,}\s*$') {
  Fijar 'DB_APP_PASSWORD' (Nuevo-Hex 24)
  Write-Host 'Se genero DB_APP_PASSWORD en .env (rol de base de datos sin privilegios).'
}
if ($c -notmatch '(?m)^ADMIN_CORREO=\S+@\S+\s*$') {
  Fijar 'ADMIN_CORREO' 'admin@coc.local'
}
if ($c -notmatch '(?m)^ADMIN_CONTRASENA=\S{10,}\s*$') {
  $pw = Nueva-Contrasena
  Fijar 'ADMIN_CONTRASENA' $pw
  $correo = ([regex]::Match($c, '(?m)^ADMIN_CORREO=(\S+)')).Groups[1].Value
  Write-Host ''
  Write-Host '=============================================================='
  Write-Host '  USUARIO GLOBAL (solo la primera vez)'
  Write-Host "  Correo:     $correo"
  Write-Host "  Contrasena: $pw"
  Write-Host '  Al entrar, el sistema te pedira cambiarla.'
  Write-Host '=============================================================='
  Write-Host ''
}

[IO.File]::WriteAllText($ruta, $c)
