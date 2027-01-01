<#
.SYNOPSIS
  End-to-End QA Verification Suite for Milestone M2 (Mode B Docker VPS + Caddy) & Milestone M3 (BE-03).

.DESCRIPTION
  Verifies:
    1. Mode B Docker Compose overlay + Caddyfile validation (`caddy validate`).
    2. Reverse-proxy HTTPS header & `/xmlrpc.php` edge hardening.
    3. `configure-jamstack.ps1` persistence (`cms_502_settings`).
    4. Live WordPress PHP `shutdown` dispatch URL JSON POST, 15s cooldown guard, & manual HTTP 200 trigger.
    5. Live Astro SSR `/preview` draft rendering + `Cache-Control: no-store` + `X-Robots-Tag: noindex` + `403` bad-token rejection.
    6. Live `Headless Public Redirect` (`302`) keeping `/graphql` and `/wp-admin/` accessible.
#>

param (
    [string]$Endpoint = "http://localhost:8080"
)

$ErrorActionPreference = "Continue"

$WordPressDir = Split-Path -Parent $PSScriptRoot
$RepoRoot     = Split-Path -Parent $WordPressDir
$ComposeBase  = Join-Path $WordPressDir "docker-compose.yml"
$ComposeProd  = Join-Path $WordPressDir "docker-compose.prod.yml"
$Caddyfile    = Join-Path $WordPressDir "Caddyfile"
$EnvFile      = Join-Path $WordPressDir ".env"
$ConfigurePs1 = Join-Path $PSScriptRoot "configure-jamstack.ps1"

function Assert-True {
    param([bool]$Condition, [string]$Message)
    if (-not $Condition) {
        throw "ASSERTION FAILED: $Message"
    }
    Write-Host "  [PASS] $Message" -ForegroundColor Green
}

function Get-RawHttpStatus {
    param(
        [string]$Url,
        [string]$Method = "GET",
        [hashtable]$Headers = @{},
        [string]$Body = $null,
        [string]$ContentType = $null
    )
    $req = [System.Net.HttpWebRequest]::Create($Url)
    $req.Method = $Method
    $req.AllowAutoRedirect = $false
    $req.Timeout = 10000
    foreach ($k in $Headers.Keys) {
        $req.Headers.Add($k, $Headers[$k])
    }
    if ($Method -ne "GET" -and -not [string]::IsNullOrEmpty($Body)) {
        if ($ContentType) { $req.ContentType = $ContentType }
        $bytes = [System.Text.Encoding]::UTF8.GetBytes($Body)
        $req.ContentLength = $bytes.Length
        $stream = $req.GetRequestStream()
        $stream.Write($bytes, 0, $bytes.Length)
        $stream.Close()
    }
    try {
        $resp = [System.Net.HttpWebResponse]$req.GetResponse()
        $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
        $content = $reader.ReadToEnd()
        $reader.Close()
        $out = @{
            StatusCode = [int]$resp.StatusCode
            Location   = $resp.Headers["Location"]
            CacheCtrl  = $resp.Headers["Cache-Control"]
            Robots     = $resp.Headers["X-Robots-Tag"]
            Body       = $content
        }
        $resp.Close()
        return $out
    } catch [System.Net.WebException] {
        $resp = [System.Net.HttpWebResponse]$_.Exception.Response
        if (-not $resp) { throw }
        $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
        $content = $reader.ReadToEnd()
        $reader.Close()
        $out = @{
            StatusCode = [int]$resp.StatusCode
            Location   = $resp.Headers["Location"]
            CacheCtrl  = $resp.Headers["Cache-Control"]
            Robots     = $resp.Headers["X-Robots-Tag"]
            Body       = $content
        }
        $resp.Close()
        return $out
    }
}

# Read preview secret from wordpress/.env
$PreviewSecret = "local-dev-preview-secret-502"
if (Test-Path $EnvFile) {
    foreach ($line in Get-Content $EnvFile) {
        if ($line -match '^\s*CMS_502_PREVIEW_SECRET\s*=\s*(.+?)\s*$') {
            $PreviewSecret = $Matches[1].Trim('"', "'")
            break
        }
    }
}

Write-Host "`n==> [1/6] Validating Mode B Production Compose Overlay & Caddyfile..." -ForegroundColor Cyan
docker compose -f $ComposeBase -f $ComposeProd config --quiet 2>&1
Assert-True ($LASTEXITCODE -eq 0) "docker-compose.yml + docker-compose.prod.yml config validates cleanly"

$caddyOut = docker run --rm -e CMS_DOMAIN=cms.example.com -v "${Caddyfile}:/etc/caddy/Caddyfile:ro" caddy:2-alpine caddy validate --config /etc/caddy/Caddyfile 2>&1
Assert-True ($LASTEXITCODE -eq 0) "caddy validate accepts wordpress/Caddyfile ($($caddyOut | Select-Object -Last 1))"

Write-Host "`n==> [2/6] Checking Running WordPress & Proxy Headers ($Endpoint)..." -ForegroundColor Cyan
$containerId = (docker compose -f $ComposeBase ps -q wordpress 2>$null | Out-String).Trim()
Assert-True (-not [string]::IsNullOrWhiteSpace($containerId)) "WordPress container is running"

$rootCard = Get-RawHttpStatus -Url "$Endpoint/"
Assert-True ($rootCard.StatusCode -eq 200) "Headless root status card responds HTTP 200 when redirect is off"

$gqlFwd = Get-RawHttpStatus -Url "$Endpoint/graphql" -Method "POST" -Headers @{ "X-Forwarded-Proto" = "https" } -Body '{"query":"{ generalSettings { title } }"}' -ContentType "application/json"
Assert-True ($gqlFwd.StatusCode -eq 200 -and $gqlFwd.Body -match "generalSettings") "GraphQL endpoint accepts X-Forwarded-Proto: https cleanly"

$xmlrpc = Get-RawHttpStatus -Url "$Endpoint/xmlrpc.php" -Method "POST" -Body '<?xml version="1.0"?><methodCall><methodName>system.listMethods</methodName></methodCall>' -ContentType "text/xml"
Assert-True ($xmlrpc.StatusCode -eq 403) "xmlrpc.php enforces HTTP 403 at application layer"

# Snapshot original settings & state for clean restoration
$origRaw = docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup option get cms_502_settings --format=json --path=/var/www/html 2>$null
$origSettingsJson = (($origRaw -split "`r?`n") | Where-Object { $_ -match '^\{.*\}$' } | Select-Object -Last 1)
$tempPostIds = @()
$hookProc = $null
$astroProc = $null
$hookLogFile = Join-Path ([System.IO.Path]::GetTempPath()) "cms502-be03-hooks-$([guid]::NewGuid().ToString('N')).log"
$hookJsFile  = Join-Path ([System.IO.Path]::GetTempPath()) "cms502-be03-listener-$([guid]::NewGuid().ToString('N')).cjs"
$astroOutLog = Join-Path ([System.IO.Path]::GetTempPath()) "cms502-be03-astro-$([guid]::NewGuid().ToString('N')).log"
$astroErrLog = Join-Path ([System.IO.Path]::GetTempPath()) "cms502-be03-astro-err-$([guid]::NewGuid().ToString('N')).log"
$scriptFailed = $false

try {
    # Pick two free TCP ports
    $hookPort = 19502
    $astroPort = 14321
    $listenerScript = @"
const http = require('http');
const fs = require('fs');
const logFile = $($hookLogFile | ConvertTo-Json);
const readyFile = $($("$hookLogFile.ready") | ConvertTo-Json);
const srv = http.createServer((req, res) => {
  let body = '';
  req.on('data', c => body += c);
  req.on('end', () => {
    fs.appendFileSync(logFile, JSON.stringify({ method: req.method, url: req.url, body }) + '\n');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end('{"ok":true}');
  });
});
srv.listen($hookPort, '0.0.0.0', () => fs.writeFileSync(readyFile, 'ready'));
"@
    Set-Content -Path $hookJsFile -Value $listenerScript -Encoding UTF8
    $hookProc = Start-Process -FilePath "node" -ArgumentList @($hookJsFile) -PassThru -WindowStyle Hidden
    for ($i = 0; $i -lt 30; $i++) {
        if (Test-Path "$hookLogFile.ready") { break }
        Start-Sleep -Milliseconds 200
    }
    Assert-True (Test-Path "$hookLogFile.ready") "Ephemeral Jamstack dispatch URL HTTP receiver started on port $hookPort"

    Write-Host "`n==> [3/6] Running BE-03 configure-jamstack.ps1 & Verifying Persistence..." -ForegroundColor Cyan
    $hookUrl = "http://host.docker.internal:$hookPort/build_hooks/502-be03-test"
    $frontendTestUrl = "http://127.0.0.1:$astroPort"
    powershell -NoProfile -ExecutionPolicy Bypass -File $ConfigurePs1 -FrontendUrl $frontendTestUrl -DispatchUrl $hookUrl -PreviewSecret $PreviewSecret -AutoDeploy 1 -DebounceSeconds 15 -RedirectPublicFrontend 0 | Out-Host
    Assert-True ($LASTEXITCODE -eq 0) "configure-jamstack.ps1 executed cleanly"

    $savedRaw = docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup option get cms_502_settings --format=json --path=/var/www/html 2>$null
    $savedJsonLine = (($savedRaw -split "`r?`n") | Where-Object { $_ -match '^\{.*\}$' } | Select-Object -Last 1)
    $savedJson = $savedJsonLine | ConvertFrom-Json -ErrorAction Stop
    Assert-True ($savedJson.frontend_url -eq $frontendTestUrl) "cms_502_settings.frontend_url persisted ($($savedJson.frontend_url))"
    Assert-True ($savedJson.github_dispatch_url -eq $hookUrl) "cms_502_settings.github_dispatch_url persisted"
    Assert-True ($savedJson.preview_secret -eq $PreviewSecret) "cms_502_settings.preview_secret matches .env secret"
    Assert-True ([int]$savedJson.deploy_debounce_seconds -eq 15) "cms_502_settings.deploy_debounce_seconds set to 15s"

    Write-Host "`n==> [4/6] Verifying Live PHP shutdown Webhook, 15s Cooldown Guard & Manual HTTP 200..." -ForegroundColor Cyan
    docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup transient delete cms_502_deploy_cooldown_lock --path=/var/www/html 2>&1 | Out-Null
    docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup transient delete cms_502_deploy_pending_after_cooldown --path=/var/www/html 2>&1 | Out-Null

    $pubOut1 = docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup post create --post_type=post --post_status=publish --post_title="BE03 Hook Probe 1" --post_name="be03-hook-probe-1" --post_content="<p>Testing shutdown webhook</p>" --porcelain --path=/var/www/html 2>$null
    $pubId1 = (($pubOut1 -split "`r?`n") | Where-Object { $_ -match '^\d+$' } | Select-Object -Last 1)
    $tempPostIds += $pubId1
    Start-Sleep -Seconds 2

    $hookLines = @(if (Test-Path $hookLogFile) { Get-Content -Path $hookLogFile -Encoding UTF8 })
    Assert-True ($hookLines.Count -eq 1) "PHP shutdown hook fired 1st real dispatch URL POST on publish (count=$($hookLines.Count))"
    $firstHook = $hookLines[0] | ConvertFrom-Json -ErrorAction Stop
    Assert-True ($firstHook.body -match "CMS 502 WordPress Publish") "Webhook payload identifies CMS 502 WordPress Publish trigger"

    # Immediate 2nd publish within 15s cooldown -> must be suppressed + set pending flag
    $pubOut2 = docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup post create --post_type=post --post_status=publish --post_title="BE03 Hook Probe 2" --post_name="be03-hook-probe-2" --post_content="<p>Testing cooldown suppression</p>" --porcelain --path=/var/www/html 2>$null
    $pubId2 = (($pubOut2 -split "`r?`n") | Where-Object { $_ -match '^\d+$' } | Select-Object -Last 1)
    $tempPostIds += $pubId2
    Start-Sleep -Seconds 1

    $hookLinesAfter = @(Get-Content -Path $hookLogFile -Encoding UTF8)
    $pendingRaw = docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup transient get cms_502_deploy_pending_after_cooldown --path=/var/www/html 2>$null
    $pendingFlag = (($pendingRaw -split "`r?`n") | Where-Object { $_ -match '^\d+$' } | Select-Object -Last 1)
    Assert-True ($hookLinesAfter.Count -eq 1) "15s cooldown guard suppressed duplicate dispatch URL POST (count still 1)"
    Assert-True ($pendingFlag -eq "1") "Pending deploy transient recorded during cooldown"

    # Blocking manual trigger -> records HTTP 200 and sends 2nd request
    $manualOk = (docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup eval "echo CMS_502_Jamstack_Sync::fire_github_dispatch(true) ? 'OK' : 'FAIL';" --path=/var/www/html 2>$null | Out-String).Trim()
    $statusRaw = docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup option get cms_502_last_deploy_status --format=json --path=/var/www/html 2>$null
    $statusJsonLine = (($statusRaw -split "`r?`n") | Where-Object { $_ -match '^\{.*\}$' } | Select-Object -Last 1)
    $lastStatus = $statusJsonLine | ConvertFrom-Json -ErrorAction Stop
    $hookLinesManual = @(Get-Content -Path $hookLogFile -Encoding UTF8)
    Assert-True ($manualOk -match "OK" -and $lastStatus.result -eq "HTTP 200" -and $hookLinesManual.Count -eq 2) "Manual blocking build trigger returned HTTP 200 and updated cms_502_last_deploy_status"

    Write-Host "`n==> [5/6] Verifying Live Astro SSR /preview + CMS_502_PREVIEW_SECRET..." -ForegroundColor Cyan
    $draftOut = docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup post create --post_type=poem --post_status=draft --post_title="BE03 Draft Preview Verse" --post_name="be03-draft-preview-verse" --post_content="<pre class='wp-block-verse'>Unpublished stanza line one\nUnpublished stanza line two</pre>" --porcelain --path=/var/www/html 2>$null
    $draftId = (($draftOut -split "`r?`n") | Where-Object { $_ -match '^\d+$' } | Select-Object -Last 1)
    $tempPostIds += $draftId

    $previewRaw = docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup eval "echo get_preview_post_link((int)$draftId);" --path=/var/www/html 2>$null
    $previewUrlPhp = (($previewRaw -split "`r?`n") | Where-Object { $_ -match '^https?://' } | Select-Object -Last 1)
    Assert-True ($null -ne $previewUrlPhp -and $previewUrlPhp.StartsWith("$frontendTestUrl/preview?")) "WordPress rewrite_preview_link() routes draft preview to $frontendTestUrl/preview (got: $previewUrlPhp)"

    # Start Astro dev server directly via node.exe (avoids npx.cmd child process or pipe deadlock)
    $astroBin = Join-Path $RepoRoot "node_modules\astro\astro.js"
    $prevGql  = $env:WP_GRAPHQL_URL
    $prevSec  = $env:CMS_502_PREVIEW_SECRET
    $prevSeed = $env:WP_FORCE_SEED
    $env:WP_GRAPHQL_URL = "$Endpoint/graphql"
    $env:CMS_502_PREVIEW_SECRET = $PreviewSecret
    $env:WP_FORCE_SEED = "false"
    try {
        $astroProc = Start-Process -FilePath "node" -ArgumentList @($astroBin, "dev", "--host", "127.0.0.1", "--port", "$astroPort") -WorkingDirectory $RepoRoot -RedirectStandardOutput $astroOutLog -RedirectStandardError $astroErrLog -PassThru -WindowStyle Hidden
    } finally {
        $env:WP_GRAPHQL_URL = $prevGql
        $env:CMS_502_PREVIEW_SECRET = $prevSec
        $env:WP_FORCE_SEED = $prevSeed
    }

    $astroReady = $false
    for ($i = 0; $i -lt 40; $i++) {
        if ($astroProc.HasExited) { break }
        try {
            $probe = Get-RawHttpStatus -Url "$frontendTestUrl/"
            if ($probe.StatusCode -eq 200) { $astroReady = $true; break }
        } catch {}
        Start-Sleep -Milliseconds 500
    }
    if (-not $astroReady -and (Test-Path $astroErrLog)) {
        Write-Host (Get-Content $astroErrLog -Raw) -ForegroundColor Yellow
    }
    Assert-True $astroReady "Astro SSR preview runtime listening on $frontendTestUrl"

    $encodedSecret = [System.Uri]::EscapeDataString($PreviewSecret)
    $validPreview = Get-RawHttpStatus -Url "$frontendTestUrl/preview?id=$draftId&token=$encodedSecret"
    Assert-True ($validPreview.StatusCode -eq 200 -and $validPreview.Body -match "BE03 Draft Preview Verse") "Live /preview renders unpublished WordPress draft Poem (HTTP 200)"
    Assert-True ($validPreview.CacheCtrl -match "no-store" -and $validPreview.Robots -match "noindex") "Live /preview sets private no-store and X-Robots-Tag: noindex"

    $badPreview = Get-RawHttpStatus -Url "$frontendTestUrl/preview?id=$draftId&token=invalid-secret-502"
    Assert-True ($badPreview.StatusCode -eq 403) "Live /preview rejects mismatched secret token with HTTP 403"

    Write-Host "`n==> [6/6] Verifying Live Headless Public Redirect (302)..." -ForegroundColor Cyan
    powershell -NoProfile -ExecutionPolicy Bypass -File $ConfigurePs1 -RedirectPublicFrontend 1 | Out-Null
    $redirResp = Get-RawHttpStatus -Url "$Endpoint/"
    Assert-True ($redirResp.StatusCode -eq 302 -and $redirResp.Location -eq "$frontendTestUrl/") "Logged-out WP root returns HTTP 302 -> $frontendTestUrl/ (got status=$($redirResp.StatusCode), loc=$($redirResp.Location))"

    $adminResp = Get-RawHttpStatus -Url "$Endpoint/wp-admin/"
    Assert-True ($adminResp.StatusCode -eq 302 -and $adminResp.Location -match "wp-login\.php") "wp-admin remains accessible (redirects to wp-login.php, not Jamstack)"

    $gqlWhileLocked = Get-RawHttpStatus -Url "$Endpoint/graphql" -Method "POST" -Body '{"query":"{ generalSettings { title } }"}' -ContentType "application/json"
    Assert-True ($gqlWhileLocked.StatusCode -eq 200 -and $gqlWhileLocked.Body -match "generalSettings") "POST /graphql stays HTTP 200 while Headless Public Redirect is enabled"

    Write-Host "`nALL MODE B & M3 BE-03 VERIFICATION CHECKS PASSED (100% VERIFIED)!" -ForegroundColor Green
}
catch {
    Write-Host "`n[FAIL] $($_.Exception.Message)" -ForegroundColor Red
    $scriptFailed = $true
}
finally {
    if ($astroProc -and -not $astroProc.HasExited) {
        try { $astroProc.Kill() } catch {}
    }
    if ($hookProc -and -not $hookProc.HasExited) {
        try { $hookProc.Kill() } catch {}
    }
    Remove-Item "$hookLogFile", "$hookLogFile.ready", "$hookJsFile", "$astroOutLog", "$astroErrLog" -Force -ErrorAction SilentlyContinue

    foreach ($pidToDel in $tempPostIds) {
        if (-not [string]::IsNullOrWhiteSpace($pidToDel)) {
            docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup post delete $pidToDel --force --path=/var/www/html 2>&1 | Out-Null
        }
    }
    if (-not [string]::IsNullOrWhiteSpace($origSettingsJson) -and $origSettingsJson -ne "false") {
        $origB64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($origSettingsJson))
        docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup eval "update_option('cms_502_settings', json_decode(base64_decode('$origB64'), true));" --path=/var/www/html 2>&1 | Out-Null
    }
    docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup option delete cms_502_last_deploy_status --path=/var/www/html 2>&1 | Out-Null
    docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup transient delete cms_502_deploy_cooldown_lock --path=/var/www/html 2>&1 | Out-Null
    docker compose -f $ComposeBase run --rm --no-deps --entrypoint=wp wp-setup transient delete cms_502_deploy_pending_after_cooldown --path=/var/www/html 2>&1 | Out-Null
}

if ($scriptFailed) {
    exit 1
}
