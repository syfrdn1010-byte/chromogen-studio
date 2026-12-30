import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { CanvasStage } from './components/CanvasStage';
import { FilmstripTray } from './components/FilmstripTray';
import { LibraryView } from './components/LibraryView';
import { FilmStockPanel } from './components/panels/FilmStockPanel';
import { DevelopPanel } from './components/panels/DevelopPanel';
import { ColorPanel } from './components/panels/ColorPanel';
import { EffectsPanel } from './components/panels/EffectsPanel';
import { RetouchPanel } from './components/panels/RetouchPanel';
import { PresetsPanel } from './components/panels/PresetsPanel';
import { CropPanel } from './components/panels/CropPanel';
import { AssistantDrawer } from './components/AssistantDrawer';
import { ExportModal } from './components/ExportModal';
import { useEditorStore } from './store/useEditorStore';
import { createDefaultEdits } from './data/defaultEdits';
import { ExportOptions, PhotoItem } from './types/editor';
import { X, Keyboard } from 'lucide-react';

export function App() {
  const activeTab = useEditorStore((s) => s.activeTab);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const showPhotoTray = useEditorStore((s) => s.showPhotoTray);
  const toast = useEditorStore((s) => s.toast);
  const showToast = useEditorStore((s) => s.showToast);
  const addPhotos = useEditorStore((s) => s.addPhotos);
  const showSettingsModal = useEditorStore((s) => s.showSettingsModal);
  const setShowSettingsModal = useEditorStore((s) => s.setShowSettingsModal);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const exporterRef = useRef<((opts: ExportOptions) => string) | null>(null);
  const [histogram, setHistogram] = useState({
    r: new Array(64).fill(0),
    g: new Array(64).fill(0),
    b: new Array(64).fill(0),
    l: new Array(64).fill(0),
  });

  const handleEngineReady = useCallback((fn: (opts: ExportOptions) => string) => {
    exporterRef.current = fn;
  }, []);

  const readFileList = useCallback(
    async (files: FileList | File[]) => {
      const arr = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (!arr.length) return;
      const items: PhotoItem[] = await Promise.all(
        arr.map(
          (file) =>
            new Promise<PhotoItem>((resolve) => {
              const reader = new FileReader();
              reader.onload = () => {
                resolve({
                  id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                  name: file.name,
                  dataUrl: String(reader.result),
                  width: 0,
                  height: 0,
                  sizeBytes: file.size,
                  rating: 0,
                  flag: 'none',
                  edits: createDefaultEdits(),
                });
              };
              reader.readAsDataURL(file);
            })
        )
      );
      addPhotos(items);
    },
    [addPhotos]
  );

  const handleOpenFiles = useCallback(async () => {
    if (window.chromogenNative?.isElectron) {
      const opened = await window.chromogenNative.openPhotos();
      if (opened.length) {
        const items: PhotoItem[] = opened.map((o) => ({
          id: `mac-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: o.name,
          filePath: o.filePath,
          dataUrl: o.dataUrl,
          width: 0,
          height: 0,
          sizeBytes: o.size,
          rating: 0,
          flag: 'none',
          edits: o.sidecar ?? createDefaultEdits(),
        }));
        addPhotos(items);
      }
      return;
    }
    fileInputRef.current?.click();
  }, [addPhotos]);

  const handleSaveSidecar = useCallback(async () => {
    const photo = useEditorStore.getState().getActivePhoto();
    if (window.chromogenNative?.isElectron && photo.filePath) {
      const res = await window.chromogenNative.saveSidecar(photo.filePath, photo.edits);
      if (res.ok) {
        showToast(`Saved non-destructive sidecar beside ${photo.name}`);
        return;
      }
    }
    // Browser / sample photo fallback: save JSON to localStorage
    localStorage.setItem(`chromogen_edits_${photo.id}`, JSON.stringify(photo.edits));
    showToast(`Saved non-destructive edits for ${photo.name}`);
  }, [showToast]);

  const handleExport = useCallback(
    async (opts: ExportOptions) => {
      if (!exporterRef.current) return;
      const photo = useEditorStore.getState().getActivePhoto();
      const dataUrl = exporterRef.current(opts);
      const base = photo.name.replace(/\.[^.]+$/, '');
      const ext = opts.format === 'jpeg' ? 'jpg' : opts.format;
      const outName = `${base}${opts.filenameSuffix}.${ext}`;

      if (window.chromogenNative?.isElectron) {
        const res = await window.chromogenNative.exportImage(outName, dataUrl, ext);
        if (res.ok) {
          showToast(`Exported ${outName}`);
        }
        return;
      }

      const link = document.createElement('a');
      link.download = outName;
      link.href = dataUrl;
      link.click();
      showToast(`Exported ${outName}`);
    },
    [showToast]
  );

  // macOS Native Menu IPC & Global Darkroom Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const store = useEditorStore.getState();

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        store.setCompareOriginal(true);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) store.redo();
        else store.undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        handleOpenFiles();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveSidecar();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        store.setShowExportModal(true);
        return;
      }
      if (e.key === '\\') {
        store.setSplitEnabled(!store.splitEnabled);
        return;
      }
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === '1') setActiveTab('library');
        else if (e.key === '2') setActiveTab('film');
        else if (e.key === '3') setActiveTab('develop');
        else if (e.key === '4') setActiveTab('color');
        else if (e.key === '5') setActiveTab('effects');
        else if (e.key === '6') setActiveTab('retouch');
        else if (e.key === '7') setActiveTab('presets');
        else if (e.key === '8') setActiveTab('crop');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        useEditorStore.getState().setCompareOriginal(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let unsubAction: (() => void) | undefined;
    let unsubTab: (() => void) | undefined;
    if (window.chromogenNative?.isElectron) {
      unsubTab = window.chromogenNative.onMenuTab((tab) => setActiveTab(tab));
      unsubAction = window.chromogenNative.onMenuAction((action) => {
        const s = useEditorStore.getState();
        if (action === 'open-photo') handleOpenFiles();
        else if (action === 'save-sidecar') handleSaveSidecar();
        else if (action === 'export') s.setShowExportModal(true);
        else if (action === 'undo') s.undo();
        else if (action === 'redo') s.redo();
        else if (action === 'copy-edits') s.copyEdits();
        else if (action === 'paste-edits') s.pasteEdits();
        else if (action === 'reset-edits') s.resetEdits();
        else if (action === 'auto-develop') s.autoDevelop();
        else if (action === 'toggle-split') s.setSplitEnabled(!s.splitEnabled);
        else if (action === 'zoom-fit') s.setZoom(1);
        else if (action === 'zoom-100') s.setZoom(1.5);
        else if (action === 'zoom-in') s.setZoom(s.zoom + 0.25);
        else if (action === 'zoom-out') s.setZoom(s.zoom - 0.25);
        else if (action === 'settings') s.setShowSettingsModal(true);
      });
    }

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      unsubAction?.();
      unsubTab?.();
    };
  }, [handleOpenFiles, handleSaveSidecar, setActiveTab]);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0d0d0f] text-zinc-100 overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) readFileList(e.target.files);
          e.target.value = '';
        }}
      />

      <TopBar onOpenFiles={handleOpenFiles} onSaveSidecar={handleSaveSidecar} />

      <div className="flex-1 flex overflow-hidden min-h-0">
        {activeTab === 'library' ? (
          <LibraryView onOpenFiles={handleOpenFiles} />
        ) : (
          <>
            {/* Left / Center: WebGL2 Canvas + Optional Filmstrip Tray */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
              <CanvasStage
                onEngineReady={handleEngineReady}
                onHistogramUpdate={setHistogram}
                onDropFiles={readFileList}
              />
              {showPhotoTray && <FilmstripTray onOpenFiles={handleOpenFiles} />}
            </div>

            {/* Right Sidebar: Chromogen Darkroom Inspector */}
            <aside className="w-[330px] bg-[#131316] border-l border-white/[0.07] shrink-0 flex flex-col overflow-hidden">
              {activeTab === 'film' && <FilmStockPanel />}
              {activeTab === 'develop' && <DevelopPanel histogram={histogram} />}
              {activeTab === 'color' && <ColorPanel />}
              {activeTab === 'effects' && <EffectsPanel />}
              {activeTab === 'retouch' && <RetouchPanel />}
              {activeTab === 'presets' && <PresetsPanel />}
              {activeTab === 'crop' && <CropPanel />}
            </aside>
          </>
        )}
      </div>

      <AssistantDrawer />
      <ExportModal onExport={handleExport} />

      {/* Settings / Shortcuts Modal */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#16161b] border border-white/[0.12] rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-semibold text-white">Chromogen Studio Shortcuts & Info</h3>
              </div>
              <button onClick={() => setShowSettingsModal(false)} className="text-zinc-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              {[
                ['1 – 6', 'Switch Library / Film / Develop / Color / Effects / Crop'],
                ['Hold Space', 'Instant Before / After Original Preview'],
                ['\\', 'Toggle Split-Screen Comparison'],
                ['⌘O', 'Open Photo(s)'],
                ['⌘S', 'Save Non-Destructive Sidecar (.chromogen.json)'],
                ['⌘E', 'Export Developed Photo'],
                ['⌘Z / ⌘⇧Z', 'Undo / Redo'],
                ['Double-click slider', 'Reset individual parameter to default'],
              ].map(([k, desc]) => (
                <div key={k} className="flex items-center justify-between py-1 border-b border-white/[0.05]">
                  <span className="text-zinc-400">{desc}</span>
                  <kbd className="px-2 py-0.5 rounded bg-[#0c0c0f] border border-white/[0.1] font-mono text-[11px] text-amber-300">
                    {k}
                  </kbd>
                </div>
              ))}
              <p className="pt-2 text-[11px] text-zinc-500">
                Engine: WebGL2 2-Pass Linear GPU Pipeline · 13 Measured Film Stocks · Non-Destructive Sidecar Edits
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#1c1c22]/95 backdrop-blur-md border border-white/[0.14] text-zinc-100 text-xs font-medium px-4 py-2 rounded-full shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
