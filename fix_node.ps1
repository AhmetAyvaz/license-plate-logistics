$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$binPath = ".\bin"
$nodeDir = "$binPath\node"
$nodeZipUrl = "https://nodejs.org/dist/v20.10.0/node-v20.10.0-win-x64.zip"
$nodeZipPath = "$binPath\node.zip"

Write-Host "Fixing Node.js Setup..." -ForegroundColor Cyan

# Clean up
if (Test-Path $nodeDir) { Remove-Item $nodeDir -Recurse -Force }
New-Item -ItemType Directory -Force -Path $nodeDir

# Download
Write-Host "Downloading Node.js..." -ForegroundColor Yellow
Invoke-WebRequest -Uri $nodeZipUrl -OutFile $nodeZipPath

# Extract
Write-Host "Extracting..." -ForegroundColor Yellow
Expand-Archive -Path $nodeZipPath -DestinationPath $binPath -Force

# List to find the folder
$extractedItems = Get-ChildItem "$binPath\node-v*" -Directory
if ($extractedItems) {
    $sourceDir = $extractedItems[0].FullName
    Write-Host "Found extracted folder: $sourceDir" -ForegroundColor Green
    
    # Move
    Write-Host "Moving files to $nodeDir..." -ForegroundColor Yellow
    Copy-Item -Path "$sourceDir\*" -Destination $nodeDir -Recurse -Force
    
    # Cleanup
    Remove-Item $sourceDir -Recurse -Force
    Remove-Item $nodeZipPath -Force
    
    Write-Host "Node.js Fixed!" -ForegroundColor Green
}
else {
    Write-Error "Could not find extracted Node.js folder in $binPath"
}
