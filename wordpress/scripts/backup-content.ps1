<#
.SYNOPSIS
  1-Command Content & Media Backup for `wp-jamstack-cms-502` (Docker WordPress).

.DESCRIPTION
  Creates a timestamped snapshot under `wordpress/backups/backup-YYYYMMDD-HHmmss/` containing:
    1. `database.sql`    — Complete MariaDB dump (for 1-command Docker or VPS restore).
    2. `content.wxr.xml` — Standard WordPress XML export (for 2-click UI import on LocalWP or ~$2 shared hosts via Tools -> Import).
    3. `uploads.tar.gz`  — All uploaded images and Poem audio files from `wp-content/uploads`.
#>

$ErrorActionPreference = "Stop"

$WordPressDir = Split-Path -Parent $PSScriptRoot
$ComposeFile  = Join-Path $WordPressDir "docker-compose.yml"
$BackupsRoot  = Join-Path $WordPressDir "backups"
$Timestamp    = Get-Date -Format "yyyyMMdd-HHmmss"
$TargetDir    = Join-Path $BackupsRoot "backup-$Timestamp"

New-Item -ItemType Directory -Path $TargetDir -Force | Out-Null

Write-Host "==> [502 Backup] Exporting database.sql..." -ForegroundColor Cyan
$SqlPath = Join-Path $TargetDir "database.sql"
docker compose -f $ComposeFile run --rm --no-deps --entrypoint "" wp-setup wp db export - --path=/var/www/html > $SqlPath
if ($LASTEXITCODE -ne 0) {
    throw "Database export failed. Ensure the Docker 'db' container is running (docker compose up -d)."
}

Write-Host "==> [502 Backup] Exporting portable WordPress XML (content.wxr.xml)..." -ForegroundColor Cyan
$WxrPath = Join-Path $TargetDir "content.wxr.xml"
docker compose -f $ComposeFile run --rm --no-deps --entrypoint "" wp-setup wp export --stdout --path=/var/www/html > $WxrPath
if ($LASTEXITCODE -ne 0) {
    throw "WXR XML export failed."
}

Write-Host "==> [502 Backup] Archiving wp-content/uploads (images & poem audio)..." -ForegroundColor Cyan
docker compose -f $ComposeFile exec -T wordpress sh -c "mkdir -p /var/www/html/wp-content/uploads && tar -czf /tmp/cms502-uploads.tar.gz -C /var/www/html/wp-content uploads"
$UploadsArchive = Join-Path $TargetDir "uploads.tar.gz"
$ContainerId = (docker compose -f $ComposeFile ps -q wordpress).Trim()
docker cp "${ContainerId}:/tmp/cms502-uploads.tar.gz" $UploadsArchive
docker compose -f $ComposeFile exec -T wordpress rm -f /tmp/cms502-uploads.tar.gz

Write-Host "`nBackup complete!" -ForegroundColor Green
Write-Host "  Folder:  $TargetDir"
Write-Host "  SQL:     $SqlPath"
Write-Host "  WXR XML: $WxrPath (Importable via WP Admin -> Tools -> Import on any host)"
Write-Host "  Media:   $UploadsArchive"
