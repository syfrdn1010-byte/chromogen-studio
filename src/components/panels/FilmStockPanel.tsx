import React, { useEffect, useState } from 'react';
import { FILM_STOCKS, getFilmStock } from '../../data/filmStocks';
import { useEditorStore } from '../../store/useEditorStore';
import { FilmVariant } from '../../types/editor';
import { SliderRow } from '../ui/SliderRow';
import { Check, Search } from 'lucide-react';

const VARIANTS: FilmVariant[] = ['Standard', 'Warm', 'II'];

export const FilmStockPanel: React.FC = () => {
  const photo = useEditorStore((s) => s.getActivePhoto());
  const updateEdits = useEditorStore((s) => s.updateEdits);
  const selectFilmStock = useEditorStore((s) => s.selectFilmStock);
  const [filter, setFilter] = useState<'all' | 'most-used' | 'character' | 'cine' | 'mono'>('all');
  const [query, setQuery] = useState('');
  const [thumbUrl, setThumbUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const c = document.createElement('canvas');
      const scale = Math.min(1, 220 / Math.max(img.naturalWidth, img.naturalHeight, 1));
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, c.width, c.height);
        setThumbUrl(c.toDataURL('image/jpeg', 0.8));
      }
    };
    img.src = photo.dataUrl;
    return () => {
      cancelled = true;
    };
  }, [photo.id, photo.dataUrl]);

  const film = photo.edits.film;
  const currentStock = getFilmStock(film.stockId);

  const visibleStocks = FILM_STOCKS.filter((s) => {
    if (filter !== 'all' && s.category !== filter) return false;
    if (query.trim() && !s.name.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="flex flex-col h-full overflow-y-auto px-3.5 py-3 space-y-4">
      <div>
        <h2 className="text-[13px] font-semibold text-zinc-100">Film Stock</h2>
        <p className="text-[11px] text-zinc-500">Emulsion, texture, dye-layer, print, and scan</p>
      </div>

      {/* Selected Stock Controls Card */}
      <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[12.5px] font-semibold text-white">{currentStock.name}</div>
            <div className="text-[10.5px] text-zinc-400">{currentStock.tagline}</div>
          </div>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/[0.06] text-zinc-300">
            {currentStock.iso}
          </span>
        </div>

        {/* Variant Switcher (Standard | Warm | II) */}
        <div className="grid grid-cols-3 gap-1 bg-[#101013] p-1 rounded-lg border border-white/[0.05]">
          {VARIANTS.map((v) => (
            <button
              key={v}
              onClick={() =>
                updateEdits((d) => {
                  d.film.variant = v;
                })
              }
              className={`py-1 rounded-md text-[11px] font-medium transition-all ${
                film.variant === v
                  ? 'bg-zinc-100 text-black shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {v}
            </button>
          ))}
        </div>

        <SliderRow
          label="Stock Amount"
          value={film.amount}
          min={0}
          max={100}
          defaultValue={100}
          suffix="%"
          onChange={(v) =>
            updateEdits((d) => {
              d.film.amount = v;
            }, false)
          }
          onCommit={(v) =>
            updateEdits((d) => {
              d.film.amount = v;
            }, true)
          }
        />

        {/* Film Gate Toggles (matching video 00:02) */}
        <div>
          <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium mb-1.5">
            Film Gate
          </div>
          <div className="grid grid-cols-4 gap-1">
            {(['texture', 'grading', 'print', 'scan'] as const).map((key) => {
              const active = film.gate[key];
              return (
                <button
                  key={key}
                  onClick={() =>
                    updateEdits((d) => {
                      d.film.gate[key] = !d.film.gate[key];
                    })
                  }
                  className={`py-1 px-1.5 rounded-md text-[10.5px] font-medium capitalize border transition-colors ${
                    active
                      ? 'bg-[#25252b] border-white/[0.15] text-zinc-100'
                      : 'bg-[#121215] border-white/[0.04] text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-1 border-t border-white/[0.06] space-y-1">
          <SliderRow
            label="Film Grain"
            value={film.grain}
            min={0}
            max={100}
            defaultValue={currentStock.defaultGrain}
            suffix="%"
            onChange={(v) => updateEdits((d) => { d.film.grain = v; }, false)}
            onCommit={(v) => updateEdits((d) => { d.film.grain = v; }, true)}
          />
          <SliderRow
            label="Film Halation"
            value={film.halation}
            min={0}
            max={100}
            defaultValue={currentStock.defaultHalation}
            suffix="%"
            onChange={(v) => updateEdits((d) => { d.film.halation = v; }, false)}
            onCommit={(v) => updateEdits((d) => { d.film.halation = v; }, true)}
          />
          <SliderRow
            label="Shot Exposure"
            value={film.shotExposure}
            min={-2}
            max={2}
            step={0.1}
            defaultValue={0}
            formatValue={(v) => `${v > 0 ? '+' : ''}${v.toFixed(1)} EV`}
            onChange={(v) => updateEdits((d) => { d.film.shotExposure = v; }, false)}
            onCommit={(v) => updateEdits((d) => { d.film.shotExposure = v; }, true)}
          />
          <SliderRow
            label="Development (Pull / Push)"
            value={film.development}
            min={-2}
            max={3}
            step={0.5}
            defaultValue={0}
            formatValue={(v) => (v === 0 ? 'Normal' : v < 0 ? `Pull ${v}` : `Push +${v}`)}
            onChange={(v) => updateEdits((d) => { d.film.development = v; }, false)}
            onCommit={(v) => updateEdits((d) => { d.film.development = v; }, true)}
          />
        </div>

        {/* B&W Optical Filter & Toner (when Argent 400 is active) */}
        {currentStock.isMono && (
          <div className="pt-2 border-t border-white/[0.06] space-y-2">
            <div>
              <div className="text-[10.5px] text-zinc-400 mb-1">Optical Lens Filter</div>
              <div className="grid grid-cols-5 gap-1">
                {(['none', 'yellow', 'orange', 'red', 'green'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => updateEdits((d) => { d.film.bwFilter = f; })}
                    className={`py-1 rounded text-[10px] capitalize border ${
                      film.bwFilter === f
                        ? 'bg-zinc-100 text-black border-white font-semibold'
                        : 'bg-[#121215] text-zinc-400 border-white/[0.06]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] text-zinc-400 mb-1">Darkroom Paper Toner</div>
              <div className="grid grid-cols-4 gap-1">
                {(['none', 'selenium', 'sepia', 'cyanotype'] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => updateEdits((d) => { d.film.bwToner = t; })}
                    className={`py-1 rounded text-[10px] capitalize border ${
                      film.bwToner === t
                        ? 'bg-zinc-100 text-black border-white font-semibold'
                        : 'bg-[#121215] text-zinc-400 border-white/[0.06]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Film Stock Library Grid */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium">
            Stocks ({visibleStocks.length})
          </span>
          <div className="relative">
            <Search className="w-3 h-3 text-zinc-500 absolute left-2 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter..."
              className="bg-[#111114] border border-white/[0.07] rounded-md pl-6 pr-2 py-0.5 text-[11px] text-zinc-200 placeholder:text-zinc-600 w-28 focus:outline-none focus:border-white/20"
            />
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {([
            ['all', 'All'],
            ['most-used', 'Most used'],
            ['character', 'Character'],
            ['cine', 'Cine'],
            ['mono', 'B&W'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`px-2 py-0.5 rounded-md text-[11px] whitespace-nowrap transition-colors ${
                filter === id
                  ? 'bg-zinc-100 text-black font-medium'
                  : 'bg-[#18181c] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {visibleStocks.map((s) => {
            const selected = s.id === film.stockId;
            return (
              <button
                key={s.id}
                onClick={() => selectFilmStock(s.id)}
                className={`group relative rounded-lg overflow-hidden border text-left transition-all ${
                  selected
                    ? 'border-amber-400 ring-1 ring-amber-400/50 bg-[#202026]'
                    : 'border-white/[0.07] hover:border-white/20 bg-[#151519]'
                }`}
              >
                <div className="relative h-20 w-full overflow-hidden bg-zinc-900">
                  {thumbUrl && (
                    <img
                      src={thumbUrl}
                      alt={s.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      style={{
                        filter: s.isMono
                          ? `grayscale(1) contrast(${s.contrast})`
                          : `contrast(${s.contrast}) saturate(${s.saturation}) sepia(${Math.max(0, s.warmth * 1.4)}) hue-rotate(${s.tint * 90}deg)`,
                      }}
                    />
                  )}
                  <div
                    className="absolute inset-0 opacity-20 mix-blend-soft-light pointer-events-none"
                    style={{
                      background: `linear-gradient(135deg, ${s.swatchColors[0]}, ${s.swatchColors[1]}, ${s.swatchColors[2]})`,
                    }}
                  />
                  {selected && (
                    <div className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-amber-400 text-black flex items-center justify-center shadow">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                  )}
                </div>
                <div className="px-2 py-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-zinc-100 truncate">{s.name}</span>
                  <span className="text-[9.5px] font-mono text-zinc-500">{s.iso}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
