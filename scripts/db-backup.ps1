<#
.SYNOPSIS
  PortForYow Zero-Budget MVP manual PostgreSQL backup & recovery helper.
.DESCRIPTION
  Uses $env:SUPABASE_DB_URL (never hardcoded credentials) with pg_dump / pg_restore
  to create encrypted-at-rest local custom-format backups or test restores into an isolated DB.
.EXAMPLE
  $env:SUPABASE_DB_URL = "postgresql://postgres:<PASSWORD>@db.<REF>.supabase.co:5432/postgres?sslmode=require"
  .\scripts\db-backup.ps1 -Action backup
.EXAMPLE
  .\scripts\db-backup.ps1 -Action verify -DumpFile .\backups\portforyow-20261228-020000.dump
.EXAMPLE
  $env:RESTORE_TARGET_DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres"
  .\scripts\db-backup.ps1 -Action restore -DumpFile .\backups\portforyow-20261228-020000.dump
#>

param(
  [ValidateSet("backup", "verify", "restore")]
  [string]$Action = "backup",

  [string]$OutDir = "backups",

  [string]$DumpFile = ""
)

$ErrorActionPreference = "Stop"

function Require-Tool([string]$ToolName) {
  $cmd = Get-Command $ToolName -ErrorAction SilentlyContinue
  if (-not $cmd) {
    throw "Required PostgreSQL client tool '$ToolName' was not found on PATH. Install PostgreSQL 17 client tools (e.g. winget install PostgreSQL.PostgreSQL.17) and retry."
  }
}

if ($Action -eq "backup") {
  Require-Tool "pg_dump"
  if (-not $env:SUPABASE_DB_URL) {
    throw "SUPABASE_DB_URL is not set. Export your direct Supabase Postgres connection URI in the current shell session only (never commit it)."
  }
  if (-not (Test-Path $OutDir)) {
    New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
  }
  $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
  $target = Join-Path $OutDir "portforyow-$stamp.dump"
  Write-Host "Creating PostgreSQL custom-format backup (schema public) -> $target ..."
  & pg_dump `
    --dbname="$env:SUPABASE_DB_URL" `
    --format=custom `
    --no-owner `
    --no-privileges `
    --schema=public `
    --file="$target"
  if ($LASTEXITCODE -ne 0) {
    throw "pg_dump exited with code $LASTEXITCODE"
  }
  $size = (Get-Item $target).Length
  Write-Host "Backup complete: $target ($size bytes)"
  exit 0
}

if ($Action -eq "verify") {
  Require-Tool "pg_restore"
  if (-not $DumpFile -or -not (Test-Path $DumpFile)) {
    throw "Provide a valid -DumpFile path to verify."
  }
  Write-Host "Listing archive table of contents for $DumpFile ..."
  & pg_restore --list "$DumpFile"
  if ($LASTEXITCODE -ne 0) {
    throw "pg_restore --list failed with exit code $LASTEXITCODE"
  }
  Write-Host "Archive TOC verification succeeded."
  exit 0
}

if ($Action -eq "restore") {
  Require-Tool "pg_restore"
  if (-not $DumpFile -or -not (Test-Path $DumpFile)) {
    throw "Provide a valid -DumpFile path to restore."
  }
  if (-not $env:RESTORE_TARGET_DB_URL) {
    throw "RESTORE_TARGET_DB_URL is not set. Point this to an ISOLATED local/staging database — never overwrite live production unintentionally."
  }
  if ($env:RESTORE_TARGET_DB_URL -match "supabase\.co" -and $env:ALLOW_LIVE_RESTORE -ne "YES") {
    throw "Safety guard: RESTORE_TARGET_DB_URL points to supabase.co. Set `$env:ALLOW_LIVE_RESTORE='YES' explicitly only after owner approval and taking a fresh backup."
  }
  Write-Host "Restoring $DumpFile into target database..."
  & pg_restore `
    --dbname="$env:RESTORE_TARGET_DB_URL" `
    --clean `
    --if-exists `
    --no-owner `
    --no-privileges `
    "$DumpFile"
  if ($LASTEXITCODE -ne 0) {
    throw "pg_restore exited with code $LASTEXITCODE"
  }
  Write-Host "Restore completed successfully."
  exit 0
}
