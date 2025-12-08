# Check if running as administrator might be needed for some installs, but usually not for local dev.

Write-Host "Starting PLAKA OTOMASYON System..." -ForegroundColor Cyan

# ---------------------------------------------------------
# UNC Path Workaround: Map to Drive Letter using NET USE
# ---------------------------------------------------------
$scriptPath = $PSScriptRoot
if ($scriptPath.StartsWith("\\")) {
    Write-Host "Detected UNC Path. Mapping to drive L: using NET USE..." -ForegroundColor Yellow
    # Delete if exists
    if (Test-Path "L:") { net use L: /delete /y | Out-Null }
    
    # Map
    net use L: $scriptPath /PERSISTENT:NO | Out-Null
    
    if (Test-Path "L:") {
        Set-Location "L:"
        $PSScriptRoot = "L:" 
        Write-Host "Mapped successfully to L:" -ForegroundColor Green
    }
    else {
        Write-Error "Failed to map drive L:. Frontend might fail."
    }
}

# ---------------------------------------------------------
# 1. Determine Python Command
# ---------------------------------------------------------
$localPython = "$PSScriptRoot\bin\python\python.exe"
if (Test-Path $localPython) {
    Write-Host "Using Portable Python: $localPython" -ForegroundColor Green
    $pythonCmd = $localPython
}
else {
    # Fallback to system python
    if (Get-Command "python" -ErrorAction SilentlyContinue) { $pythonCmd = "python" }
    elseif (Get-Command "py" -ErrorAction SilentlyContinue) { $pythonCmd = "py" }
    elseif (Get-Command "python3" -ErrorAction SilentlyContinue) { $pythonCmd = "python3" }
    else {
        Write-Warning "Python not found! Please run setup_portable.ps1 first."
        $pythonCmd = $null
    }
}

# ---------------------------------------------------------
# 2. Determine Node/npm Command
# ---------------------------------------------------------
$localNode = "$PSScriptRoot\bin\node\node.exe"
$useNodeForNpm = $false
$nodeCmd = $null
$npmCmd = $null

if (Test-Path $localNode) {
    Write-Host "Using Portable Node.js: $localNode" -ForegroundColor Green
    $nodeCmd = $localNode
    
    # Add portable node to PATH for this session so 'npm' works
    $env:PATH = "$PSScriptRoot\bin\node;" + $env:PATH
    
    # Check for npm-cli.js to avoid UNC issues with cmd.exe
    $npmCli = "$PSScriptRoot\bin\node\node_modules\npm\bin\npm-cli.js"
    if (Test-Path $npmCli) {
        $npmCmd = $npmCli
        $useNodeForNpm = $true
        Write-Host "Found npm-cli.js at $npmCli" -ForegroundColor Green
    }
    elseif (Test-Path "$PSScriptRoot\bin\node\npm.cmd") {
        $npmCmd = "$PSScriptRoot\bin\node\npm.cmd"
        Write-Host "Found npm.cmd at $npmCmd" -ForegroundColor Green
    }
    else {
        $npmCmd = "npm" 
        Write-Host "npm.cmd not found, trying 'npm' from PATH" -ForegroundColor Yellow
    }
}
else {
    Write-Warning "Portable Node.js not found at $localNode"
    if (Get-Command "npm" -ErrorAction SilentlyContinue) { 
        $nodeCmd = "node"
        $npmCmd = "npm" 
    }
    else {
        Write-Warning "npm not found! Frontend will likely fail."
        $npmCmd = $null
    }
}

# ---------------------------------------------------------
# Start Backend
# ---------------------------------------------------------
if ($pythonCmd) {
    Write-Host "--------------------------------" -ForegroundColor Cyan
    Write-Host "Setting up Backend (Django)..." -ForegroundColor Cyan
    Write-Host "--------------------------------"
    Set-Location "$PSScriptRoot\backend"

    Write-Host "Installing backend requirements..." -ForegroundColor Yellow
    & $pythonCmd -m pip install -r requirements.txt

    Write-Host "Running migrations..." -ForegroundColor Yellow
    & $pythonCmd manage.py makemigrations
    & $pythonCmd manage.py migrate

    Write-Host "Seeding database..." -ForegroundColor Yellow
    & $pythonCmd seed_data.py

    Write-Host "Starting Backend Server..." -ForegroundColor Green
    Start-Process -FilePath $pythonCmd -ArgumentList "manage.py", "runserver" -WorkingDirectory "$PSScriptRoot\backend"
}

# ---------------------------------------------------------
# Start Frontend
# ---------------------------------------------------------
if ($npmCmd) {
    Write-Host "--------------------------------" -ForegroundColor Cyan
    Write-Host "Setting up Frontend (React)..." -ForegroundColor Cyan
    Write-Host "--------------------------------"
    Set-Location "$PSScriptRoot\frontend"

    Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
    if ($useNodeForNpm) {
        & $nodeCmd $npmCmd install
    }
    else {
        & $npmCmd install
    }

    Write-Host "Starting Frontend Server..." -ForegroundColor Green
    if ($useNodeForNpm) {
        Start-Process -FilePath $nodeCmd -ArgumentList "$npmCmd", "run", "dev" -WorkingDirectory "$PSScriptRoot\frontend"
    }
    else {
        Start-Process -FilePath $npmCmd -ArgumentList "run", "dev" -WorkingDirectory "$PSScriptRoot\frontend"
    }
}
else {
    Write-Error "Skipping Frontend start (npm missing)."
}

Write-Host "--------------------------------" -ForegroundColor Cyan
Write-Host "System launch initiated!" -ForegroundColor Cyan
Write-Host "Backend: http://localhost:8000" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "--------------------------------" -ForegroundColor Cyan

# Wait a moment for servers to initialize then open browser
Start-Sleep -Seconds 5
Write-Host "Opening Browser..." -ForegroundColor Green
Start-Process "http://localhost:5173"
