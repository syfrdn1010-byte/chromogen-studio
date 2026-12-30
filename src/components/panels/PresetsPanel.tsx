import React, { useState } from 'react';
import { BookmarkPlus, Trash2, Check, Layers, Download, Sparkles } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { PresetModules, SavedPreset } from '../../types/editor';

const CATEGORIES: Array<SavedPreset['category']> = ['Custom', 'Portrait', 'Makeup', 'Film', 'Editorial'];

export const PresetsPanel: React.FC = () => {
  const presets = useEditorStore((s) => s.presets);
  const photos = useEditorStore((s) => s.photos);
  const savePreset = useEditorStore((s) => s.savePreset);
  const deletePreset = useEditorStore((s) => s.deletePreset);
  const applyPresetToActive = useEditorStore((s) => s.applyPresetToActive);
  const applyPresetToBatch = useEditorStore((s) => s.applyPresetToBatch);
  const showToast = useEditorStore((s) => s.showToast);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<SavedPreset['category']>('Portrait');
  const [filterCat, setFilterCat] = useState<'All' | SavedPreset['category']>('All');
  const [modules, setModules] = useState<PresetModules>({
    film: true,
    develop: true,
    color: true,
    effects: true,
    retouch: true,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    savePreset(name, category, modules);
    setName('');
  };

  const handleExportPreset = (preset: SavedPreset) => {
    const blob = new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${preset.name.toLowerCase().replace(/\s+/g, '-')}.cgpreset.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${preset.name}.cgpreset.json`);
  };

  const visible = presets.filter((p) => filterCat === 'All' || p.category === filterCat);

  return (
    <div className="flex flex-col h-full overflow-y-auto px-3.5 py-3 space-y-4">
      <div>
        <h2 className="text-[13px] font-semibold text-zinc-100">Saved Presets</h2>
        <p className="text-[11px] text-zinc-500">Save current edit settings & apply in 1 click or batch</p>
      </div>

      {/* Save New Preset Card */}
      <form
        onSubmit={handleSave}
        className="bg-[#18181c] border border-white/[0.08] rounded-xl p-3 space-y-2.5"
      >
        <div className="text-[11px] font-semibold text-zinc-200 flex items-center gap-1.5">
          <BookmarkPlus className="w-3.5 h-3.5 text-amber-400" />
          Save Current Settings as Preset
        </div>

        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Preset name (e.g. Clean Skin + Solia)"
          className="w-full bg-[#101013] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[11.5px] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/50"
        />

        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setCategory(c)}
              className={`px-2 py-0.5 rounded text-[10.5px] border ${
                category === c
                  ? 'bg-zinc-100 text-black border-white font-semibold'
                  : 'bg-[#121215] text-zinc-400 border-white/[0.06]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div>
          <div className="text-[10px] uppercase tracking-wider text-zinc-500 mb-1">
            Include Modules
          </div>
          <div className="flex flex-wrap gap-1">
            {([
              ['film', 'Film'],
              ['develop', 'Develop'],
              ['color', 'Color'],
              ['effects', 'Effects'],
              ['retouch', 'Retouch & Makeup'],
            ] as const).map(([key, label]) => {
              const on = modules[key];
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => setModules({ ...modules, [key]: !on })}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] border transition-colors ${
                    on
                      ? 'bg-amber-400/15 border-amber-400/45 text-amber-200'
                      : 'bg-[#121215] border-white/[0.06] text-zinc-500'
                  }`}
                >
                  {on && <Check className="w-2.5 h-2.5" />}
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={!name.trim()}
          className="w-full py-1.5 rounded-lg bg-zinc-100 text-black hover:bg-white disabled:opacity-40 text-[11.5px] font-semibold transition-colors"
        >
          Save Preset
        </button>
      </form>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
        {(['All', ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            onClick={() => setFilterCat(c)}
            className={`px-2 py-0.5 rounded-md text-[10.5px] whitespace-nowrap ${
              filterCat === c ? 'bg-[#2a2a32] text-white font-medium' : 'bg-[#151519] text-zinc-400'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Preset List */}
      <div className="space-y-2 pb-4">
        {visible.map((preset) => (
          <div
            key={preset.id}
            className="bg-[#16161a] border border-white/[0.07] hover:border-white/[0.15] rounded-xl p-2.5 space-y-2 transition-colors"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[12px] font-semibold text-zinc-100 truncate flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
                  {preset.name}
                </div>
                <div className="flex flex-wrap items-center gap-1 mt-1">
                  <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-white/[0.06] text-zinc-300">
                    {preset.category}
                  </span>
                  {Object.entries(preset.modules)
                    .filter(([, v]) => v)
                    .map(([k]) => (
                      <span key={k} className="text-[9.5px] text-zinc-500 capitalize">
                        · {k}
                      </span>
                    ))}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleExportPreset(preset)}
                  title="Export .cgpreset.json"
                  className="p-1 rounded text-zinc-500 hover:text-zinc-200"
                >
                  <Download className="w-3.5 h-3.5" />
                </button>
                {!preset.isBuiltIn && (
                  <button
                    onClick={() => deletePreset(preset.id)}
                    title="Delete preset"
                    className="p-1 rounded text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => applyPresetToActive(preset.id)}
                className="py-1 rounded-md bg-zinc-100 text-black hover:bg-white text-[11px] font-semibold transition-colors"
              >
                Apply
              </button>
              <button
                onClick={() =>
                  applyPresetToBatch(
                    preset.id,
                    photos.map((p) => p.id)
                  )
                }
                className="py-1 rounded-md bg-[#23232a] hover:bg-[#2d2d36] text-zinc-200 text-[11px] font-medium border border-white/[0.07] flex items-center justify-center gap-1"
                title="Apply this preset to all photos in your roll"
              >
                <Layers className="w-3 h-3 text-amber-400" />
                All ({photos.length})
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
