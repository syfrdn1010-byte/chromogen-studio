import { EditState, ExportOptions, HslChannel } from '../types/editor';
import { applyVariantModifiers, getFilmStock } from '../data/filmStocks';
import { LIGHT_LEAK_CHARACTERS } from '../data/effectsCatalog';
import { PASS1_FRAGMENT_SHADER, PASS2_FRAGMENT_SHADER, VERTEX_SHADER } from './shaders';

const HSL_ORDER: HslChannel[] = ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta'];

function hslToRgbUnit(hDeg: number): [number, number, number] {
  const h = (((hDeg % 360) + 360) % 360) / 60;
  const x = 1 - Math.abs((h % 2) - 1);
  if (h < 1) return [1, x, 0];
  if (h < 2) return [x, 1, 0];
  if (h < 3) return [0, 1, x];
  if (h < 4) return [0, x, 1];
  if (h < 5) return [x, 0, 1];
  return [1, 0, x];
}

function hexToRgbUnit(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [0.8, 0.3, 0.35];
  const n = parseInt(clean, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function buildCurveLut(points: Array<{ x: number; y: number }>): Uint8Array {
  const sorted = [...points].sort((a, b) => a.x - b.x);
  const data = new Uint8Array(256 * 4);
  for (let i = 0; i < 256; i++) {
    const x = i / 255;
    let y = x;
    if (sorted.length >= 2) {
      let idx = 0;
      while (idx < sorted.length - 2 && x > sorted[idx + 1].x) idx++;
      const p0 = sorted[idx];
      const p1 = sorted[idx + 1];
      const t = p1.x > p0.x ? Math.max(0, Math.min(1, (x - p0.x) / (p1.x - p0.x))) : 0;
      // Smooth hermite interpolation
      const st = t * t * (3 - 2 * t);
      y = p0.y + (p1.y - p0.y) * st;
    }
    const v = Math.max(0, Math.min(255, Math.round(y * 255)));
    data[i * 4 + 0] = v;
    data[i * 4 + 1] = v;
    data[i * 4 + 2] = v;
    data[i * 4 + 3] = 255;
  }
  return data;
}

export class ChromogenWebGLEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private prog1: WebGLProgram;
  private prog2: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private imageTex: WebGLTexture;
  private curveTex: WebGLTexture;
  private maskTex: WebGLTexture;
  private pass1Tex: WebGLTexture;
  private pass1Fbo: WebGLFramebuffer;
  private width = 1;
  private height = 1;
  private hasImage = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', {
      preserveDrawingBuffer: true,
      antialias: false,
      premultipliedAlpha: false,
    });
    if (!gl) {
      throw new Error('WebGL2 is required for Chromogen Studio GPU Engine.');
    }
    this.gl = gl;

    this.prog1 = this.createProgram(VERTEX_SHADER, PASS1_FRAGMENT_SHADER);
    this.prog2 = this.createProgram(VERTEX_SHADER, PASS2_FRAGMENT_SHADER);

    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    this.vao = vao;

    this.imageTex = this.createTexture();
    this.curveTex = this.createTexture();
    this.maskTex = this.createTexture();
    this.pass1Tex = this.createTexture();
    this.pass1Fbo = gl.createFramebuffer()!;

    // Initialize default white mask (1x1 white = effect applies everywhere)
    this.uploadMaskRaw(new Uint8Array([255, 255, 255, 255]), 1, 1);
  }

  private compile(type: number, source: string): WebGLShader {
    const { gl } = this;
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const info = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`Shader compile error: ${info}`);
    }
    return shader;
  }

  private createProgram(vsSource: string, fsSource: string): WebGLProgram {
    const { gl } = this;
    const vs = this.compile(gl.VERTEX_SHADER, vsSource);
    const fs = this.compile(gl.FRAGMENT_SHADER, fsSource);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(prog);
      throw new Error(`Program link error: ${info}`);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return prog;
  }

  private createTexture(): WebGLTexture {
    const { gl } = this;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return tex;
  }

  public setImage(img: HTMLImageElement | HTMLCanvasElement, maxEdge = 1600) {
    const { gl } = this;
    const srcW = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
    const srcH = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
    const scale = maxEdge > 0 && Math.max(srcW, srcH) > maxEdge ? maxEdge / Math.max(srcW, srcH) : 1;
    this.width = Math.max(1, Math.round(srcW * scale));
    this.height = Math.max(1, Math.round(srcH * scale));

    this.canvas.width = this.width;
    this.canvas.height = this.height;

    gl.bindTexture(gl.TEXTURE_2D, this.imageTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);

    // Resize Pass 1 FBO texture
    gl.bindTexture(gl.TEXTURE_2D, this.pass1Tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.width, this.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pass1Fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.pass1Tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    this.hasImage = true;
  }

  public uploadMaskCanvas(maskCanvas: HTMLCanvasElement) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, maskCanvas);
  }

  private uploadMaskRaw(data: Uint8Array, w: number, h: number) {
    const { gl } = this;
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
  }

  public render(
    edits: EditState,
    options: { compareOriginal?: boolean; splitEnabled?: boolean; splitPos?: number; showMaskOverlay?: boolean } = {}
  ) {
    if (!this.hasImage) return;
    const { gl } = this;

    // Upload Tone Curve LUT
    const curveData = buildCurveLut(edits.color.curvePoints);
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, curveData);

    const baseStock = getFilmStock(edits.film.stockId);
    const stock = applyVariantModifiers(baseStock, edits.film.variant);

    // ================= PASS 1: Develop + Color + Film Stock =================
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pass1Fbo);
    gl.viewport(0, 0, this.width, this.height);
    gl.useProgram(this.prog1);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.imageTex);
    gl.uniform1i(gl.getUniformLocation(this.prog1, 'uImage'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.curveTex);
    gl.uniform1i(gl.getUniformLocation(this.prog1, 'uCurveTex'), 1);

    const u1 = (name: string) => gl.getUniformLocation(this.prog1, name);
    gl.uniform2f(u1('uResolution'), this.width, this.height);
    gl.uniform1f(u1('uFlipY'), 1.0);

    // Crop & Lens Correction
    gl.uniform1f(u1('uRotation'), (edits.crop.rotation * Math.PI) / 180);
    gl.uniform2f(u1('uFlip'), edits.crop.flipH ? -1 : 1, edits.crop.flipV ? -1 : 1);
    gl.uniform1f(u1('uCropZoom'), edits.crop.zoom);
    gl.uniform2f(u1('uCropOffset'), edits.crop.offsetX, edits.crop.offsetY);
    gl.uniform1f(u1('uLensDistortion'), edits.effects.lensCorrection.enabled ? edits.effects.lensCorrection.distortion / 100 : 0);
    gl.uniform1f(u1('uLensCA'), edits.effects.lensCorrection.enabled ? edits.effects.lensCorrection.chromaticAberration / 100 : 0);
    gl.uniform1f(u1('uLensVignetteFix'), edits.effects.lensCorrection.enabled ? edits.effects.lensCorrection.vignetteFix / 100 : 0);

    // Develop
    gl.uniform1f(u1('uTemp'), edits.develop.temperature / 100);
    gl.uniform1f(u1('uTint'), edits.develop.tint / 100);
    gl.uniform1f(u1('uExposure'), edits.develop.exposure);
    gl.uniform1f(u1('uContrast'), edits.develop.contrast / 100);
    gl.uniform1f(u1('uHighlights'), edits.develop.highlights / 100);
    gl.uniform1f(u1('uShadows'), edits.develop.shadows / 100);
    gl.uniform1f(u1('uWhites'), edits.develop.whites / 100);
    gl.uniform1f(u1('uBlacks'), edits.develop.blacks / 100);
    gl.uniform1f(u1('uAnchorBlack'), edits.develop.anchorBlackPoint ? 1.0 : 0.0);
    gl.uniform1f(u1('uDehaze'), edits.develop.dehaze / 100);
    gl.uniform1f(u1('uVibrance'), edits.develop.vibrance / 100);
    gl.uniform1f(u1('uSaturation'), edits.develop.saturation / 100);

    // HSL
    const hslFlat = new Float32Array(24);
    HSL_ORDER.forEach((ch, i) => {
      hslFlat[i * 3 + 0] = edits.color.hsl[ch].hue / 100;
      hslFlat[i * 3 + 1] = edits.color.hsl[ch].saturation / 100;
      hslFlat[i * 3 + 2] = edits.color.hsl[ch].luminance / 100;
    });
    gl.uniform3fv(u1('uHsl'), hslFlat);
    gl.uniform1i(
      u1('uIsolateChannel'),
      edits.color.isolateChannel ? HSL_ORDER.indexOf(edits.color.isolateChannel) : -1
    );

    // Split Toning
    const shCol = hslToRgbUnit(edits.color.shadowHue);
    const hiCol = hslToRgbUnit(edits.color.highlightHue);
    gl.uniform3f(u1('uShadowSplitColor'), shCol[0], shCol[1], shCol[2]);
    gl.uniform1f(u1('uShadowSplitSat'), edits.color.shadowSat / 100);
    gl.uniform3f(u1('uHighlightSplitColor'), hiCol[0], hiCol[1], hiCol[2]);
    gl.uniform1f(u1('uHighlightSplitSat'), edits.color.highlightSat / 100);
    gl.uniform1f(u1('uSplitBalance'), edits.color.splitBalance / 100);

    // Film Stock
    gl.uniform1f(u1('uFilmAmount'), edits.film.stockId === 'neutral' ? 0 : edits.film.amount / 100);
    gl.uniform1f(u1('uShotExposure'), edits.film.shotExposure);
    gl.uniform1f(u1('uDevelopment'), edits.film.development);
    gl.uniform1f(u1('uFilmContrast'), stock.contrast);
    gl.uniform1f(u1('uFilmToe'), stock.toeLift);
    gl.uniform1f(u1('uFilmShoulder'), stock.shoulderRoll);
    gl.uniform1f(u1('uFilmSat'), stock.saturation);
    gl.uniform1f(u1('uFilmWarmth'), stock.warmth);
    gl.uniform1f(u1('uFilmTint'), stock.tint);
    gl.uniform3f(u1('uFilmShadowTint'), stock.shadowTint[0], stock.shadowTint[1], stock.shadowTint[2]);
    gl.uniform3f(u1('uFilmMidTint'), stock.midtoneTint[0], stock.midtoneTint[1], stock.midtoneTint[2]);
    gl.uniform3f(u1('uFilmHighTint'), stock.highlightTint[0], stock.highlightTint[1], stock.highlightTint[2]);
    gl.uniform3f(u1('uFilmChannelShift'), stock.redShift, stock.greenShift, stock.blueShift);
    gl.uniform1f(u1('uFilmIsMono'), stock.isMono ? 1.0 : 0.0);
    gl.uniform1f(u1('uGateGrading'), edits.film.gate.grading ? 1.0 : 0.0);
    gl.uniform1f(u1('uGatePrint'), edits.film.gate.print ? 1.0 : 0.0);
    gl.uniform1f(u1('uGateScan'), edits.film.gate.scan ? 1.0 : 0.0);

    const bwFilterMap = { none: 0, yellow: 1, orange: 2, red: 3, green: 4 };
    const bwTonerMap = { none: 0, selenium: 1, sepia: 2, cyanotype: 3 };
    gl.uniform1i(u1('uBwFilter'), bwFilterMap[edits.film.bwFilter]);
    gl.uniform1i(u1('uBwToner'), bwTonerMap[edits.film.bwToner]);

    // Color & Camera Looks
    const fx = edits.effects;
    gl.uniform1f(u1('uDigicam'), fx.digicam.enabled ? fx.digicam.amount / 100 : 0);
    gl.uniform1f(u1('uInstantFilm'), fx.instantFilm.enabled ? fx.instantFilm.amount / 100 : 0);
    gl.uniform1f(u1('uSuper8'), fx.super8.enabled ? fx.super8.amount / 100 : 0);
    gl.uniform1f(u1('uVhs'), fx.vhs.enabled ? fx.vhs.amount / 100 : 0);
    gl.uniform1f(u1('uPreExposed'), fx.preExposed.enabled ? fx.preExposed.amount / 100 : 0);
    gl.uniform1f(u1('uScanAmount'), fx.scan.enabled ? fx.scan.amount / 100 : 0);
    gl.uniform1f(u1('uRelight'), fx.relight.enabled ? fx.relight.amount / 100 : 0);
    gl.uniform1f(u1('uRelightDir'), (fx.relight.direction * Math.PI) / 180);
    gl.uniform1f(u1('uRelightWarmth'), fx.relight.warmth / 100);
    gl.uniform1f(u1('uInvert'), fx.invert.enabled ? fx.invert.amount / 100 : 0);
    gl.uniform1f(u1('uSolarize'), fx.invert.solarize / 100);
    gl.uniform1f(u1('uThermal'), fx.thermal.enabled ? fx.thermal.amount / 100 : 0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // ================= PASS 2: Spatial Effects + Masks + Optical Finish =================
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.useProgram(this.prog2);
    gl.bindVertexArray(this.vao);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.pass1Tex);
    gl.uniform1i(gl.getUniformLocation(this.prog2, 'uPass1Tex'), 0);

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.imageTex);
    gl.uniform1i(gl.getUniformLocation(this.prog2, 'uOriginalTex'), 1);

    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.uniform1i(gl.getUniformLocation(this.prog2, 'uMaskTex'), 2);

    const u2 = (name: string) => gl.getUniformLocation(this.prog2, name);
    gl.uniform2f(u2('uResolution'), this.width, this.height);
    gl.uniform1f(u2('uFlipOriginalY'), 1.0);

    gl.uniform1f(u2('uCompareOriginal'), options.compareOriginal ? 1.0 : 0.0);
    gl.uniform1f(u2('uSplitEnabled'), options.splitEnabled ? 1.0 : 0.0);
    gl.uniform1f(u2('uSplitPos'), options.splitPos ?? 0.5);

    // Detail & Denoise
    gl.uniform1f(u2('uDetail'), (fx.detail.enabled ? fx.detail.amount / 100 : 0) + Math.max(0, edits.develop.clarity / 100));
    gl.uniform1f(u2('uAcutance'), fx.acutance.enabled ? fx.acutance.amount / 100 : 0);
    gl.uniform1f(u2('uLensSharpen'), fx.lensSharpen.enabled ? fx.lensSharpen.amount / 100 : 0);
    gl.uniform1f(u2('uAiDenoise'), fx.aiDenoise.enabled ? fx.aiDenoise.amount / 100 : 0);

    // Motion Blur
    const mb = fx.motionBlur;
    const mbTypeMap = { linear: 0, zoom: 1, spin: 2 };
    const areaMap = { all: 0, background: 1, subject: 2, mask: 3 };
    gl.uniform1f(u2('uMotionEnabled'), mb.enabled ? 1.0 : 0.0);
    gl.uniform1i(u2('uMotionType'), mbTypeMap[mb.type]);
    gl.uniform1f(u2('uMotionAmount'), mb.amount / 100);
    gl.uniform1f(u2('uMotionAngle'), (mb.angle * Math.PI) / 180);
    gl.uniform1i(u2('uMotionAreaMode'), areaMap[mb.areaMode]);
    gl.uniform1f(u2('uShowMaskOverlay'), options.showMaskOverlay ? 1.0 : 0.0);

    // Crystal Filter
    const cf = fx.crystalFilter;
    const shapeMap = { wedge: 0, split: 1, triangle: 2, square: 3, hexagon: 4, core: 5 };
    gl.uniform1f(u2('uCrystalEnabled'), cf.enabled ? 1.0 : 0.0);
    gl.uniform1i(u2('uCrystalShape'), shapeMap[cf.shape]);
    gl.uniform1f(u2('uCrystalAngle'), (cf.angle * Math.PI) / 180);
    gl.uniform1f(u2('uCrystalSize'), cf.size / 100);
    gl.uniform1f(u2('uCrystalSpread'), cf.spread / 100);
    gl.uniform1f(u2('uCrystalFeather'), cf.feather / 100);
    gl.uniform1f(u2('uCrystalAmount'), cf.amount / 100);
    gl.uniform1f(u2('uCrystalRainbow'), cf.rainbow / 100);
    gl.uniform1f(u2('uCrystalSoftness'), cf.softness / 100);
    gl.uniform2f(u2('uCrystalCenter'), cf.centerX / 100, 1.0 - cf.centerY / 100);
    gl.uniform2f(u2('uCrystalTilt'), cf.tiltX / 100, cf.tiltY / 100);

    // Other Lens & Glow Effects
    gl.uniform1f(u2('uPrismAmount'), fx.prismFilter.enabled ? fx.prismFilter.amount / 100 : 0);
    gl.uniform1f(u2('uPrismAngle'), (fx.prismFilter.angle * Math.PI) / 180);
    gl.uniform1f(u2('uPrismDispersion'), fx.prismFilter.dispersion / 100);
    gl.uniform1f(u2('uTexturedGlass'), fx.texturedGlass.enabled ? fx.texturedGlass.amount / 100 : 0);
    gl.uniform1f(u2('uTexturedScale'), fx.texturedGlass.scale / 100);
    gl.uniform1f(u2('uPetalLens'), fx.petalLens.enabled ? fx.petalLens.amount / 100 : 0);

    const halationStrength = edits.film.gate.texture ? edits.film.halation / 100 : 0;
    gl.uniform1f(u2('uHalation'), halationStrength);
    gl.uniform1f(u2('uBloom'), fx.bloom.enabled ? fx.bloom.amount / 100 : 0);
    gl.uniform1f(u2('uBloomThreshold'), fx.bloom.threshold / 100);
    gl.uniform1f(u2('uMist'), fx.mistFilter.enabled ? fx.mistFilter.amount / 100 : 0);
    gl.uniform1f(u2('uSubjectGlow'), fx.subjectGlow.enabled ? fx.subjectGlow.amount / 100 : 0);
    gl.uniform1f(u2('uStarFilter'), fx.starFilter.enabled ? fx.starFilter.amount / 100 : 0);
    gl.uniform1f(u2('uStreakFilter'), fx.streakFilter.enabled ? fx.streakFilter.amount / 100 : 0);

    // Light Leak
    const ll = fx.lightLeak;
    const llProfile = LIGHT_LEAK_CHARACTERS.find((c) => c.id === ll.character) ?? LIGHT_LEAK_CHARACTERS[1];
    const leakActive = ll.enabled && ll.character !== 'off';
    gl.uniform1f(u2('uLightLeakEnabled'), leakActive ? 1.0 : 0.0);
    gl.uniform1f(u2('uLightLeakAmount'), ll.amount / 100);
    gl.uniform1f(u2('uLightLeakPos'), ll.position / 100);
    gl.uniform1f(u2('uLightLeakRot'), (ll.rotation * Math.PI) / 180);
    gl.uniform1f(u2('uLightLeakSoftness'), ll.softness / 100);
    gl.uniform3f(u2('uLightLeakColorA'), llProfile.colorA[0], llProfile.colorA[1], llProfile.colorA[2]);
    gl.uniform3f(u2('uLightLeakColorB'), llProfile.colorB[0], llProfile.colorB[1], llProfile.colorB[2]);

    // Grain, Damage, Vignette
    const grainStrength = edits.film.gate.texture ? edits.film.grain / 100 + Math.max(0, edits.film.development) * 0.09 : 0;
    gl.uniform1f(u2('uGrain'), grainStrength);
    gl.uniform1f(u2('uGrainSize'), edits.film.grainSize / 100);
    gl.uniform1f(u2('uFilmDamage'), fx.filmDamage.enabled ? fx.filmDamage.amount / 100 : 0);
    gl.uniform1f(u2('uVignette'), fx.vignetting.enabled ? fx.vignetting.amount / 100 : 0);
    gl.uniform1f(u2('uVignetteMid'), fx.vignetting.midpoint / 100);
    gl.uniform1f(u2('uVignetteFeather'), fx.vignetting.feather / 100);
    gl.uniform1f(u2('uVhsScanlines'), fx.vhs.enabled ? fx.vhs.amount / 100 : 0);

    // Face & Skin Retouch + Makeup Studio
    const rt = edits.retouch;
    gl.uniform1f(u2('uRetouchEnabled'), rt.enabled ? 1.0 : 0.0);
    gl.uniform4f(
      u2('uFaceRegion'),
      rt.faceRegion.cx,
      1.0 - rt.faceRegion.cy,
      rt.faceRegion.rx,
      rt.faceRegion.ry
    );
    gl.uniform1f(u2('uShowSkinMask'), rt.showSkinMask && !options.compareOriginal ? 1.0 : 0.0);
    gl.uniform1f(u2('uSkinSmooth'), rt.skinSmooth / 100);
    gl.uniform1f(u2('uTexturePreserve'), rt.texturePreserve / 100);
    gl.uniform1f(u2('uPreserveMakeup'), rt.preserveMakeup ? rt.preserveMakeupStrength / 100 : 0.0);
    gl.uniform1f(u2('uEvenSkinTone'), rt.evenSkinTone / 100);
    gl.uniform1f(u2('uSkinWarmth'), rt.skinWarmth / 50);
    gl.uniform1f(u2('uAutoBlemish'), rt.autoBlemish / 100);

    const blemishes = rt.blemishes.slice(0, 24);
    gl.uniform1i(u2('uBlemishCount'), blemishes.length);
    const blemishFlat = new Float32Array(24 * 3);
    blemishes.forEach((b, i) => {
      blemishFlat[i * 3 + 0] = b.x;
      blemishFlat[i * 3 + 1] = 1.0 - b.y;
      blemishFlat[i * 3 + 2] = b.radius;
    });
    gl.uniform3fv(u2('uBlemishes'), blemishFlat);

    gl.uniform1f(u2('uUnderEye'), rt.underEyeBrighten / 100);
    gl.uniform1f(u2('uEyeClarity'), rt.eyeClarity / 100);
    gl.uniform1f(u2('uTeethWhiten'), rt.teethWhiten / 100);

    const lipRgb = hexToRgbUnit(rt.lipstickColor);
    const blushRgb = hexToRgbUnit(rt.blushColor);
    const shadowRgb = hexToRgbUnit(rt.eyeshadowColor);
    gl.uniform3f(u2('uLipColor'), lipRgb[0], lipRgb[1], lipRgb[2]);
    gl.uniform1f(u2('uLipAmount'), rt.lipstickAmount / 100);
    gl.uniform1f(u2('uLipGloss'), rt.lipGloss / 100);
    gl.uniform3f(u2('uBlushColor'), blushRgb[0], blushRgb[1], blushRgb[2]);
    gl.uniform1f(u2('uBlushAmount'), rt.blushAmount / 100);
    gl.uniform3f(u2('uEyeshadowColor'), shadowRgb[0], shadowRgb[1], shadowRgb[2]);
    gl.uniform1f(u2('uEyeshadowAmount'), rt.eyeshadowAmount / 100);
    gl.uniform1f(u2('uEyelinerAmount'), rt.eyelinerAmount / 100);
    gl.uniform1f(u2('uHighlighterAmount'), rt.highlighterAmount / 100);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  public computeHistogram(): { r: number[]; g: number[]; b: number[]; l: number[] } {
    const r = new Array(64).fill(0);
    const g = new Array(64).fill(0);
    const b = new Array(64).fill(0);
    const l = new Array(64).fill(0);
    if (!this.hasImage) return { r, g, b, l };

    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = 128;
    sampleCanvas.height = 128;
    const ctx = sampleCanvas.getContext('2d');
    if (!ctx) return { r, g, b, l };
    ctx.drawImage(this.canvas, 0, 0, 128, 128);
    const pixels = ctx.getImageData(0, 0, 128, 128).data;
    for (let i = 0; i < pixels.length; i += 4) {
      const rv = pixels[i];
      const gv = pixels[i + 1];
      const bv = pixels[i + 2];
      const lv = Math.round(rv * 0.2126 + gv * 0.7152 + bv * 0.0722);
      r[rv >> 2]++;
      g[gv >> 2]++;
      b[bv >> 2]++;
      l[lv >> 2]++;
    }
    const maxVal = Math.max(1, ...l, ...r, ...g, ...b);
    for (let i = 0; i < 64; i++) {
      r[i] /= maxVal;
      g[i] /= maxVal;
      b[i] /= maxVal;
      l[i] /= maxVal;
    }
    return { r, g, b, l };
  }

  public exportFinalDataUrl(edits: EditState, opts: ExportOptions): string {
    // Re-render without overlays/split
    this.render(edits, { compareOriginal: false, splitEnabled: false, showMaskOverlay: false });

    let outW = this.width;
    let outH = this.height;
    if (opts.maxEdge !== 'full') {
      const limit = Number(opts.maxEdge);
      if (Math.max(outW, outH) > limit) {
        const s = limit / Math.max(outW, outH);
        outW = Math.round(outW * s);
        outH = Math.round(outH * s);
      }
    }

    const fx = edits.effects;
    const padX = fx.frame.enabled ? Math.round(outW * (fx.frame.thickness / 100)) : 0;
    const padTop = padX;
    const padBottom = fx.frame.enabled && fx.frame.style === 'polaroid' ? Math.round(padX * 2.8) : padX;

    const out = document.createElement('canvas');
    out.width = outW + padX * 2;
    out.height = outH + padTop + padBottom;
    const ctx = out.getContext('2d')!;

    if (fx.frame.enabled) {
      ctx.fillStyle = fx.frame.color;
      ctx.fillRect(0, 0, out.width, out.height);
    }

    ctx.drawImage(this.canvas, padX, padTop, outW, outH);

    // 35mm / 120mm Film Border
    if (fx.filmBorder.enabled) {
      const bw = Math.round(outW * 0.045);
      ctx.save();
      ctx.globalAlpha = fx.filmBorder.opacity / 100;
      ctx.fillStyle = '#09090b';
      ctx.fillRect(padX, padTop, bw, outH);
      ctx.fillRect(padX + outW - bw, padTop, bw, outH);
      ctx.fillStyle = '#d4d4d8';
      const holeCount = 12;
      const holeH = (outH / holeCount) * 0.42;
      const holeW = bw * 0.45;
      for (let i = 0; i < holeCount; i++) {
        const y = padTop + (i + 0.3) * (outH / holeCount);
        ctx.fillRect(padX + (bw - holeW) / 2, y, holeW, holeH);
        ctx.fillRect(padX + outW - bw + (bw - holeW) / 2, y, holeW, holeH);
      }
      ctx.restore();
    }

    // Quartz Date Stamp
    if (fx.dateStamp.enabled && fx.dateStamp.text.trim()) {
      ctx.save();
      const fontSize = Math.max(16, Math.round(outW * 0.028));
      ctx.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = fx.dateStamp.color;
      ctx.shadowColor = fx.dateStamp.color;
      ctx.shadowBlur = 10;
      const margin = Math.round(outW * 0.04);
      const metrics = ctx.measureText(fx.dateStamp.text);
      const x = fx.dateStamp.position.endsWith('r') ? padX + outW - metrics.width - margin : padX + margin;
      const y = fx.dateStamp.position.startsWith('b') ? padTop + outH - margin : padTop + margin + fontSize;
      ctx.fillText(fx.dateStamp.text, x, y);
      ctx.restore();
    }

    // Watermark
    if (opts.watermarkEnabled && opts.watermarkText.trim()) {
      ctx.save();
      const fontSize = Math.max(14, Math.round(outW * 0.022));
      ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillStyle = `rgba(255,255,255,${opts.watermarkOpacity / 100})`;
      const metrics = ctx.measureText(opts.watermarkText);
      ctx.fillText(opts.watermarkText, out.width - metrics.width - 28, out.height - 24);
      ctx.restore();
    }

    const mime = opts.format === 'png' ? 'image/png' : opts.format === 'webp' ? 'image/webp' : 'image/jpeg';
    return out.toDataURL(mime, opts.quality / 100);
  }

  public dispose() {
    const { gl } = this;
    gl.deleteProgram(this.prog1);
    gl.deleteProgram(this.prog2);
    gl.deleteTexture(this.imageTex);
    gl.deleteTexture(this.curveTex);
    gl.deleteTexture(this.maskTex);
    gl.deleteTexture(this.pass1Tex);
    gl.deleteFramebuffer(this.pass1Fbo);
  }
}
