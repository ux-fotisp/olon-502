<#
.SYNOPSIS
  Restores a `wp-jamstack-cms-502` backup (`database.sql` + `uploads.tar.gz`) into the running Docker stack.

.PARAMETER BackupFolder
  Optional path to a specific `backup-YYYYMMDD-HHmmss` folder. Defaults to the latest backup in `wordpress/backups/`.

.PARAMETER NewSiteUrl
  Optional new site URL if migrating domains (runs safe serialized `wp search-replace`).
#>

param (
    [string]$BackupFolder = "",
    [string]$NewSiteUrl   = ""
)

$ErrorActionPreference = "Continue"

$WordPressDir = Split-Path -Parent $PSScriptRoot
$ComposeFile  = Join-Path $WordPressDir "docker-compose.yml"
$BackupsRoot  = Join-Path $WordPressDir "backups"

if ([string]::IsNullOrWhiteSpace($BackupFolder)) {
    if (-not (Test-Path $BackupsRoot)) {
        throw "No backups directory found at $BackupsRoot."
    }
    $Latest = Get-ChildItem -Path $BackupsRoot -Directory | Sort-Object Name -Descending | Select-Object -First 1
    if (-not $Latest) {
        throw "No backup snapshots found inside $BackupsRoot."
    }
    $BackupFolder = $Latest.FullName
}

$SqlPath        = Join-Path $BackupFolder "database.sql"
$UploadsArchive = Join-Path $BackupFolder "uploads.tar.gz"

if (-not (Test-Path $SqlPath)) {
    throw "Missing database.sql in $BackupFolder"
}

Write-Host "==> [502 Restore] Restoring from $BackupFolder..." -ForegroundColor Cyan

$ContainerId = (docker compose -f $ComposeFile ps -q wordpress 2>$null | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($ContainerId)) {
    throw "The 'wordpress' Docker container is not running. Run 'docker compose up -d' first."
}

cmd /c "type ""$SqlPath"" | docker compose -f ""$ComposeFile"" run -T --rm --no-deps --entrypoint=wp wp-setup db import - --path=/var/www/html"
if ($LASTEXITCODE -ne 0) {
    throw "Database import failed from $SqlPath."
}

if (-not [string]::IsNullOrWhiteSpace($NewSiteUrl)) {
    $OldUrl = (docker compose -f $ComposeFile run --rm --no-deps --entrypoint=wp wp-setup option get siteurl --path=/var/www/html | Out-String).Trim()
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to read current siteurl option from WordPress."
    }
    if ($OldUrl -and ($OldUrl -ne $NewSiteUrl)) {
        Write-Host "==> [502 Restore] Updating site URL ($OldUrl -> $NewSiteUrl)..." -ForegroundColor Cyan
        docker compose -f $ComposeFile run --rm --no-deps --entrypoint=wp wp-setup search-replace $OldUrl $NewSiteUrl --all-tables --path=/var/www/html
        if ($LASTEXITCODE -ne 0) {
            throw "wp search-replace failed."
        }
    }
}

if (Test-Path $UploadsArchive) {
    Write-Host "==> [502 Restore] Extracting media uploads..." -ForegroundColor Cyan
    docker cp $UploadsArchive "${ContainerId}:/tmp/cms502-uploads.tar.gz"
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to copy uploads archive into wordpress container."
    }
    docker compose -f $ComposeFile exec -T wordpress sh -c "tar -xzf /tmp/cms502-uploads.tar.gz -C /var/www/html/wp-content && chown -R www-data:www-data /var/www/html/wp-content/uploads && rm -f /tmp/cms502-uploads.tar.gz"
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to extract uploads archive inside wordpress container."
    }
}

docker compose -f $ComposeFile run --rm --no-deps --entrypoint=wp wp-setup rewrite flush --hard --path=/var/www/html
if ($LASTEXITCODE -ne 0) {
    throw "Failed to flush rewrite rules."
}

Write-Host "`nRestore complete!" -ForegroundColor Green
