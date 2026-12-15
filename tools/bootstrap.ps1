# One-off bootstrap: extract per-page metadata from the existing website/ pages
# and write tools/pages.json. The <main> body of each page stays in website/ and
# is reused verbatim by build.ps1.
#
# Re-run only when pages are added or a title / description / active nav changes.
# NOTE: keep this file ASCII-only. Windows PowerShell 5 reads BOM-less .ps1 files
# as ANSI, so non-ASCII source text breaks parsing.

param(
  [string]$SiteRoot = (Join-Path (Split-Path -Parent $PSScriptRoot) 'website')
)

$ErrorActionPreference = 'Stop'

$navKeys = [ordered]@{
  'index.html'        = 'home'
  'about.html'        = 'about'
  'products.html'     = 'products'
  'applications.html' = 'applications'
  'quality.html'      = 'quality'
  'blog.html'         = 'blog'
  'contact.html'      = 'contact'
}

function Get-PageType([string]$file) {
  if ($file -eq 'index.html')    { return 'home' }
  if ($file -eq 'products.html') { return 'products' }
  if ($file -like 'product-*')   { return 'product' }
  if ($file -in @('applications.html', 'quality.html') -or $file -like 'application-*') { return 'applications' }
  return 'standard'
}

$pages = New-Object System.Collections.ArrayList

Get-ChildItem $SiteRoot -Recurse -Filter *.html | Sort-Object FullName | ForEach-Object {
  $html = [System.IO.File]::ReadAllText($_.FullName)
  $rel  = $_.FullName.Substring($SiteRoot.Length + 1).Replace('\', '/')

  $locale = 'en'
  if ($rel.StartsWith('ru/')) { $locale = 'ru' }
  elseif ($rel.StartsWith('ar/')) { $locale = 'ar' }

  $navStart = $html.IndexOf('<nav id="main-nav"')
  $navEnd   = $html.IndexOf('</nav>', $navStart)
  $navBlock = $html.Substring($navStart, $navEnd - $navStart)

  # enquiry.html is an orphan page: it is reachable only from its own content and
  # carries no active nav item, so fall back to 'none'.
  $current = [regex]::Match($navBlock, '<a href="([^"]+)" aria-current="page">')
  $navKey  = 'none'
  if ($current.Success) {
    $navFile = $current.Groups[1].Value
    if (-not $navKeys.Contains($navFile)) { throw "Unknown nav target $navFile in $rel" }
    $navKey = $navKeys[$navFile]
  }

  $title = [regex]::Match($html, '<title>(.*?)</title>').Groups[1].Value
  $desc  = [regex]::Match($html, '<meta name="description" content="([^"]*)">').Groups[1].Value

  [void]$pages.Add([ordered]@{
    path        = $rel
    locale      = $locale
    pageType    = Get-PageType (Split-Path -Leaf $rel)
    nav         = $navKey
    closing     = $html.Contains('<section class="closing">')
    title       = $title
    description = $desc
  })
}

$out = Join-Path $PSScriptRoot 'pages.json'
[System.IO.File]::WriteAllText($out, ($pages | ConvertTo-Json -Depth 5), (New-Object System.Text.UTF8Encoding($false)))

"Wrote $out ($($pages.Count) pages)"
