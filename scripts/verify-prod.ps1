[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$apiBase = if ($env:API_BASE -and -not [string]::IsNullOrWhiteSpace($env:API_BASE)) { $env:API_BASE.TrimEnd('/') } else { "http://localhost:3000/api" }
$adminEmail = $env:ADMIN_EMAIL
$adminPassword = $env:ADMIN_PASSWORD
$lenderEmail = $env:LENDER_EMAIL
$lenderPassword = $env:LENDER_PASSWORD

$required = @("ADMIN_EMAIL", "ADMIN_PASSWORD", "LENDER_EMAIL", "LENDER_PASSWORD")
$missing = @($required | Where-Object { -not $env:$_ -or [string]::IsNullOrWhiteSpace($env:$_) })
if ($missing.Count -gt 0) {
  throw "Missing required environment variables: $($missing -join ', '). Set them before running."
}

function Invoke-Json {
  param(
    [Parameter(Mandatory = $true)][string]$Method,
    [Parameter(Mandatory = $true)][string]$Url,
    [Parameter()][hashtable]$Body,
    [Parameter()][string]$AccessToken
  )
  $headers = @{ 'Content-Type' = 'application/json' }
  if ($AccessToken) { $headers['Authorization'] = "Bearer $AccessToken" }
  if ($Body) {
    return Invoke-RestMethod -Method $Method -Uri $Url -Headers $headers -Body ($Body | ConvertTo-Json -Depth 6)
  }
  return Invoke-RestMethod -Method $Method -Uri $Url -Headers $headers
}

Write-Host "[1/4] GET $apiBase/health/db"
$health = Invoke-Json -Method GET -Url "$apiBase/health/db"
Write-Host "Database check: $($health.database) name=$($health.name) timestamp=$($health.timestamp)"

Write-Host "[2/4] POST $apiBase/auth/login (admin)"
$adminLogin = Invoke-Json -Method POST -Url "$apiBase/auth/login" -Body @{ email = $adminEmail; password = $adminPassword }
$adminToken = $adminLogin.accessToken
if (-not $adminToken) { throw "Admin login did not return accessToken" }

Write-Host "[3/4] GET $apiBase/dashboard/overview (admin)"
$adminOverview = Invoke-Json -Method GET -Url "$apiBase/dashboard/overview" -AccessToken $adminToken
Write-Host "Admin overview ok."

Write-Host "[4/4] POST $apiBase/auth/login (lender)"
$lenderLogin = Invoke-Json -Method POST -Url "$apiBase/auth/login" -Body @{ email = $lenderEmail; password = $lenderPassword }
$lenderToken = $lenderLogin.accessToken
if (-not $lenderToken) { throw "Lender login did not return accessToken" }

Write-Host "[5/5] GET $apiBase/dashboard/lender/overview (lender)"
$lenderOverview = Invoke-Json -Method GET -Url "$apiBase/dashboard/lender/overview" -AccessToken $lenderToken
Write-Host "Lender overview ok."
