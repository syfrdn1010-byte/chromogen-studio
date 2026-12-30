import React from 'react';
import {
  Sparkles,
  FolderOpen,
  Save,
  Download,
  Settings,
  Undo2,
  Redo2,
  Columns2,
  Eye,
  RotateCcw,
  Images,
  Film,
  SlidersHorizontal,
  Palette,
  Wand2,
  Crop,
  PanelBottom,
  ScanFace,
  Bookmark,
} from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import { InspectorTab } from '../types/editor';

interface TopBarProps {
  onOpenFiles: () => void;
  onSaveSidecar: () => void;
}

const NAV_TABS: Array<{ id: InspectorTab; label: string; shortcut: string; icon: React.ReactNode }> = [
  { id: 'library', label: 'Library', shortcut: '1', icon: <Images className="w-3.5 h-3.5" /> },
  { id: 'film', label: 'Film Stock', shortcut: '2', icon: <Film className="w-3.5 h-3.5" /> },
  { id: 'develop', label: 'Develop', shortcut: '3', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
  { id: 'color', label: 'Color', shortcut: '4', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'effects', label: 'Effects', shortcut: '5', icon: <Wand2 className="w-3.5 h-3.5" /> },
  { id: 'retouch', label: 'Retouch', shortcut: '6', icon: <ScanFace className="w-3.5 h-3.5" /> },
  { id: 'presets', label: 'Presets', shortcut: '7', icon: <Bookmark className="w-3.5 h-3.5" /> },
  { id: 'crop', label: 'Crop', shortcut: '8', icon: <Crop className="w-3.5 h-3.5" /> },
];

export const TopBar: React.FC<TopBarProps> = ({ onOpenFiles, onSaveSidecar }) => {
  const activeTab = useEditorStore((s) => s.activeTab);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const showAssistant = useEditorStore((s) => s.showAssistant);
  const setShowAssistant = useEditorStore((s) => s.setShowAssistant);
  const setShowExportModal = useEditorStore((s) => s.setShowExportModal);
  const setShowSettingsModal = useEditorStore((s) => s.setShowSettingsModal);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const historyIndex = useEditorStore((s) => s.historyIndex);
  const historyLen = useEditorStore((s) => s.history.length);
  const resetEdits = useEditorStore((s) => s.resetEdits);
  const compareOriginal = useEditorStore((s) => s.compareOriginal);
  const setCompareOriginal = useEditorStore((s) => s.setCompareOriginal);
  const splitEnabled = useEditorStore((s) => s.splitEnabled);
  const setSplitEnabled = useEditorStore((s) => s.setSplitEnabled);
  const zoom = useEditorStore((s) => s.zoom);
  const setZoom = useEditorStore((s) => s.setZoom);
  const showPhotoTray = useEditorStore((s) => s.showPhotoTray);
  const togglePhotoTray = useEditorStore((s) => s.togglePhotoTray);

  const isMacElectron = typeof window !== 'undefined' && window.chromogenNative?.platform === 'darwin';

  return (
    <header className="h-11 bg-[#121215] border-b border-white/[0.07] flex items-center justify-between px-3 select-none mac-drag shrink-0">
      {/* Left: macOS traffic light spacer + Brand + Workspace Tabs */}
      <div className={`flex items-center gap-2 mac-no-drag ${isMacElectron ? 'pl-16' : ''}`}>
        <div className="flex items-center gap-2 pr-2 border-r border-white/[0.08]">
          <div className="w-5 h-5 rounded-md bg-gradient-to-br from-amber-400 via-orange-500 to-rose-600 flex items-center justify-center shadow-sm">
            <span className="text-[10px] font-black text-black tracking-tighter">C</span>
          </div>
          <span className="text-[12.5px] font-semibold tracking-tight text-zinc-100 hidden sm:inline">
            Chromogen
          </span>
        </div>

        <nav className="flex items-center gap-0.5 bg-[#0a0a0c] p-0.5 rounded-lg border border-white/[0.06]">
          {NAV_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id)}
                title={`${t.label} (${t.shortcut})`}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-all ${
                  active
                    ? 'bg-[#242429] text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]'
                }`}
              >
                {t.icon}
                <span className="hidden lg:inline">{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Center: Quick Darkroom Controls */}
      <div className="hidden md:flex items-center gap-1.5 mac-no-drag">
        <div className="flex items-center bg-[#0a0a0c] rounded-md border border-white/[0.06] px-1 py-0.5">
          <button
            onClick={() => setZoom(zoom - 0.25)}
            className="px-1.5 text-zinc-400 hover:text-white text-xs"
            title="Zoom Out"
          >
            −
          </button>
          <button
            onClick={() => setZoom(1)}
            className="px-1.5 text-[11px] tabular-nums text-zinc-300 hover:text-white min-w-[44px]"
            title="Fit to Window"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            onClick={() => setZoom(zoom + 0.25)}
            className="px-1.5 text-zinc-400 hover:text-white text-xs"
            title="Zoom In"
          >
            +
          </button>
        </div>

        <button
          onMouseDown={() => setCompareOriginal(true)}
          onMouseUp={() => setCompareOriginal(false)}
          onMouseLeave={() => setCompareOriginal(false)}
          title="Hold to view original (Spacebar)"
          className={`p-1.5 rounded-md border transition-colors ${
            compareOriginal
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
              : 'bg-[#19191d] border-white/[0.06] text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={() => setSplitEnabled(!splitEnabled)}
          title="Split Before/After (\\)"
          className={`p-1.5 rounded-md border transition-colors ${
            splitEnabled
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-300'
              : 'bg-[#19191d] border-white/[0.06] text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <Columns2 className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={togglePhotoTray}
          title="Toggle Filmstrip Tray"
          className={`p-1.5 rounded-md border transition-colors ${
            showPhotoTray
              ? 'bg-[#26262c] border-white/[0.12] text-zinc-100'
              : 'bg-[#19191d] border-white/[0.06] text-zinc-400 hover:text-zinc-100'
          }`}
        >
          <PanelBottom className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-white/[0.08] mx-0.5" />

        <button
          onClick={undo}
          disabled={historyIndex <= 0}
          title="Undo (⌘Z)"
          className="p-1.5 rounded-md text-zinc-400 hover:text-white disabled:opacity-30"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={redo}
          disabled={historyIndex >= historyLen - 1}
          title="Redo (⌘⇧Z)"
          className="p-1.5 rounded-md text-zinc-400 hover:text-white disabled:opacity-30"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={resetEdits}
          title="Reset All Edits"
          className="p-1.5 rounded-md text-zinc-400 hover:text-rose-400"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Right: Assistant, Open, Save, Export, Settings (matching Chromogen video!) */}
      <div className="flex items-center gap-1.5 mac-no-drag">
        <button
          onClick={() => setShowAssistant(!showAssistant)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium border transition-colors ${
            showAssistant
              ? 'bg-amber-500/20 border-amber-500/40 text-amber-200'
              : 'bg-[#1a1a1f] border-white/[0.08] text-zinc-200 hover:bg-[#232329]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Assistant</span>
        </button>

        <button
          onClick={onOpenFiles}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium bg-[#1a1a1f] border border-white/[0.08] text-zinc-200 hover:bg-[#232329] transition-colors"
          title="Open Photo (⌘O)"
        >
          <FolderOpen className="w-3.5 h-3.5 text-zinc-400" />
          <span>Open</span>
        </button>

        <button
          onClick={onSaveSidecar}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] font-medium bg-[#1a1a1f] border border-white/[0.08] text-zinc-200 hover:bg-[#232329] transition-colors"
          title="Save Non-Destructive Sidecar (⌘S)"
        >
          <Save className="w-3.5 h-3.5 text-zinc-400" />
          <span className="hidden sm:inline">Save</span>
        </button>

        <button
          onClick={() => setShowExportModal(true)}
          className="flex items-center gap-1.5 px-3 py-1 rounded-md text-[11.5px] font-semibold bg-zinc-100 text-zinc-950 hover:bg-white transition-colors shadow-sm"
          title="Export Photo (⌘E)"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>

        <button
          onClick={() => setShowSettingsModal(true)}
          className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
          title="Settings (⌘,)"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
