Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$assets = Join-Path $root 'assets'
$canvas = 1024

function New-SolidBrush {
    param([string]$Hex)
    return New-Object System.Drawing.SolidBrush ([System.Drawing.ColorTranslator]::FromHtml($Hex))
}

function New-GradientBrush {
    param([float]$X, [float]$Y, [float]$W, [float]$H, [string]$From, [string]$To, [float]$Angle = 45)
    $rect = New-Object System.Drawing.RectangleF($X, $Y, $W, $H)
    return New-Object System.Drawing.Drawing2D.LinearGradientBrush(
        $rect,
        [System.Drawing.ColorTranslator]::FromHtml($From),
        [System.Drawing.ColorTranslator]::FromHtml($To),
        $Angle
    )
}

# Builds the Rupee glyph as a vector path centred on the given point.
function New-RupeePath {
    param([float]$CenterX, [float]$CenterY, [float]$FontSize)
    $family = New-Object System.Drawing.FontFamily('Segoe UI')
    $format = New-Object System.Drawing.StringFormat
    $format.Alignment = [System.Drawing.StringAlignment]::Center
    $format.LineAlignment = [System.Drawing.StringAlignment]::Center
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddString(
        [string][char]0x20B9,
        $family,
        [int][System.Drawing.FontStyle]::Bold,
        $FontSize,
        [System.Drawing.PointF]::new(0, 0),
        $format
    )
    $bounds = $path.GetBounds()
    $matrix = New-Object System.Drawing.Drawing2D.Matrix
    $matrix.Translate(
        ($CenterX - ($bounds.X + $bounds.Width / 2)),
        ($CenterY - ($bounds.Y + $bounds.Height / 2))
    )
    $path.Transform($matrix)
    $matrix.Dispose()
    $format.Dispose()
    $family.Dispose()
    return $path
}

# Applies the design-space transform (1024 canvas, uniform scale about centre).
function Set-MarkTransform {
    param([System.Drawing.Graphics]$G, [float]$Scale)
    $G.TranslateTransform(($canvas / 2), ($canvas / 2))
    $G.ScaleTransform($Scale, $Scale)
    $G.TranslateTransform(-($canvas / 2), -($canvas / 2))
}

# New "Split Coin" mark: a lighter back coin peeking behind a deep emerald
# coin carrying the Rupee glyph, plus a small accent dot. Shared expenses are
# represented by the two overlapping coins.
function Add-ColorMark {
    param([System.Drawing.Graphics]$G, [float]$Scale)
    $state = $G.Save()
    Set-MarkTransform $G $Scale
    $G.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias

    # Back coin (top-right): light mint gradient.
    $backBrush = New-GradientBrush -X 478 -Y 202 -W 340 -H 340 -From '#B6F9E1' -To '#56E8B1'
    $G.FillEllipse($backBrush, 478, 202, 340, 340)
    $backBrush.Dispose()

    # Front coin (bottom-left): signature emerald gradient.
    $frontBrush = New-GradientBrush -X 214 -Y 314 -W 476 -H 476 -From '#3DDC97' -To '#1FA871'
    $G.FillEllipse($frontBrush, 214, 314, 476, 476)
    $frontBrush.Dispose()

    # Subtle inset ring for a coin edge.
    $ringColor = [System.Drawing.Color]::FromArgb(34, 4, 37, 26)
    $ringPen = New-Object System.Drawing.Pen($ringColor, 14)
    $G.DrawEllipse($ringPen, 238, 338, 428, 428)
    $ringPen.Dispose()

    # Rupee glyph in ink.
    $glyph = New-RupeePath -CenterX 452 -CenterY 556 -FontSize 315
    $inkBrush = New-SolidBrush '#04251A'
    $G.FillPath($inkBrush, $glyph)
    $inkBrush.Dispose()
    $glyph.Dispose()

    # Accent dot (bottom-right).
    $dotBrush = New-SolidBrush '#3DDC97'
    $G.FillEllipse($dotBrush, 676, 666, 48, 48)
    $dotBrush.Dispose()

    $G.Restore($state)
}

# White silhouette of the mark with the Rupee glyph cut out, used for Android
# themed icons and the notification icon.
function Add-MonochromeMark {
    param([System.Drawing.Graphics]$G, [float]$Scale)
    $state = $G.Save()
    Set-MarkTransform $G $Scale
    $G.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $white = New-SolidBrush '#FFFFFF'

    # Back coin solid.
    $G.FillEllipse($white, 478, 202, 340, 340)

    # Front coin with the Rupee glyph punched out (Alternate fill).
    $coin = New-Object System.Drawing.Drawing2D.GraphicsPath
    $coin.FillMode = [System.Drawing.Drawing2D.FillMode]::Alternate
    $coin.AddEllipse(214, 314, 476, 476)
    $glyph = New-RupeePath -CenterX 452 -CenterY 556 -FontSize 315
    $coin.AddPath($glyph, $false)
    $G.FillPath($white, $coin)

    # Accent dot.
    $G.FillEllipse($white, 676, 666, 48, 48)

    $glyph.Dispose()
    $coin.Dispose()
    $white.Dispose()
    $G.Restore($state)
}

function Save-Mark {
    param(
        [int]$Size,
        [string]$Path,
        [bool]$InkBackground,
        [float]$MarkScale = 1.0,
        [bool]$Monochrome = $false
    )
    # Always draw at 1024 then downsample so tiny icons stay crisp.
    $bmp = New-Object System.Drawing.Bitmap($canvas, $canvas)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.Clear([System.Drawing.Color]::Transparent)

    if ($InkBackground) {
        $g.Clear([System.Drawing.ColorTranslator]::FromHtml('#0B0D12'))
    }

    if ($Monochrome) {
        Add-MonochromeMark -G $g -Scale $MarkScale
    } else {
        Add-ColorMark -G $g -Scale $MarkScale
    }

    if ($Size -eq $canvas) {
        $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    } else {
        $out = New-Object System.Drawing.Bitmap($Size, $Size)
        $og = [System.Drawing.Graphics]::FromImage($out)
        $og.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $og.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $og.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $og.CompositingMode = [System.Drawing.Drawing2D.CompositingMode]::SourceCopy
        $og.DrawImage(
            $bmp,
            [System.Drawing.Rectangle]::new(0, 0, $Size, $Size),
            [System.Drawing.Rectangle]::new(0, 0, $canvas, $canvas),
            [System.Drawing.GraphicsUnit]::Pixel
        )
        $out.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
        $og.Dispose()
        $out.Dispose()
    }

    $g.Dispose()
    $bmp.Dispose()
}

Save-Mark -Size 1024 -Path (Join-Path $assets 'icon.png') -InkBackground $true
Save-Mark -Size 512 -Path (Join-Path $assets 'play-store-icon.png') -InkBackground $true
Save-Mark -Size 48 -Path (Join-Path $assets 'favicon.png') -InkBackground $true
Save-Mark -Size 512 -Path (Join-Path $assets 'splash-icon.png') -InkBackground $false -MarkScale 0.92
Save-Mark -Size 1024 -Path (Join-Path $assets 'adaptive-icon-foreground.png') -InkBackground $false -MarkScale 1.0
Save-Mark -Size 1024 -Path (Join-Path $assets 'adaptive-icon-monochrome.png') -InkBackground $false -Monochrome $true -MarkScale 1.0

$background = New-Object System.Drawing.Bitmap($canvas, $canvas)
$bg = [System.Drawing.Graphics]::FromImage($background)
$bg.Clear([System.Drawing.ColorTranslator]::FromHtml('#0B0D12'))
$background.Save((Join-Path $assets 'adaptive-icon-background.png'), [System.Drawing.Imaging.ImageFormat]::Png)
$bg.Dispose()
$background.Dispose()

Save-Mark -Size 96 -Path (Join-Path $assets 'notification-icon.png') -InkBackground $false -Monochrome $true -MarkScale 1.15

Write-Host 'Brand assets generated in assets/'
