<#
.SYNOPSIS
  Packages `cms-502-core` (plugin) and `cms-502-headless` (theme) into clean,
  Linux/PHP-compatible `.zip` archives using forward-slash entry paths.

.DESCRIPTION
  Ready to upload directly via WordPress Admin -> Plugins -> Add New -> Upload Plugin
  (or Appearance -> Themes -> Add New -> Upload Theme) on LocalWP, an Always-Free VPS,
  or a ~$2/month shared PHP host.
#>

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$WordPressDir = Split-Path -Parent $PSScriptRoot
$OutDir = Join-Path $WordPressDir "dist-zips"

if (-not (Test-Path $OutDir)) {
    New-Item -ItemType Directory -Path $OutDir | Out-Null
}

function New-PosixZip {
    param (
        [Parameter(Mandatory = $true)][string]$SourceFolder,
        [Parameter(Mandatory = $true)][string]$RootPrefix,
        [Parameter(Mandatory = $true)][string]$DestinationZip
    )

    if (Test-Path $DestinationZip) {
        Remove-Item $DestinationZip -Force
    }

    $resolvedSource = (Resolve-Path $SourceFolder).Path
    $zipStream = [System.IO.File]::Open($DestinationZip, [System.IO.FileMode]::Create)
    try {
        $archive = New-Object System.IO.Compression.ZipArchive($zipStream, [System.IO.Compression.ZipArchiveMode]::Create, $false)
        try {
            $files = Get-ChildItem -Path $resolvedSource -Recurse -File
            foreach ($file in $files) {
                $relativePath = $file.FullName.Substring($resolvedSource.Length).TrimStart('\', '/')
                # Always force POSIX forward slashes so Linux WordPress hosts unpack directories properly
                $entryName = ($RootPrefix + "/" + ($relativePath -replace '\\', '/'))
                [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                    $archive,
                    $file.FullName,
                    $entryName,
                    [System.IO.Compression.CompressionLevel]::Optimal
                ) | Out-Null
            }
        }
        finally {
            $archive.Dispose()
        }
    }
    finally {
        $zipStream.Dispose()
    }
}

$PluginSrc = Join-Path $WordPressDir "plugins\cms-502-core"
$ThemeSrc  = Join-Path $WordPressDir "themes\cms-502-headless"

$PluginZip = Join-Path $OutDir "cms-502-core.zip"
$ThemeZip  = Join-Path $OutDir "cms-502-headless.zip"

New-PosixZip -SourceFolder $PluginSrc -RootPrefix "cms-502-core" -DestinationZip $PluginZip
New-PosixZip -SourceFolder $ThemeSrc  -RootPrefix "cms-502-headless" -DestinationZip $ThemeZip

Write-Host "Successfully packaged WordPress bundles:" -ForegroundColor Green
Write-Host "  Plugin -> $PluginZip"
Write-Host "  Theme  -> $ThemeZip"
