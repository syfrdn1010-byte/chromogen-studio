import React, { useState } from 'react';
import { Star, Flag, FolderPlus, Copy, CheckCircle2, Sparkles } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';

interface LibraryViewProps {
  onOpenFiles: () => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({ onOpenFiles }) => {
  const photos = useEditorStore((s) => s.photos);
  const activePhotoId = useEditorStore((s) => s.activePhotoId);
  const setActivePhoto = useEditorStore((s) => s.setActivePhoto);
  const setActiveTab = useEditorStore((s) => s.setActiveTab);
  const setRating = useEditorStore((s) => s.setRating);
  const setFlag = useEditorStore((s) => s.setFlag);
  const copyEdits = useEditorStore((s) => s.copyEdits);
  const pasteEdits = useEditorStore((s) => s.pasteEdits);
  const copiedEdits = useEditorStore((s) => s.copiedEdits);

  const [room, setRoom] = useState<'browse' | 'pick' | 'match'>('browse');
  const [minRating, setMinRating] = useState(0);
  const [flagFilter, setFlagFilter] = useState<'all' | 'pick' | 'reject'>('all');

  const filtered = photos.filter((p) => {
    if (p.rating < minRating) return false;
    if (flagFilter !== 'all' && p.flag !== flagFilter) return false;
    return true;
  });

  const activePhoto = photos.find((p) => p.id === activePhotoId) ?? photos[0];

  return (
    <div className="flex-1 bg-[#0b0b0d] flex flex-col overflow-hidden">
      {/* Library Header Bar (Browse | Pick | Match like Chromogen!) */}
      <div className="h-12 border-b border-white/[0.06] px-5 flex items-center justify-between bg-[#111114]">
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

          <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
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

          <div className="flex items-center gap-1 text-[11px]">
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
              <Sparkles className="w-3.5 h-3.5" /> Paste Look to Selected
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
              onClick={() => setActiveTab('film')}
              className="px-3 py-1 rounded-full text-xs font-semibold bg-zinc-100 text-black hover:bg-white"
            >
              Develop in Darkroom →
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-6">
          {room === 'match' && (
            <div className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center justify-between">
              <span>
                <strong>Match Room:</strong> Select a reference photo, click <strong>Copy Look</strong>, then select any other photo and click <strong>Paste Look</strong> to match its film stock, exposure, and grading across the whole roll.
              </span>
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {filtered.map((p) => {
              const selected = p.id === activePhotoId;
              return (
                <div
                  key={p.id}
                  onClick={() => setActivePhoto(p.id)}
                  onDoubleClick={() => {
                    setActivePhoto(p.id);
                    setActiveTab('film');
                  }}
                  className={`group rounded-xl overflow-hidden border transition-all cursor-pointer bg-[#141418] ${
                    selected
                      ? 'border-amber-400 ring-2 ring-amber-400/30'
                      : 'border-white/[0.07] hover:border-white/20'
                  }`}
                >
                  <div className="relative aspect-[4/3] bg-black overflow-hidden">
                    <img
                      src={p.dataUrl}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/70 backdrop-blur text-[10px] font-mono text-amber-300">
                      {p.edits.film.stockId.toUpperCase()}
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
