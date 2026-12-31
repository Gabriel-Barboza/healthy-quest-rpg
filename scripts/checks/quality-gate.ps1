<#
.SYNOPSIS
  Deterministic Quality Gate for Healthy Quest RPG (ADD / SDLC).
  Checks:
    1. Zero OS emojis across Web (HTML/JS) and Android (Kotlin/XML).
    2. 5-Widget structural parity (Web + Android 4x4 & 4x2 + sw.js precache).
    3. Service Worker CACHE_NAME presence and Android versionCode/versionName metadata.
#>
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$errors = New-Object System.Collections.Generic.List[string]

Write-Output "=== HEALTHY QUEST RPG — QUALITY GATE ==="

# 1. Zero OS Emoji check (surrogate pairs U+1F000..U+1FAFF + common pictographs U+2600..U+27BF except standard arrows/symbols)
$emojiRegex = [regex]'[\uD83C-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u26FF\u2702-\u27B0]'
$scanFiles = @()
$scanFiles += Get-ChildItem -Path $root -Filter "*.html" -File
$scanFiles += Get-ChildItem -Path (Join-Path $root "src") -Filter "*.js" -File -ErrorAction SilentlyContinue
$scanFiles += Get-ChildItem -Path (Join-Path $root "android\app\src\main") -Include "*.kt","*.xml" -Recurse -File -ErrorAction SilentlyContinue

$emojiHits = 0
foreach ($f in $scanFiles) {
  # Exclude bestiario.html only if legacy, otherwise check everything
  $lines = [System.IO.File]::ReadAllLines($f.FullName, [System.Text.UTF8Encoding]::new($false))
  for ($i = 0; $i -lt $lines.Length; $i++) {
    $line = $lines[$i]
    # Allow math/UI symbols like infinity (U+221E), arrows, stars only if outside emoji range; regex targets pictographs/surrogates
    if ($emojiRegex.IsMatch($line)) {
      $rel = $f.FullName.Substring($root.Length + 1)
      $errors.Add("EMOJI_DETECTED: ${rel}:$($i + 1)")
      $emojiHits++
    }
  }
}
Write-Output "[1/3] Zero-Emoji Scan: $($scanFiles.Count) files checked, $emojiHits violations."

# 2. 5-Widget Structural Parity (Web + Android 4x4 & 4x2 + sw.js)
$requiredWidgets = @(
  "widget-missions.html",
  "widget-royal.html",
  "widget-royal-group.html",
  "widget-workout.html",
  "widget-water.html",
  "android\app\src\main\res\layout\widget_missions.xml",
  "android\app\src\main\res\layout\widget_missions_compact.xml",
  "android\app\src\main\res\layout\widget_royal.xml",
  "android\app\src\main\res\layout\widget_royal_compact.xml",
  "android\app\src\main\res\layout\widget_royal_group.xml",
  "android\app\src\main\res\layout\widget_royal_group_compact.xml",
  "android\app\src\main\res\layout\widget_workout.xml",
  "android\app\src\main\res\layout\widget_workout_compact.xml",
  "android\app\src\main\res\layout\widget_water.xml",
  "android\app\src\main\res\layout\widget_water_compact.xml"
)
$missingWidgets = 0
foreach ($w in $requiredWidgets) {
  $full = Join-Path $root $w
  if (-not (Test-Path $full -PathType Leaf)) {
    $errors.Add("MISSING_WIDGET_FILE: $w")
    $missingWidgets++
  }
}

$swPath = Join-Path $root "sw.js"
$swContent = [System.IO.File]::ReadAllText($swPath)
foreach ($webW in @("widget-missions.html", "widget-royal.html", "widget-royal-group.html", "widget-workout.html", "widget-water.html")) {
  if ($swContent -notmatch [regex]::Escape($webW)) {
    $errors.Add("SW_MISSING_WIDGET: $webW not listed in sw.js ASSETS")
    $missingWidgets++
  }
}
Write-Output "[2/3] 5-Widget Parity Check: $($requiredWidgets.Count) files + sw.js verified, $missingWidgets issues."

# 3. Cache & APK Metadata Check
if ($swContent -match "const CACHE_NAME\s*=\s*'([^']+)'") {
  Write-Output "[3/3] Service Worker CACHE_NAME: $($Matches[1])"
} else {
  $errors.Add("SW_INVALID_CACHE_NAME: Could not parse CACHE_NAME in sw.js")
}

$gradlePath = Join-Path $root "android\app\build.gradle.kts"
if (Test-Path $gradlePath) {
  $gradle = [System.IO.File]::ReadAllText($gradlePath)
  $vc = if ($gradle -match "versionCode\s*=\s*(\d+)") { $Matches[1] } else { "?" }
  $vn = if ($gradle -match 'versionName\s*=\s*"([^"]+)"') { $Matches[1] } else { "?" }
  Write-Output "      Android APK Version: v$vn (versionCode=$vc)"
}

if ($errors.Count -gt 0) {
  Write-Output ""
  Write-Output "QUALITY_GATE_FAIL ($($errors.Count) issues):"
  foreach ($e in $errors) { Write-Output " - $e" }
  exit 1
}

Write-Output ""
Write-Output "QUALITY_GATE_PASS"
exit 0
