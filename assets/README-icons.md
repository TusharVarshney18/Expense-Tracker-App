# Expense Counter brand assets

`icon-concept.svg` is the vector source of truth for the app mark — the
**Split Coin**: a light mint coin peeking out behind the emerald rupee coin,
with a small accent dot, suggesting shared money.

- Ink background `#0B0D12`
- Back coin `#B6F9E1 → #56E8B1`
- Front coin `#3DDC97 → #1FA871` with an ink `#04251A` Rupee glyph
- Accent dot `#3DDC97`

## Exporting the PNGs

Use any SVG renderer (Figma, Inkscape, or `npx @resvg/resvg-js-cli`). Keep the ink background for store icons; keep the background transparent for Android foreground and notification icons.

| File | Size | Notes |
| --- | --- | --- |
| `icon.png` | 1024 × 1024 | Full icon with ink background, no transparency. |
| `play-store-icon.png` | 512 × 512 | Same artwork, flattened, no transparency. |
| `favicon.png` | 48 × 48 | Web favicon. |
| `splash-icon.png` | 512 × 512 | Transparent background, mark only. The splash background is ink. |
| `adaptive-icon-foreground.png` | 1024 × 1024 | Transparent, mark inside the central 66% safe zone. |
| `adaptive-icon-background.png` | 1024 × 1024 | Solid `#0B0D12`. |
| `adaptive-icon-monochrome.png` | 1024 × 1024 | White silhouette with the rupee cut out, for Android themed icons. |
| `notification-icon.png` | 96 × 96 | White silhouette with the rupee cut out, for notifications. |

`scripts/generate-design-assets.ps1` regenerates all of the above on Windows using `System.Drawing`. Run it with:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/generate-design-assets.ps1
```

After replacing icons, rebuild the dev client once so Android picks up the launcher and notification icons. The in-app `BrandMark` (`src/components/BrandMark.tsx`) and the website header mark mirror the same shape; keep them in sync when the logo changes.
