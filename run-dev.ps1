$ErrorActionPreference = 'Stop'
Set-Location -Path 'C:\Users\jose\Downloads\prestamistas'
$env:JWT_ACCESS_SECRET='dev_access_secret'
$env:JWT_ACCESS_EXPIRES_IN='15m'
$env:JWT_REFRESH_SECRET='dev_refresh_secret'
$env:REFRESH_TOKEN_DAYS='14'
Write-Host "Starting backend with envs..."
npm run start:dev
