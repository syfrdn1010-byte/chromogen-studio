import { create } from 'zustand';
import {
  BlemishSpot,
  BrushToolState,
  EditState,
  EffectId,
  InspectorTab,
  PhotoItem,
  PresetModules,
  SavedPreset,
} from '../types/editor';
import { cloneEdits, createDefaultEdits } from '../data/defaultEdits';
import { getFilmStock } from '../data/filmStocks';
import tennisSample from '../assets/samples/tennis.jpg';
import tokyoSample from '../assets/samples/tokyo.jpg';
import terraceSample from '../assets/samples/terrace.jpg';

const PRESETS_STORAGE_KEY = 'chromogen_studio_presets_v1';

function buildBuiltInPresets(): SavedPreset[] {
  const editorial = createDefaultEdits();
  editorial.film.stockId = 'verel-400';
  editorial.film.grain = 20;
  editorial.film.halation = 22;
  editorial.develop.highlights = -16;
  editorial.develop.shadows = 14;
  editorial.develop.vibrance = 10;
  editorial.retouch.skinSmooth = 46;
  editorial.retouch.texturePreserve = 62;
  editorial.retouch.preserveMakeup = true;
  editorial.retouch.preserveMakeupStrength = 88;
  editorial.retouch.autoBlemish = 55;
  editorial.retouch.evenSkinTone = 32;
  editorial.retouch.underEyeBrighten = 28;
  editorial.retouch.eyeClarity = 30;
  editorial.retouch.lipstickColor = '#c94a58';
  editorial.retouch.lipstickAmount = 32;
  editorial.retouch.lipGloss = 28;
  editorial.retouch.blushColor = '#e87a7a';
  editorial.retouch.blushAmount = 24;
  editorial.retouch.highlighterAmount = 25;

  const cleanSkin = createDefaultEdits();
  cleanSkin.retouch.skinSmooth = 38;
  cleanSkin.retouch.texturePreserve = 68;
  cleanSkin.retouch.preserveMakeup = true;
  cleanSkin.retouch.preserveMakeupStrength = 92;
  cleanSkin.retouch.autoBlemish = 64;
  cleanSkin.retouch.evenSkinTone = 38;
  cleanSkin.retouch.underEyeBrighten = 24;
  cleanSkin.retouch.eyeClarity = 22;

  const tennis = createDefaultEdits();
  tennis.film.stockId = 'solia-200';
  tennis.film.grain = 28;
  tennis.film.halation = 38;
  tennis.effects.motionBlur.enabled = true;
  tennis.effects.motionBlur.type = 'linear';
  tennis.effects.motionBlur.amount = 77;
  tennis.effects.motionBlur.areaMode = 'background';
  tennis.effects.crystalFilter.enabled = true;
  tennis.effects.crystalFilter.shape = 'hexagon';
  tennis.effects.crystalFilter.amount = 58;
  tennis.effects.lightLeak.enabled = true;
  tennis.effects.lightLeak.character = 'edge-fog';
  tennis.effects.lightLeak.amount = 33;

  const tokyo = createDefaultEdits();
  tokyo.film.stockId = 'nocta-500t';
  tokyo.film.halation = 70;
  tokyo.effects.mistFilter.enabled = true;
  tokyo.effects.mistFilter.amount = 36;
  tokyo.effects.streakFilter.enabled = true;
  tokyo.effects.streakFilter.amount = 30;

  return [
    {
      id: 'builtin-editorial-beauty',
      name: 'Editorial Beauty & Glow',
      category: 'Portrait',
      createdAt: 1700000000001,
      isBuiltIn: true,
      modules: { film: true, develop: true, color: false, effects: false, retouch: true },
      edits: editorial,
    },
    {
      id: 'builtin-clean-skin',
      name: 'Natural Skin + Keep Makeup',
      category: 'Makeup',
      createdAt: 1700000000002,
      isBuiltIn: true,
      modules: { film: false, develop: false, color: false, effects: false, retouch: true },
      edits: cleanSkin,
    },
    {
      id: 'builtin-tennis-action',
      name: 'Solia 200 Action (Video Look)',
      category: 'Editorial',
      createdAt: 1700000000003,
      isBuiltIn: true,
      modules: { film: true, develop: true, color: true, effects: true, retouch: false },
      edits: tennis,
    },
    {
      id: 'builtin-tokyo-500t',
      name: 'Tokyo Night 500T Cine',
      category: 'Film',
      createdAt: 1700000000004,
      isBuiltIn: true,
      modules: { film: true, develop: true, color: true, effects: true, retouch: false },
      edits: tokyo,
    },
  ];
}

function loadUserPresets(): SavedPreset[] {
  const builtins = buildBuiltInPresets();
  try {
    const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return builtins;
    const parsed = JSON.parse(raw) as SavedPreset[];
    if (!Array.isArray(parsed)) return builtins;
    const userOnly = parsed.filter((p) => !p.isBuiltIn);
    return [...userOnly, ...builtins];
  } catch {
    return builtins;
  }
}

function persistUserPresets(all: SavedPreset[]) {
  try {
    const userOnly = all.filter((p) => !p.isBuiltIn);
    localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(userOnly));
  } catch {
    // ignore storage quota errors
  }
}

function mergePresetIntoEdits(base: EditState, preset: SavedPreset): EditState {
  const next = cloneEdits(base);
  const src = cloneEdits(preset.edits);
  if (preset.modules.film) next.film = src.film;
  if (preset.modules.develop) next.develop = src.develop;
  if (preset.modules.color) next.color = src.color;
  if (preset.modules.effects) next.effects = src.effects;
  if (preset.modules.retouch) {
    // Preserve this specific photo's detected face box and manual blemish spots!
    const keepFace = next.retouch.faceRegion;
    const keepDetected = next.retouch.faceDetected;
    const keepBlemishes = next.retouch.blemishes;
    next.retouch = {
      ...src.retouch,
      faceRegion: keepFace,
      faceDetected: keepDetected,
      blemishes: keepBlemishes,
      showSkinMask: false,
      showFaceGuides: false,
    };
  }
  return next;
}

const INITIAL_PHOTOS: PhotoItem[] = [
  {
    id: 'sample-terrace',
    name: 'L1008420_Amalfi_Portrait.jpg',
    dataUrl: terraceSample,
    width: 1600,
    height: 1200,
    camera: 'Leica Q3',
    lens: 'Summilux 28mm f/1.7',
    iso: 100,
    aperture: 'f/2.8',
    shutter: '1/500s',
    rating: 5,
    flag: 'pick',
    edits: (() => {
      const e = createDefaultEdits();
      e.film.stockId = 'aureon-100';
      e.film.grain = 18;
      e.film.halation = 20;
      e.retouch.faceRegion = { cx: 0.505, cy: 0.225, rx: 0.065, ry: 0.105 };
      return e;
    })(),
  },
  {
    id: 'sample-tennis',
    name: 'DSC04812_Court_Action.jpg',
    dataUrl: tennisSample,
    width: 1200,
    height: 1600,
    camera: 'Sony A7 IV',
    lens: 'FE 85mm f/1.4 GM',
    iso: 400,
    aperture: 'f/2.0',
    shutter: '1/1600s',
    rating: 5,
    flag: 'pick',
    edits: (() => {
      const e = createDefaultEdits();
      e.retouch.faceRegion = { cx: 0.43, cy: 0.255, rx: 0.085, ry: 0.095 };
      return e;
    })(),
  },
  {
    id: 'sample-tokyo',
    name: 'DSCF2091_Shinjuku_Rain.jpg',
    dataUrl: tokyoSample,
    width: 1200,
    height: 1600,
    camera: 'Fujifilm X-Pro3',
    lens: 'XF 35mm f/1.4 R',
    iso: 1600,
    aperture: 'f/1.4',
    shutter: '1/125s',
    rating: 4,
    flag: 'pick',
    edits: (() => {
      const e = createDefaultEdits();
      e.film.stockId = 'nocta-500t';
      e.film.grain = 38;
      e.film.halation = 58;
      return e;
    })(),
  },
];

interface EditorStore {
  photos: PhotoItem[];
  activePhotoId: string;
  selectedPhotoIds: string[];
  activeTab: InspectorTab;
  selectedEffectId: EffectId | null;
  copiedEdits: EditState | null;

  // Saved Presets
  presets: SavedPreset[];

  // Undo / Redo per session
  history: EditState[];
  historyIndex: number;

  // Viewport & interactive tools
  zoom: number;
  compareOriginal: boolean;
  splitEnabled: boolean;
  splitPos: number;
  showPhotoTray: boolean;
  showHistogram: boolean;
  showAssistant: boolean;
  showExportModal: boolean;
  showSettingsModal: boolean;
  toast: string | null;

  // Brush Mask & Spot Heal Tools
  brush: BrushToolState;
  spotHealActive: boolean;
  spotHealSize: number; // px (12..80)
  maskClearSignal: number;
  maskInvertSignal: number;
  detectFaceSignal: number;

  // Selectors
  getActivePhoto: () => PhotoItem;

  // Photo & Tab Actions
  setActivePhoto: (id: string) => void;
  addPhotos: (items: PhotoItem[]) => void;
  setActiveTab: (tab: InspectorTab) => void;
  setSelectedEffectId: (id: EffectId | null) => void;
  updateEdits: (updater: (draft: EditState) => void, recordHistory?: boolean) => void;
  selectFilmStock: (stockId: EditState['film']['stockId']) => void;
  resetEdits: () => void;
  autoDevelop: () => void;
  applyVideoRecipe: () => void;
  undo: () => void;
  redo: () => void;
  copyEdits: () => void;
  pasteEdits: () => void;
  setRating: (id: string, rating: number) => void;
  setFlag: (id: string, flag: PhotoItem['flag']) => void;

  // Retouch & Spot Heal Actions
  setSpotHealActive: (active: boolean) => void;
  setSpotHealSize: (size: number) => void;
  addBlemishSpot: (spot: BlemishSpot) => void;
  undoLastBlemish: () => void;
  clearBlemishes: () => void;
  triggerDetectFace: () => void;

  // Presets & Batch Edit Actions
  savePreset: (name: string, category: SavedPreset['category'], modules: PresetModules) => void;
  deletePreset: (id: string) => void;
  applyPresetToActive: (presetId: string) => void;
  toggleSelectPhoto: (id: string) => void;
  selectAllPhotos: () => void;
  clearPhotoSelection: () => void;
  applyPresetToBatch: (presetId: string, targetIds?: string[]) => void;
  batchAutoDevelop: (targetIds?: string[]) => void;

  // UI & Viewport actions
  setZoom: (zoom: number) => void;
  setCompareOriginal: (val: boolean) => void;
  setSplitEnabled: (val: boolean) => void;
  setSplitPos: (pos: number) => void;
  togglePhotoTray: () => void;
  toggleHistogram: () => void;
  setShowAssistant: (val: boolean) => void;
  setShowExportModal: (val: boolean) => void;
  setShowSettingsModal: (val: boolean) => void;
  showToast: (msg: string) => void;

  // Brush Mask actions
  setBrush: (partial: Partial<BrushToolState>) => void;
  triggerMaskClear: () => void;
  triggerMaskInvert: () => void;
}

export const useEditorStore = create<EditorStore>((set, get) => ({
  photos: INITIAL_PHOTOS,
  activePhotoId: INITIAL_PHOTOS[0].id,
  selectedPhotoIds: [],
  activeTab: 'retouch',
  selectedEffectId: null,
  copiedEdits: null,

  presets: loadUserPresets(),

  history: [cloneEdits(INITIAL_PHOTOS[0].edits)],
  historyIndex: 0,

  zoom: 1,
  compareOriginal: false,
  splitEnabled: false,
  splitPos: 0.5,
  showPhotoTray: true,
  showHistogram: true,
  showAssistant: false,
  showExportModal: false,
  showSettingsModal: false,
  toast: null,

  brush: {
    active: false,
    targetEffect: null,
    mode: 'erase',
    size: 140,
    opacity: 100,
    feather: 55,
  },
  spotHealActive: false,
  spotHealSize: 28,
  maskClearSignal: 0,
  maskInvertSignal: 0,
  detectFaceSignal: 0,

  getActivePhoto: () => {
    const { photos, activePhotoId } = get();
    return photos.find((p) => p.id === activePhotoId) ?? photos[0];
  },

  setActivePhoto: (id) => {
    const photo = get().photos.find((p) => p.id === id);
    if (!photo) return;
    set({
      activePhotoId: id,
      history: [cloneEdits(photo.edits)],
      historyIndex: 0,
      brush: { ...get().brush, active: false, targetEffect: null },
      spotHealActive: false,
    });
  },

  addPhotos: (items) => {
    if (!items.length) return;
    set((state) => ({
      photos: [...items, ...state.photos],
      activePhotoId: items[0].id,
      activeTab: state.activeTab === 'library' ? 'library' : state.activeTab,
      history: [cloneEdits(items[0].edits)],
      historyIndex: 0,
    }));
    get().showToast(`Imported ${items.length} photo${items.length > 1 ? 's' : ''}`);
  },

  setActiveTab: (tab) =>
    set((state) => ({
      activeTab: tab,
      brush: tab !== 'effects' ? { ...state.brush, active: false, targetEffect: null } : state.brush,
      spotHealActive: tab !== 'retouch' ? false : state.spotHealActive,
    })),

  setSelectedEffectId: (id) =>
    set((state) => ({
      selectedEffectId: id,
      brush: id !== 'motion-blur' ? { ...state.brush, active: false, targetEffect: null } : state.brush,
    })),

  updateEdits: (updater, recordHistory = true) => {
    set((state) => {
      const idx = state.photos.findIndex((p) => p.id === state.activePhotoId);
      if (idx < 0) return state;
      const nextEdits = cloneEdits(state.photos[idx].edits);
      updater(nextEdits);
      const nextPhotos = [...state.photos];
      nextPhotos[idx] = { ...nextPhotos[idx], edits: nextEdits };

      if (!recordHistory) {
        return { photos: nextPhotos };
      }

      const sliced = state.history.slice(0, state.historyIndex + 1);
      const nextHistory = [...sliced, cloneEdits(nextEdits)].slice(-40);
      return {
        photos: nextPhotos,
        history: nextHistory,
        historyIndex: nextHistory.length - 1,
      };
    });
  },

  selectFilmStock: (stockId) => {
    const profile = getFilmStock(stockId);
    get().updateEdits((d) => {
      d.film.stockId = stockId;
      d.film.grain = profile.defaultGrain;
      d.film.halation = profile.defaultHalation;
    });
  },

  resetEdits: () => {
    get().updateEdits((d) => {
      const keepFace = d.retouch.faceRegion;
      const fresh = createDefaultEdits();
      fresh.film.stockId = 'neutral';
      fresh.film.grain = 0;
      fresh.film.halation = 0;
      fresh.retouch.faceRegion = keepFace;
      Object.assign(d, fresh);
    });
    set((s) => ({ maskClearSignal: s.maskClearSignal + 1 }));
    get().showToast('All edits reset to original');
  },

  autoDevelop: () => {
    get().updateEdits((d) => {
      d.develop.exposure = 0.15;
      d.develop.contrast = 14;
      d.develop.highlights = -22;
      d.develop.shadows = 18;
      d.develop.whites = 10;
      d.develop.blacks = -8;
      d.develop.anchorBlackPoint = true;
      d.develop.vibrance = 14;
      d.develop.clarity = 12;
    });
    get().showToast('Auto Develop applied');
  },

  applyVideoRecipe: () => {
    get().updateEdits((d) => {
      d.film.stockId = 'solia-200';
      d.film.variant = 'Standard';
      d.film.amount = 100;
      d.film.grain = 28;
      d.film.halation = 38;
      d.effects.scan.enabled = true;
      d.effects.motionBlur.enabled = true;
      d.effects.motionBlur.type = 'linear';
      d.effects.motionBlur.amount = 77;
      d.effects.motionBlur.angle = 0;
      d.effects.motionBlur.areaMode = 'background';
      d.effects.crystalFilter.enabled = true;
      d.effects.crystalFilter.shape = 'hexagon';
      d.effects.crystalFilter.size = 56;
      d.effects.crystalFilter.spread = 38;
      d.effects.crystalFilter.feather = 75;
      d.effects.crystalFilter.amount = 58;
      d.effects.crystalFilter.rainbow = 18;
      d.effects.lightLeak.enabled = true;
      d.effects.lightLeak.character = 'edge-fog';
      d.effects.lightLeak.amount = 33;
    });
    set({ activeTab: 'effects', selectedEffectId: null });
    get().showToast('Applied Solia 200 + Motion Blur + Crystal Hexagon + Edge Fog');
  },

  undo: () => {
    const { history, historyIndex, activePhotoId, photos } = get();
    if (historyIndex <= 0) return;
    const prevIndex = historyIndex - 1;
    const targetEdits = cloneEdits(history[prevIndex]);
    const nextPhotos = photos.map((p) => (p.id === activePhotoId ? { ...p, edits: targetEdits } : p));
    set({ photos: nextPhotos, historyIndex: prevIndex });
    get().showToast('Undo');
  },

  redo: () => {
    const { history, historyIndex, activePhotoId, photos } = get();
    if (historyIndex >= history.length - 1) return;
    const nextIndex = historyIndex + 1;
    const targetEdits = cloneEdits(history[nextIndex]);
    const nextPhotos = photos.map((p) => (p.id === activePhotoId ? { ...p, edits: targetEdits } : p));
    set({ photos: nextPhotos, historyIndex: nextIndex });
    get().showToast('Redo');
  },

  copyEdits: () => {
    const photo = get().getActivePhoto();
    set({ copiedEdits: cloneEdits(photo.edits) });
    get().showToast('Copied edit settings');
  },

  pasteEdits: () => {
    const { copiedEdits } = get();
    if (!copiedEdits) return;
    get().updateEdits((d) => {
      const keepFace = d.retouch.faceRegion;
      const keepBlemishes = d.retouch.blemishes;
      Object.assign(d, cloneEdits(copiedEdits));
      d.retouch.faceRegion = keepFace;
      d.retouch.blemishes = keepBlemishes;
    });
    get().showToast('Pasted edit settings');
  },

  setRating: (id, rating) =>
    set((state) => ({
      photos: state.photos.map((p) => (p.id === id ? { ...p, rating } : p)),
    })),

  setFlag: (id, flag) =>
    set((state) => ({
      photos: state.photos.map((p) => (p.id === id ? { ...p, flag } : p)),
    })),

  // Retouch & Spot Heal
  setSpotHealActive: (active) =>
    set((s) => ({
      spotHealActive: active,
      brush: active ? { ...s.brush, active: false } : s.brush,
    })),
  setSpotHealSize: (size) => set({ spotHealSize: Math.max(10, Math.min(80, size)) }),
  addBlemishSpot: (spot) => {
    get().updateEdits((d) => {
      if (d.retouch.blemishes.length >= 24) {
        d.retouch.blemishes.shift();
      }
      d.retouch.blemishes.push(spot);
    });
  },
  undoLastBlemish: () => {
    get().updateEdits((d) => {
      d.retouch.blemishes.pop();
    });
  },
  clearBlemishes: () => {
    get().updateEdits((d) => {
      d.retouch.blemishes = [];
    });
    get().showToast('Cleared all blemish spots');
  },
  triggerDetectFace: () => set((s) => ({ detectFaceSignal: s.detectFaceSignal + 1 })),

  // Presets & Batch Edit
  savePreset: (name, category, modules) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    const active = get().getActivePhoto();
    const newPreset: SavedPreset = {
      id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      category,
      createdAt: Date.now(),
      isBuiltIn: false,
      modules,
      edits: cloneEdits(active.edits),
    };
    const next = [newPreset, ...get().presets];
    persistUserPresets(next);
    set({ presets: next });
    get().showToast(`Saved preset "${cleanName}"`);
  },

  deletePreset: (id) => {
    const next = get().presets.filter((p) => p.id !== id || p.isBuiltIn);
    persistUserPresets(next);
    set({ presets: next });
    get().showToast('Preset deleted');
  },

  applyPresetToActive: (presetId) => {
    const preset = get().presets.find((p) => p.id === presetId);
    if (!preset) return;
    get().updateEdits((d) => {
      const merged = mergePresetIntoEdits(d, preset);
      Object.assign(d, merged);
    });
    get().showToast(`Applied preset "${preset.name}"`);
  },

  toggleSelectPhoto: (id) =>
    set((state) => {
      const exists = state.selectedPhotoIds.includes(id);
      return {
        selectedPhotoIds: exists
          ? state.selectedPhotoIds.filter((x) => x !== id)
          : [...state.selectedPhotoIds, id],
      };
    }),

  selectAllPhotos: () =>
    set((state) => ({
      selectedPhotoIds: state.photos.map((p) => p.id),
    })),

  clearPhotoSelection: () => set({ selectedPhotoIds: [] }),

  applyPresetToBatch: (presetId, targetIds) => {
    const { presets, selectedPhotoIds, photos, activePhotoId } = get();
    const preset = presets.find((p) => p.id === presetId);
    if (!preset) return;
    const ids = targetIds && targetIds.length ? targetIds : selectedPhotoIds;
    if (!ids.length) return;

    const idSet = new Set(ids);
    const nextPhotos = photos.map((p) =>
      idSet.has(p.id) ? { ...p, edits: mergePresetIntoEdits(p.edits, preset) } : p
    );
    const activeUpdated = nextPhotos.find((p) => p.id === activePhotoId);
    set((state) => ({
      photos: nextPhotos,
      history: activeUpdated ? [...state.history.slice(0, state.historyIndex + 1), cloneEdits(activeUpdated.edits)].slice(-40) : state.history,
      historyIndex: activeUpdated ? Math.min(39, state.historyIndex + 1) : state.historyIndex,
    }));
    get().showToast(`Batch applied "${preset.name}" to ${ids.length} photo${ids.length > 1 ? 's' : ''}`);
  },

  batchAutoDevelop: (targetIds) => {
    const { selectedPhotoIds, photos } = get();
    const ids = targetIds && targetIds.length ? targetIds : selectedPhotoIds;
    if (!ids.length) return;
    const idSet = new Set(ids);
    const nextPhotos = photos.map((p) => {
      if (!idSet.has(p.id)) return p;
      const e = cloneEdits(p.edits);
      e.develop.exposure = 0.15;
      e.develop.contrast = 14;
      e.develop.highlights = -20;
      e.develop.shadows = 18;
      e.develop.anchorBlackPoint = true;
      e.develop.vibrance = 12;
      return { ...p, edits: e };
    });
    set({ photos: nextPhotos });
    get().showToast(`Auto Developed ${ids.length} selected photo${ids.length > 1 ? 's' : ''}`);
  },

  setZoom: (zoom) => set({ zoom: Math.max(0.25, Math.min(4, zoom)) }),
  setCompareOriginal: (val) => set({ compareOriginal: val }),
  setSplitEnabled: (val) => set({ splitEnabled: val }),
  setSplitPos: (pos) => set({ splitPos: Math.max(0.05, Math.min(0.95, pos)) }),
  togglePhotoTray: () => set((s) => ({ showPhotoTray: !s.showPhotoTray })),
  toggleHistogram: () => set((s) => ({ showHistogram: !s.showHistogram })),
  setShowAssistant: (val) => set({ showAssistant: val }),
  setShowExportModal: (val) => set({ showExportModal: val }),
  setShowSettingsModal: (val) => set({ showSettingsModal: val }),

  showToast: (msg) => {
    set({ toast: msg });
    setTimeout(() => {
      if (get().toast === msg) set({ toast: null });
    }, 2800);
  },

  setBrush: (partial) =>
    set((s) => ({
      brush: { ...s.brush, ...partial },
      spotHealActive: partial.active ? false : s.spotHealActive,
    })),
  triggerMaskClear: () => set((s) => ({ maskClearSignal: s.maskClearSignal + 1 })),
  triggerMaskInvert: () => set((s) => ({ maskInvertSignal: s.maskInvertSignal + 1 })),
}));
