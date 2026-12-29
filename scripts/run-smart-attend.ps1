param(
  [string]$LocationName = "HQ Main Entrance",
  [int]$ExpiryMinutes = 15
)

$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $PSScriptRoot
$BackendDir = Join-Path $RootDir "backend"
$FrontendDir = Join-Path $RootDir "frontend"

Write-Host "=== SmartAttend Automation Script ===" -ForegroundColor Cyan

# 1. Ensure backend .env exists
$EnvPath = Join-Path $BackendDir ".env"
if (-not (Test-Path $EnvPath)) {
  Copy-Item (Join-Path $BackendDir ".env.example") $EnvPath
  Write-Host "Created backend/.env from .env.example (verify DB_PASSWORD!)" -ForegroundColor Yellow
}

# 2. Install backend dependencies if missing
if (-not (Test-Path (Join-Path $BackendDir "node_modules"))) {
  Write-Host "Installing backend dependencies..." -ForegroundColor Cyan
  Push-Location $BackendDir
  npm install
  Pop-Location
}

# 3. Run migrations & seed database
Push-Location $BackendDir
Write-Host "Running TypeORM migrations..." -ForegroundColor Cyan
npm run migration:run
Write-Host "Seeding database..." -ForegroundColor Cyan
npm run seed

# 4. Export signed QR token + PNG
Write-Host "Exporting signed QR code..." -ForegroundColor Cyan
node scripts/export-qr.js "$LocationName" $ExpiryMinutes
Pop-Location

# 5. Install frontend dependencies if missing
if (-not (Test-Path (Join-Path $FrontendDir "node_modules"))) {
  Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
  Push-Location $FrontendDir
  npm install
  Pop-Location
}

Write-Host ""
Write-Host "=== Done! Demo Credentials (password: Password@123) ===" -ForegroundColor Green
Write-Host "ADMIN    : ADM001  | admin@smartattend.com"
Write-Host "HR       : HR001   | hr@smartattend.com"
Write-Host "EMPLOYEE : EMP1001 | arjun@smartattend.com"
Write-Host "EMPLOYEE : EMP1002 | sneha@smartattend.com"
Write-Host ""
Write-Host "Exported QR files are in: $RootDir\exported-qr" -ForegroundColor Green
Write-Host "To start servers:"
Write-Host "  Backend : cd smart-attend/backend; npm run start:dev"
Write-Host "  Frontend: cd smart-attend/frontend; npm start"
