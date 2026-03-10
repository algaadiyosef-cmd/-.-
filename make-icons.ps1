Add-Type -AssemblyName System.Drawing

New-Item -ItemType Directory -Force -Path ".\icons" | Out-Null

function Create-Icon($size) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::Transparent)

    # Background rounded rect - dark green
    $bg = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 7, 94, 84))
    $r = [int]($size * 0.18)
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.AddArc(0, 0, $r*2, $r*2, 180, 90)
    $p.AddArc($size-$r*2, 0, $r*2, $r*2, 270, 90)
    $p.AddArc($size-$r*2, $size-$r*2, $r*2, $r*2, 0, 90)
    $p.AddArc(0, $size-$r*2, $r*2, $r*2, 90, 90)
    $p.CloseFigure()
    $g.FillPath($bg, $p)

    # White chat bubble
    $wb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::White)
    $bx = [int]($size * 0.18)
    $by = [int]($size * 0.22)
    $bw = [int]($size * 0.64)
    $bh = [int]($size * 0.42)
    $br2 = [int]($size * 0.09)
    $bp = New-Object System.Drawing.Drawing2D.GraphicsPath
    $bp.AddArc($bx, $by, $br2*2, $br2*2, 180, 90)
    $bp.AddArc($bx+$bw-$br2*2, $by, $br2*2, $br2*2, 270, 90)
    $bp.AddArc($bx+$bw-$br2*2, $by+$bh-$br2*2, $br2*2, $br2*2, 0, 90)
    $bp.AddArc($bx, $by+$bh-$br2*2, $br2*2, $br2*2, 90, 90)
    $bp.CloseFigure()
    $g.FillPath($wb, $bp)

    # Dark dots
    $dc = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 7, 94, 84))
    $ds = [int]($size * 0.08)
    $dy = [int]($by + $bh/2 - $ds/2)
    $g.FillEllipse($dc, [int]($size*0.30), $dy, $ds, $ds)
    $g.FillEllipse($dc, [int]($size*0.46), $dy, $ds, $ds)
    $g.FillEllipse($dc, [int]($size*0.62), $dy, $ds, $ds)

    # Accent green circle bottom-right
    $ac = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(255, 37, 211, 102))
    $as2 = [int]($size * 0.22)
    $g.FillEllipse($ac, $size-$as2-[int]($size*0.08), $size-$as2-[int]($size*0.08), $as2, $as2)

    $g.Dispose()
    $path = ".\icons\icon-$size.png"
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
    Write-Host "Created: $path"
}

@(72, 96, 128, 144, 152, 192, 384, 512) | ForEach-Object { Create-Icon $_ }
Write-Host ""
Write-Host "All icons created successfully!" -ForegroundColor Green
