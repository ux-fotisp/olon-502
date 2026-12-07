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

$ErrorActionPreference = "Stop"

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

$ContainerId = (docker compose -f $ComposeFile ps -q wordpress).Trim()
if ([string]::IsNullOrWhiteSpace($ContainerId)) {
    throw "The 'wordpress' Docker container is not running. Run 'docker compose up -d' first."
}

docker cp $SqlPath "${ContainerId}:/tmp/cms502-restore.sql"
docker compose -f $ComposeFile run --rm --no-deps --entrypoint "" wp-setup wp db import /tmp/cms502-restore.sql --path=/var/www/html
docker compose -f $ComposeFile exec -T wordpress rm -f /tmp/cms502-restore.sql

if (-not [string]::IsNullOrWhiteSpace($NewSiteUrl)) {
    $OldUrl = (docker compose -f $ComposeFile run --rm --no-deps --entrypoint "" wp-setup wp option get siteurl --path=/var/www/html).Trim()
    if ($OldUrl -and ($OldUrl -ne $NewSiteUrl)) {
        Write-Host "==> [502 Restore] Updating site URL ($OldUrl -> $NewSiteUrl)..." -ForegroundColor Cyan
        docker compose -f $ComposeFile run --rm --no-deps --entrypoint "" wp-setup wp search-replace $OldUrl $NewSiteUrl --all-tables --path=/var/www/html
    }
}

if (Test-Path $UploadsArchive) {
    Write-Host "==> [502 Restore] Extracting media uploads..." -ForegroundColor Cyan
    docker cp $UploadsArchive "${ContainerId}:/tmp/cms502-uploads.tar.gz"
    docker compose -f $ComposeFile exec -T wordpress sh -c "tar -xzf /tmp/cms502-uploads.tar.gz -C /var/www/html/wp-content && chown -R www-data:www-data /var/www/html/wp-content/uploads && rm -f /tmp/cms502-uploads.tar.gz"
}

docker compose -f $ComposeFile run --rm --no-deps --entrypoint "" wp-setup wp rewrite flush --hard --path=/var/www/html

Write-Host "`nRestore complete!" -ForegroundColor Green
