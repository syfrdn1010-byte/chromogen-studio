export type InspectorTab = 'library' | 'film' | 'develop' | 'color' | 'effects' | 'retouch' | 'presets' | 'crop';

export type FilmStockId =
  | 'neutral'
  | 'nocta-500t'
  | 'aureon-100'
  | 'aurex-400'
  | 'solia-200'
  | 'cira-200'
  | 'meridian-250'
  | 'viridia-250'
  | 'verel-400'
  | 'sevra-400'
  | 'vesper-400'
  | 'argent-400'
  | 'prisma';

export type FilmVariant = 'Standard' | 'Warm' | 'II';

export interface FilmGateState {
  texture: boolean;
  grading: boolean;
  print: boolean;
  scan: boolean;
}

export interface FilmSettings {
  stockId: FilmStockId;
  variant: FilmVariant;
  amount: number; // 0..100
  shotExposure: number; // -2.0..2.0
  development: number; // -2..3 (Pull -2 to Push +3)
  gate: FilmGateState;
  grain: number; // 0..100
  grainSize: number; // 0..100
  halation: number; // 0..100
  bwFilter: 'none' | 'yellow' | 'orange' | 'red' | 'green';
  bwToner: 'none' | 'selenium' | 'sepia' | 'cyanotype';
}

export interface DevelopSettings {
  temperature: number; // -100..100
  tint: number; // -100..100
  exposure: number; // -3..3
  contrast: number; // -100..100
  highlights: number; // -100..100
  shadows: number; // -100..100
  whites: number; // -100..100
  blacks: number; // -100..100
  anchorBlackPoint: boolean;
  clarity: number; // -100..100
  dehaze: number; // -100..100
  vibrance: number; // -100..100
  saturation: number; // -100..100
}

export type HslChannel = 'red' | 'orange' | 'yellow' | 'green' | 'aqua' | 'blue' | 'purple' | 'magenta';

export interface HslAdjustment {
  hue: number; // -100..100
  saturation: number; // -100..100
  luminance: number; // -100..100
}

export interface ColorSettings {
  hsl: Record<HslChannel, HslAdjustment>;
  isolateChannel: HslChannel | null; // Chromogen "See one colour on its own"
  shadowHue: number; // 0..360
  shadowSat: number; // 0..100
  highlightHue: number; // 0..360
  highlightSat: number; // 0..100
  splitBalance: number; // -100..100
  curvePoints: Array<{ x: number; y: number }>; // normalized 0..1
  lutName: string | null;
  lutAmount: number; // 0..100
}

export type MotionBlurType = 'linear' | 'zoom' | 'spin';
export type EffectAreaMode = 'all' | 'background' | 'subject' | 'mask';

export interface MotionBlurSettings {
  enabled: boolean;
  type: MotionBlurType;
  amount: number; // 0..100
  angle: number; // -180..180
  areaMode: EffectAreaMode;
  showArea: 'auto' | 'on' | 'off';
}

export type CrystalShape = 'wedge' | 'split' | 'triangle' | 'square' | 'hexagon' | 'core';

export interface CrystalFilterSettings {
  enabled: boolean;
  shape: CrystalShape;
  showOverlay: 'auto' | 'on' | 'off';
  angle: number; // -180..180
  size: number; // 5..100
  spread: number; // 0..100
  feather: number; // 0..100
  amount: number; // 0..100
  rainbow: number; // 0..100
  softness: number; // 0..100
  centerX: number; // 0..100
  centerY: number; // 0..100
  tiltX: number; // 0..100
  tiltY: number; // 0..100
}

export type LightLeakCharacter =
  | 'off'
  | 'edge-fog'
  | 'warm-burn'
  | 'crimson-leak'
  | 'amber-streak'
  | 'violet-haze'
  | 'prism-leak';

export interface LightLeakSettings {
  enabled: boolean;
  character: LightLeakCharacter;
  amount: number; // 0..100
  position: number; // 0..100
  rotation: number; // 0..360
  hueShift: number; // -180..180
  softness: number; // 0..100
}

export type EffectId =
  | 'digicam'
  | 'instant-film'
  | 'super-8'
  | 'vhs'
  | 'date-stamp'
  | 'grain'
  | 'halation'
  | 'light-leak'
  | 'pre-exposed'
  | 'scan'
  | 'film-damage'
  | 'bloom'
  | 'subject-glow'
  | 'relight'
  | 'dehaze'
  | 'lens-correction'
  | 'vignetting'
  | 'petal-lens'
  | 'mist-filter'
  | 'motion-blur'
  | 'star-filter'
  | 'streak-filter'
  | 'prism-filter'
  | 'crystal-filter'
  | 'textured-glass'
  | 'invert'
  | 'thermal'
  | 'detail'
  | 'acutance'
  | 'ai-denoise'
  | 'lens-sharpen'
  | 'frame'
  | 'film-border';

export interface EffectsSettings {
  motionBlur: MotionBlurSettings;
  crystalFilter: CrystalFilterSettings;
  lightLeak: LightLeakSettings;
  // Additional rich effects with amounts (0..100) & enabled toggles
  bloom: { enabled: boolean; amount: number; threshold: number; radius: number };
  mistFilter: { enabled: boolean; amount: number; warmth: number };
  vignetting: { enabled: boolean; amount: number; midpoint: number; feather: number };
  prismFilter: { enabled: boolean; amount: number; angle: number; dispersion: number };
  starFilter: { enabled: boolean; amount: number; points: number; angle: number };
  streakFilter: { enabled: boolean; amount: number; angle: number; tint: number };
  texturedGlass: { enabled: boolean; amount: number; scale: number };
  petalLens: { enabled: boolean; amount: number; swirl: number };
  lensCorrection: { enabled: boolean; distortion: number; chromaticAberration: number; vignetteFix: number };
  digicam: { enabled: boolean; amount: number; flash: number };
  instantFilm: { enabled: boolean; amount: number; border: boolean };
  super8: { enabled: boolean; amount: number; flicker: number };
  vhs: { enabled: boolean; amount: number; tracking: number };
  dateStamp: { enabled: boolean; text: string; color: string; position: 'br' | 'bl' | 'tr' | 'tl' };
  preExposed: { enabled: boolean; amount: number; tint: number };
  scan: { enabled: boolean; amount: number; contrast: number };
  filmDamage: { enabled: boolean; amount: number; dust: number };
  subjectGlow: { enabled: boolean; amount: number; radius: number };
  relight: { enabled: boolean; amount: number; direction: number; warmth: number };
  invert: { enabled: boolean; amount: number; solarize: number };
  thermal: { enabled: boolean; amount: number };
  detail: { enabled: boolean; amount: number; radius: number };
  acutance: { enabled: boolean; amount: number };
  aiDenoise: { enabled: boolean; amount: number; colorDenoise: number };
  lensSharpen: { enabled: boolean; amount: number };
  frame: { enabled: boolean; style: 'gallery' | 'minimal' | 'polaroid' | 'editorial'; thickness: number; color: string };
  filmBorder: { enabled: boolean; style: '35mm' | '120mm' | 'contact'; opacity: number };
}

export interface CropSettings {
  aspectRatio: 'free' | '1:1' | '4:5' | '3:2' | '4:3' | '16:9' | '9:16';
  rotation: number; // -45..45
  flipH: boolean;
  flipV: boolean;
  zoom: number; // 1..2
  offsetX: number; // -0.5..0.5
  offsetY: number; // -0.5..0.5
}

export interface BlemishSpot {
  id: string;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  radius: number; // normalized 0.005..0.05
}

export interface FaceRegion {
  cx: number; // 0..1
  cy: number; // 0..1
  rx: number; // 0.05..0.4
  ry: number; // 0.05..0.45
}

export interface RetouchSettings {
  enabled: boolean;
  faceDetected: boolean;
  faceRegion: FaceRegion;
  showSkinMask: boolean;
  showFaceGuides: boolean;
  // Skin & Blemish Retouch
  skinSmooth: number; // 0..100 (frequency separation)
  texturePreserve: number; // 0..100 (keeps natural pores)
  preserveMakeup: boolean;
  preserveMakeupStrength: number; // 0..100
  evenSkinTone: number; // 0..100
  skinWarmth: number; // -50..50
  autoBlemish: number; // 0..100 (auto acne/spot suppression in skin)
  blemishes: BlemishSpot[]; // manual click-to-heal spots
  underEyeBrighten: number; // 0..100
  eyeClarity: number; // 0..100
  teethWhiten: number; // 0..100
  // Makeup Studio
  lipstickColor: string;
  lipstickAmount: number; // 0..100
  lipGloss: number; // 0..100
  blushColor: string;
  blushAmount: number; // 0..100
  eyeshadowColor: string;
  eyeshadowAmount: number; // 0..100
  eyelinerAmount: number; // 0..100
  highlighterAmount: number; // 0..100
}

export interface PresetModules {
  film: boolean;
  develop: boolean;
  color: boolean;
  effects: boolean;
  retouch: boolean;
}

export interface SavedPreset {
  id: string;
  name: string;
  category: 'Portrait' | 'Film' | 'Editorial' | 'Makeup' | 'Custom';
  createdAt: number;
  isBuiltIn?: boolean;
  modules: PresetModules;
  edits: EditState;
}

export interface EditState {
  film: FilmSettings;
  develop: DevelopSettings;
  color: ColorSettings;
  effects: EffectsSettings;
  retouch: RetouchSettings;
  crop: CropSettings;
}

export interface PhotoItem {
  id: string;
  name: string;
  filePath?: string;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes?: number;
  camera?: string;
  lens?: string;
  iso?: number;
  aperture?: string;
  shutter?: string;
  rating: number; // 0..5
  flag: 'none' | 'pick' | 'reject';
  edits: EditState;
  maskDataUrl?: string; // persisted brush mask for Motion Blur / local effects
}

export interface BrushToolState {
  active: boolean;
  targetEffect: 'motion-blur' | null;
  mode: 'erase' | 'restore';
  size: number; // 10..400
  opacity: number; // 10..100
  feather: number; // 0..100
}

export interface ExportOptions {
  format: 'jpeg' | 'png' | 'webp';
  quality: number; // 10..100
  maxEdge: 'full' | '2048' | '1080';
  colorSpace: 'sRGB' | 'Display P3' | 'Adobe RGB';
  watermarkEnabled: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  filenameSuffix: string;
}

declare global {
  interface Window {
    chromogenNative?: {
      platform: string;
      isElectron: boolean;
      openPhotos: () => Promise<Array<{ name: string; filePath: string; size: number; modifiedAt: number; dataUrl: string; sidecar?: EditState | null }>>;
      openFolder: () => Promise<Array<{ name: string; filePath: string; size: number; modifiedAt: number; dataUrl: string; sidecar?: EditState | null }>>;
      saveSidecar: (filePath: string, state: EditState) => Promise<{ ok: boolean; sidecarPath?: string }>;
      exportImage: (defaultName: string, base64Data: string, extension: string) => Promise<{ ok: boolean; filePath?: string }>;
      revealInFinder: (filePath: string) => Promise<void>;
      onMenuAction: (cb: (action: string) => void) => () => void;
      onMenuTab: (cb: (tab: InspectorTab) => void) => () => void;
    };
  }
}
