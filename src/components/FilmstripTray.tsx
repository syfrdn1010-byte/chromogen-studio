import React from 'react';
import { Plus } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';

interface FilmstripTrayProps {
  onOpenFiles: () => void;
}

export const FilmstripTray: React.FC<FilmstripTrayProps> = ({ onOpenFiles }) => {
  const photos = useEditorStore((s) => s.photos);
  const activePhotoId = useEditorStore((s) => s.activePhotoId);
  const setActivePhoto = useEditorStore((s) => s.setActivePhoto);

  return (
    <div className="h-20 bg-[#101013] border-t border-white/[0.07] px-3 flex items-center gap-2.5 overflow-x-auto shrink-0">
      <button
        onClick={onOpenFiles}
        title="Import Photo"
        className="h-14 w-14 shrink-0 rounded-lg border border-dashed border-white/15 hover:border-amber-400/60 bg-[#17171b] flex flex-col items-center justify-center gap-0.5 text-zinc-400 hover:text-amber-300 transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span className="text-[9.5px]">Open</span>
      </button>

      {photos.map((p) => {
        const active = p.id === activePhotoId;
        return (
          <button
            key={p.id}
            onClick={() => setActivePhoto(p.id)}
            className={`relative h-14 w-20 shrink-0 rounded-lg overflow-hidden border transition-all ${
              active
                ? 'border-amber-400 ring-2 ring-amber-400/35 scale-[1.02]'
                : 'border-white/[0.08] opacity-70 hover:opacity-100'
            }`}
          >
            <img src={p.dataUrl} alt={p.name} className="w-full h-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-1 py-0.5">
              <div className="text-[9px] text-zinc-200 truncate">{p.name}</div>
            </div>
          </button>
        );
      })}
    </div>
  );
};
