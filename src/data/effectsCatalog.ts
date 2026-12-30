import { CrystalShape, EffectId, LightLeakCharacter } from '../types/editor';

export type EffectCategory = 'all' | 'film' | 'look' | 'light' | 'lens' | 'color' | 'detail' | 'print';

export interface EffectCatalogItem {
  id: EffectId;
  name: string;
  group:
    | 'Camera Looks'
    | 'Film Character'
    | 'Light & Atmosphere'
    | 'Lens & Filters'
    | 'Color Effects'
    | 'Sharpness & Detail'
    | 'Print';
  category: EffectCategory;
  description: string;
  featured?: boolean;
}

export const EFFECTS_CATALOG: EffectCatalogItem[] = [
  // Camera Looks
  { id: 'digicam', name: 'Digicam', group: 'Camera Looks', category: 'look', description: 'Early-2000s CCD color & flash punch' },
  { id: 'instant-film', name: 'Instant Film', group: 'Camera Looks', category: 'look', description: 'Creamy instant print emulsion & border' },
  { id: 'super-8', name: 'Super 8', group: 'Camera Looks', category: 'look', description: 'Vintage 8mm gate warmth & soft weave' },
  { id: 'vhs', name: 'VHS', group: 'Camera Looks', category: 'look', description: 'Analog tape chroma bleed & scanlines' },
  { id: 'date-stamp', name: 'Date Stamp', group: 'Camera Looks', category: 'look', description: 'Glowing 90s quartz LED date imprint' },

  // Film Character
  { id: 'grain', name: 'Grain', group: 'Film Character', category: 'film', description: 'Optical-density organic silver grain', featured: true },
  { id: 'halation', name: 'Halation', group: 'Film Character', category: 'film', description: 'Linear-light red-orange highlight scatter', featured: true },
  { id: 'light-leak', name: 'Light Leak', group: 'Film Character', category: 'film', description: 'Authentic film-back edge fog & light burns', featured: true },
  { id: 'pre-exposed', name: 'Pre-Exposed', group: 'Film Character', category: 'film', description: 'Subtle shadow veil & vintage base fog' },
  { id: 'scan', name: 'Scan', group: 'Film Character', category: 'film', description: 'Lab scanner density & highlight roll-off', featured: true },
  { id: 'film-damage', name: 'Film Damage', group: 'Film Character', category: 'film', description: 'Fine emulsion dust & hairlines' },

  // Light & Atmosphere
  { id: 'bloom', name: 'Bloom', group: 'Light & Atmosphere', category: 'light', description: 'Dreamy specular highlight diffusion' },
  { id: 'subject-glow', name: 'Subject Glow', group: 'Light & Atmosphere', category: 'light', description: 'Soft ethereal aura around bright tones' },
  { id: 'relight', name: 'Relight', group: 'Light & Atmosphere', category: 'light', description: 'Directional studio key-light sculpting' },
  { id: 'dehaze', name: 'Dehaze', group: 'Light & Atmosphere', category: 'light', description: 'Atmospheric haze removal or addition' },

  // Lens & Filters
  { id: 'lens-correction', name: 'Lens Correction', group: 'Lens & Filters', category: 'lens', description: 'Barrel distortion, CA & corner fix' },
  { id: 'vignetting', name: 'Vignetting', group: 'Lens & Filters', category: 'lens', description: 'Optical corner light falloff' },
  { id: 'petal-lens', name: 'Petal Lens', group: 'Lens & Filters', category: 'lens', description: 'Swirly vintage Petzval edge bokeh' },
  { id: 'mist-filter', name: 'Mist Filter', group: 'Lens & Filters', category: 'lens', description: 'Black Pro-Mist halation & low-contrast glow' },
  { id: 'motion-blur', name: 'Motion Blur', group: 'Lens & Filters', category: 'lens', description: 'Linear, Zoom & Spin blur with brush mask', featured: true },
  { id: 'star-filter', name: 'Star Filter', group: 'Lens & Filters', category: 'lens', description: 'Cross-screen specular diffraction spikes' },
  { id: 'streak-filter', name: 'Streak Filter', group: 'Lens & Filters', category: 'lens', description: 'Anamorphic horizontal lens flares' },
  { id: 'prism-filter', name: 'Prism Filter', group: 'Lens & Filters', category: 'lens', description: 'Optical glass refraction & chromatic edge' },
  { id: 'crystal-filter', name: 'Crystal Filter', group: 'Lens & Filters', category: 'lens', description: 'Cut-glass kaleidoscopic echo facets', featured: true },
  { id: 'textured-glass', name: 'Textured Glass', group: 'Lens & Filters', category: 'lens', description: 'Ribbed architectural glass refraction' },

  // Color Effects
  { id: 'invert', name: 'Invert', group: 'Color Effects', category: 'color', description: 'Negative invert & darkroom solarize' },
  { id: 'thermal', name: 'Thermal', group: 'Color Effects', category: 'color', description: 'Infrared false-color thermal spectrum' },

  // Sharpness & Detail
  { id: 'detail', name: 'Detail', group: 'Sharpness & Detail', category: 'detail', description: 'Micro-contrast & local texture clarity' },
  { id: 'acutance', name: 'Acutance', group: 'Sharpness & Detail', category: 'detail', description: 'Film-like edge crispness without halos' },
  { id: 'ai-denoise', name: 'AI Denoise', group: 'Sharpness & Detail', category: 'detail', description: 'Edge-preserving high-ISO noise reduction' },
  { id: 'lens-sharpen', name: 'Lens Sharpen', group: 'Sharpness & Detail', category: 'detail', description: 'Optical deconvolution sharpening' },

  // Print
  { id: 'frame', name: 'Frame', group: 'Print', category: 'print', description: 'Gallery mat, minimal border & polaroid' },
  { id: 'film-border', name: 'Film Border', group: 'Print', category: 'print', description: '35mm sprocket & medium-format negative edge' },
];

export const CRYSTAL_SHAPES: Array<{ id: CrystalShape; label: string; desc: string }> = [
  { id: 'wedge', label: 'Wedge', desc: 'Angled side prism echo' },
  { id: 'split', label: 'Split', desc: 'Dual split-diopter reflection' },
  { id: 'triangle', label: 'Triangle', desc: '3-facet triangular refraction' },
  { id: 'square', label: 'Square', desc: '4-facet architectural echo' },
  { id: 'hexagon', label: 'Hexagon', desc: '6-facet kaleidoscope echoes' },
  { id: 'core', label: 'Core', desc: 'Radial halo refraction ring' },
];

export const LIGHT_LEAK_CHARACTERS: Array<{
  id: LightLeakCharacter;
  label: string;
  gradient: string;
  colorA: [number, number, number];
  colorB: [number, number, number];
}> = [
  { id: 'off', label: 'Off', gradient: 'linear-gradient(135deg, #27272a, #18181b)', colorA: [0, 0, 0], colorB: [0, 0, 0] },
  { id: 'edge-fog', label: 'Edge Fog', gradient: 'linear-gradient(90deg, #ff5b1f, #ffb347 45%, #18181b 90%)', colorA: [1.0, 0.36, 0.12], colorB: [1.0, 0.72, 0.28] },
  { id: 'warm-burn', label: 'Warm Burn', gradient: 'linear-gradient(135deg, #ff3b00, #ff9900 55%, #27150a)', colorA: [1.0, 0.24, 0.04], colorB: [1.0, 0.62, 0.14] },
  { id: 'crimson-leak', label: 'Crimson Leak', gradient: 'linear-gradient(90deg, #dc2626, #f43f5e 45%, #1c1017)', colorA: [0.95, 0.12, 0.18], colorB: [1.0, 0.38, 0.25] },
  { id: 'amber-streak', label: 'Amber Streak', gradient: 'linear-gradient(110deg, #f59e0b, #fef08a 40%, #1c1917 85%)', colorA: [0.98, 0.62, 0.08], colorB: [1.0, 0.9, 0.45] },
  { id: 'violet-haze', label: 'Violet Haze', gradient: 'linear-gradient(135deg, #a855f7, #ec4899 50%, #18181b)', colorA: [0.68, 0.32, 0.96], colorB: [0.95, 0.32, 0.58] },
  { id: 'prism-leak', label: 'Prism Leak', gradient: 'linear-gradient(120deg, #38bdf8, #f472b6 50%, #fbbf24)', colorA: [0.22, 0.74, 0.97], colorB: [0.98, 0.48, 0.32] },
];
