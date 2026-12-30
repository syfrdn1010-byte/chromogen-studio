export const VERTEX_SHADER = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

export const PASS1_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uImage;
uniform sampler2D uCurveTex;
uniform vec2 uResolution;
uniform float uFlipY;

// Crop & Transform & Lens Correction
uniform float uRotation;
uniform vec2 uFlip;
uniform float uCropZoom;
uniform vec2 uCropOffset;
uniform float uLensDistortion;
uniform float uLensCA;
uniform float uLensVignetteFix;

// Develop
uniform float uTemp;
uniform float uTint;
uniform float uExposure;
uniform float uContrast;
uniform float uHighlights;
uniform float uShadows;
uniform float uWhites;
uniform float uBlacks;
uniform float uAnchorBlack;
uniform float uDehaze;
uniform float uVibrance;
uniform float uSaturation;

// HSL 8 channels (hue, sat, lum)
uniform vec3 uHsl[8];
uniform int uIsolateChannel; // -1 = none, 0..7

// Split toning
uniform vec3 uShadowSplitColor;
uniform float uShadowSplitSat;
uniform vec3 uHighlightSplitColor;
uniform float uHighlightSplitSat;
uniform float uSplitBalance;

// Film stock
uniform float uFilmAmount;
uniform float uShotExposure;
uniform float uDevelopment;
uniform float uFilmContrast;
uniform float uFilmToe;
uniform float uFilmShoulder;
uniform float uFilmSat;
uniform float uFilmWarmth;
uniform float uFilmTint;
uniform vec3 uFilmShadowTint;
uniform vec3 uFilmMidTint;
uniform vec3 uFilmHighTint;
uniform vec3 uFilmChannelShift;
uniform float uFilmIsMono;
uniform float uGateGrading;
uniform float uGatePrint;
uniform float uGateScan;
uniform int uBwFilter; // 0 none, 1 yellow, 2 orange, 3 red, 4 green
uniform int uBwToner;  // 0 none, 1 selenium, 2 sepia, 3 cyanotype

// Color & Camera Looks
uniform float uDigicam;
uniform float uInstantFilm;
uniform float uSuper8;
uniform float uVhs;
uniform float uPreExposed;
uniform float uScanAmount;
uniform float uRelight;
uniform float uRelightDir;
uniform float uRelightWarmth;
uniform float uInvert;
uniform float uSolarize;
uniform float uThermal;

float luma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

vec3 rgb2hsl(vec3 c) {
  float maxC = max(c.r, max(c.g, c.b));
  float minC = min(c.r, min(c.g, c.b));
  float h = 0.0;
  float s = 0.0;
  float l = (maxC + minC) * 0.5;
  if (maxC != minC) {
    float d = maxC - minC;
    s = l > 0.5 ? d / (2.0 - maxC - minC) : d / (maxC + minC);
    if (maxC == c.r) h = (c.g - c.b) / d + (c.g < c.b ? 6.0 : 0.0);
    else if (maxC == c.g) h = (c.b - c.r) / d + 2.0;
    else h = (c.r - c.g) / d + 4.0;
    h /= 6.0;
  }
  return vec3(h, s, l);
}

float hue2rgb(float p, float q, float t) {
  if (t < 0.0) t += 1.0;
  if (t > 1.0) t -= 1.0;
  if (t < 1.0 / 6.0) return p + (q - p) * 6.0 * t;
  if (t < 0.5) return q;
  if (t < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - t) * 6.0;
  return p;
}

vec3 hsl2rgb(vec3 hsl) {
  float h = hsl.x, s = hsl.y, l = hsl.z;
  if (s <= 0.0001) return vec3(l);
  float q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
  float p = 2.0 * l - q;
  return vec3(
    hue2rgb(p, q, h + 1.0 / 3.0),
    hue2rgb(p, q, h),
    hue2rgb(p, q, h - 1.0 / 3.0)
  );
}

float hueWeight(float h, float center, float width) {
  float d = abs(h - center);
  d = min(d, 1.0 - d);
  return smoothstep(width, 0.0, d);
}

vec2 transformUv(vec2 uv) {
  vec2 p = uv;
  if (uFlipY > 0.5) p.y = 1.0 - p.y;
  p = p - 0.5;
  if (uFlip.x < 0.0) p.x = -p.x;
  if (uFlip.y < 0.0) p.y = -p.y;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  p.x *= aspect;
  float c = cos(uRotation);
  float s = sin(uRotation);
  p = mat2(c, -s, s, c) * p;
  p.x /= aspect;
  p = p / max(uCropZoom, 0.5) + 0.5 + uCropOffset;

  // Barrel/pincushion lens correction
  if (abs(uLensDistortion) > 0.001) {
    vec2 d = p - 0.5;
    float r2 = dot(d, d);
    p = 0.5 + d * (1.0 + uLensDistortion * 0.45 * r2);
  }
  return p;
}

vec3 thermalPalette(float t) {
  vec3 c0 = vec3(0.05, 0.02, 0.18);
  vec3 c1 = vec3(0.45, 0.05, 0.55);
  vec3 c2 = vec3(0.92, 0.20, 0.18);
  vec3 c3 = vec3(0.99, 0.72, 0.08);
  vec3 c4 = vec3(1.00, 0.99, 0.85);
  if (t < 0.25) return mix(c0, c1, t / 0.25);
  if (t < 0.5) return mix(c1, c2, (t - 0.25) / 0.25);
  if (t < 0.75) return mix(c2, c3, (t - 0.5) / 0.25);
  return mix(c3, c4, (t - 0.75) / 0.25);
}

void main() {
  vec2 uv = transformUv(vUv);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    fragColor = vec4(0.04, 0.04, 0.05, 1.0);
    return;
  }

  vec3 col;
  if (abs(uLensCA) > 0.001 || uVhs > 0.01) {
    vec2 dir = (uv - 0.5) * (uLensCA * 0.012);
    vec2 vhsOff = vec2(uVhs * 0.006, 0.0);
    col.r = texture(uImage, clamp(uv + dir + vhsOff, 0.0, 1.0)).r;
    col.g = texture(uImage, clamp(uv, 0.0, 1.0)).g;
    col.b = texture(uImage, clamp(uv - dir - vhsOff, 0.0, 1.0)).b;
  } else {
    col = texture(uImage, uv).rgb;
  }

  // Lens vignette fix
  if (abs(uLensVignetteFix) > 0.001) {
    float r2 = dot(uv - 0.5, uv - 0.5);
    col *= 1.0 + uLensVignetteFix * 0.7 * r2;
  }

  // 1. White Balance
  col.r *= 1.0 + uTemp * 0.24 + uTint * 0.08;
  col.g *= 1.0 - uTint * 0.14;
  col.b *= 1.0 - uTemp * 0.24 + uTint * 0.08;

  // 2. Exposure + Shot Exposure + Push/Pull development
  float totalEv = uExposure + uShotExposure * 0.75 + uDevelopment * 0.18;
  col *= pow(2.0, totalEv);

  // 3. Tone Recovery (Highlights / Shadows / Whites / Blacks)
  float Y = luma(col);
  float shadowMask = pow(1.0 - clamp(Y, 0.0, 1.0), 2.2);
  float highMask = pow(clamp(Y, 0.0, 1.0), 2.0);
  col += col * (uShadows * 0.65 * shadowMask);
  col -= col * (-uHighlights * 0.48 * highMask);
  col += vec3(uWhites * 0.18 * smoothstep(0.55, 1.0, Y));
  col += vec3(uBlacks * 0.16 * (1.0 - smoothstep(0.0, 0.45, Y)));

  // Anchor Black Point
  if (uAnchorBlack > 0.5) {
    col = max((col - 0.025) / 0.975, 0.0);
  }

  // 4. Dehaze
  if (abs(uDehaze) > 0.001) {
    float dh = uDehaze * 0.35;
    col = (col - 0.12 * dh) / max(1.0 - 0.18 * dh, 0.5);
    float dY = luma(col);
    col = mix(vec3(dY), col, 1.0 + dh * 0.45);
  }

  // 5. Contrast
  float cFactor = 1.0 + uContrast * 0.65 + uDevelopment * 0.09;
  col = (col - 0.5) * max(cFactor, 0.2) + 0.5;
  col = clamp(col, 0.0, 1.0);

  // 6. Tone Curve LUT
  col.r = texture(uCurveTex, vec2(col.r, 0.5)).r;
  col.g = texture(uCurveTex, vec2(col.g, 0.5)).g;
  col.b = texture(uCurveTex, vec2(col.b, 0.5)).b;

  // 7. Vibrance & Saturation
  float avg = luma(col);
  float maxC = max(col.r, max(col.g, col.b));
  float minC = min(col.r, min(col.g, col.b));
  float curSat = maxC - minC;
  float vib = uVibrance * (1.0 - curSat) * 0.65;
  col = mix(vec3(avg), col, clamp(1.0 + uSaturation + vib, 0.0, 2.5));
  col = clamp(col, 0.0, 1.0);

  // 8. 8-Channel HSL Mixer + Single-Color Isolate
  vec3 hsl = rgb2hsl(col);
  float centers[8] = float[8](0.0, 0.083, 0.166, 0.333, 0.5, 0.64, 0.77, 0.89);
  float hShift = 0.0;
  float sShift = 0.0;
  float lShift = 0.0;
  float isolateW = 0.0;

  for (int i = 0; i < 8; i++) {
    float w = hueWeight(hsl.x, centers[i], 0.11);
    hShift += w * uHsl[i].x * 0.12;
    sShift += w * uHsl[i].y * 0.65;
    lShift += w * uHsl[i].z * 0.32;
    if (uIsolateChannel == i) {
      isolateW = w;
    }
  }
  hsl.x = fract(hsl.x + hShift);
  hsl.y = clamp(hsl.y * (1.0 + sShift), 0.0, 1.0);
  hsl.z = clamp(hsl.z + lShift * hsl.y, 0.0, 1.0);
  if (uIsolateChannel >= 0) {
    hsl.y *= smoothstep(0.05, 0.55, isolateW);
  }
  col = hsl2rgb(hsl);

  // 9. Split Toning
  float splitY = luma(col);
  float bal = clamp(splitY + uSplitBalance * 0.35, 0.0, 1.0);
  if (uShadowSplitSat > 0.001) {
    col = mix(col, mix(col, uShadowSplitColor, 0.45), (1.0 - bal) * uShadowSplitSat * 0.5);
  }
  if (uHighlightSplitSat > 0.001) {
    col = mix(col, mix(col, uHighlightSplitColor, 0.45), bal * uHighlightSplitSat * 0.5);
  }

  // 10. FILM STOCK EMULATION (Chromogen characteristic response)
  if (uFilmAmount > 0.001) {
    vec3 film = col;

    // Characteristic film shoulder roll-off & toe lift
    if (uGatePrint > 0.5) {
      float fC = uFilmContrast;
      film = (film - 0.5) * fC + 0.5;
      // Soft film shoulder highlight compression
      film = film / (1.0 + max(film - 0.68, 0.0) * uFilmShoulder * 1.4);
      film = clamp(film, 0.0, 1.0);
      film = mix(vec3(uFilmToe), vec3(1.0 - uFilmToe * 0.35), film);
    }

    if (uFilmIsMono > 0.5) {
      // B&W spectral filter weights
      vec3 bwW = vec3(0.28, 0.58, 0.14);
      if (uBwFilter == 1) bwW = vec3(0.42, 0.52, 0.06); // Yellow
      else if (uBwFilter == 2) bwW = vec3(0.58, 0.38, 0.04); // Orange
      else if (uBwFilter == 3) bwW = vec3(0.76, 0.21, 0.03); // Red
      else if (uBwFilter == 4) bwW = vec3(0.18, 0.72, 0.10); // Green
      float g = dot(film, bwW);
      film = vec3(g);
      // Darkroom paper toner
      if (uBwToner == 1) film = mix(film, film * vec3(0.95, 0.92, 1.04), 0.45); // Selenium
      else if (uBwToner == 2) film = mix(film, film * vec3(1.12, 0.96, 0.76), 0.55); // Sepia
      else if (uBwToner == 3) film = mix(film, film * vec3(0.74, 0.92, 1.18), 0.55); // Cyanotype
    } else if (uGateGrading > 0.5) {
      // Film warmth & dye shifts
      film.r *= 1.0 + uFilmWarmth * 0.45 + uFilmChannelShift.r * 0.35;
      film.g *= 1.0 - uFilmTint * 0.35 + uFilmChannelShift.g * 0.35;
      film.b *= 1.0 - uFilmWarmth * 0.45 + uFilmChannelShift.b * 0.35;

      // Zone-based dye tinting (Shadows / Midtones / Highlights)
      float fy = luma(film);
      float wS = pow(1.0 - clamp(fy, 0.0, 1.0), 1.8);
      float wH = pow(clamp(fy, 0.0, 1.0), 1.8);
      float wM = clamp(1.0 - wS - wH, 0.0, 1.0);
      film += uFilmShadowTint * wS + uFilmMidTint * wM + uFilmHighTint * wH;

      // Film dye saturation
      float fY2 = luma(film);
      film = mix(vec3(fY2), film, uFilmSat);
    }

    // Lab scanner density finish
    if (uGateScan > 0.5) {
      float sAmt = 0.25 + uScanAmount * 0.5;
      film = mix(film, smoothstep(-0.04, 1.03, film), sAmt * 0.45);
    }

    col = mix(col, clamp(film, 0.0, 1.0), uFilmAmount);
  }

  // 11. Camera Looks & Color Effects
  if (uDigicam > 0.01) {
    vec3 dc = (col - 0.48) * (1.0 + uDigicam * 0.38) + 0.5;
    dc.b *= 1.0 + uDigicam * 0.08;
    dc.g *= 1.0 + uDigicam * 0.04;
    col = mix(col, clamp(dc, 0.0, 1.0), uDigicam);
  }
  if (uInstantFilm > 0.01) {
    vec3 inst = mix(vec3(0.06, 0.08, 0.07), vec3(0.98, 0.96, 0.90), col);
    inst = (inst - 0.5) * 1.12 + 0.5;
    inst.g += 0.025 * uInstantFilm;
    col = mix(col, clamp(inst, 0.0, 1.0), uInstantFilm);
  }
  if (uSuper8 > 0.01) {
    vec3 s8 = col * vec3(1.12, 1.02, 0.86);
    s8 = mix(vec3(0.04, 0.02, 0.0), s8, 0.94);
    col = mix(col, clamp(s8, 0.0, 1.0), uSuper8);
  }
  if (uPreExposed > 0.01) {
    vec3 fog = vec3(0.22, 0.14, 0.12) * uPreExposed * 0.55;
    col = clamp(col + fog * (1.0 - luma(col)), 0.0, 1.0);
  }
  if (uRelight > 0.01) {
    float ang = uRelightDir;
    vec2 lightDir = vec2(cos(ang), sin(ang));
    float grad = clamp(dot(vUv - 0.5, lightDir) + 0.5, 0.0, 1.0);
    vec3 lightCol = mix(vec3(0.85, 0.93, 1.0), vec3(1.0, 0.86, 0.68), uRelightWarmth);
    col *= mix(1.0 - uRelight * 0.28, 1.0 + uRelight * 0.42, grad);
    col = mix(col, col * lightCol, grad * uRelight * 0.45);
  }
  if (uInvert > 0.01) {
    vec3 inv = 1.0 - col;
    if (uSolarize > 0.01) {
      inv = mix(inv, abs(col - 0.5) * 2.0, uSolarize);
    }
    col = mix(col, inv, uInvert);
  }
  if (uThermal > 0.01) {
    float ty = luma(col);
    col = mix(col, thermalPalette(ty), uThermal);
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const PASS2_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uPass1Tex;
uniform sampler2D uOriginalTex;
uniform sampler2D uMaskTex;
uniform vec2 uResolution;
uniform float uFlipOriginalY;

// Comparison
uniform float uCompareOriginal;
uniform float uSplitEnabled;
uniform float uSplitPos;

// Detail / Sharpen / Denoise
uniform float uDetail;
uniform float uAcutance;
uniform float uLensSharpen;
uniform float uAiDenoise;

// Motion Blur
uniform float uMotionEnabled;
uniform int uMotionType; // 0 linear, 1 zoom, 2 spin
uniform float uMotionAmount;
uniform float uMotionAngle;
uniform int uMotionAreaMode; // 0 all, 1 background, 2 subject, 3 mask
uniform float uShowMaskOverlay;

// Crystal Filter
uniform float uCrystalEnabled;
uniform int uCrystalShape; // 0 wedge, 1 split, 2 triangle, 3 square, 4 hexagon, 5 core
uniform float uCrystalAngle;
uniform float uCrystalSize;
uniform float uCrystalSpread;
uniform float uCrystalFeather;
uniform float uCrystalAmount;
uniform float uCrystalRainbow;
uniform float uCrystalSoftness;
uniform vec2 uCrystalCenter;
uniform vec2 uCrystalTilt;

// Lens Filters & Glow
uniform float uPrismAmount;
uniform float uPrismAngle;
uniform float uPrismDispersion;
uniform float uTexturedGlass;
uniform float uTexturedScale;
uniform float uPetalLens;
uniform float uHalation;
uniform float uBloom;
uniform float uBloomThreshold;
uniform float uMist;
uniform float uSubjectGlow;
uniform float uStarFilter;
uniform float uStreakFilter;

// Light Leak
uniform float uLightLeakEnabled;
uniform float uLightLeakAmount;
uniform float uLightLeakPos;
uniform float uLightLeakRot;
uniform float uLightLeakSoftness;
uniform vec3 uLightLeakColorA;
uniform vec3 uLightLeakColorB;

// Grain, Damage, Vignette, VHS scanlines
uniform float uGrain;
uniform float uGrainSize;
uniform float uFilmDamage;
uniform float uVignette;
uniform float uVignetteMid;
uniform float uVignetteFeather;
uniform float uVhsScanlines;

// Face & Skin Retouch + Makeup Studio
uniform float uRetouchEnabled;
uniform vec4 uFaceRegion; // (cx, cy, rx, ry) in GL UV (y=0 bottom, y=1 top)
uniform float uShowSkinMask;
uniform float uSkinSmooth;
uniform float uTexturePreserve;
uniform float uPreserveMakeup;
uniform float uEvenSkinTone;
uniform float uSkinWarmth;
uniform float uAutoBlemish;
uniform int uBlemishCount;
uniform vec3 uBlemishes[24]; // (x, y, radius) in GL UV
uniform float uUnderEye;
uniform float uEyeClarity;
uniform float uTeethWhiten;
uniform vec3 uLipColor;
uniform float uLipAmount;
uniform float uLipGloss;
uniform vec3 uBlushColor;
uniform float uBlushAmount;
uniform vec3 uEyeshadowColor;
uniform float uEyeshadowAmount;
uniform float uEyelinerAmount;
uniform float uHighlighterAmount;

float luma(vec3 c) {
  return dot(c, vec3(0.2126, 0.7152, 0.0722));
}

// Smooth YCbCr + saturation skin-tone probability (0..1)
float skinProbability(vec3 c) {
  float r = c.r * 255.0;
  float g = c.g * 255.0;
  float b = c.b * 255.0;
  float cb = 128.0 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  float cr = 128.0 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  float maxC = max(c.r, max(c.g, c.b));
  float minC = min(c.r, min(c.g, c.b));
  float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;
  float y = luma(c);
  float cbW = smoothstep(74.0, 86.0, cb) * (1.0 - smoothstep(120.0, 130.0, cb));
  float crW = smoothstep(132.0, 141.0, cr) * (1.0 - smoothstep(168.0, 179.0, cr));
  float satW = smoothstep(0.14, 0.22, sat) * (1.0 - smoothstep(0.65, 0.80, sat));
  float lumW = smoothstep(0.14, 0.24, y) * (1.0 - smoothstep(0.82, 0.92, y));
  float rgbW = smoothstep(0.02, 0.06, c.r - c.g) * smoothstep(0.03, 0.09, c.r - c.b);
  return clamp(cbW * crW * satW * lumW * rgbW, 0.0, 1.0);
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec3 sampleP1(vec2 uv) {
  return texture(uPass1Tex, clamp(uv, 0.001, 0.999)).rgb;
}

// Regular polygon SDF for Crystal Filter (Hexagon, Triangle, Square, Wedge, Split, Core)
float sdPolygon(vec2 p, int n, float r) {
  float a = atan(p.x, p.y) + 3.14159265;
  float seg = 6.2831853 / float(n);
  return cos(floor(0.5 + a / seg) * seg - a) * length(p) - r;
}

void main() {
  vec2 texel = 1.0 / max(uResolution, vec2(1.0));

  // Instant Original Comparison
  if (uCompareOriginal > 0.5 || (uSplitEnabled > 0.5 && vUv.x < uSplitPos)) {
    vec2 origUv = vec2(vUv.x, uFlipOriginalY > 0.5 ? 1.0 - vUv.y : vUv.y);
    fragColor = vec4(texture(uOriginalTex, origUv).rgb, 1.0);
    return;
  }

  vec3 col = sampleP1(vUv);

  // 1. AI Denoise (Edge-preserving bilateral approximation)
  if (uAiDenoise > 0.01) {
    vec3 sum = col;
    float wSum = 1.0;
    float sigma = 0.08 + uAiDenoise * 0.12;
    vec2 offs[8] = vec2[8](
      vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0),
      vec2(1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(-1.0, -1.0)
    );
    for (int i = 0; i < 8; i++) {
      vec3 s = sampleP1(vUv + offs[i] * texel * 2.0);
      float diff = length(s - col);
      float w = exp(-(diff * diff) / (2.0 * sigma * sigma));
      sum += s * w;
      wSum += w;
    }
    col = mix(col, sum / wSum, uAiDenoise * 0.85);
  }

  // 1B. FACE & SKIN RETOUCH + BLEMISH HEAL + PRESERVE MAKEUP + MAKEUP STUDIO
  if (uRetouchEnabled > 0.5) {
    // Manual Spot Heal (click-to-remove pimples/acne)
    for (int i = 0; i < 24; i++) {
      if (i >= uBlemishCount) break;
      vec3 spot = uBlemishes[i];
      float aspect = uResolution.x / max(uResolution.y, 1.0);
      vec2 d = vUv - spot.xy;
      d.x *= aspect;
      float dist = length(d);
      if (dist < spot.z * 1.4) {
        float w = smoothstep(spot.z * 1.35, spot.z * 0.25, dist);
        // Sample clean surrounding skin ring at 1.45x spot radius
        vec3 patchSum = vec3(0.0);
        for (int k = 0; k < 8; k++) {
          float ang = float(k) * 0.785398;
          vec2 off = vec2(cos(ang) / aspect, sin(ang)) * (spot.z * 1.45);
          patchSum += sampleP1(spot.xy + off);
        }
        vec3 cleanSkin = patchSum / 8.0;
        // Blend subtle local texture so healed spot looks natural
        col = mix(col, cleanSkin, w * 0.94);
      }
    }

    // Face-localized skin mask
    vec2 fDelta = (vUv - uFaceRegion.xy) / max(uFaceRegion.zw, vec2(0.03));
    float faceEllip = 1.0 - smoothstep(0.65, 1.25, length(fDelta));
    float skinP = skinProbability(col);
    // Combine face-priority skin mask + gentle neck/body skin continuity
    float skinMask = clamp(skinP * (0.35 + 0.65 * faceEllip), 0.0, 1.0);

    // Preserve Makeup Protection Mask (protects saturated lips/blush, dark eyeliner/lashes/brows)
    float chroma = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
    float yVal = luma(col);
    // Detect eyes/brows region (upper face) & lips region (lower face)
    float eyeBand = exp(-pow((fDelta.y - 0.16) / 0.22, 2.0)) * exp(-pow((abs(fDelta.x) - 0.34) / 0.24, 2.0));
    float lipZone = exp(-pow((fDelta.y + 0.42) / 0.15, 2.0)) * exp(-pow(fDelta.x / 0.28, 2.0));
    float makeupFeatures = clamp(
      smoothstep(0.28, 0.52, chroma) * 0.85 +
      (1.0 - smoothstep(0.14, 0.32, yVal)) * 0.9 +
      eyeBand * 0.7 +
      lipZone * 0.85,
      0.0,
      1.0
    );
    float retouchMask = skinMask * (1.0 - makeupFeatures * uPreserveMakeup);

    // Frequency-Separation Skin Smoothing & Auto Blemish Suppression
    if (retouchMask > 0.01 && (uSkinSmooth > 0.01 || uAutoBlemish > 0.01 || uEvenSkinTone > 0.01)) {
      vec3 smoothSum = col;
      float wTot = 1.0;
      vec3 ringSum = vec3(0.0);
      float sigma = 0.07 + uSkinSmooth * 0.11;
      for (int i = 0; i < 8; i++) {
        float a = float(i) * 0.785398;
        vec2 o1 = vec2(cos(a), sin(a)) * texel * (2.5 + uSkinSmooth * 3.5);
        vec2 o2 = vec2(cos(a + 0.39), sin(a + 0.39)) * texel * (5.5 + uSkinSmooth * 5.0);
        vec3 s1 = sampleP1(vUv + o1);
        vec3 s2 = sampleP1(vUv + o2);
        ringSum += s2;
        float w1 = exp(-dot(s1 - col, s1 - col) / (2.0 * sigma * sigma));
        float w2 = exp(-dot(s2 - col, s2 - col) / (2.0 * sigma * sigma)) * 0.65;
        smoothSum += s1 * w1 + s2 * w2;
        wTot += w1 + w2;
      }
      vec3 lowFreq = smoothSum / wTot;
      vec3 ringAvg = ringSum / 8.0;

      // Auto Blemish Removal: suppress localized reddish or dark acne spots vs local skin ring
      if (uAutoBlemish > 0.01) {
        float redness = (col.r - col.g) - (ringAvg.r - ringAvg.g);
        float darkness = luma(ringAvg) - luma(col);
        float spotScore = clamp(smoothstep(0.025, 0.09, redness) + smoothstep(0.04, 0.14, darkness), 0.0, 1.0);
        col = mix(col, ringAvg, spotScore * uAutoBlemish * retouchMask * 0.88);
      }

      // Frequency Separation: blend smoothed skin while re-injecting micro pore texture
      if (uSkinSmooth > 0.01) {
        vec3 highFreq = col - lowFreq;
        vec3 smoothed = lowFreq + highFreq * (0.12 + uTexturePreserve * 0.42);
        col = mix(col, smoothed, uSkinSmooth * retouchMask * 0.88);
      }

      // Even Skin Tone (reduces redness/blotchiness)
      if (uEvenSkinTone > 0.01) {
        vec3 balanced = mix(col, ringAvg, 0.45);
        // Calm excess red cast on skin
        float excessRed = max(0.0, (balanced.r - balanced.g) - 0.14);
        balanced.r -= excessRed * 0.25 * uEvenSkinTone;
        balanced.g += excessRed * 0.08 * uEvenSkinTone;
        col = mix(col, balanced, uEvenSkinTone * retouchMask * 0.65);
      }
    }

    // Skin Warmth / Glow
    if (abs(uSkinWarmth) > 0.01 && skinMask > 0.01) {
      vec3 warmCol = col;
      warmCol.r *= 1.0 + uSkinWarmth * 0.14;
      warmCol.g *= 1.0 + uSkinWarmth * 0.04;
      warmCol.b *= 1.0 - uSkinWarmth * 0.12;
      col = mix(col, clamp(warmCol, 0.0, 1.0), skinMask * 0.8);
    }

    // Under-Eye Brighten
    if (uUnderEye > 0.01) {
      float underL = exp(-pow((fDelta.x + 0.34) / 0.22, 2.0) - pow((fDelta.y - 0.02) / 0.13, 2.0));
      float underR = exp(-pow((fDelta.x - 0.34) / 0.22, 2.0) - pow((fDelta.y - 0.02) / 0.13, 2.0));
      float underMask = clamp((underL + underR) * skinP, 0.0, 1.0);
      col = mix(col, col * 1.18 + vec3(0.04, 0.035, 0.03), underMask * uUnderEye * 0.65);
    }

    // Eye Clarity / Catchlight
    if (uEyeClarity > 0.01 && eyeBand > 0.05) {
      vec3 blurE = (sampleP1(vUv + vec2(texel.x, 0.0) * 1.5) + sampleP1(vUv - vec2(texel.x, 0.0) * 1.5)) * 0.5;
      vec3 crisp = clamp(col + (col - blurE) * 1.8 * uEyeClarity, 0.0, 1.0);
      crisp = mix(crisp, crisp * 1.1, smoothstep(0.55, 0.95, luma(crisp)) * uEyeClarity * 0.5);
      col = mix(col, crisp, eyeBand * 0.85);
    }

    // Teeth Whiten (bright low-saturation pixels inside mouth zone)
    if (uTeethWhiten > 0.01 && lipZone > 0.05) {
      float teethMask = lipZone * smoothstep(0.45, 0.72, luma(col)) * (1.0 - smoothstep(0.12, 0.28, chroma));
      vec3 whiteTeeth = mix(vec3(luma(col) * 1.1), col, 0.25);
      col = mix(col, clamp(whiteTeeth, 0.0, 1.0), teethMask * uTeethWhiten * 0.85);
    }

    // === MAKEUP STUDIO ===
    // 1. Lipstick & Lip Gloss
    if (uLipAmount > 0.01 || uLipGloss > 0.01) {
      // Narrow lip-chrominance weighting inside lipZone
      float lipRed = smoothstep(0.02, 0.14, col.r - col.g);
      float lipMask = clamp(lipZone * (0.45 + 0.55 * lipRed), 0.0, 1.0);
      if (uLipAmount > 0.01) {
        vec3 tinted = mix(col * (0.45 + uLipColor * 0.75), uLipColor * (0.35 + luma(col) * 0.9), 0.55);
        col = mix(col, clamp(tinted, 0.0, 1.0), lipMask * uLipAmount * 0.78);
      }
      if (uLipGloss > 0.01) {
        float glossSpec = smoothstep(0.42, 0.82, luma(col)) * lipMask;
        col = clamp(col + vec3(0.28, 0.25, 0.26) * glossSpec * uLipGloss, 0.0, 1.0);
      }
    }

    // 2. Blush (Cheeks)
    if (uBlushAmount > 0.01) {
      float cheekL = exp(-pow((fDelta.x + 0.52) / 0.32, 2.0) - pow((fDelta.y + 0.10) / 0.26, 2.0));
      float cheekR = exp(-pow((fDelta.x - 0.52) / 0.32, 2.0) - pow((fDelta.y + 0.10) / 0.26, 2.0));
      float blushMask = clamp((cheekL + cheekR) * skinP, 0.0, 1.0);
      vec3 blushed = mix(col, col * (0.65 + uBlushColor * 0.55) + uBlushColor * 0.12, 0.75);
      col = mix(col, clamp(blushed, 0.0, 1.0), blushMask * uBlushAmount * 0.65);
    }

    // 3. Eyeshadow & Eyeliner
    if (uEyeshadowAmount > 0.01) {
      float lidL = exp(-pow((fDelta.x + 0.35) / 0.22, 2.0) - pow((fDelta.y - 0.24) / 0.11, 2.0));
      float lidR = exp(-pow((fDelta.x - 0.35) / 0.22, 2.0) - pow((fDelta.y - 0.24) / 0.11, 2.0));
      float lidMask = clamp((lidL + lidR) * (0.4 + 0.6 * skinP), 0.0, 1.0);
      vec3 shaded = col * (0.5 + uEyeshadowColor * 0.65);
      col = mix(col, clamp(shaded, 0.0, 1.0), lidMask * uEyeshadowAmount * 0.72);
    }
    if (uEyelinerAmount > 0.01) {
      float lashL = exp(-pow((fDelta.x + 0.35) / 0.19, 2.0) - pow((fDelta.y - 0.18) / 0.045, 2.0));
      float lashR = exp(-pow((fDelta.x - 0.35) / 0.19, 2.0) - pow((fDelta.y - 0.18) / 0.045, 2.0));
      float darkEdge = 1.0 - smoothstep(0.15, 0.45, luma(col));
      float linerMask = clamp((lashL + lashR) * (0.35 + 0.65 * darkEdge), 0.0, 1.0);
      col = mix(col, col * 0.38, linerMask * uEyelinerAmount * 0.8);
    }

    // 4. Highlighter (Cheekbone top + Nose Bridge)
    if (uHighlighterAmount > 0.01) {
      float hiL = exp(-pow((fDelta.x + 0.50) / 0.22, 2.0) - pow((fDelta.y + 0.01) / 0.12, 2.0));
      float hiR = exp(-pow((fDelta.x - 0.50) / 0.22, 2.0) - pow((fDelta.y + 0.01) / 0.12, 2.0));
      float nose = exp(-pow(fDelta.x / 0.09, 2.0) - pow((fDelta.y + 0.05) / 0.24, 2.0));
      float hiMask = clamp((hiL + hiR + nose * 0.85) * skinP, 0.0, 1.0);
      col = clamp(col + vec3(0.24, 0.21, 0.18) * hiMask * uHighlighterAmount * 0.6, 0.0, 1.0);
    }

    // Show Detected Skin Mask Overlay (Teal = skin retouch zone, Rose = preserved makeup)
    if (uShowSkinMask > 0.5) {
      col = mix(col, vec3(0.12, 0.82, 0.78), retouchMask * 0.42);
      col = mix(col, vec3(0.96, 0.34, 0.62), skinMask * makeupFeatures * uPreserveMakeup * 0.48);
    }
  }

  // 2. Detail / Acutance / Lens Sharpen
  float sharpTotal = uDetail * 0.55 + uAcutance * 0.65 + uLensSharpen * 0.75;
  if (sharpTotal > 0.01) {
    vec3 blur = (
      sampleP1(vUv + vec2(texel.x, 0.0) * 1.5) +
      sampleP1(vUv - vec2(texel.x, 0.0) * 1.5) +
      sampleP1(vUv + vec2(0.0, texel.y) * 1.5) +
      sampleP1(vUv - vec2(0.0, texel.y) * 1.5)
    ) * 0.25;
    vec3 highPass = col - blur;
    col = clamp(col + highPass * sharpTotal * 1.6, 0.0, 1.0);
  }

  // 3. Textured Glass & Petal Lens
  if (uTexturedGlass > 0.01) {
    float wave = sin(vUv.x * (25.0 + uTexturedScale * 90.0)) * 0.012 * uTexturedGlass;
    col = mix(col, sampleP1(vUv + vec2(wave, 0.0)), uTexturedGlass * 0.8);
  }
  if (uPetalLens > 0.01) {
    vec2 d = vUv - 0.5;
    float r = length(d);
    float edge = smoothstep(0.18, 0.62, r);
    vec2 tang = vec2(-d.y, d.x) * edge * uPetalLens * 0.045;
    vec3 swirlCol = (sampleP1(vUv + tang) + sampleP1(vUv - tang) + sampleP1(vUv + tang * 0.5)) / 3.0;
    col = mix(col, swirlCol, edge * uPetalLens * 0.85);
  }

  // 4. MOTION BLUR (Linear / Zoom / Spin) + Per-Effect Brush Mask
  float maskVal = texture(uMaskTex, vec2(vUv.x, 1.0 - vUv.y)).r;
  if (uMotionEnabled > 0.5 && uMotionAmount > 0.01) {
    float effMask = 1.0;
    if (uMotionAreaMode == 3) {
      effMask = maskVal;
    } else if (uMotionAreaMode == 1) {
      // Background heuristic + brush mask
      float centerDist = smoothstep(0.18, 0.52, length((vUv - vec2(0.5, 0.45)) * vec2(1.25, 0.9)));
      effMask = clamp(centerDist * maskVal, 0.0, 1.0);
    } else if (uMotionAreaMode == 2) {
      // Subject heuristic + brush mask
      float centerDist = 1.0 - smoothstep(0.18, 0.52, length((vUv - vec2(0.5, 0.45)) * vec2(1.25, 0.9)));
      effMask = clamp(centerDist * maskVal, 0.0, 1.0);
    } else {
      // All mode still respects painted mask if user brushed!
      effMask = maskVal;
    }

    if (effMask > 0.005) {
      vec3 acc = vec3(0.0);
      float wSum = 0.0;
      float strength = uMotionAmount * 0.14;
      vec2 dir = vec2(cos(uMotionAngle), sin(uMotionAngle));
      const int SAMPLES = 21;
      for (int i = -10; i <= 10; i++) {
        float t = float(i) / 10.0;
        vec2 sampleUv = vUv;
        if (uMotionType == 0) {
          // Linear
          sampleUv = vUv + dir * t * strength;
        } else if (uMotionType == 1) {
          // Zoom
          sampleUv = 0.5 + (vUv - 0.5) * (1.0 - t * strength * 1.4);
        } else {
          // Spin
          float ang = t * strength * 2.2;
          vec2 p = vUv - 0.5;
          float c = cos(ang), s = sin(ang);
          sampleUv = 0.5 + mat2(c, -s, s, c) * p;
        }
        float w = 1.0 - abs(t) * 0.45;
        acc += sampleP1(sampleUv) * w;
        wSum += w;
      }
      vec3 blurred = acc / wSum;
      col = mix(col, blurred, effMask);
    }
  }

  // 5. CRYSTAL FILTER (Cut-glass facet echoes: Wedge, Split, Triangle, Square, Hexagon, Core)
  if (uCrystalEnabled > 0.5 && uCrystalAmount > 0.01) {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = vUv - uCrystalCenter;
    p.x *= aspect;
    float c = cos(uCrystalAngle);
    float s = sin(uCrystalAngle);
    p = mat2(c, -s, s, c) * p;

    float radius = 0.08 + uCrystalSize * 0.36;
    float dist = 0.0;
    vec2 echoDir = normalize(p + vec2(0.0001));

    if (uCrystalShape == 0) {
      // Wedge
      dist = p.x - (radius * 0.35);
      echoDir = vec2(1.0, 0.25);
    } else if (uCrystalShape == 1) {
      // Split
      dist = abs(p.x) - radius * 0.55;
      echoDir = vec2(sign(p.x), 0.0);
    } else if (uCrystalShape == 2) {
      // Triangle
      dist = sdPolygon(p, 3, radius * 0.72);
      float sector = floor((atan(p.y, p.x) + 3.14159265) / 2.094395) * 2.094395 + 1.047;
      echoDir = vec2(cos(sector), sin(sector));
    } else if (uCrystalShape == 3) {
      // Square
      dist = sdPolygon(p, 4, radius * 0.75);
      float sector = floor((atan(p.y, p.x) + 3.14159265) / 1.570796) * 1.570796 + 0.785;
      echoDir = vec2(cos(sector), sin(sector));
    } else if (uCrystalShape == 4) {
      // Hexagon (featured in Chromogen video!)
      dist = sdPolygon(p, 6, radius * 0.78);
      float sector = floor((atan(p.y, p.x) + 3.14159265) / 1.047197) * 1.047197 + 0.5236;
      echoDir = vec2(cos(sector), sin(sector));
    } else {
      // Core
      dist = length(p) - radius * 0.65;
      echoDir = normalize(p + vec2(0.0001));
    }

    float feather = 0.02 + uCrystalFeather * 0.22;
    float outerMask = smoothstep(-feather * 0.3, feather, dist);

    // Rotate echoDir back to UV space and apply Tilt X/Y
    vec2 uvDir = mat2(c, s, -s, c) * echoDir;
    uvDir.x /= aspect;
    vec2 tilt = (uCrystalTilt - 0.5) * 0.16;
    float spread = 0.035 + uCrystalSpread * 0.18;

    // Multi-echo refraction with chromatic rainbow dispersion
    float disp = uCrystalRainbow * 0.018;
    vec2 off1 = uvDir * spread + tilt;
    vec2 off2 = uvDir * (spread * 1.75) + tilt * 1.5;

    vec3 echo1 = vec3(
      sampleP1(vUv - off1 + uvDir * disp).r,
      sampleP1(vUv - off1).g,
      sampleP1(vUv - off1 - uvDir * disp).b
    );
    vec3 echo2 = vec3(
      sampleP1(vUv - off2 + uvDir * disp * 1.4).r,
      sampleP1(vUv - off2).g,
      sampleP1(vUv - off2 - uvDir * disp * 1.4).b
    );

    // Softness blur on crystal echoes
    if (uCrystalSoftness > 0.05) {
      float sb = uCrystalSoftness * 0.006;
      echo1 = (echo1 + sampleP1(vUv - off1 + vec2(sb, 0.0)) + sampleP1(vUv - off1 - vec2(sb, 0.0))) / 3.0;
    }

    // Subtle glass facet bevel highlight
    float bevel = exp(-abs(dist) * 48.0) * 0.16 * uCrystalAmount;
    vec3 crystalCol = mix(col, max(col * 0.55 + echo1 * 0.72, echo2 * 0.55 + col * 0.45), outerMask * uCrystalAmount * 0.92);
    crystalCol += vec3(bevel * (1.0 + uCrystalRainbow * 0.3), bevel, bevel * (1.0 - uCrystalRainbow * 0.2));
    col = clamp(crystalCol, 0.0, 1.0);
  }

  // 6. Prism Filter
  if (uPrismAmount > 0.01) {
    vec2 pDir = vec2(cos(uPrismAngle), sin(uPrismAngle)) * uPrismAmount * 0.045;
    float d = uPrismDispersion * 0.012;
    vec3 pr = vec3(
      sampleP1(vUv + pDir + vec2(d, 0.0)).r,
      sampleP1(vUv + pDir).g,
      sampleP1(vUv + pDir - vec2(d, 0.0)).b
    );
    float edgeW = smoothstep(0.15, 0.75, length(vUv - 0.5));
    col = mix(col, max(col, pr * 0.9), edgeW * uPrismAmount * 0.75);
  }

  // 7. Halation + Bloom + Mist + Subject Glow + Star/Streak
  float glowNeed = uHalation + uBloom + uMist + uSubjectGlow + uStarFilter + uStreakFilter;
  if (glowNeed > 0.01) {
    vec3 hiSum = vec3(0.0);
    vec3 mistSum = vec3(0.0);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * 0.785398;
      vec2 o = vec2(cos(a), sin(a)) * texel * 9.0;
      vec3 s = sampleP1(vUv + o);
      mistSum += s;
      float sy = luma(s);
      hiSum += s * smoothstep(uBloomThreshold, 1.0, sy);
    }
    hiSum /= 8.0;
    mistSum /= 8.0;

    if (uHalation > 0.01) {
      // Physical linear-light red-orange halation around specular highlights
      vec3 halColor = vec3(1.0, 0.28, 0.06) * hiSum * uHalation * 1.15;
      col = 1.0 - (1.0 - col) * (1.0 - clamp(halColor, 0.0, 0.85));
    }
    if (uBloom > 0.01) {
      col = clamp(col + hiSum * uBloom * 0.75, 0.0, 1.0);
    }
    if (uMist > 0.01) {
      col = mix(col, max(col, mistSum * 1.08), uMist * 0.55);
    }
    if (uSubjectGlow > 0.01) {
      col = clamp(col + mistSum * smoothstep(0.4, 0.95, luma(mistSum)) * uSubjectGlow * 0.5, 0.0, 1.0);
    }
    if (uStreakFilter > 0.01) {
      vec3 streak = vec3(0.0);
      for (int i = -4; i <= 4; i++) {
        vec3 s = sampleP1(vUv + vec2(float(i) * texel.x * 14.0, 0.0));
        streak += s * smoothstep(0.76, 1.0, luma(s));
      }
      col = clamp(col + (streak / 9.0) * vec3(0.75, 0.88, 1.0) * uStreakFilter * 0.9, 0.0, 1.0);
    }
    if (uStarFilter > 0.01) {
      vec3 star = vec3(0.0);
      for (int i = -3; i <= 3; i++) {
        float fi = float(i) * 10.0;
        vec3 s1 = sampleP1(vUv + vec2(fi, fi) * texel);
        vec3 s2 = sampleP1(vUv + vec2(fi, -fi) * texel);
        star += s1 * smoothstep(0.8, 1.0, luma(s1)) + s2 * smoothstep(0.8, 1.0, luma(s2));
      }
      col = clamp(col + (star / 14.0) * uStarFilter * 0.85, 0.0, 1.0);
    }
  }

  // 8. LIGHT LEAK (Edge Fog, Warm Burn, Crimson Leak, Amber Streak, Violet Haze, Prism Leak)
  if (uLightLeakEnabled > 0.5 && uLightLeakAmount > 0.01) {
    vec2 lp = vUv - 0.5;
    float c = cos(uLightLeakRot);
    float s = sin(uLightLeakRot);
    lp = mat2(c, -s, s, c) * lp + 0.5;

    float soft = 0.25 + uLightLeakSoftness * 0.55;
    float edgeDist = abs(lp.x - uLightLeakPos);
    float lobe1 = exp(-(edgeDist * edgeDist) / (soft * soft * 0.35));
    float lobe2 = exp(-pow(lp.x - (uLightLeakPos + 0.14), 2.0) / (soft * soft * 0.18)) * (0.65 + 0.35 * sin(lp.y * 4.5 + 0.8));
    float organic = 0.78 + 0.22 * noise(lp * vec2(3.0, 5.0));
    float leakMask = clamp((lobe1 * 0.85 + lobe2 * 0.6) * organic, 0.0, 1.0) * uLightLeakAmount;

    vec3 leakCol = mix(uLightLeakColorA, uLightLeakColorB, clamp(lp.y * 0.7 + lobe2 * 0.5, 0.0, 1.0));
    // Screen blend for authentic optical light leak on film
    col = 1.0 - (1.0 - col) * (1.0 - clamp(leakCol * leakMask * 1.15, 0.0, 0.95));
  }

  // 9. OPTICAL DENSITY FILM GRAIN
  if (uGrain > 0.005) {
    float gScale = mix(1.4, 0.55, uGrainSize);
    vec2 gCoord = floor(vUv * uResolution * gScale);
    float g1 = hash12(gCoord) - 0.5;
    float g2 = hash12(gCoord + 17.3) - 0.5;
    float grainVal = (g1 + g2) * 0.5;
    float y = luma(col);
    // Silver halide grain peaks in midtones/shadows, softens in pure highlights
    float densityWeight = smoothstep(0.0, 0.15, y) * (1.0 - smoothstep(0.72, 1.0, y) * 0.65);
    col = clamp(col + vec3(grainVal) * uGrain * 0.24 * (0.45 + 0.55 * densityWeight), 0.0, 1.0);
  }

  // 10. Film Damage (subtle dust specks & vertical scratch)
  if (uFilmDamage > 0.01) {
    float dust = step(0.9985 - uFilmDamage * 0.0025, hash12(floor(vUv * uResolution * 0.35)));
    float scratch = step(0.996, hash12(vec2(floor(vUv.x * 420.0), 1.0))) * (0.35 * uFilmDamage);
    col = clamp(col + vec3(dust * 0.55 * uFilmDamage + scratch), 0.0, 1.0);
  }

  // 11. VHS Scanlines
  if (uVhsScanlines > 0.01) {
    float scan = sin(vUv.y * uResolution.y * 1.6) * 0.05 * uVhsScanlines;
    col = clamp(col - scan, 0.0, 1.0);
  }

  // 12. Vignetting
  if (abs(uVignette) > 0.005) {
    float d = length((vUv - 0.5) * vec2(1.1, 1.0));
    float vig = smoothstep(uVignetteMid * 0.8, uVignetteMid * 0.8 + 0.25 + uVignetteFeather * 0.5, d);
    col *= clamp(1.0 - vig * uVignette * 0.85, 0.0, 1.5);
  }

  // 13. Brush Mask Red Overlay Visualization (when painting Motion Blur area)
  if (uShowMaskOverlay > 0.5 && uMotionEnabled > 0.5) {
    float erased = 1.0 - maskVal;
    if (erased > 0.02) {
      col = mix(col, vec3(0.95, 0.24, 0.28), erased * 0.42);
    }
  }

  // Split Compare Divider Line
  if (uSplitEnabled > 0.5 && abs(vUv.x - uSplitPos) < texel.x * 1.5) {
    col = vec3(0.98, 0.98, 1.0);
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
