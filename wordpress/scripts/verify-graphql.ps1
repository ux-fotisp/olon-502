<#
.SYNOPSIS
  End-to-End Live Smoke Test for `wp-jamstack-cms-502` Headless WordPress Backend.

.DESCRIPTION
  1. Lints all custom PHP files inside the running `wordpress` container (`php -l`).
  2. Executes HTTP POST requests against `/graphql` verifying:
     - `cms502SiteOverview`
     - `cms502HomePage` ("What This Is" & "How It Started" + Curated Entries)
     - `cms502AboutPage`
     - `posts` & single Post (`readingTimeMins`)
     - `poems` & single Poem (`epigraph`, `compositionNote`, `preserveWhitespace`, stanza `<pre class="wp-block-verse">`)
     - `cms502Entries` (unified interleaved Posts + Poems stream)
     - `categories` (`accentToken` & `totalEntriesCount`)
     - `cms502DraftPreview` (rejects invalid token, succeeds with valid token)
#>

param (
    [string]$Endpoint      = "http://localhost:8080/graphql",
    [string]$PreviewSecret = ""
)

$ErrorActionPreference = "Continue"

$WordPressDir = Split-Path -Parent $PSScriptRoot
$ComposeFile  = Join-Path $WordPressDir "docker-compose.yml"
$EnvFile      = Join-Path $WordPressDir ".env"

if ([string]::IsNullOrWhiteSpace($PreviewSecret)) {
    if (Test-Path $EnvFile) {
        foreach ($line in Get-Content $EnvFile) {
            if ($line -match '^\s*CMS_502_PREVIEW_SECRET\s*=\s*(.+?)\s*$') {
                $PreviewSecret = $Matches[1].Trim('"', "'")
                break
            }
        }
    }
    if ([string]::IsNullOrWhiteSpace($PreviewSecret) -and -not [string]::IsNullOrWhiteSpace($env:CMS_502_PREVIEW_SECRET)) {
        $PreviewSecret = $env:CMS_502_PREVIEW_SECRET
    }
    if ([string]::IsNullOrWhiteSpace($PreviewSecret)) {
        $PreviewSecret = "preview-secret-502-change-in-prod"
    }
}

function Assert-Condition {
    param (
        [bool]$Condition,
        [string]$Message
    )
    if (-not $Condition) {
        throw "ASSERTION FAILED: $Message"
    }
    Write-Host "  [PASS] $Message" -ForegroundColor Green
}

function Invoke-GraphQL {
    param (
        [string]$Query,
        [hashtable]$Variables = @{}
    )
    $Payload = @{
        query     = $Query
        variables = $Variables
    } | ConvertTo-Json -Depth 10 -Compress

    $Response = Invoke-RestMethod -Uri $Endpoint -Method Post -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($Payload))
    return $Response
}

Write-Host "==> [1/3] Running PHP Syntax Lint inside WordPress container..." -ForegroundColor Cyan
$ContainerId = (docker compose -f $ComposeFile ps -q wordpress 2>$null)
if ($ContainerId) {
    docker compose -f $ComposeFile exec -T wordpress sh -c '
        set -e
        for f in $(find /var/www/html/wp-content/plugins/cms-502-core /var/www/html/wp-content/themes/cms-502-headless -type f -name \*.php); do
            php -l "$f" > /dev/null
        done
    '
    Assert-Condition ($LASTEXITCODE -eq 0) "All custom plugin & headless theme PHP files passed php -l"
} else {
    Write-Host "  [SKIP] Docker container not queried directly; testing HTTP GraphQL endpoint..." -ForegroundColor Yellow
}

Write-Host "`n==> [2/3] Verifying Core WPGraphQL Schema & Seeded Entities ($Endpoint)..." -ForegroundColor Cyan

$SmokeQuery = @'
query SmokeTestAll {
  cms502SiteOverview {
    siteTitle
    publishedPostsCount
    publishedPoemsCount
  }
  cms502HomePage {
    pageId
    heroHeadline
    whatThisIs
    howItStarted
    primaryCtaPath
    curatedEntries {
      databaseId
      slug
      entityType
    }
  }
  cms502AboutPage {
    pageId
    title
    leadStatement
    colophonNote
  }
  cms502Entries(first: 10) {
    databaseId
    slug
    entityType
  }
  post(id: "on-keeping-a-small-notebook", idType: SLUG) {
    databaseId
    title
    postFields {
      readingTimeMins
      isFeatured
    }
  }
  poem(id: "room-502-after-rain", idType: SLUG) {
    databaseId
    title
    content
    poemFields {
      epigraph
      compositionNote
      preserveWhitespace
      isFeatured
    }
  }
  categories(where: { hideEmpty: false }) {
    nodes {
      slug
      categoryFields {
        accentToken
        totalEntriesCount
      }
    }
  }
}
'@

$Result = Invoke-GraphQL -Query $SmokeQuery
Assert-Condition ($null -eq $Result.errors) "Core GraphQL smoke query returned zero GraphQL errors"

$Data = $Result.data
Assert-Condition ($Data.cms502SiteOverview.publishedPostsCount -ge 1) "SiteOverview reports >= 1 published Post"
Assert-Condition ($Data.cms502SiteOverview.publishedPoemsCount -ge 1) "SiteOverview reports >= 1 published Poem"
Assert-Condition (-not [string]::IsNullOrWhiteSpace($Data.cms502HomePage.whatThisIs)) "Home page exposes 'whatThisIs' HTML slot"
Assert-Condition (-not [string]::IsNullOrWhiteSpace($Data.cms502HomePage.howItStarted)) "Home page exposes 'howItStarted' origin-story HTML slot"
Assert-Condition ($Data.cms502HomePage.curatedEntries.Count -ge 1) "Home page exposes curated/featured entries"
Assert-Condition ($Data.cms502AboutPage.title -eq "About") "About page structured payload resolved"
Assert-Condition ($Data.post.postFields.readingTimeMins -ge 1) "Prose Post auto-computed readingTimeMins >= 1"
Assert-Condition ($Data.poem.poemFields.preserveWhitespace -eq $true) "Poem preserveWhitespace flag is active"
Assert-Condition (-not [string]::IsNullOrWhiteSpace($Data.poem.poemFields.epigraph)) "Poem epigraph metadata resolved"
Assert-Condition ($Data.poem.content -match "wp-block-verse") "Poem content preserves Gutenberg Verse block & line breaks"

$EntityTypes = @($Data.cms502Entries | ForEach-Object { $_.entityType } | Select-Object -Unique)
Assert-Condition (($EntityTypes -contains "post") -and ($EntityTypes -contains "poem")) "Unified cms502Entries stream interleaves both Posts and Poems"

Write-Host "`n==> [3/3] Verifying Passwordless Token-Guarded Draft Preview (cms502DraftPreview)..." -ForegroundColor Cyan
$PoemDbId = [int]$Data.poem.databaseId

$PreviewQuery = @'
query TestPreview($id: Int!, $token: String!) {
  cms502DraftPreview(id: $id, token: $token) {
    databaseId
    entityType
    status
    title
    epigraph
  }
}
'@

try {
    $BadPreview = Invoke-GraphQL -Query $PreviewQuery -Variables @{ id = $PoemDbId; token = "wrong-token-123" }
} catch {
    $BadPreview = [PSCustomObject]@{ errors = @($_.Exception.Message) }
}
Assert-Condition ($null -ne $BadPreview.errors) "cms502DraftPreview rejects invalid preview token"

$GoodPreview = Invoke-GraphQL -Query $PreviewQuery -Variables @{ id = $PoemDbId; token = $PreviewSecret }
Assert-Condition ($null -eq $GoodPreview.errors -and $GoodPreview.data.cms502DraftPreview.entityType -eq "poem") "cms502DraftPreview returns full Poem snapshot when valid token is supplied"

Write-Host "`nALL BACKEND CHECKS PASSED (100% VERIFIED)!" -ForegroundColor Green
