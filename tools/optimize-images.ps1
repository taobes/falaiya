# Converts the raster images in website/assets to WebP, down-samples the ones that
# are shipped far larger than they are displayed, and regenerates the small PNG
# favicon and the JPEG social card.
#
#   powershell -File optimize-images.ps1 -Cwebp C:\path\to\cwebp.exe
#   powershell -File optimize-images.ps1 -Cwebp ... -RemoveOriginals
#
# Requires cwebp (libwebp). Download the Windows build from
# https://storage.googleapis.com/downloads.webmproject.org/releases/webp/
# and pass -Cwebp, or put cwebp.exe on PATH.
#
# NOTE: keep this file ASCII-only (see build.ps1 note).

param(
  [string]$Assets = (Join-Path (Split-Path -Parent $PSScriptRoot) 'website\assets'),
  [string]$Cwebp = 'cwebp.exe',
  [int]$Quality = 85,
  [switch]$RemoveOriginals
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

if (-not (Test-Path $Cwebp)) {
  $found = Get-Command $Cwebp -ErrorAction SilentlyContinue
  if (-not $found) { throw "cwebp not found: $Cwebp" }
  $Cwebp = $found.Source
}

# Width = 0 keeps the source width. Only images shipped much wider than their
# rendered size are down-sampled; the rest keep their exact pixel dimensions.
$rules = @(
  @{ name = 'banner-food-applications.png';   width = 1920; quality = 85 },
  @{ name = 'banner-ingredient-display.png';  width = 1920; quality = 85 },
  @{ name = 'banner-pilot-processing.png';    width = 1920; quality = 85 },
  @{ name = 'banner-quality.png';             width = 1920; quality = 85 },
  @{ name = 'banner-research.png';            width = 1920; quality = 85 },
  @{ name = 'sugar-esters-illustration.png';  width = 1200; quality = 85 },
  @{ name = 'falaiya-logo.png';               width = 360;  quality = 90 },
  @{ name = 'csl.jpg';                        width = 1200; quality = 85 },
  @{ name = 'lecithin-catalogue.jpg';         width = 1200; quality = 85 },
  @{ name = 'gms.jpg';                        width = 1200; quality = 85 }
)

$totalBefore = 0
$totalAfter  = 0
$report = New-Object System.Collections.ArrayList

$photos = Get-ChildItem (Join-Path $Assets '*') -File -Include *.jpg,*.jpeg,*.png
foreach ($file in $photos) {
  if ($file.Name -eq 'favicon.png' -or $file.Name -eq 'og-banner.jpg') { continue }

  $rule = $rules | Where-Object { $_.name -eq $file.Name } | Select-Object -First 1
  $width = 0
  $quality = $Quality
  if ($rule) { $width = $rule.width; $quality = $rule.quality }

  $target = Join-Path $Assets ([IO.Path]::GetFileNameWithoutExtension($file.Name) + '.webp')
  $cli = @('-quiet', '-q', "$quality", '-m', '6', '-sharp_yuv', '-metadata', 'none')
  if ($width -gt 0) { $cli += @('-resize', "$width", '0') }
  $cli += @($file.FullName, '-o', $target)

  & $Cwebp @cli
  if ($LASTEXITCODE -ne 0) { throw "cwebp failed for $($file.Name)" }

  $after = (Get-Item $target).Length
  $totalBefore += $file.Length
  $totalAfter  += $after
  [void]$report.Add([pscustomobject]@{
    Source = $file.Name
    Before = [math]::Round($file.Length / 1KB, 1)
    After  = [math]::Round($after / 1KB, 1)
    Ratio  = [math]::Round(100 * $after / $file.Length)
  })
}

# Small PNG favicon: the shipped logo is 2172 px wide but is displayed at 180 px.
$logo = [System.Drawing.Image]::FromFile((Join-Path $Assets 'falaiya-logo.png'))
try {
  $fav = New-Object System.Drawing.Bitmap 180, 60
  $g = [System.Drawing.Graphics]::FromImage($fav)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($logo, 0, 0, 180, 60)
  $g.Dispose()
  $fav.Save((Join-Path $Assets 'favicon.png'), [System.Drawing.Imaging.ImageFormat]::Png)
  $fav.Dispose()
}
finally { $logo.Dispose() }

# JPEG social card: link-preview crawlers are still more reliable with JPEG than WebP.
$banner = [System.Drawing.Image]::FromFile((Join-Path $Assets 'banner-food-applications.png'))
try {
  $ogW = 1200
  $ogH = [int][math]::Round($banner.Height * ($ogW / $banner.Width))
  $og = New-Object System.Drawing.Bitmap $ogW, $ogH
  $g = [System.Drawing.Graphics]::FromImage($og)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($banner, 0, 0, $ogW, $ogH)
  $g.Dispose()
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
  $params = New-Object System.Drawing.Imaging.EncoderParameters 1
  $params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 85
  $og.Save((Join-Path $Assets 'og-banner.jpg'), $codec, $params)
  $og.Dispose()
  Write-Host ("og-banner.jpg  {0}x{1}" -f $ogW, $ogH)
}
finally { $banner.Dispose() }

$report | Sort-Object Before -Descending | Format-Table -AutoSize | Out-String | Write-Host
Write-Host ("Raster: {0} files, {1} MB -> {2} MB ({3}%)" -f $report.Count, [math]::Round($totalBefore / 1MB, 2), [math]::Round($totalAfter / 1MB, 2), [math]::Round(100 * $totalAfter / $totalBefore))

if ($RemoveOriginals) {
  foreach ($file in $photos) {
    if ($file.Name -eq 'favicon.png' -or $file.Name -eq 'og-banner.jpg') { continue }
    Remove-Item $file.FullName
  }
  $size = (Get-ChildItem $Assets -File | Measure-Object Length -Sum).Sum
  Write-Host ("assets/ now {0} files, {1} MB" -f (Get-ChildItem $Assets -File).Count, [math]::Round($size / 1MB, 2))
}
