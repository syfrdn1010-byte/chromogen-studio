import { create } from 'zustand';
import {
  BrushToolState,
  EditState,
  EffectId,
  InspectorTab,
  PhotoItem,
} from '../types/editor';
import { cloneEdits, createDefaultEdits } from '../data/defaultEdits';
import { getFilmStock } from '../data/filmStocks';
import tennisSample from '../assets/samples/tennis.jpg';
import tokyoSample from '../assets/samples/tokyo.jpg';
import terraceSample from '../assets/samples/terrace.jpg';

const INITIAL_PHOTOS: PhotoItem[] = [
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
    edits: createDefaultEdits(),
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
  {
    id: 'sample-terrace',
    name: 'L1008420_Amalfi_Terrace.jpg',
    dataUrl: terraceSample,
    width: 1600,
    height: 1200,
    camera: 'Leica Q3',
    lens: 'Summilux 28mm f/1.7',
    iso: 100,
    aperture: 'f/2.8',
    shutter: '1/500s',
    rating: 5,
    flag: 'none',
    edits: (() => {
      const e = createDefaultEdits();
      e.film.stockId = 'aureon-100';
      e.film.grain = 18;
      e.film.halation = 20;
      return e;
    })(),
  },
];

interface EditorStore {
  photos: PhotoItem[];
  activePhotoId: string;
  activeTab: InspectorTab;
  selectedEffectId: EffectId | null;
  copiedEdits: EditState | null;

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

  // Brush Mask Tool
  brush: BrushToolState;
  maskClearSignal: number;
  maskInvertSignal: number;

  // Selectors
  getActivePhoto: () => PhotoItem;

  // Actions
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
  activeTab: 'effects',
  selectedEffectId: null,
  copiedEdits: null,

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
  maskClearSignal: 0,
  maskInvertSignal: 0,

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
    });
  },

  addPhotos: (items) => {
    if (!items.length) return;
    set((state) => ({
      photos: [...items, ...state.photos],
      activePhotoId: items[0].id,
      activeTab: state.activeTab === 'library' ? 'film' : state.activeTab,
      history: [cloneEdits(items[0].edits)],
      historyIndex: 0,
    }));
    get().showToast(`Imported ${items.length} photo${items.length > 1 ? 's' : ''}`);
  },

  setActiveTab: (tab) =>
    set((state) => ({
      activeTab: tab,
      brush: tab !== 'effects' ? { ...state.brush, active: false, targetEffect: null } : state.brush,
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
      const fresh = createDefaultEdits();
      fresh.film.stockId = 'neutral';
      fresh.film.grain = 0;
      fresh.film.halation = 0;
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
      Object.assign(d, cloneEdits(copiedEdits));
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
    }, 2600);
  },

  setBrush: (partial) => set((s) => ({ brush: { ...s.brush, ...partial } })),
  triggerMaskClear: () => set((s) => ({ maskClearSignal: s.maskClearSignal + 1 })),
  triggerMaskInvert: () => set((s) => ({ maskInvertSignal: s.maskInvertSignal + 1 })),
}));
