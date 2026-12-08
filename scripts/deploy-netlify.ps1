<#
.SYNOPSIS
  Guided Netlify Transfer & Deployment Helper for Olon 502 (`wp-jamstack-cms-502`).

.DESCRIPTION
  Runs the local build + pre-flight audit (`npm run verify`) and guides you through
  linking or deploying straight to your Netlify account via `npx netlify-cli`.

.PARAMETER Production
  Deploy directly to production (`--prod`) instead of creating a draft preview URL.
#>

param (
    [switch]$Production
)

$ErrorActionPreference = "Continue"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

Write-Host "==> [1/3] Running Build, Netlify Pre-Flight & Local HTTP Smoke Tests..." -ForegroundColor Cyan
npm run verify
if ($LASTEXITCODE -ne 0) {
    throw "Pre-flight verification failed. Resolve errors above before deploying."
}

Write-Host "`n==> [2/3] Checking Netlify CLI Authentication & Site Link..." -ForegroundColor Cyan
$StateFile = Join-Path $RepoRoot ".netlify\state.json"
if (-not (Test-Path $StateFile)) {
    Write-Host "No .netlify/state.json site link found yet." -ForegroundColor Yellow
    Write-Host "Running 'npx netlify-cli init' to connect this repo to your Netlify account..." -ForegroundColor Cyan
    npx --yes netlify-cli init
    if ($LASTEXITCODE -ne 0) {
        throw "Netlify CLI init failed with exit code $LASTEXITCODE."
    }
}

Write-Host "`n==> [3/3] Deploying to Netlify..." -ForegroundColor Cyan
if ($Production) {
    npx --yes netlify-cli deploy --build --prod
} else {
    npx --yes netlify-cli deploy --build
    Write-Host "`nTip: Pass -Production (or push to GitHub main once linked) to publish to your primary domain." -ForegroundColor DarkGray
}
if ($LASTEXITCODE -ne 0) {
    throw "Netlify deploy failed with exit code $LASTEXITCODE."
}
