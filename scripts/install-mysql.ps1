<#
  install-mysql.ps1
  Instala o MySQL Server no Windows e deixa o servico rodando.
  Usa o Chocolatey (gerenciador de pacotes do Windows). O MySQL e instalado
  como servico, com usuario "root" sem senha -- que e o padrao do backend/.env.

  COMO RODAR (precisa ser Administrador):
    - Duplo-clique em scripts\install-mysql.bat   (recomendado), OU
    - Abra o PowerShell como Administrador e rode:
        powershell -ExecutionPolicy Bypass -File scripts\install-mysql.ps1
#>

$ErrorActionPreference = 'Stop'

function Test-Admin {
  $id = [Security.Principal.WindowsIdentity]::GetCurrent()
  $p  = New-Object Security.Principal.WindowsPrincipal($id)
  return $p.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

if (-not (Test-Admin)) {
  Write-Host "Este script precisa ser executado como ADMINISTRADOR." -ForegroundColor Red
  Write-Host "Use o arquivo install-mysql.bat (duplo-clique) ou abra o PowerShell como administrador."
  Read-Host "Pressione ENTER para sair"
  exit 1
}

Write-Host "==> Verificando Chocolatey..." -ForegroundColor Cyan
if (-not (Get-Command choco -ErrorAction SilentlyContinue)) {
  Write-Host "Chocolatey nao encontrado. Instalando..." -ForegroundColor Yellow
  Set-ExecutionPolicy Bypass -Scope Process -Force
  [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor 3072
  Invoke-Expression ((New-Object System.Net.WebClient).DownloadString('https://community.chocolatey.org/install.ps1'))
  $env:Path = [System.Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [System.Environment]::GetEnvironmentVariable('Path','User')
} else {
  Write-Host "Chocolatey ja instalado." -ForegroundColor Green
}

Write-Host "==> Instalando MySQL Server (pode demorar alguns minutos)..." -ForegroundColor Cyan
choco install mysql -y

Write-Host "==> Garantindo que o servico do MySQL esta rodando..." -ForegroundColor Cyan
$svc = Get-Service | Where-Object { $_.Name -like 'mysql*' } | Select-Object -First 1
if ($svc) {
  if ($svc.Status -ne 'Running') { Start-Service $svc.Name }
  Set-Service -Name $svc.Name -StartupType Automatic
  Write-Host ("Servico '{0}' esta {1}." -f $svc.Name, (Get-Service $svc.Name).Status) -ForegroundColor Green
} else {
  Write-Host "Nao encontrei o servico do MySQL automaticamente. Verifique a instalacao." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "==> MySQL instalado!" -ForegroundColor Green
Write-Host "Usuario: root   Senha: (vazia)"
Write-Host ""
Write-Host "Proximos passos (no terminal, dentro da pasta do projeto):" -ForegroundColor Cyan
Write-Host "  cd backend"
Write-Host "  copy .env.example .env"
Write-Host "  npm install"
Write-Host "  npm run setup"
Write-Host "  npm start"
Write-Host ""
Read-Host "Pressione ENTER para sair"
