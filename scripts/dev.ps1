param(
  [switch]$Setup,
  [switch]$NoStudio,
  [switch]$IncludeMobile
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $RepoRoot

Write-Host ""
Write-Host "=== SIMEX AI Local Launcher ===" -ForegroundColor Cyan

# 1. Start Docker infrastructure (fast no-op if already running)
docker info *> $null
if ($LASTEXITCODE -ne 0) {
  Write-Host "Docker Desktop chalu nahi hai. Pehle Docker Desktop open karein, phir dobara run karein." -ForegroundColor Red
  exit 1
}

Write-Host "[1/3] Starting Docker services (PostgreSQL 5433, Redis 6379, RustFS S3 9000/9001)..." -ForegroundColor Yellow
docker compose -f infrastructure/docker-compose.yml up -d
if ($LASTEXITCODE -ne 0) {
  Write-Host "Docker compose up fail hua." -ForegroundColor Red
  exit $LASTEXITCODE
}

# 2. Optional DB setup (only needed after schema/seed updates)
if ($Setup) {
  Write-Host "[2/3] Running Prisma generate, migrate deploy & seed..." -ForegroundColor Yellow
  pnpm --filter @simex/api exec prisma generate
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  pnpm --filter @simex/api exec prisma migrate deploy
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  pnpm --filter @simex/api run db:seed
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
  Write-Host "[2/3] Skipping DB migrate/seed (already done). Schema change par 'pnpm run dev:setup' use karein." -ForegroundColor DarkGray
}

# 3. Launch each dev server in its own titled PowerShell window so logs stay clean
function Start-SimexWindow {
  param(
    [string]$Title,
    [string]$Command
  )
  $psCommand = "`$Host.UI.RawUI.WindowTitle = '$Title'; Set-Location '$RepoRoot'; $Command"
  Start-Process powershell -ArgumentList "-NoExit", "-Command", $psCommand | Out-Null
}

Write-Host "[3/3] Opening dev server windows..." -ForegroundColor Yellow
Start-SimexWindow -Title "SIMEX AI - API (4000)" -Command "pnpm --filter @simex/api run dev"
Start-SimexWindow -Title "SIMEX AI - Web (3000)" -Command "pnpm --filter @simex/web run dev"

if (-not $NoStudio) {
  Start-SimexWindow -Title "SIMEX AI - Studio (3001)" -Command "pnpm --filter @simex/studio run dev"
}

if ($IncludeMobile) {
  Start-SimexWindow -Title "SIMEX AI - Mobile (Expo)" -Command "pnpm --filter @simex/mobile run dev"
}

Write-Host ""
Write-Host "Sab start ho raha hai! Active URLs:" -ForegroundColor Green
Write-Host "  Web App (Figma UI + 3D): http://localhost:3000"
Write-Host "  API Health:              http://localhost:4000/v1/health"
Write-Host "  Swagger Docs:            http://localhost:4000/v1/docs"
if (-not $NoStudio) {
  Write-Host "  Studio CMS:              http://localhost:3001"
}
Write-Host "  RustFS S3 Console:       http://localhost:9001"
Write-Host ""
