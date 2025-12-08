$ErrorActionPreference = "Stop"
Write-Host "Starting Frontend Build Check..."

# 1. Detect UNC Path and Map Drive
$scriptPath = $MyInvocation.MyCommand.Path
$rootPath = Split-Path (Split-Path $scriptPath)
$isUNC = $scriptPath.StartsWith("\\")

if ($isUNC) {
    Write-Host "Detected UNC Path. Mapping to drive L:..."
    if (!(Get-PSDrive L -ErrorAction SilentlyContinue)) {
        net use L: $rootPath
    }
    Set-Location L:
    $rootPath = "L:"
}
else {
    Set-Location $rootPath
}

# 2. Setup Portable Node
$nodePath = Join-Path $rootPath "bin\node"
$env:Path = "$nodePath;$env:Path"

Write-Host "Using Node from: $(Get-Command node | Select-Object -ExpandProperty Source)"

# 3. Run Build
Set-Location "$rootPath\frontend"
Write-Host "Running 'npm run build'..."
npm run build

if ($LASTEXITCODE -eq 0) {
    Write-Host "Build SUCCESS!" -ForegroundColor Green
}
else {
    Write-Host "Build FAILED!" -ForegroundColor Red
}
