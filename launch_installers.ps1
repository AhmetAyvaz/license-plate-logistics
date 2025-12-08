$installersPath = ".\installers"

Write-Host "Launching Installers..." -ForegroundColor Cyan

# Python
$pythonExe = "$installersPath\python-installer.exe"
if (Test-Path $pythonExe) {
    Write-Host "Installing Python (Attempting automated install with PATH)..." -ForegroundColor Yellow
    # Try to install passively and add to path. If UAC denies, it might fail or prompt.
    # Arguments: /passive = show progress but don't wait for user input. PrependPath=1 = Add to PATH.
    try {
        Start-Process -FilePath $pythonExe -ArgumentList "/passive", "PrependPath=1" -Wait
        Write-Host "Python installation finished (check for errors)." -ForegroundColor Green
    }
    catch {
        Write-Warning "Could not auto-install Python. Launching normally..."
        Start-Process -FilePath $pythonExe
    }
}

# Node.js
$nodeMsi = "$installersPath\node-installer.msi"
if (Test-Path $nodeMsi) {
    Write-Host "Installing Node.js..." -ForegroundColor Yellow
    # MSI passive install
    try {
        Start-Process -FilePath "msiexec.exe" -ArgumentList "/i", $nodeMsi, "/passive" -Wait
        Write-Host "Node.js installation finished." -ForegroundColor Green
    }
    catch {
        Write-Warning "Could not auto-install Node.js. Launching normally..."
        Start-Process -FilePath $nodeMsi
    }
}

Write-Host "Installation attempts complete." -ForegroundColor Cyan
Write-Host "Please RESTART your computer or terminal after these finish." -ForegroundColor Red
