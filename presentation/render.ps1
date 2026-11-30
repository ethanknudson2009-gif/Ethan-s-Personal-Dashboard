# Opens the deck in PowerPoint and exports every slide as a PNG (for checking the look)
# and the whole deck as a PDF backup.  Usage: powershell -File render.ps1 [outDir]
param([string]$OutDir = "$PSScriptRoot\render")
$deck = Join-Path $PSScriptRoot "dashboard.pptx"
New-Item -ItemType Directory -Force $OutDir | Out-Null
Get-ChildItem $OutDir -Filter *.png | Remove-Item -Force
$app = New-Object -ComObject PowerPoint.Application
try {
  # ReadOnly, Untitled, no window
  $pres = $app.Presentations.Open($deck, -1, 0, 0)
  foreach ($s in $pres.Slides) {
    $s.Export((Join-Path $OutDir ("slide{0:D2}.png" -f $s.SlideIndex)), "PNG", 1600, 900)
  }
  $pres.SaveAs((Join-Path $PSScriptRoot "dashboard.pdf"), 32)
  "slides: " + $pres.Slides.Count
  $pres.Close()
} finally {
  $app.Quit()
}
