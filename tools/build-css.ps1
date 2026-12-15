# Rebuilds website/assets/site.css from the layer stylesheets in tools/css-src.
#
#   powershell -File build-css.ps1 -Report   # list what would be dropped, write nothing
#   powershell -File build-css.ps1           # write site.css and site-applications.css
#
# The layer files live in tools/css-src so that website/assets only contains the
# two stylesheets the pages actually request. Edit the layer files, then re-run
# this script; do not edit the generated site.css / site-applications.css.
#
# Why: the shipped cascade grew layer by layer (styles, social-links, banner-carousel,
# ui-refinement, client-preview, language-switch, product-refinement,
# product-sidebar-grouped, locale-parity). Later layers restate properties that
# earlier layers already set, and some selectors are no longer used by any page.
# This script concatenates the layers in their exact load order, drops the
# selectors that cannot match and the declarations that a later declaration
# always overrides, and writes one stylesheet per page family.
#
# Cascade safety rules:
#   * rules keep their original order, only redundant ones are removed
#   * a declaration is only dropped when a later declaration of the same property
#     exists for every selector in its selector list, in a file that every page
#     loading the current file also loads
#   * application-image-layout.css stays a separate file because it is loaded by
#     the application family only
#
# NOTE: keep this file ASCII-only (see build.ps1 note).

param(
  [string]$Source = (Join-Path $PSScriptRoot 'css-src'),
  [string]$Assets = (Join-Path (Split-Path -Parent $PSScriptRoot) 'website\assets'),
  [string]$SiteRoot = (Join-Path (Split-Path -Parent $PSScriptRoot) 'website'),
  [switch]$Report
)

$ErrorActionPreference = 'Stop'

# Load order per page family, mirroring the <link> order the pages used to ship.
$layers = @(
  @{ file = 'styles.css';                pages = @('all') },
  @{ file = 'social-links.css';          pages = @('all') },
  @{ file = 'banner-carousel.css';       pages = @('home') },
  @{ file = 'ui-refinement.css';         pages = @('all') },
  @{ file = 'product-refinement.css';    pages = @('products', 'product') },
  @{ file = 'product-sidebar-grouped.css'; pages = @('product') },
  @{ file = 'client-preview.css';        pages = @('all') },
  @{ file = 'language-switch.css';       pages = @('all') },
  @{ file = 'locale-parity.css';         pages = @('localized') },
  @{ file = 'locale-rtl.css';            pages = @('localized') },
  @{ file = 'application-image-layout.css'; pages = @('applications') }
)

$applicationLayer = 'application-image-layout.css'

function Read-Css([string]$path) {
  $text = [System.IO.File]::ReadAllText($path)
  return [regex]::Replace($text, '(?s)/\*.*?\*/', '')
}

function Split-TopLevel([string]$text, [char]$separator) {
  # Split on a separator that is not inside quotes or parentheses.
  $parts = New-Object System.Collections.ArrayList
  $buf = New-Object System.Text.StringBuilder
  $depth = 0
  $quote = [char]0
  for ($i = 0; $i -lt $text.Length; $i++) {
    $c = $text[$i]
    if ($quote -ne [char]0) {
      [void]$buf.Append($c)
      if ($c -eq $quote) { $quote = [char]0 }
      continue
    }
    if ($c -eq '"' -or $c -eq "'") { $quote = $c; [void]$buf.Append($c); continue }
    if ($c -eq '(') { $depth++; [void]$buf.Append($c); continue }
    if ($c -eq ')') { $depth--; [void]$buf.Append($c); continue }
    if ($c -eq $separator -and $depth -eq 0) { [void]$parts.Add($buf.ToString()); [void]$buf.Clear(); continue }
    [void]$buf.Append($c)
  }
  [void]$parts.Add($buf.ToString())
  return $parts
}

function Find-BlockEnd([string]$text, [int]$open) {
  # Index of the '}' that closes the '{' at $open.
  $depth = 0
  $quote = [char]0
  for ($i = $open; $i -lt $text.Length; $i++) {
    $c = $text[$i]
    if ($quote -ne [char]0) { if ($c -eq $quote) { $quote = [char]0 }; continue }
    if ($c -eq '"' -or $c -eq "'") { $quote = $c; continue }
    if ($c -eq '{') { $depth++; continue }
    if ($c -eq '}') { $depth--; if ($depth -eq 0) { return $i } }
  }
  throw 'Unbalanced braces'
}

$rules = New-Object System.Collections.ArrayList
$droppedSelectors = New-Object System.Collections.ArrayList
$droppedDecls = 0

function Parse-Block([string]$text, [string]$media, [string]$source) {
  $i = 0
  while ($i -lt $text.Length) {
    $open = -1
    $quote = [char]0
    for ($j = $i; $j -lt $text.Length; $j++) {
      $c = $text[$j]
      if ($quote -ne [char]0) { if ($c -eq $quote) { $quote = [char]0 }; continue }
      if ($c -eq '"' -or $c -eq "'") { $quote = $c; continue }
      if ($c -eq '{') { $open = $j; break }
    }
    if ($open -lt 0) { break }
    $prelude = $text.Substring($i, $open - $i).Trim()
    $close = Find-BlockEnd $text $open
    $body = $text.Substring($open + 1, $close - $open - 1)
    if ($prelude.StartsWith('@media')) {
      $inner = $media
      $query = $prelude.Substring(6).Trim()
      if ($inner) { $inner = "$inner and $query" } else { $inner = $query }
      Parse-Block $body $inner $source
    }
    else {
      $selectors = (Split-TopLevel $prelude ',') | ForEach-Object { $_.Trim() } | Where-Object { $_ }
      [void]$rules.Add([pscustomobject]@{
        id        = $rules.Count
        media     = $media
        selectors = @($selectors)
        decls     = @(Get-Declarations $body)
        source    = $source
      })
    }
    $i = $close + 1
  }
}

function Get-Declarations([string]$body) {
  $out = New-Object System.Collections.ArrayList
  foreach ($piece in (Split-TopLevel $body ';')) {
    $item = $piece.Trim()
    if (-not $item) { continue }
    $colon = -1
    $quote = [char]0
    for ($k = 0; $k -lt $item.Length; $k++) {
      $c = $item[$k]
      if ($quote -ne [char]0) { if ($c -eq $quote) { $quote = [char]0 }; continue }
      if ($c -eq '"' -or $c -eq "'") { $quote = $c; continue }
      if ($c -eq ':') { $colon = $k; break }
    }
    if ($colon -lt 1) { continue }
    $prop = $item.Substring(0, $colon).Trim().ToLowerInvariant()
    $value = $item.Substring($colon + 1).Trim()
    [void]$out.Add([pscustomobject]@{ prop = $prop; value = $value })
  }
  return $out
}

foreach ($layer in $layers) {
  Parse-Block (Read-Css (Join-Path $Source $layer.file)) '' $layer.file
}

# ---- dead selector removal -------------------------------------------------
$corpus = New-Object System.Text.StringBuilder
foreach ($html in Get-ChildItem (Join-Path $SiteRoot '*.html'), (Join-Path $SiteRoot 'ru\*.html'), (Join-Path $SiteRoot 'ar\*.html')) {
  [void]$corpus.Append([System.IO.File]::ReadAllText($html.FullName))
}
foreach ($js in Get-ChildItem (Join-Path $Assets '*.js')) {
  [void]$corpus.Append([System.IO.File]::ReadAllText($js.FullName))
}
$corpusText = $corpus.ToString()

# Class names assembled in JavaScript (for example 'social-mark-' + network.key)
# never appear in full in the markup, so keep every name that starts with a
# prefix the scripts build dynamically.
$dynamicPrefixes = New-Object System.Collections.ArrayList
foreach ($match in [regex]::Matches($corpusText, "['`"]([A-Za-z][A-Za-z0-9_ -]*-)['`"]")) {
  $literal = $match.Groups[1].Value.Trim()
  $token = ($literal -split '\s+')[-1]
  if ($token -and -not $dynamicPrefixes.Contains($token)) { [void]$dynamicPrefixes.Add($token) }
}

function Test-DynamicClass([string]$name) {
  foreach ($prefix in $dynamicPrefixes) {
    if ($name.StartsWith($prefix, [StringComparison]::Ordinal)) { return $true }
  }
  return $false
}

foreach ($rule in $rules) {
  $kept = New-Object System.Collections.ArrayList
  foreach ($selector in $rule.selectors) {
    $tokens = [regex]::Matches($selector, '[.#][A-Za-z0-9_-]+')
    $dead = $false
    foreach ($token in $tokens) {
      $name = $token.Value.Substring(1)
      if ($corpusText.IndexOf($name, [StringComparison]::Ordinal) -lt 0 -and -not (Test-DynamicClass $name)) { $dead = $true; break }
    }
    if ($dead) { [void]$droppedSelectors.Add("$($rule.source) :: $selector") }
    else { [void]$kept.Add($selector) }
  }
  $rule.selectors = @($kept)
}

# ---- redundant declaration removal ----------------------------------------
# pages(file) as a set key; 'all' covers every page, 'localized' only ru/ar.
$pageSets = @{}
foreach ($layer in $layers) { $pageSets[$layer.file] = @($layer.pages) }
function Test-Subset([string]$a, [string]$b) {
  if ($a -eq $b) { return $true }
  if ($b -eq 'all') { return $true }
  if ($a -eq 'localized' -and $b -eq 'all') { return $true }
  return $false
}

$occurrences = New-Object System.Collections.ArrayList
foreach ($rule in $rules) {
  foreach ($selector in $rule.selectors) {
    $d = 0
    foreach ($decl in $rule.decls) {
      [void]$occurrences.Add([pscustomobject]@{
        key = ($rule.media + '|' + $selector + '|' + $decl.prop)
        rule = $rule.id
        decl = $d
        source = $rule.source
        media = $rule.media
      })
      $d++
    }
  }
}

$byKey = @{}
foreach ($occ in $occurrences) {
  if (-not $byKey.ContainsKey($occ.key)) { $byKey[$occ.key] = New-Object System.Collections.ArrayList }
  [void]$byKey[$occ.key].Add($occ)
}

$remove = @{}
foreach ($occ in $occurrences) {
  foreach ($later in $byKey[$occ.key]) {
    if ($later.rule -le $occ.rule) { continue }
    if (Test-Subset $pageSets[$occ.source] $pageSets[$later.source]) {
      $remove["$($occ.rule):$($occ.decl)"] = $true
      break
    }
  }
}

# A declaration written once for a selector list can only go when every selector
# in that list is duplicated later; otherwise dropping it would strip the rule
# from the selectors that have no replacement.
$sharedDecl = @{}
foreach ($rule in $rules) {
  $d = 0
  foreach ($decl in $rule.decls) {
    $id = "$($rule.id):$d"
    $ok = $true
    foreach ($selector in $rule.selectors) {
      $key = $rule.media + '|' + $selector + '|' + $decl.prop
      $found = $false
      foreach ($later in $byKey[$key]) {
        if ($later.rule -le $rule.id) { continue }
        if (Test-Subset $pageSets[$rule.source] $pageSets[$later.source]) { $found = $true; break }
      }
      if (-not $found) { $ok = $false; break }
    }
    if (-not $ok) { $sharedDecl[$id] = $true }
    $d++
  }
}
foreach ($id in @($sharedDecl.Keys)) { $remove.Remove($id) }
$droppedDecls = $remove.Count

foreach ($rule in $rules) {
  if (-not $rule.selectors -or $rule.selectors.Count -eq 0) { continue }
  $keep = New-Object System.Collections.ArrayList
  $d = 0
  foreach ($decl in $rule.decls) {
    if (-not $remove.ContainsKey("$($rule.id):$d")) { [void]$keep.Add($decl) }
    $d++
  }
  $rule.decls = @($keep)
}

# ---- emit ------------------------------------------------------------------
function Write-Sheet([string]$target, [string[]]$sources, [string]$title) {
  $out = New-Object System.Text.StringBuilder
  [void]$out.Append("/* $title`n")
  [void]$out.Append("   Generated by tools/build-css.ps1 from: $($sources -join ', ')`n")
  [void]$out.Append("   Edit the layer files, then re-run the script; do not edit this file. */`n")
  $currentMedia = $null
  $open = $false
  foreach ($rule in $rules) {
    if ($rule.selectors.Count -eq 0) { continue }
    if ($sources -notcontains $rule.source) { continue }
    if (-not $rule.decls.Count) { continue }
    if ($rule.media -ne $currentMedia) {
      if ($open) { [void]$out.Append("}`n") }
      if ($rule.media) { [void]$out.Append("@media $($rule.media){`n") ; $open = $true } else { $open = $false }
      $currentMedia = $rule.media
    }
    $decls = ($rule.decls | ForEach-Object { "$($_.prop):$($_.value)" }) -join ';'
    [void]$out.Append("$($rule.selectors -join ','){$decls}`n")
  }
  if ($open) { [void]$out.Append("}`n") }
  [System.IO.File]::WriteAllText($target, $out.ToString(), (New-Object System.Text.UTF8Encoding($false)))
  Write-Host ("{0}: {1} KB" -f (Split-Path -Leaf $target), [math]::Round((Get-Item $target).Length / 1KB, 1))
}

if ($Report) {
  Write-Host "Dropped selectors ($($droppedSelectors.Count)):"
  $droppedSelectors | ForEach-Object { Write-Host "  $_" }
  Write-Host "Dropped declarations: $droppedDecls"
  exit 0
}

$coreSources = $layers | ForEach-Object { $_.file }
Write-Sheet (Join-Path $Assets 'site.css') $coreSources 'FALAIYA site styles'
Write-Sheet (Join-Path $Assets 'site-applications.css') @($applicationLayer) 'FALAIYA application page styles'

Write-Host "Dropped selectors: $($droppedSelectors.Count), dropped declarations: $droppedDecls"
