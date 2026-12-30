# Chromogen Studio for macOS

Aplikasi desktop **macOS** untuk edit foto berbasis emulasi film analog (*film-emulation darkroom*) dengan engine **WebGL2 GPU multi-pass real-time**, terinspirasi dari **Chromogen**.

## Fitur Utama

- **13 Film Stocks + 3 Varian (`Standard`, `Warm`, `II`)**: `Neutral`, `Nocta 500T`, `Aureon 100`, `Aurex 400`, `Solia 200`, `Cira 200`, `Meridian 250`, `Viridia 250`, `Verel 400`, `Sevra 400`, `Vesper 400`, `Argent 400` (B&W + Optical Lens Filter & Darkroom Toner), `Prisma`.
- **Film Gate & Darkroom Emulsion**: Kontrol `Stock Amount`, toggle `Texture / Grading / Print / Scan`, `Optical Density Film Grain`, `Linear-Light Halation`, `Shot Exposure (-2..+2 EV)`, dan `Push / Pull Development (Pull -2 sampai Push +3)`.
- **33 Efek Darkroom & Lensa Lengkap**:
  - **Motion Blur (`Linear`, `Zoom`, `Spin`)** lengkap dengan **Interactive Brush Mask (`Erase` / `Restore`)** langsung di atas kanvas untuk menghapus blur dari subjek (seperti di demo video).
  - **Crystal Filter** (`Wedge`, `Split`, `Triangle`, `Square`, `Hexagon`, `Core`) lengkap dengan **overlay geometris interaktif yang bisa digeser** + kontrol `Angle`, `Size`, `Spread`, `Feather`, `Amount`, `Rainbow` (chromatic dispersion), `Softness`, `Center X/Y`, `Tilt X/Y`.
  - **Light Leak** (`Edge Fog`, `Warm Burn`, `Crimson Leak`, `Amber Streak`, `Violet Haze`, `Prism Leak`) + kontrol posisi, rotasi, dan softness.
  - **Camera Looks**: `Digicam`, `Instant Film`, `Super 8`, `VHS`, `Date Stamp`.
  - **Lens & Atmosphere**: `Bloom`, `Subject Glow`, `Relight`, `Dehaze`, `Lens Correction`, `Vignetting`, `Petal Lens`, `Mist Filter`, `Star Filter`, `Streak Filter`, `Prism Filter`, `Textured Glass`.
  - **Color, Detail & Print**: `Invert/Solarize`, `Thermal`, `Detail`, `Acutance`, `AI Denoise`, `Lens Sharpen`, `Gallery/Polaroid Frame`, `35mm Film Border`.
- **Develop & Color**: Live RGB Histogram, `Auto Develop`, White Balance, Zone System Tone, `Anchor Black Point`, Interactive RGB Tone Curve, 8-Channel HSL Colour Map dengan **Solo Colour Isolate**, dan Split Toning.
- **Library (`Browse | Pick | Match`)**: Rating bintang, flag Pick/Reject, Copy/Paste Look antar foto, dan Filmstrip Tray.
- **Native macOS Integration**: Native macOS titlebar (`hiddenInset`), menu bar (`⌘O`, `⌘S`, `⌘E`, `⌘Z`, tahan `Space` untuk Before/After, `\` untuk Split Compare), simpan edit non-destruktif `.chromogen.json` sidecar, dan Export (`JPEG`, `PNG`, `WebP`, `Display P3 / sRGB / Adobe RGB`, Watermark).

## Cara Menjalankan & Build di macOS

```bash
# 1. Install dependencies
npm install

# 2. Jalankan aplikasi desktop macOS (development)
npm run dev:electron

# 3. Build installer macOS (.dmg & .zip untuk Apple Silicon & Intel)
npm run dist:mac
```

Atau langsung download hasil build `.dmg` dari tab **GitHub Actions → Build macOS Installer (.dmg)**!
