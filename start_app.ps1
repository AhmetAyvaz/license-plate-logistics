# Check if running as administrator might be needed for some installs, but usually not for local dev.
if ($IsLinux -or $IsMacOS) {
    Write-Host "Linux/Mac ortamı algılandı. Servisler başlatılıyor..." -ForegroundColor Cyan
    $scriptPath = $PSScriptRoot
    
    # Backend
    Set-Location "$scriptPath/backend"
    if (!(Test-Path "venv")) {
        Write-Host "Creating Python virtual environment..." -ForegroundColor Yellow
        python3 -m venv venv
    }
    Write-Host "Activating virtual environment..." -ForegroundColor Yellow
    $venvActivate = "$scriptPath/backend/venv/bin/activate"
    . $venvActivate
    Write-Host "Installing backend requirements into venv..." -ForegroundColor Yellow
    ./venv/bin/pip install --upgrade pip
    ./venv/bin/pip install -r requirements.txt
    Write-Host "Running migrations..." -ForegroundColor Yellow
    ./venv/bin/python manage.py makemigrations
    ./venv/bin/python manage.py migrate
    Write-Host "Seeding database..." -ForegroundColor Yellow
    ./venv/bin/python seed_data.py
    Write-Host "Starting Backend Server..." -ForegroundColor Green
    nohup ./venv/bin/python manage.py runserver &

    # Frontend
    Set-Location "$scriptPath/frontend"
    Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
    npm install
    Write-Host "Starting Frontend Server..." -ForegroundColor Green
    nohup npm run dev &
    
    Write-Host "--------------------------------" -ForegroundColor Cyan
    Write-Host "System launch initiated!" -ForegroundColor Cyan
    Write-Host "Backend: http://localhost:8000" -ForegroundColor Cyan
    Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
    Write-Host "--------------------------------" -ForegroundColor Cyan
    
    # Otomatik tarayıcı açma (Linux/Mac)
    Start-Sleep -Seconds 3
    if (Get-Command xdg-open -ErrorAction SilentlyContinue) {
        Write-Host "Tarayıcı açılıyor: http://localhost:3000" -ForegroundColor Green
        xdg-open http://localhost:3000
    } elseif (Get-Command open -ErrorAction SilentlyContinue) {
        Write-Host "Tarayıcı açılıyor: http://localhost:3000" -ForegroundColor Green
        open http://localhost:3000
    }
    exit
}
    ./venv/bin/pip install -r requirements.txt
    Write-Host "Running migrations..." -ForegroundColor Yellow
    ./venv/bin/python manage.py makemigrations
    ./venv/bin/python manage.py migrate
    Write-Host "Seeding database..." -ForegroundColor Yellow
    ./venv/bin/python seed_data.py
    Write-Host "Starting Backend Server..." -ForegroundColor Green
    nohup ./venv/bin/python manage.py runserver &
    # Frontend
    Set-Location "$scriptPath/frontend"
    Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
    npm install
    Write-Host "Starting Frontend Server..." -ForegroundColor Green
    nohup npm run dev &
    Write-Host "--------------------------------" -ForegroundColor Cyan
    Write-Host "System launch initiated!" -ForegroundColor Cyan
    Write-Host "Backend: http://localhost:8000" -ForegroundColor Cyan
    Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
    Write-Host "--------------------------------" -ForegroundColor Cyan
    exit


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
    Push-Location "C:\"
    net use L: $scriptPath /PERSISTENT:NO | Out-Null
    Pop-Location
    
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
# 1. Determine Python Command4
# ---------------------------------------------------------
function Test-Command {
    param($cmd)
    try {
        $errPref = $ErrorActionPreference
        $ErrorActionPreference = "Stop"
        & $cmd --version *>$null
        $result = ($LASTEXITCODE -eq 0)
        $ErrorActionPreference = $errPref
        return $result
    }
    catch {
        return $false
    }
}

$localPython = "$PSScriptRoot\bin\python\python.exe"
if (Test-Path $localPython) {
    Write-Host "Using Portable Python: $localPython" -ForegroundColor Green
    $pythonCmd = $localPython
}
else {
    # Fallback to system python
    if ((Get-Command "python" -ErrorAction SilentlyContinue) -and (Test-Command "python")) { $pythonCmd = "python" }
    elseif ((Get-Command "py" -ErrorAction SilentlyContinue) -and (Test-Command "py")) { $pythonCmd = "py" }
    elseif ((Get-Command "python3" -ErrorAction SilentlyContinue) -and (Test-Command "python3")) { $pythonCmd = "python3" }
    else {
        Write-Warning "Python not found! Checking for setup script..."
        if (Test-Path "$PSScriptRoot\setup_portable.ps1") {
            Write-Host "Running setup_portable.ps1 to install dependencies..." -ForegroundColor Magenta
            & "$PSScriptRoot\setup_portable.ps1"
            
            # Check again
            if (Test-Path $localPython) {
                $pythonCmd = $localPython
                Write-Host "Python installed successfully!" -ForegroundColor Green
            }
            else {
                Write-Error "Setup failed to install Python."
                $pythonCmd = $null
            }
        }
        else {
            $pythonCmd = $null
        }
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
    if ((Get-Command "npm" -ErrorAction SilentlyContinue) -and (Test-Command "npm")) { 
        $nodeCmd = "node"
        $npmCmd = "npm" 
    }
    else {
        Write-Warning "npm not found! Checking for setup script..."
        if (Test-Path "$PSScriptRoot\setup_portable.ps1") {
            Write-Host "Running setup_portable.ps1 to install Dependencies (Node)..." -ForegroundColor Magenta
            & "$PSScriptRoot\setup_portable.ps1"
            
            # Check for portable node again
            if (Test-Path $localNode) {
                $nodeCmd = $localNode
                $npmCmd = "$PSScriptRoot\bin\node\npm.cmd" 
                # Re-check simplified npm path logic from above would be better, but this suffices for fallback
                if (!(Test-Path $npmCmd)) {
                    $npmCmd = "$PSScriptRoot\bin\node\node_modules\npm\bin\npm-cli.js"
                    $useNodeForNpm = $true
                }
                Write-Host "Node installed successfully!" -ForegroundColor Green
            }
            else {
                Write-Error "Setup failed to install Node."
                $npmCmd = $null
            }
        }
        else {
            $npmCmd = $null
        }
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
Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "--------------------------------" -ForegroundColor Cyan


# ---------------------------------------------------------
# Wait for Services & Open Browser
# ---------------------------------------------------------

function Test-Port {
    param(
        [string]$ComputerName = "localhost",
        [int]$Port
    )
    try {
        $tcp = New-Object System.Net.Sockets.TcpClient
        $connect = $tcp.BeginConnect($ComputerName, $Port, $null, $null)
        $wait = $connect.AsyncWaitHandle.WaitOne(500, $false)
        if (-not $wait) {
            $tcp.Close()
            return $false
        }
        $tcp.EndConnect($connect)
        $tcp.Close()
        return $true
    }
    catch {
        return $false
    }
}

$frontendUrl = "http://localhost:3000"
$frontendPort = 3000
$maxRetries = 30 # 30 * 1s = 30 seconds timeout

Write-Host "Waiting for Frontend to be ready on port $frontendPort..." -ForegroundColor Yellow

for ($i = 0; $i -lt $maxRetries; $i++) {
    if (Test-Port -Port $frontendPort) {
        Write-Host "Frontend is up! Opening browser..." -ForegroundColor Green
        Start-Process $frontendUrl
        break
    }
    Write-Host "." -NoNewline -ForegroundColor DarkGray
    Start-Sleep -Seconds 1
}

if ($i -ge $maxRetries) {
    Write-Warning "Frontend took too long to start. Opening browser anyway..."
    Start-Process $frontendUrl
}

