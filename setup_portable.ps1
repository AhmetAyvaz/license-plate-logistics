$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$binPath = "$PSScriptRoot\bin"
$pythonDir = "$binPath\python"
$nodeDir = "$binPath\node"

# Create directories
if (!(Test-Path $binPath)) { New-Item -ItemType Directory -Force -Path $binPath }
if (!(Test-Path $pythonDir)) { New-Item -ItemType Directory -Force -Path $pythonDir }
if (!(Test-Path $nodeDir)) { New-Item -ItemType Directory -Force -Path $nodeDir }

Write-Host "Starting Portable Setup..." -ForegroundColor Cyan

# ---------------------------------------------------------
# 1. Setup Portable Python
# ---------------------------------------------------------
$pythonZipUrl = "https://www.python.org/ftp/python/3.12.0/python-3.12.0-embed-amd64.zip"
$pythonZipPath = "$binPath\python.zip"

if (!(Test-Path "$pythonDir\python.exe")) {
    Write-Host "Downloading Python Embeddable..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri $pythonZipUrl -OutFile $pythonZipPath
    
    Write-Host "Extracting Python..." -ForegroundColor Yellow
    Expand-Archive -Path $pythonZipPath -DestinationPath $pythonDir -Force
    Remove-Item $pythonZipPath
    
    # Enable 'import site' for pip support
    $pthFile = "$pythonDir\python312._pth"
    if (Test-Path $pthFile) {
        $content = Get-Content $pthFile
        $content = $content -replace "#import site", "import site"
        Set-Content -Path $pthFile -Value $content
        Write-Host "Enabled 'import site' in python312._pth" -ForegroundColor Green
    }

    # Download and install pip
    Write-Host "Downloading get-pip.py..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri "https://bootstrap.pypa.io/get-pip.py" -OutFile "$pythonDir\get-pip.py"
    
    Write-Host "Installing pip..." -ForegroundColor Yellow
    Start-Process -FilePath "$pythonDir\python.exe" -ArgumentList "$pythonDir\get-pip.py" -Wait -NoNewWindow
    Write-Host "Python Setup Complete!" -ForegroundColor Green
}
else {
    Write-Host "Python already exists." -ForegroundColor Gray
}

# ---------------------------------------------------------
# 2. Setup Portable Node.js
# ---------------------------------------------------------
$nodeZipUrl = "https://nodejs.org/dist/v20.10.0/node-v20.10.0-win-x64.zip"
$nodeZipPath = "$binPath\node.zip"

if (!(Test-Path "$nodeDir\node.exe")) {
    Write-Host "Downloading Node.js Binary..." -ForegroundColor Yellow
    Invoke-WebRequest -Uri $nodeZipUrl -OutFile $nodeZipPath
    
    Write-Host "Extracting Node.js..." -ForegroundColor Yellow
    Expand-Archive -Path $nodeZipPath -DestinationPath $binPath -Force
    
    # Move files from nested folder to $nodeDir
    # Move files from nested folder to $nodeDir
    $extractedFolderObj = Get-ChildItem "$binPath\node-v20.10.0-win-x64" | Select-Object -First 1
    # Check if we actually found the folder or if it's the folder itself
    if (Test-Path "$binPath\node-v20.10.0-win-x64") {
        $sourceDir = "$binPath\node-v20.10.0-win-x64"
        Copy-Item -Path "$sourceDir\*" -Destination $nodeDir -Recurse -Force
        Remove-Item "$sourceDir" -Recurse -Force
    }
    Remove-Item $nodeZipPath
    
    Write-Host "Node.js Setup Complete!" -ForegroundColor Green
}
else {
    Write-Host "Node.js already exists." -ForegroundColor Gray
}

Write-Host "--------------------------------------------------" -ForegroundColor Cyan
Write-Host "Portable Environment Ready!" -ForegroundColor Cyan
