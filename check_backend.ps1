$baseUrl = "http://127.0.0.1:8000/api/parameters/"
$headers = @{ "Content-Type" = "application/json" }

function Get-PageConfigs {
    try {
        $response = Invoke-RestMethod -Uri "$baseUrl`page_configs/" -Method Get -Headers $headers -ErrorAction Stop
        Write-Host "GET Success: $($response | ConvertTo-Json -Depth 5)"
        return $response
    }
    catch {
        Write-Host "GET Failed: $($_.Exception.Message)"
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader $_.Exception.Response.GetResponseStream()
            Write-Host "Response Body: $($reader.ReadToEnd())"
        }
        return $null
    }
}

function New-PageConfigs {
    $body = @{
        key         = "page_configs"
        value       = @(
            @{ id = "ps-test"; title = "PowerShell Test Page"; components = @() }
        )
        description = "Created by PowerShell"
    } | ConvertTo-Json -Depth 5

    try {
        $response = Invoke-RestMethod -Uri $baseUrl -Method Post -Headers $headers -Body $body -ErrorAction Stop
        Write-Host "POST Success: $($response | ConvertTo-Json -Depth 5)"
    }
    catch {
        Write-Host "POST Failed: $($_.Exception.Message)"
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader $_.Exception.Response.GetResponseStream()
            Write-Host "Response Body: $($reader.ReadToEnd())"
        }
    }
}

function Set-PageConfigs {
    $body = @{
        key         = "page_configs"
        value       = @(
            @{ id = "ps-test"; title = "PowerShell Test Page Updated"; components = @() }
        )
        description = "Updated by PowerShell"
    } | ConvertTo-Json -Depth 5

    try {
        $response = Invoke-RestMethod -Uri "$baseUrl`page_configs/" -Method Put -Headers $headers -Body $body -ErrorAction Stop
        Write-Host "PUT Success: $($response | ConvertTo-Json -Depth 5)"
    }
    catch {
        Write-Host "PUT Failed: $($_.Exception.Message)"
        if ($_.Exception.Response) {
            $reader = New-Object System.IO.StreamReader $_.Exception.Response.GetResponseStream()
            Write-Host "Response Body: $($reader.ReadToEnd())"
        }
    }
}

Write-Host "--- Checking general_settings (Connectivity Test) ---"
try {
    $response = Invoke-RestMethod -Uri "$baseUrl`general_settings/" -Method Get -Headers $headers -ErrorAction Stop
    Write-Host "GET general_settings Success: $($response | ConvertTo-Json -Depth 5)"
}
catch {
    Write-Host "GET general_settings Failed: $($_.Exception.Message)"
}

Write-Host "--- Checking existing configs ---"
$existing = Get-PageConfigs

if ($existing) {
    Write-Host "--- Updating existing configs ---"
    Set-PageConfigs
}
else {
    Write-Host "--- Creating new configs ---"
    New-PageConfigs
}

Write-Host "--- Verifying changes ---"
Get-PageConfigs
