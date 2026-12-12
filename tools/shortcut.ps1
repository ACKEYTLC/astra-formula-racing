$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$folder = Join-Path $root 'Astra'
Add-Type -AssemblyName System.Drawing
$bmp = [System.Drawing.Bitmap]::new(256,256)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([System.Drawing.Color]::FromArgb(10,17,29))
$orange = [System.Drawing.SolidBrush]::new([System.Drawing.Color]::FromArgb(255,73,32))
function New-LogoPoint($x,$y){[System.Drawing.Point]::new($x,$y)}
$g.FillPolygon($orange,[System.Drawing.Point[]]@((New-LogoPoint 12 188),(New-LogoPoint 118 68),(New-LogoPoint 165 68),(New-LogoPoint 61 188)))
$g.FillPolygon($orange,[System.Drawing.Point[]]@((New-LogoPoint 81 188),(New-LogoPoint 177 72),(New-LogoPoint 242 188),(New-LogoPoint 190 188),(New-LogoPoint 171 151),(New-LogoPoint 139 188)))
$g.Dispose()
$png = [System.IO.MemoryStream]::new()
$bmp.Save($png,[System.Drawing.Imaging.ImageFormat]::Png)
$path = Join-Path $root 'assets\Astra.ico'
$stream = [System.IO.File]::Create($path)
$bw = [System.IO.BinaryWriter]::new($stream)
$bw.Write([byte[]](0,0,1,0,1,0,0,0,0,0,1,0,32,0))
$bw.Write([int]$png.Length)
$bw.Write([int]22)
$bw.Write($png.ToArray())
$bw.Close()
$png.Dispose()
$bmp.Dispose()
$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $root '启动 ASTRA 赛车.lnk'))
$shortcut.TargetPath = Join-Path $folder 'Astra.exe'
$shortcut.WorkingDirectory = $folder
$shortcut.IconLocation = "$path,0"
$shortcut.Save()
