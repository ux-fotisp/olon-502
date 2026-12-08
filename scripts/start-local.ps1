<#
.SYNOPSIS
  1-Command Smart Local Launcher for Olon 502 (`wp-jamstack-cms-502`).

.DESCRIPTION
  1. Ensures `.env` and `wordpress/.env` exist (copies from `.env.example` if missing).
  2. Ensures `node_modules/` are installed.
  3. Checks if Docker Desktop is running (unless `-FrontendOnly` is passed):
     - If Docker is active: starts the Headless WordPress Writing Studio (`http://localhost:8080/wp-admin`)
       and waits for `/graphql` readiness.
     - If Docker is not running: informs you and boots Astro directly in Seed Studio fallback mode.
  4. Starts the Astro local dev server (`http://localhost:4321`).

.PARAMETER FrontendOnly
  Skip Docker checks and launch the Astro frontend immediately.
#>

param (
    [switch]$FrontendOnly
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

# 1. Provision local .env files if missing
$RootEnv    = Join-Path $RepoRoot ".env"
$RootEnvEx  = Join-Path $RepoRoot ".env.example"
$WpEnv      = Join-Path $RepoRoot "wordpress\.env"
$WpEnvEx    = Join-Path $RepoRoot "wordpress\.env.example"

if (-not (Test-Path $RootEnv) -and (Test-Path $RootEnvEx)) {
    Copy-Item $RootEnvEx $RootEnv
    Write-Host "==> Created local .env from .env.example" -ForegroundColor Green
}
if (-not (Test-Path $WpEnv) -and (Test-Path $WpEnvEx)) {
    Copy-Item $WpEnvEx $WpEnv
    Write-Host "==> Created local wordpress/.env from wordpress/.env.example" -ForegroundColor Green
}

# 2. Ensure npm packages are installed
if (-not (Test-Path (Join-Path $RepoRoot "node_modules"))) {
    Write-Host "==> Installing npm dependencies..." -ForegroundColor Cyan
    npm install
}

# 3. Optional Docker Headless WordPress boot
if (-not $FrontendOnly) {
    $DockerReady = $false
    if (Get-Command docker -ErrorAction SilentlyContinue) {
        docker info *> $null
        if ($LASTEXITCODE -eq 0) {
            $DockerReady = $true
        }
    }

    if ($DockerReady) {
        Write-Host "==> Docker Desktop detected — starting Headless WordPress Studio..." -ForegroundColor Cyan
        $ComposeFile = Join-Path $RepoRoot "wordpress\docker-compose.yml"
        docker compose -f $ComposeFile up -d

        Write-Host "==> Waiting for WPGraphQL at http://localhost:8080/graphql..." -ForegroundColor Cyan
        $MaxAttempts = 25
        for ($i = 1; $i -le $MaxAttempts; $i++) {
            try {
                $Probe = Invoke-RestMethod -Uri "http://localhost:8080/graphql" -Method Post -ContentType "application/json" -Body '{"query":"{ __typename }"}' -TimeoutSec 2
                if ($Probe.data.__typename) {
                    Write-Host "  [READY] WordPress Studio: http://localhost:8080/wp-admin" -ForegroundColor Green
                    Write-Host "  [READY] WPGraphQL API:    http://localhost:8080/graphql" -ForegroundColor Green
                    break
                }
            } catch {
                Start-Sleep -Seconds 2
            }
        }
    } else {
        Write-Host "==> Docker Desktop is not running — starting Astro in offline Seed Studio mode." -ForegroundColor Yellow
        Write-Host "    (Start Docker Desktop anytime to edit live content in WordPress at http://localhost:8080/wp-admin)" -ForegroundColor DarkGray
    }
}

# 4. Launch Astro Dev Server
Write-Host "`n==> Starting Olon 502 Jamstack Dev Server at http://localhost:4321..." -ForegroundColor Cyan
npm run dev
