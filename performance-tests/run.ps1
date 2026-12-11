<#
.SYNOPSIS
  Runs one FireTrack k6 test and saves its HTML dashboard report and JSON summary.

.EXAMPLE
  .\run.ps1 -Test smoke -Target local
  .\run.ps1 -Test load  -Target production
  .\run.ps1 -Test scalability -Target local
  .\run.ps1 -Test scalability -Target production -Steps 10,25,50
  .\run.ps1 -Test breakpoint -Target local

  Scalability levels above 50 users on production need -ConfirmProduction (owner approval per level).
  The breakpoint test runs on local only.
  Scalability and breakpoint runs also save every request to <name>-results.json (k6 --out json).

  Stress and spike tests refuse to run against production unless -ConfirmProduction is given
  (only after the project owner has approved it: Vercel Hobby plan and database usage limits).

  Passwords are read from ..\firetrack-api-tests\.env (gitignored) into this process only.
  On local runs, the app's and database's CPU and memory are sampled every 5 s into a CSV.
#>
param(
  [Parameter(Mandatory)][ValidateSet('smoke', 'load', 'stress', 'spike', 'scalability', 'breakpoint')][string]$Test,
  [Parameter(Mandatory)][ValidateSet('local', 'production')][string]$Target,
  [int[]]$Steps,
  [switch]$ConfirmProduction
)

$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot

if ($Target -eq 'production' -and $Test -in @('stress', 'spike') -and -not $ConfirmProduction) {
  throw "The $Test test against production needs the owner's approval first. Re-run with -ConfirmProduction once approved."
}
if ($Target -eq 'production' -and $Test -eq 'breakpoint') {
  throw 'The breakpoint test runs only against the local environment.'
}
if ($Test -eq 'scalability') {
  $levels = if ($Steps) { $Steps } else { @(10, 25, 50, 100, 150) }
  if ($Target -eq 'production' -and ($levels | Where-Object { $_ -gt 50 }) -and -not $ConfirmProduction) {
    throw "Production levels above 50 users ($($levels -join ', ')) need the owner's approval first. Re-run with -ConfirmProduction once approved."
  }
  $env:STEPS = $levels -join ','
}

# Load the test-account variables (KEY=VALUE lines) into this process's environment.
$envFile = Join-Path $here '..\firetrack-api-tests\.env'
if (-not (Test-Path $envFile)) { throw "Missing $envFile (copy .env.example and fill it in)." }
foreach ($line in Get-Content $envFile) {
  if ($line -match '^\s*([A-Z0-9_]+)\s*=\s*(.*)$') { Set-Item -Path "Env:$($Matches[1])" -Value $Matches[2] }
}

$k6 = (Get-Command k6 -ErrorAction SilentlyContinue).Source
if (-not $k6) { $k6 = 'C:\Program Files\k6\k6.exe' }
if (-not (Test-Path $k6)) { throw 'k6 is not installed. Run: winget install k6 --source winget' }

$reports = Join-Path $here 'reports'
New-Item -ItemType Directory -Force $reports | Out-Null
$name = "$Target-$Test"
if ($Test -eq 'scalability' -and $Steps) { $name += '-' + ($Steps -join '-') }
$script = switch ($Test) { 'scalability' { 'scalability-test.js' } 'breakpoint' { 'breakpoint-test.js' } default { "$Test.js" } }
$outArgs = @()
if ($Test -in @('scalability', 'breakpoint')) { $outArgs = @('--out', "json=$(Join-Path $reports "$name-results.json")") }

$env:TARGET = $Target
$env:K6_WEB_DASHBOARD = 'true'
$env:K6_WEB_DASHBOARD_OPEN = 'false'
$env:K6_WEB_DASHBOARD_EXPORT = Join-Path $reports "$name-report.html"

# Local runs: sample CPU and memory of the Next.js server (port 3000) and the Postgres container.
$monitor = $null
if ($Target -eq 'local') {
  $appPid = (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess
  if (-not $appPid) { throw 'Nothing is listening on port 3000. Start the app first.' }
  $csv = Join-Path $reports "$name-resources.csv"
  $monitor = Start-Job -ArgumentList $appPid, $csv -ScriptBlock {
    param($appPid, $csv)
    $cores = [Environment]::ProcessorCount
    'time,app_cpu_percent,app_memory_mb,db_cpu_percent,db_memory' | Set-Content -Encoding utf8 $csv
    $prev = (Get-Process -Id $appPid).TotalProcessorTime.TotalSeconds
    $prevAt = Get-Date
    while ($true) {
      Start-Sleep -Seconds 5
      $p = Get-Process -Id $appPid -ErrorAction SilentlyContinue
      if (-not $p) { break }
      $now = Get-Date
      $cpu = $p.TotalProcessorTime.TotalSeconds
      $appCpu = [math]::Round(($cpu - $prev) / ($now - $prevAt).TotalSeconds / $cores * 100, 1)
      $prev = $cpu; $prevAt = $now
      $mem = [math]::Round($p.WorkingSet64 / 1MB, 0)
      $db = (docker stats --no-stream --format '{{.CPUPerc}},{{.MemUsage}}' bfp-benguet-postgres 2>$null)
      $dbCpu, $dbMem = if ($db) { $db.Split(',') } else { '', '' }
      "$($now.ToString('HH:mm:ss')),$appCpu,$mem,$($dbCpu.TrimEnd('%')),$($dbMem.Split('/')[0].Trim())" | Add-Content -Encoding utf8 $csv
    }
  }
}

try {
  # k6 writes progress and warnings to stderr; that is not a failure.
  $ErrorActionPreference = 'Continue'
  & $k6 run --summary-export (Join-Path $reports "$name-summary.json") @outArgs (Join-Path $here $script)
  $exit = $LASTEXITCODE
} finally {
  if ($monitor) { Stop-Job $monitor; Remove-Job $monitor }
}

# The summary export includes setup()'s return value (the login tokens): mask them before
# the file is shared or committed.
$summary = Join-Path $reports "$name-summary.json"
if (Test-Path $summary) {
  $text = [IO.File]::ReadAllText($summary) -replace 'eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*\.?[A-Za-z0-9_-]*', '[REDACTED-JWT]'
  [IO.File]::WriteAllText($summary, $text)
}

Write-Host "`nReports: $reports\$name-report.html, $name-summary.json$(if ($outArgs) { ", $name-results.json" })"
exit $exit
