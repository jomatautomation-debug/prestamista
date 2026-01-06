[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$requiredEnv = @("DB_URL", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET")
$missing = @($requiredEnv | Where-Object { -not $env:$_ -or [string]::IsNullOrWhiteSpace($env:$_) })
if ($missing.Count -gt 0) {
  throw "Missing required environment variables: $($missing -join ', ')"
}

if (-not $env:NODE_ENV -or [string]::IsNullOrWhiteSpace($env:NODE_ENV)) {
  $env:NODE_ENV = "production"
}
Write-Host "NODE_ENV=$($env:NODE_ENV)"

Write-Host "Running migrations..."
npm run migration:run
if ($LASTEXITCODE -ne 0) { throw "migration:run failed with exit code $LASTEXITCODE" }

Write-Host "Building application..."
npm run build
if ($LASTEXITCODE -ne 0) { throw "build failed with exit code $LASTEXITCODE" }

Write-Host "Starting backend (production)..."
node dist/main.js
