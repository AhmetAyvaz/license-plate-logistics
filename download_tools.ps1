$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$installersPath = ".\installers"

# Ensure directory exists
if (!(Test-Path $installersPath)) {
    New-Item -ItemType Directory -Force -Path $installersPath
}

Write-Host "Downloading installers..." -ForegroundColor Cyan

# Python 3.12.0
$pythonUrl = "https://www.python.org/ftp/python/3.12.0/python-3.12.0-amd64.exe"
$pythonOut = "$installersPath\python-installer.exe"
Write-Host "Downloading Python 3.12..." -ForegroundColor Yellow
Invoke-WebRequest -Uri $pythonUrl -OutFile $pythonOut
Write-Host "Python downloaded to $pythonOut" -ForegroundColor Green

# Node.js v20.10.0 (LTS)
$nodeUrl = "https://nodejs.org/dist/v20.10.0/node-v20.10.0-x64.msi"
$nodeOut = "$installersPath\node-installer.msi"
Write-Host "Downloading Node.js v20 (LTS)..." -ForegroundColor Yellow
Invoke-WebRequest -Uri $nodeUrl -OutFile $nodeOut
Write-Host "Node.js downloaded to $nodeOut" -ForegroundColor Green

# VS Code (User Setup)
$vscodeUrl = "https://update.code.visualstudio.com/latest/win32-x64-user/stable"
$vscodeOut = "$installersPath\vscode-installer.exe"
Write-Host "Downloading VS Code..." -ForegroundColor Yellow
Invoke-WebRequest -Uri $vscodeUrl -OutFile $vscodeOut
Write-Host "VS Code downloaded to $vscodeOut" -ForegroundColor Green

Write-Host "--------------------------------------------------" -ForegroundColor Cyan
Write-Host "Download Complete!" -ForegroundColor Cyan
Write-Host "Please run the installers in the 'installers' folder." -ForegroundColor Cyan
Write-Host "IMPORTANT: Check 'Add Python to PATH' during Python installation." -ForegroundColor Red
