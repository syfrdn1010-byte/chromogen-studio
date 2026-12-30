export interface DetectedFace {
  id: string;
  label: string;
  // Normalized 0..1 coordinates (origin top-left)
  cx: number;
  cy: number;
  rx: number; // half-width
  ry: number; // half-height
  skinCoverage: number; // 0..1 confidence
}

/**
 * Offline client-side Face & Skin Region Detector.
 * Uses YCbCr skin chrominance segmentation + spatial projection clustering
 * so it works 100% offline inside macOS Electron without external network models.
 */
export function detectFaceAndSkin(img: HTMLImageElement | HTMLCanvasElement): {
  faces: DetectedFace[];
  skinRatio: number;
} {
  const w = 160;
  const srcW = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const srcH = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  const h = Math.max(40, Math.round((srcH / Math.max(srcW, 1)) * w));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) {
    return {
      faces: [{ id: 'face-1', label: 'Face 1', cx: 0.5, cy: 0.34, rx: 0.14, ry: 0.18, skinCoverage: 0.5 }],
      skinRatio: 0.15,
    };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;

  // Build binary skin map using YCbCr + RGB rules (robust across light/medium/tan/deep skin tones)
  const skin = new Uint8Array(w * h);
  let totalSkin = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
      const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

      // Tight human skin chrominance + saturation (rejects white linen, sunlit stone, dark background)
      const isSkin =
        r > 70 &&
        g > 38 &&
        b > 20 &&
        r > g &&
        g > b &&
        r - g >= 14 &&
        sat >= 0.17 &&
        sat <= 0.68 &&
        lum >= 0.18 &&
        lum <= 0.85 &&
        cb >= 77 &&
        cb <= 124 &&
        cr >= 135 &&
        cr <= 173;

      if (isSkin) {
        skin[y * w + x] = 1;
        totalSkin++;
      }
    }
  }

  // Search portrait face candidates in upper 58% using interior skin density vs outer-ring contrast
  const maxFaceY = Math.floor(h * 0.58);
  let bestScore = 0;
  let bestX = Math.floor(w * 0.5);
  let bestY = Math.floor(h * 0.25);
  let bestWinW = Math.floor(w * 0.12);
  let bestWinH = Math.floor(h * 0.16);

  const scales = [0.11, 0.15, 0.2];
  for (const sc of scales) {
    const rw = Math.max(8, Math.floor(w * sc * 0.5));
    const rh = Math.max(10, Math.floor(h * sc * 0.68));
    for (let cy = rh + 2; cy < maxFaceY - rh; cy += 3) {
      for (let cx = rw + 2; cx < w - rw - 2; cx += 3) {
        let inCount = 0;
        let inArea = 0;
        let outCount = 0;
        let outArea = 0;
        const outRw = Math.round(rw * 1.6);
        const outRh = Math.round(rh * 1.5);
        for (let dy = -outRh; dy <= outRh; dy += 2) {
          const py = cy + dy;
          if (py < 0 || py >= h) continue;
          for (let dx = -outRw; dx <= outRw; dx += 2) {
            const px = cx + dx;
            if (px < 0 || px >= w) continue;
            const dIn = (dx / rw) ** 2 + (dy / rh) ** 2;
            const dOut = (dx / outRw) ** 2 + (dy / outRh) ** 2;
            if (dIn <= 1.0) {
              inArea++;
              if (skin[py * w + px]) inCount++;
            } else if (dOut <= 1.0 && dy <= rh * 0.35) {
              // Upper/side surround of a head (hair/background) should NOT be skin
              outArea++;
              if (skin[py * w + px]) outCount++;
            }
          }
        }
        const inDensity = inCount / Math.max(1, inArea);
        const outDensity = outCount / Math.max(1, outArea);
        const contrast = Math.max(0, inDensity - outDensity * 0.85);
        const centerBias = 1.0 - Math.abs(cx / w - 0.5) * 0.3;
        const upperBias = 1.0 - Math.abs(cy / h - 0.26) * 0.4;
        const score = contrast * inDensity * Math.sqrt(inArea) * centerBias * upperBias;
        if (inDensity > 0.38 && score > bestScore) {
          bestScore = score;
          bestX = cx;
          bestY = cy;
          bestWinW = rw;
          bestWinH = rh;
        }
      }
    }
  }

  const skinRatio = totalSkin / Math.max(1, w * h);
  const face: DetectedFace = {
    id: 'face-1',
    label: 'Face 1',
    cx: Number((bestX / w).toFixed(3)),
    cy: Number((bestY / h).toFixed(3)),
    rx: Number(Math.max(0.08, Math.min(0.28, (bestWinW / w) * 1.15)).toFixed(3)),
    ry: Number(Math.max(0.1, Math.min(0.32, (bestWinH / h) * 1.18)).toFixed(3)),
    skinCoverage: Number(Math.min(1, skinRatio * 4).toFixed(2)),
  };

  return { faces: [face], skinRatio };
}
