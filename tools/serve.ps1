# Minimal static file server so the site can be reviewed over http:// (file:// hides
# some browser behaviour and blocks the browser tooling).
#   powershell -File serve.ps1 -Port 8765
# Keep ASCII-only: Windows PowerShell 5 treats BOM-less .ps1 files as ANSI.

param(
  [int]$Port = 8765,
  [string]$SiteRoot = (Join-Path (Split-Path -Parent $PSScriptRoot) 'website')
)

$ErrorActionPreference = 'Stop'

$types = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'text/javascript; charset=utf-8'
  '.png'  = 'image/png'
  '.webp' = 'image/webp'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.svg'  = 'image/svg+xml'
  '.ico'  = 'image/x-icon'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $SiteRoot at http://localhost:$Port/"

while ($listener.IsListening) {
  $context = $listener.GetContext()
  $request = $context.Request
  $response = $context.Response
  try {
    $relative = [Uri]::UnescapeDataString($request.Url.AbsolutePath).TrimStart('/')
    if ([string]::IsNullOrEmpty($relative)) { $relative = 'index.html' }
    if ($relative.EndsWith('/')) { $relative += 'index.html' }
    $full = Join-Path $SiteRoot $relative

    if (-not (Test-Path $full -PathType Leaf)) {
      $body = [System.Text.Encoding]::UTF8.GetBytes('Not found')
      $response.StatusCode = 404
      $response.ContentType = 'text/plain; charset=utf-8'
      $response.OutputStream.Write($body, 0, $body.Length)
    }
    else {
      $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
      $response.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
      $bytes = [System.IO.File]::ReadAllBytes($full)
      $response.ContentLength64 = $bytes.Length
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
    }
  }
  catch {
    $response.StatusCode = 500
  }
  finally {
    $response.OutputStream.Close()
  }
}
