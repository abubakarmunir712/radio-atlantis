<#
  RadioDJ -> Radio Atlantis website sync.

  Runs on the RadioDJ PC. Every few seconds it reads RadioDJ's MySQL database
  and sends the website:
    - the track that is playing now (artist, title, album, cover)
    - the next tracks in the queue ("up next")
    - the newest songs added to the library
  See README.md next to this file for setup.

  Usage (PowerShell):
    .\radiodj-sync.ps1 -Token "<RADIODJ_TOKEN from the server .env>" -DbPassword "<MySQL password>"
#>
param(
  [string]$SiteUrl = "https://radio-atlantis.nl",
  [Parameter(Mandatory = $true)][string]$Token,
  [string]$DbHost = "127.0.0.1",
  [int]$DbPort = 3306,
  [string]$DbUser = "root",
  [string]$DbPassword = "",
  [string]$DbName = "radiodj",
  # mysql.exe from your MySQL/MariaDB install.
  [string]$MySql = "C:\Program Files\MariaDB 10.6\bin\mysql.exe",
  # Folder where RadioDJ keeps album art (used when the song's image field is just a file name).
  [string]$CoverDir = "C:\RadioDJv2\AlbumArt",
  [int]$IntervalSeconds = 10,
  [int]$UpNextCount = 3,
  [int]$AddedCount = 10
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$endpoint = "$($SiteUrl.TrimEnd('/'))/api/ingest/radiodj"
# RadioDJ song_type 0 = music (jingles, sweepers, ads etc. are skipped).
$musicOnly = "song_type = 0"

if (-not (Test-Path $MySql)) {
  $found = Get-ChildItem "C:\Program Files\MariaDB*\bin\mysql.exe", "C:\Program Files\MySQL\*\bin\mysql.exe" -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $found) { throw "mysql.exe not found. Pass its path with -MySql." }
  $MySql = $found.FullName
}

function Invoke-Query([string]$sql) {
  $cliArgs = @("-h", $DbHost, "-P", $DbPort, "-u", $DbUser, "--default-character-set=utf8mb4", "-B", "-N", "-e", $sql, $DbName)
  # Password via the environment, so mysql doesn't warn about it on stderr.
  $env:MYSQL_PWD = $DbPassword
  $ErrorActionPreference = "Continue"
  $out = & $MySql @cliArgs 2>&1
  $errors = @($out | Where-Object { $_ -is [System.Management.Automation.ErrorRecord] })
  if ($LASTEXITCODE -ne 0) { throw "MySQL error: $($errors -join ' ')" }
  $out = $out | Where-Object { $_ -isnot [System.Management.Automation.ErrorRecord] }
  # -B output: one row per line, tab-separated, \t \n \\ escaped, NULL for null.
  foreach ($line in @($out)) {
    if ("$line" -eq "") { continue }
    , ("$line" -split "`t" | ForEach-Object { if ($_ -eq "NULL") { "" } else { $_ -replace '\\t', "`t" -replace '\\n', ' ' -replace '\\\\', '\' } })
  }
}

# Which column holds the cover file name differs between RadioDJ versions.
$coverCol = $null
foreach ($c in @("image", "album_art")) {
  if (@(Invoke-Query "SHOW COLUMNS FROM songs LIKE '$c'").Count -gt 0) { $coverCol = $c; break }
}
$coverSel = if ($coverCol) { "s.$coverCol" } else { "''" }

function Get-CoverBase64([string]$file) {
  if (-not $file) { return $null }
  $path = if ([System.IO.Path]::IsPathRooted($file)) { $file } else { Join-Path $CoverDir $file }
  if (-not (Test-Path -LiteralPath $path)) { return $null }
  $item = Get-Item -LiteralPath $path
  if ($item.Length -gt 3MB) { return $null }
  [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($path))
}

$lastText = $null
$cycle = 0
Write-Host "Syncing RadioDJ to $endpoint every $IntervalSeconds s. Ctrl+C to stop."

while ($true) {
  try {
    # The music track that started last and hasn't finished yet (+30 s grace).
    $row = @(Invoke-Query @"
SELECT s.artist, s.title, s.album, $coverSel FROM songs s
WHERE s.$musicOnly AND s.date_played IS NOT NULL
  AND TIMESTAMPDIFF(SECOND, s.date_played, NOW()) < s.duration + 30
ORDER BY s.date_played DESC LIMIT 1
"@)
    $current = $null
    if ($row.Count -gt 0) {
      $r = $row[0]
      $current = [ordered]@{ artist = $r[0]; title = $r[1]; album = $r[2] }
      $text = "$($r[0]) - $($r[1])"
      # Only upload the cover when the track changes.
      if ($text -ne $lastText) {
        $cover = Get-CoverBase64 $r[3]
        if ($cover) { $current.cover = $cover }
      }
      $lastText = $text
    } else {
      $lastText = $null
    }

    $upNext = @(Invoke-Query @"
SELECT s.artist, s.title, s.album FROM queuelist q JOIN songs s ON s.ID = q.songID
WHERE s.$musicOnly ORDER BY q.ID LIMIT $UpNextCount
"@ | ForEach-Object { [ordered]@{ artist = $_[0]; title = $_[1]; album = $_[2] } })

    $body = [ordered]@{ current = $current; upNext = $upNext }

    # Newest songs change rarely: send them once a minute or so.
    if ($cycle % [Math]::Max(1, [int](60 / $IntervalSeconds)) -eq 0) {
      $body.added = @(Invoke-Query @"
SELECT artist, title, album, DATE_FORMAT(date_added, '%Y-%m-%d %H:%i:%s') FROM songs
WHERE $musicOnly AND enabled = 1 ORDER BY date_added DESC LIMIT $AddedCount
"@ | ForEach-Object { [ordered]@{ artist = $_[0]; title = $_[1]; album = $_[2]; addedAt = $_[3] } })
    }

    $json = $body | ConvertTo-Json -Depth 5 -Compress
    Invoke-RestMethod -Uri $endpoint -Method Post -Headers @{ Authorization = "Bearer $Token" } `
      -ContentType "application/json; charset=utf-8" -Body ([System.Text.Encoding]::UTF8.GetBytes($json)) -TimeoutSec 20 | Out-Null
  } catch {
    Write-Warning "$(Get-Date -Format HH:mm:ss) $($_.Exception.Message)"
    # Retry the cover next time if the upload failed.
    $lastText = $null
  }
  $cycle++
  Start-Sleep -Seconds $IntervalSeconds
}
