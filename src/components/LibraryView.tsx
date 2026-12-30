import React, { useState } from 'react';
import {
  Star,
  Flag,
  FolderPlus,
  Copy,
  CheckCircle2,
  Sparkles,
  CheckSquare,
  Square,
  Layers,
  Wand2,
} from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';

interface LibraryViewProps {
  onOpenFiles: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({ onOpenFiles }) => {
  const photos = useEditorStore((s) => s.photos);
  const activePhotoId = useEditorStore((s) => s.activePhotoId);
  const selectedPhotoIds = useEditorStore((s) => s.selectedPhotoIds);
  const presets = useEditorStore((s) => s.presets);
  const setActivePhoto = useEditorStore((s) => s.setActivePhoto);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const setRating = useEditorStore((s) => s.setRating);
  const setFlag = useEditorStore((s) => s.setFlag);
  const copyEdits = useEditorStore((s) => s.copyEdits);
  const pasteEdits = useEditorStore((s) => s.pasteEdits);
  const copiedEdits = useEditorStore((s) => s.copiedEdits);
  const toggleSelectPhoto = useEditorStore((s) => s.toggleSelectPhoto);
  const selectAllPhotos = useEditorStore((s) => s.selectAllPhotos);
  const clearPhotoSelection = useEditorStore((s) => s.clearPhotoSelection);
  const applyPresetToBatch = useEditorStore((s) => s.applyPresetToBatch);
  const batchAutoDevelop = useEditorStore((s) => s.batchAutoDevelop);

  const [room, setRoom] = useState<'browse' | 'pick' | 'match'>('browse');
  const [minRating, setMinRating] = useState(0);
  const [flagFilter, setFlagFilter] = useState<'all' | 'pick' | 'reject'>('all');
  const [batchPresetId, setBatchPresetId] = useState<string>(presets[0]?.id ?? '');

  const filtered = photos.filter((p) => {
    if (p.rating < minRating) return false;
    if (flagFilter !== 'all' && p.flag !== flagFilter) return false;
    return true;
  });

  const activePhoto = photos.find((p) => p.id === activePhotoId) ?? photos[0];
  const allSelected = photos.length > 0 && selectedPhotoIds.length === photos.length;

  return (
    <div className="flex-1 bg-[#0b0b0d] flex flex-col overflow-hidden">
      {/* Library Header Bar */}
      <div className="h-12 border-b border-white/[0.06] px-5 flex items-center justify-between bg-[#111114] gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center bg-[#09090b] p-0.5 rounded-lg border border-white/[0.06]">
            {(['browse', 'pick', 'match'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRoom(r)}
                className={`px-3 py-1 rounded-md text-[11.5px] font-medium capitalize transition-colors ${
                  room === r ? 'bg-[#26262d] text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            onClick={() => (allSelected ? clearPhotoSelection() : selectAllPhotos())}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] bg-[#18181c] hover:bg-[#222228] border border-white/[0.08] text-zinc-200"
          >
            {allSelected ? (
              <CheckSquare className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Square className="w-3.5 h-3.5 text-zinc-400" />
            )}
            {allSelected ? 'Deselect All' : 'Select All'}
          </button>

          <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-zinc-400">
            <span>Rating ≥</span>
            {[0, 3, 4, 5].map((r) => (
              <button
                key={r}
                onClick={() => setMinRating(r)}
                className={`px-2 py-0.5 rounded border ${
                  minRating === r
                    ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                    : 'bg-[#18181c] border-white/[0.06] text-zinc-400'
                }`}
              >
                {r === 0 ? 'All' : `${r}★`}
              </button>
            ))}
          </div>

          <div className="hidden xl:flex items-center gap-1 text-[11px]">
            {(['all', 'pick', 'reject'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFlagFilter(f)}
                className={`px-2 py-0.5 rounded capitalize border ${
                  flagFilter === f
                    ? 'bg-zinc-100 text-black border-white font-medium'
                    : 'bg-[#18181c] border-white/[0.06] text-zinc-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={copyEdits}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] bg-[#1a1a1f] border border-white/[0.08] text-zinc-200 hover:bg-[#23232a]"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Look
          </button>
          {copiedEdits && (
            <button
              onClick={pasteEdits}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11.5px] bg-amber-400/20 border border-amber-400/40 text-amber-200 hover:bg-amber-400/30"
            >
              <Sparkles className="w-3.5 h-3.5" /> Paste Look
            </button>
          )}
          <button
            onClick={onOpenFiles}
            className="flex items-center gap-1.5 px-3 py-1 rounded-md text-[11.5px] font-semibold bg-zinc-100 text-black hover:bg-white"
          >
            <FolderPlus className="w-3.5 h-3.5" /> Import Photos
          </button>
        </div>
      </div>

      {/* Batch Edit with Preset Bar (visible whenever 1+ photos are selected!) */}
      {selectedPhotoIds.length > 0 && (
        <div className="px-5 py-2.5 bg-gradient-to-r from-amber-500/15 via-[#18181e] to-[#18181e] border-b border-amber-400/30 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-black text-[11px] font-bold">
              {selectedPhotoIds.length} Selected
            </span>
            <span className="text-xs text-zinc-200 font-medium flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              Batch Edit with Preset:
            </span>
            <select
              value={batchPresetId || presets[0]?.id || ''}
              onChange={(e) => setBatchPresetId(e.target.value)}
              className="bg-[#0e0e12] border border-white/[0.14] rounded-lg px-2.5 py-1 text-xs text-zinc-100 focus:outline-none focus:border-amber-400"
            >
              {presets.map((pr) => (
                <option key={pr.id} value={pr.id}>
                  {pr.name} ({pr.category})
                </option>
              ))}
            </select>
            <button
              onClick={() => applyPresetToBatch(batchPresetId || presets[0]?.id)}
              className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <Wand2 className="w-3.5 h-3.5" />
              Apply Preset to {selectedPhotoIds.length} Photo{selectedPhotoIds.length > 1 ? 's' : ''}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => batchAutoDevelop()}
              className="px-2.5 py-1 rounded-lg bg-[#23232b] hover:bg-[#2d2d37] border border-white/[0.08] text-xs text-zinc-200"
            >
              Batch Auto Develop
            </button>
            <button
              onClick={clearPhotoSelection}
              className="px-2.5 py-1 rounded-lg text-xs text-zinc-400 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Room Content */}
      {room === 'pick' && activePhoto ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4 overflow-hidden">
          <img
            src={activePhoto.dataUrl}
            alt={activePhoto.name}
            className="max-h-[65vh] max-w-full rounded-lg shadow-2xl border border-white/10 object-contain"
          />
          <div className="flex items-center gap-4 bg-[#16161a] border border-white/[0.08] px-4 py-2 rounded-full">
            <span className="text-xs font-medium text-zinc-200">{activePhoto.name}</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button key={s} onClick={() => setRating(activePhoto.id, s)}>
                  <Star
                    className={`w-4 h-4 ${
                      s <= activePhoto.rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'
                    }`}
                  />
                </button>
              ))}
            </div>
            <button
              onClick={() => setFlag(activePhoto.id, activePhoto.flag === 'pick' ? 'none' : 'pick')}
              className={`px-2.5 py-0.5 rounded-full text-xs ${
                activePhoto.flag === 'pick' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              Pick
            </button>
            <button
              onClick={() => setActiveTab('retouch')}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-100 text-black hover:bg-white"
            >
              Open in Retouch →
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-6">
          {room === 'match' && (
            <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200">
              <strong>Match & Batch Room:</strong> Centang beberapa foto di pojok kiri atas kartu (atau klik <strong>Select All</strong>), lalu pilih Preset untuk langsung mengedit seluruh foto sekaligus.
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filtered.map((p) => {
              const isActive = p.id === activePhotoId;
              const isChecked = selectedPhotoIds.includes(p.id);
              const hasRetouch =
                p.edits.retouch.skinSmooth > 0 ||
                p.edits.retouch.autoBlemish > 0 ||
                p.edits.retouch.lipstickAmount > 0 ||
                p.edits.retouch.blushAmount > 0;

              return (
                <div
                  key={p.id}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) {
                      toggleSelectPhoto(p.id);
                    } else {
                      setActivePhoto(p.id);
                    }
                  }}
                  onDoubleClick={() => {
                    setActivePhoto(p.id);
                    setActiveTab('retouch');
                  }}
                  className={`group rounded-xl overflow-hidden border transition-all cursor-pointer bg-[#141418] ${
                    isChecked
                      ? 'border-amber-400 ring-2 ring-amber-400/40'
                      : isActive
                      ? 'border-white/40 ring-1 ring-white/20'
                      : 'border-white/[0.07] hover:border-white/20'
                  }`}
                >
                  <div className="relative aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={p.dataUrl}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {/* Multi-select Checkbox */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSelectPhoto(p.id);
                      }}
                      title="Select for batch preset edit"
                      className={`absolute top-2 left-2 w-5 h-5 rounded flex items-center justify-center border transition-colors ${
                        isChecked
                          ? 'bg-amber-400 border-amber-300 text-black'
                          : 'bg-black/60 border-white/30 text-transparent hover:border-white'
                      }`}
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                    </button>

                    <div className="absolute bottom-2 left-2 flex items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded bg-black/75 backdrop-blur text-[9.5px] font-mono text-amber-300">
                        {p.edits.film.stockId.toUpperCase()}
                      </span>
                      {hasRetouch && (
                        <span className="px-1.5 py-0.5 rounded bg-pink-500/80 backdrop-blur text-[9.5px] font-semibold text-white">
                          RETOUCH
                        </span>
                      )}
                    </div>

                    {p.flag === 'pick' && (
                      <div className="absolute top-2 right-2 text-emerald-400">
                        <CheckCircle2 className="w-4 h-4 fill-black/70" />
                      </div>
                    )}
                  </div>
                  <div className="p-2.5 space-y-1.5">
                    <div className="text-[11.5px] font-medium text-zinc-200 truncate">{p.name}</div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <button
                            key={s}
                            onClick={(e) => {
                              e.stopPropagation();
                              setRating(p.id, s);
                            }}
                          >
                            <Star
                              className={`w-3 h-3 ${
                                s <= p.rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-700'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setFlag(p.id, p.flag === 'pick' ? 'none' : 'pick');
                        }}
                        className={`p-0.5 rounded ${
                          p.flag === 'pick' ? 'text-emerald-400' : 'text-zinc-600 hover:text-zinc-300'
                        }`}
                      >
                        <Flag className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
