<#
.SYNOPSIS
  PortForYow Zero-Budget MVP — Secure Logical PostgreSQL Backup & Verification Helper (Windows).
.DESCRIPTION
  Creates a custom-format logical PostgreSQL backup covering:
    - `public` schema, tables, constraints, indexes, triggers, functions, RLS policies, permissions, and portfolio data
    - `auth` schema and authentication records (users, identities)
    - `supabase_migrations` schema and applied migration history
  Uses masked interactive password entry (`Read-Host -AsSecureString`) and clears `PGPASSWORD`
  immediately in `finally {}` so credentials NEVER appear in command history, logs, chat, or Git.
.EXAMPLE
  # Recommended interactive backup via Supabase IPv4 Session Pooler (masked password prompt)
  .\scripts\db-backup.ps1 -Action backup -PoolerHost aws-0-ap-south-1.pooler.supabase.com -ProjectRef andshonhztmlimdgpmmh
.EXAMPLE
  # Verify an existing backup archive (TOC + required tables/policies/migrations + full stream decode)
  .\scripts\db-backup.ps1 -Action verify -DumpFile .\backups\portforyow-20261230-225000.dump
.EXAMPLE
  # Restore into an isolated local PostgreSQL instance (never live production without explicit override)
  .\scripts\db-backup.ps1 -Action restore -DumpFile .\backups\portforyow-20261230-225000.dump -TargetHost 127.0.0.1 -TargetPort 5432 -TargetUser postgres
#>

param(
  [ValidateSet("backup", "verify", "restore")]
  [string]$Action = "backup",

  [string]$PoolerHost = "aws-0-ap-south-1.pooler.supabase.com",
  [int]$Port = 5432,
  [string]$ProjectRef = "andshonhztmlimdgpmmh",
  [string]$DbName = "postgres",

  [string]$OutDir = "backups",
  [string]$DumpFile = "",

  # Optional isolated restore target parameters
  [string]$TargetHost = "127.0.0.1",
  [int]$TargetPort = 54322,
  [string]$TargetUser = "postgres",
  [string]$TargetDb = "postgres"
)

$ErrorActionPreference = "Stop"

function Resolve-PgTool([string]$ToolName) {
  $cmd = Get-Command $ToolName -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }

  $candidates = @(
    "C:\Program Files\PostgreSQL\17\bin\$ToolName.exe",
    "C:\Program Files\PostgreSQL\18\bin\$ToolName.exe",
    "C:\Program Files\PostgreSQL\16\bin\$ToolName.exe"
  )
  foreach ($p in $candidates) {
    if (Test-Path $p) { return $p }
  }

  throw "PostgreSQL client tool '$ToolName' not found. Install lightweight PostgreSQL 17 CLI tools via:`n  winget install --source winget --id PostgreSQL.PostgreSQL.17 --override `"--enable-components commandlinetools --disable-components server,pgAdmin,stackbuilder --mode unattended`""
}

function Read-MaskedPassword([string]$PromptText) {
  $secure = Read-Host -Prompt $PromptText -AsSecureString
  $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try {
    return [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  } finally {
    [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
  }
}

function Verify-DumpArchive([string]$ArchivePath, [string]$PgRestoreExe) {
  if (-not (Test-Path $ArchivePath)) {
    throw "Backup file not found: $ArchivePath"
  }
  $size = (Get-Item $ArchivePath).Length
  if ($size -lt 1024) {
    throw "Backup file is unexpectedly small ($size bytes): $ArchivePath"
  }

  Write-Host "1/3 Checking archive table of contents (pg_restore --list)..."
  $toc = & $PgRestoreExe --list "$ArchivePath"
  if ($LASTEXITCODE -ne 0) {
    throw "pg_restore --list failed with exit code $LASTEXITCODE"
  }
  $tocText = ($toc -join "`n")

  $requiredMarkers = @(
    @{ Label = "public.portfolios schema"; Pattern = "TABLE public portfolios" },
    @{ Label = "public.portfolios data"; Pattern = "TABLE DATA public portfolios" },
    @{ Label = "public.portfolios RLS policies"; Pattern = "POLICY public portfolios" },
    @{ Label = "auth.users data"; Pattern = "TABLE DATA auth users" },
    @{ Label = "migration history data"; Pattern = "TABLE DATA supabase_migrations schema_migrations" }
  )

  $missing = @()
  foreach ($m in $requiredMarkers) {
    if ($tocText -match $m.Pattern) {
      Write-Host "  [OK] Found $($m.Label)"
    } else {
      Write-Host "  [WARN] Missing marker: $($m.Label)"
      $missing += $m.Label
    }
  }

  Write-Host "2/3 Testing full custom-archive SQL stream decompression (non-destructive dry decode)..."
  $tempSql = [System.IO.Path]::GetTempFileName()
  try {
    & $PgRestoreExe --file="$tempSql" "$ArchivePath"
    if ($LASTEXITCODE -ne 0) {
      throw "Archive decompression test failed with exit code $LASTEXITCODE"
    }
    $sqlBytes = (Get-Item $tempSql).Length
    Write-Host "  [OK] Decoded entire archive cleanly ($sqlBytes bytes of valid SQL stream)"
  } finally {
    if (Test-Path $tempSql) { Remove-Item -Path $tempSql -Force }
  }

  Write-Host "3/3 Computing SHA-256 checksum..."
  $hash = (Get-FileHash -Path $ArchivePath -Algorithm SHA256).Hash
  Set-Content -Path "$ArchivePath.sha256" -Value "$hash  $(Split-Path $ArchivePath -Leaf)" -Encoding Ascii
  Write-Host "  [OK] SHA-256: $hash (saved to $ArchivePath.sha256)"

  if ($missing.Count -gt 0) {
    throw "Backup integrity check failed — missing required sections: $($missing -join ', ')"
  }
  Write-Host "Backup integrity verification PASSED: $ArchivePath ($size bytes)"
}

if ($Action -eq "backup") {
  $pgDump = Resolve-PgTool "pg_dump"
  $pgRestore = Resolve-PgTool "pg_restore"

  if (-not (Test-Path $OutDir)) {
    New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
  }

  $pgUser = "postgres.$ProjectRef"
  $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
  $target = Join-Path $OutDir "portforyow-$stamp.dump"

  Write-Host "Target: $PoolerHost`:$Port / db=$DbName / user=$pgUser (sslmode=require)"
  Write-Host "Schemas included: public, auth, supabase_migrations (schema + data + RLS + permissions)"

  $pwd = Read-MaskedPassword "Enter Supabase database password (input hidden)"
  if ([string]::IsNullOrWhiteSpace($pwd)) {
    throw "Database password cannot be empty."
  }

  $env:PGPASSWORD = $pwd
  $env:PGSSLMODE = "require"
  try {
    Write-Host "Running pg_dump -> $target ..."
    & $pgDump `
      --host="$PoolerHost" `
      --port="$Port" `
      --username="$pgUser" `
      --dbname="$DbName" `
      --format=custom `
      --no-owner `
      --schema=public `
      --schema=auth `
      --schema=supabase_migrations `
      --file="$target"
    if ($LASTEXITCODE -ne 0) {
      throw "pg_dump exited with code $LASTEXITCODE. Verify your Session Pooler host (e.g. aws-0-ap-south-1 or aws-1-ap-south-1 from Supabase Dashboard -> Connect -> Session pooler) and database password."
    }
  } finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    Remove-Item Env:PGSSLMODE -ErrorAction SilentlyContinue
    $pwd = $null
  }

  Verify-DumpArchive -ArchivePath $target -PgRestoreExe $pgRestore
  exit 0
}

if ($Action -eq "verify") {
  $pgRestore = Resolve-PgTool "pg_restore"
  if (-not $DumpFile) {
    $latest = Get-ChildItem -Path $OutDir -Filter "*.dump" -ErrorAction SilentlyContinue |
      Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($latest) { $DumpFile = $latest.FullName }
  }
  if (-not $DumpFile) {
    throw "No .dump file specified or found in '$OutDir'."
  }
  Verify-DumpArchive -ArchivePath $DumpFile -PgRestoreExe $pgRestore
  exit 0
}

if ($Action -eq "restore") {
  $pgRestore = Resolve-PgTool "pg_restore"
  if (-not $DumpFile -or -not (Test-Path $DumpFile)) {
    throw "Provide a valid -DumpFile path to restore."
  }
  if ($TargetHost -match "supabase\.co|supabase\.com" -and $env:ALLOW_LIVE_RESTORE -ne "YES") {
    throw "Safety guard: TargetHost '$TargetHost' points to hosted Supabase. Restore into an ISOLATED local Postgres DB first, or set `$env:ALLOW_LIVE_RESTORE='YES' explicitly after taking a fresh backup."
  }

  $pwd = Read-MaskedPassword "Enter target PostgreSQL password for $TargetUser@$TargetHost (input hidden)"
  $env:PGPASSWORD = $pwd
  try {
    Write-Host "Restoring $DumpFile into $TargetHost`:$TargetPort/$TargetDb ..."
    & $pgRestore `
      --host="$TargetHost" `
      --port="$TargetPort" `
      --username="$TargetUser" `
      --dbname="$TargetDb" `
      --clean `
      --if-exists `
      --no-owner `
      "$DumpFile"
    if ($LASTEXITCODE -ne 0) {
      throw "pg_restore exited with code $LASTEXITCODE"
    }
    Write-Host "Restore completed successfully."
  } finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
    $pwd = $null
  }
  exit 0
}
