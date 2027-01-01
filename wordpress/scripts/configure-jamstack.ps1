<#
.SYNOPSIS
  Milestone M3 (BE-03) CLI Configurator for WordPress "Settings -> Jamstack 502" (`cms_502_settings`).

.DESCRIPTION
  Programmatically sets the Jamstack Frontend URL, GitHub Dispatch URL, and Draft Preview Secret Token,
  Auto-Deploy toggle, Cooldown Guard seconds, and Headless Public Redirect inside the running
  WordPress container via WP-CLI, using the exact `CMS_502_Jamstack_Sync::sanitize_settings()` contract.
#>

param (
    [string]$FrontendUrl            = "",
    [string]$DispatchUrl            = "",
    [string]$PreviewSecret          = "",
    [int]$AutoDeploy                = -1,
    [int]$DebounceSeconds           = -1,
    [int]$RedirectPublicFrontend    = -1,
    [string]$EnvFilePath            = "",
    [switch]$FromEnv,
    [switch]$ClearDispatchUrl
)

$ErrorActionPreference = "Continue"

$WordPressDir = Split-Path -Parent $PSScriptRoot
$ComposeFile  = Join-Path $WordPressDir "docker-compose.yml"
if ([string]::IsNullOrWhiteSpace($EnvFilePath)) {
    $EnvFilePath = Join-Path $WordPressDir ".env"
}

function Read-EnvMap {
    param([string]$Path)
    $map = @{}
    if (-not (Test-Path $Path)) { return $map }
    foreach ($line in Get-Content $Path) {
        if ($line -match '^\s*#') { continue }
        if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$') {
            $map[$Matches[1]] = $Matches[2].Trim('"', "'")
        }
    }
    return $map
}

function New-RandomSecret {
    $chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789".ToCharArray()
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $sb = New-Object System.Text.StringBuilder
    foreach ($b in $bytes) {
        [void]$sb.Append($chars[$b % $chars.Length])
    }
    return $sb.ToString()
}

$envMap = Read-EnvMap -Path $EnvFilePath

$containerId = (docker compose -f $ComposeFile ps -q wordpress 2>$null | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($containerId)) {
    throw "The 'wordpress' Docker container is not running. Start it via 'docker compose up -d' first."
}

$currentRaw = (docker compose -f $ComposeFile run --rm --no-deps --entrypoint=wp wp-setup option get cms_502_settings --format=json --path=/var/www/html 2>$null | Out-String)
$currentJson = (($currentRaw -split "`r?`n") | Where-Object { $_ -match '^\{.*\}$' } | Select-Object -Last 1)
$current = @{}
if ($LASTEXITCODE -eq 0 -and -not [string]::IsNullOrWhiteSpace($currentJson) -and $currentJson -ne "false") {
    $parsed = $currentJson | ConvertFrom-Json
    foreach ($prop in $parsed.PSObject.Properties) {
        $current[$prop.Name] = $prop.Value
    }
}

$envFrontend = if ($envMap.ContainsKey("JAMSTACK_FRONTEND_URL")) { [string]$envMap["JAMSTACK_FRONTEND_URL"] } else { "" }
$envDispatchUrl = if ($envMap.ContainsKey("GITHUB_DISPATCH_URL")) { [string]$envMap["GITHUB_DISPATCH_URL"] } else { "" }
$envSecret   = if ($envMap.ContainsKey("CMS_502_PREVIEW_SECRET")) { [string]$envMap["CMS_502_PREVIEW_SECRET"] } else { "" }

$resolvedFrontend = if (-not [string]::IsNullOrWhiteSpace($FrontendUrl)) { $FrontendUrl } elseif ($FromEnv -and $envFrontend) { $envFrontend } elseif ($current["frontend_url"]) { [string]$current["frontend_url"] } elseif ($envFrontend) { $envFrontend } else { "http://localhost:4321" }
$resolvedDispatchUrl = if ($ClearDispatchUrl) { "" } elseif (-not [string]::IsNullOrWhiteSpace($DispatchUrl)) { $DispatchUrl } elseif ($FromEnv -and $envDispatchUrl) { $envDispatchUrl } elseif ($current["github_dispatch_url"]) { [string]$current["github_dispatch_url"] } elseif ($envDispatchUrl) { $envDispatchUrl } else { "" }
$resolvedSecret   = if (-not [string]::IsNullOrWhiteSpace($PreviewSecret)) { $PreviewSecret } elseif ($FromEnv -and $envSecret) { $envSecret } elseif ($current["preview_secret"]) { [string]$current["preview_secret"] } elseif ($envSecret) { $envSecret } else { New-RandomSecret }
$resolvedAuto     = if ($AutoDeploy -ge 0) { if ($AutoDeploy -gt 0) { 1 } else { 0 } } elseif ($null -ne $current["auto_deploy_on_publish"]) { [int]$current["auto_deploy_on_publish"] } else { 1 }
$resolvedDebounce = if ($DebounceSeconds -ge 0) { [Math]::Min(600, [Math]::Max(0, $DebounceSeconds)) } elseif ($null -ne $current["deploy_debounce_seconds"]) { [int]$current["deploy_debounce_seconds"] } else { 15 }
$resolvedRedirect = if ($RedirectPublicFrontend -ge 0) { if ($RedirectPublicFrontend -gt 0) { 1 } else { 0 } } elseif ($null -ne $current["redirect_public_frontend"]) { [int]$current["redirect_public_frontend"] } else { 0 }

$payloadObj = @{
    frontend_url             = $resolvedFrontend
    github_dispatch_url      = $resolvedDispatchUrl
    preview_secret           = $resolvedSecret
    auto_deploy_on_publish   = $resolvedAuto
    deploy_debounce_seconds  = $resolvedDebounce
    redirect_public_frontend = $resolvedRedirect
}

$payloadJson = $payloadObj | ConvertTo-Json -Compress
$payloadB64  = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($payloadJson))

$phpCmd = @"
`$raw = json_decode(base64_decode('$payloadB64'), true);
`$sanitized = class_exists('CMS_502_Jamstack_Sync') ? CMS_502_Jamstack_Sync::sanitize_settings(`$raw) : `$raw;
update_option('cms_502_settings', `$sanitized);
echo wp_json_encode(`$sanitized);
"@

$resultOut = (docker compose -f $ComposeFile run --rm --no-deps --entrypoint=wp wp-setup eval $phpCmd --path=/var/www/html 2>&1 | Out-String).Trim()
if ($LASTEXITCODE -ne 0) {
    throw "Failed to update cms_502_settings in WordPress: $resultOut"
}

$savedLine = ($resultOut -split "`r?`n" | Where-Object { $_ -match '^\{.*\}$' } | Select-Object -Last 1)
$saved = $savedLine | ConvertFrom-Json

$maskedDispatchUrl = if ([string]::IsNullOrWhiteSpace($saved.github_dispatch_url)) { "<not configured>" } else { $saved.github_dispatch_url.Substring(0, [Math]::Min(36, $saved.github_dispatch_url.Length)) + "..." }
$secLen     = if ($saved.preview_secret) { $saved.preview_secret.Length } else { 0 }
$maskedSec  = if ($secLen -ge 8) { "$($saved.preview_secret.Substring(0,4))***$($saved.preview_secret.Substring($secLen - 4)) ($secLen chars)" } else { "<$secLen chars>" }

Write-Host "==> [BE-03] Updated Settings -> Jamstack 502 (cms_502_settings):" -ForegroundColor Green
Write-Host "  frontend_url             : $($saved.frontend_url)"
Write-Host "  github_dispatch_url      : $maskedDispatchUrl"
Write-Host "  preview_secret           : $maskedSec"
Write-Host "  auto_deploy_on_publish   : $($saved.auto_deploy_on_publish)"
Write-Host "  deploy_debounce_seconds  : $($saved.deploy_debounce_seconds)"
Write-Host "  redirect_public_frontend : $($saved.redirect_public_frontend)"
