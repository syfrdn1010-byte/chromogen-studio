import React, { useState } from 'react';
import {
  Search,
  ChevronLeft,
  X,
  Check,
  Sparkles,
  Camera,
  Film,
  Sun,
  Aperture,
  Palette,
  Sliders,
  Frame,
  Brush,
  RotateCcw,
} from 'lucide-react';
import {
  CRYSTAL_SHAPES,
  EFFECTS_CATALOG,
  EffectCategory,
  LIGHT_LEAK_CHARACTERS,
} from '../../data/effectsCatalog';
import { useEditorStore } from '../../store/useEditorStore';
import { EffectId, EditState } from '../../types/editor';
import { SliderRow } from '../ui/SliderRow';

const CATEGORIES: Array<{ id: EffectCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'film', label: 'Film' },
  { id: 'look', label: 'Look' },
  { id: 'light', label: 'Light' },
  { id: 'lens', label: 'Lens' },
  { id: 'color', label: 'Color' },
  { id: 'detail', label: 'Detail' },
  { id: 'print', label: 'Print' },
];

const GROUPS = [
  'Camera Looks',
  'Film Character',
  'Light & Atmosphere',
  'Lens & Filters',
  'Color Effects',
  'Sharpness & Detail',
  'Print',
] as const;

function isEffectEnabled(edits: EditState, id: EffectId): boolean {
  const fx = edits.effects;
  switch (id) {
    case 'grain':
      return edits.film.grain > 0 && edits.film.gate.texture;
    case 'halation':
      return edits.film.halation > 0 && edits.film.gate.texture;
    case 'light-leak':
      return fx.lightLeak.enabled && fx.lightLeak.character !== 'off';
    case 'motion-blur':
      return fx.motionBlur.enabled;
    case 'crystal-filter':
      return fx.crystalFilter.enabled;
    case 'bloom':
      return fx.bloom.enabled;
    case 'mist-filter':
      return fx.mistFilter.enabled;
    case 'vignetting':
      return fx.vignetting.enabled;
    case 'prism-filter':
      return fx.prismFilter.enabled;
    case 'star-filter':
      return fx.starFilter.enabled;
    case 'streak-filter':
      return fx.streakFilter.enabled;
    case 'textured-glass':
      return fx.texturedGlass.enabled;
    case 'petal-lens':
      return fx.petalLens.enabled;
    case 'lens-correction':
      return fx.lensCorrection.enabled;
    case 'digicam':
      return fx.digicam.enabled;
    case 'instant-film':
      return fx.instantFilm.enabled;
    case 'super-8':
      return fx.super8.enabled;
    case 'vhs':
      return fx.vhs.enabled;
    case 'date-stamp':
      return fx.dateStamp.enabled;
    case 'pre-exposed':
      return fx.preExposed.enabled;
    case 'scan':
      return fx.scan.enabled;
    case 'film-damage':
      return fx.filmDamage.enabled;
    case 'subject-glow':
      return fx.subjectGlow.enabled;
    case 'relight':
      return fx.relight.enabled;
    case 'dehaze':
      return Math.abs(edits.develop.dehaze) > 0;
    case 'invert':
      return fx.invert.enabled;
    case 'thermal':
      return fx.thermal.enabled;
    case 'detail':
      return fx.detail.enabled;
    case 'acutance':
      return fx.acutance.enabled;
    case 'ai-denoise':
      return fx.aiDenoise.enabled;
    case 'lens-sharpen':
      return fx.lensSharpen.enabled;
    case 'frame':
      return fx.frame.enabled;
    case 'film-border':
      return fx.filmBorder.enabled;
    default:
      return false;
  }
}

function setEffectEnabled(draft: EditState, id: EffectId, enabled: boolean) {
  const fx = draft.effects;
  switch (id) {
    case 'grain':
      draft.film.grain = enabled ? Math.max(draft.film.grain, 26) : 0;
      break;
    case 'halation':
      draft.film.halation = enabled ? Math.max(draft.film.halation, 34) : 0;
      break;
    case 'light-leak':
      fx.lightLeak.enabled = enabled;
      if (enabled && fx.lightLeak.character === 'off') fx.lightLeak.character = 'edge-fog';
      break;
    case 'motion-blur':
      fx.motionBlur.enabled = enabled;
      break;
    case 'crystal-filter':
      fx.crystalFilter.enabled = enabled;
      break;
    case 'bloom':
      fx.bloom.enabled = enabled;
      break;
    case 'mist-filter':
      fx.mistFilter.enabled = enabled;
      break;
    case 'vignetting':
      fx.vignetting.enabled = enabled;
      break;
    case 'prism-filter':
      fx.prismFilter.enabled = enabled;
      break;
    case 'star-filter':
      fx.starFilter.enabled = enabled;
      break;
    case 'streak-filter':
      fx.streakFilter.enabled = enabled;
      break;
    case 'textured-glass':
      fx.texturedGlass.enabled = enabled;
      break;
    case 'petal-lens':
      fx.petalLens.enabled = enabled;
      break;
    case 'lens-correction':
      fx.lensCorrection.enabled = enabled;
      break;
    case 'digicam':
      fx.digicam.enabled = enabled;
      break;
    case 'instant-film':
      fx.instantFilm.enabled = enabled;
      break;
    case 'super-8':
      fx.super8.enabled = enabled;
      break;
    case 'vhs':
      fx.vhs.enabled = enabled;
      break;
    case 'date-stamp':
      fx.dateStamp.enabled = enabled;
      break;
    case 'pre-exposed':
      fx.preExposed.enabled = enabled;
      break;
    case 'scan':
      fx.scan.enabled = enabled;
      break;
    case 'film-damage':
      fx.filmDamage.enabled = enabled;
      break;
    case 'subject-glow':
      fx.subjectGlow.enabled = enabled;
      break;
    case 'relight':
      fx.relight.enabled = enabled;
      break;
    case 'dehaze':
      draft.develop.dehaze = enabled ? 25 : 0;
      break;
    case 'invert':
      fx.invert.enabled = enabled;
      break;
    case 'thermal':
      fx.thermal.enabled = enabled;
      break;
    case 'detail':
      fx.detail.enabled = enabled;
      break;
    case 'acutance':
      fx.acutance.enabled = enabled;
      break;
    case 'ai-denoise':
      fx.aiDenoise.enabled = enabled;
      break;
    case 'lens-sharpen':
      fx.lensSharpen.enabled = enabled;
      break;
    case 'frame':
      fx.frame.enabled = enabled;
      break;
    case 'film-border':
      fx.filmBorder.enabled = enabled;
      break;
  }
}

function getGroupIcon(group: string) {
  switch (group) {
    case 'Camera Looks':
      return <Camera className="w-3 h-3" />;
    case 'Film Character':
      return <Film className="w-3 h-3" />;
    case 'Light & Atmosphere':
      return <Sun className="w-3 h-3" />;
    case 'Lens & Filters':
      return <Aperture className="w-3 h-3" />;
    case 'Color Effects':
      return <Palette className="w-3 h-3" />;
    case 'Sharpness & Detail':
      return <Sliders className="w-3 h-3" />;
    default:
      return <Frame className="w-3 h-3" />;
  }
}

const CrystalShapeGlyph: React.FC<{ shape: string }> = ({ shape }) => {
  return (
    <svg viewBox="0 0 40 40" className="w-7 h-7 stroke-current" fill="none" strokeWidth="1.5">
      {shape === 'wedge' && <polygon points="10,8 32,8 22,32 10,32" />}
      {shape === 'split' && (
        <>
          <rect x="7" y="8" width="11" height="24" rx="1.5" />
          <rect x="22" y="8" width="11" height="24" rx="1.5" />
        </>
      )}
      {shape === 'triangle' && <polygon points="20,6 34,32 6,32" />}
      {shape === 'square' && <rect x="8" y="8" width="24" height="24" rx="2" />}
      {shape === 'hexagon' && <polygon points="20,5 33,12.5 33,27.5 20,35 7,27.5 7,12.5" />}
      {shape === 'core' && (
        <>
          <circle cx="20" cy="20" r="13" strokeDasharray="3 2" />
          <circle cx="20" cy="20" r="6" />
        </>
      )}
    </svg>
  );
};

export const EffectsPanel: React.FC = () => {
  const photo = useEditorStore((s) => s.getActivePhoto());
  const selectedEffectId = useEditorStore((s) => s.selectedEffectId);
  const setSelectedEffectId = useEditorStore((s) => s.setSelectedEffectId);
  const updateEdits = useEditorStore((s) => s.updateEdits);
  const brush = useEditorStore((s) => s.brush);
  const setBrush = useEditorStore((s) => s.setBrush);
  const triggerMaskClear = useEditorStore((s) => s.triggerMaskClear);
  const triggerMaskInvert = useEditorStore((s) => s.triggerMaskInvert);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<EffectCategory>('all');
  const [motionTab, setMotionTab] = useState<'blur' | 'area' | 'more'>('blur');
  const [leakTab, setLeakTab] = useState<'look' | 'adjust'>('look');

  const edits = photo.edits;
  const fx = edits.effects;

  const activeEffects = EFFECTS_CATALOG.filter((item) => isEffectEnabled(edits, item.id));

  const openEffect = (id: EffectId) => {
    if (!isEffectEnabled(edits, id)) {
      updateEdits((d) => setEffectEnabled(d, id, true));
    }
    setSelectedEffectId(id);
  };

  // ================= DETAIL INSPECTOR FOR SELECTED EFFECT =================
  const renderEffectDetail = (id: EffectId) => {
    const meta = EFFECTS_CATALOG.find((e) => e.id === id)!;
    const enabled = isEffectEnabled(edits, id);

    return (
      <div className="space-y-3">
        <button
          onClick={() => setSelectedEffectId(null)}
          className="flex items-center gap-1 text-[11.5px] text-zinc-400 hover:text-white transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          All Effects
        </button>

        <div className="flex items-center justify-between bg-[#18181c] border border-white/[0.08] rounded-xl px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-semibold text-white">{meta.name}</span>
            <button
              onClick={() => updateEdits((d) => setEffectEnabled(d, id, !enabled))}
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold transition-colors ${
                enabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-zinc-800 text-zinc-400'
              }`}
            >
              {enabled ? 'On' : 'Off'}
            </button>
          </div>
          <button
            onClick={() => updateEdits((d) => setEffectEnabled(d, id, false))}
            className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1"
            title="Turn off effect"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>

        {/* 1. MOTION BLUR (Video 00:05 - 00:07) */}
        {id === 'motion-blur' && (
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-3">
            <div className="grid grid-cols-3 gap-1 bg-[#101013] p-1 rounded-lg border border-white/[0.05]">
              {(['blur', 'area', 'more'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setMotionTab(t)}
                  className={`py-1 rounded-md text-[11px] font-medium capitalize ${
                    motionTab === t ? 'bg-[#2a2a31] text-white' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {motionTab === 'blur' && (
              <div className="space-y-2.5">
                <div>
                  <div className="text-[11px] text-zinc-400 mb-1.5">Type</div>
                  <div className="grid grid-cols-3 gap-1 bg-[#101013] p-1 rounded-lg">
                    {(['linear', 'zoom', 'spin'] as const).map((tp) => (
                      <button
                        key={tp}
                        onClick={() => updateEdits((d) => { d.effects.motionBlur.type = tp; })}
                        className={`py-1 rounded text-[11px] capitalize font-medium ${
                          fx.motionBlur.type === tp ? 'bg-zinc-100 text-black' : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {tp}
                      </button>
                    ))}
                  </div>
                </div>
                <SliderRow
                  label="Amount"
                  value={fx.motionBlur.amount}
                  min={0}
                  max={100}
                  defaultValue={77}
                  suffix="%"
                  onChange={(v) => updateEdits((d) => { d.effects.motionBlur.amount = v; }, false)}
                  onCommit={(v) => updateEdits((d) => { d.effects.motionBlur.amount = v; }, true)}
                />
                {fx.motionBlur.type === 'linear' && (
                  <SliderRow
                    label="Angle"
                    value={fx.motionBlur.angle}
                    min={-180}
                    max={180}
                    defaultValue={0}
                    suffix="°"
                    onChange={(v) => updateEdits((d) => { d.effects.motionBlur.angle = v; }, false)}
                    onCommit={(v) => updateEdits((d) => { d.effects.motionBlur.angle = v; }, true)}
                  />
                )}
              </div>
            )}

            {motionTab === 'area' && (
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-zinc-400">Apply to</span>
                    <span className="text-[10.5px] text-zinc-500 capitalize">{fx.motionBlur.areaMode}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['all', 'background', 'subject', 'mask'] as const).map((m) => (
                      <button
                        key={m}
                        onClick={() => {
                          updateEdits((d) => { d.effects.motionBlur.areaMode = m; });
                          if (m === 'mask') setBrush({ active: true, targetEffect: 'motion-blur', mode: 'erase' });
                        }}
                        className={`py-1.5 rounded-md text-[10.5px] capitalize border transition-colors ${
                          fx.motionBlur.areaMode === m
                            ? 'bg-zinc-100 text-black border-white font-semibold'
                            : 'bg-[#121215] text-zinc-400 border-white/[0.06] hover:text-white'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Brush Mask Controls (Video 00:07: Erase motion blur off subject!) */}
                <div className="pt-2 border-t border-white/[0.06] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-zinc-200 flex items-center gap-1.5">
                      <Brush className="w-3.5 h-3.5 text-amber-400" />
                      Brush Mask
                    </span>
                    <button
                      onClick={() =>
                        setBrush({
                          active: !brush.active,
                          targetEffect: !brush.active ? 'motion-blur' : null,
                        })
                      }
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        brush.active
                          ? 'bg-amber-400 text-black'
                          : 'bg-[#25252c] text-zinc-100 hover:bg-[#30303a]'
                      }`}
                    >
                      {brush.active ? 'Done' : 'Paint Mask'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1 bg-[#101013] p-1 rounded-lg">
                    <button
                      onClick={() => setBrush({ active: true, targetEffect: 'motion-blur', mode: 'erase' })}
                      className={`py-1 rounded text-[11px] font-medium ${
                        brush.mode === 'erase' ? 'bg-rose-500/25 text-rose-200 border border-rose-500/40' : 'text-zinc-400'
                      }`}
                    >
                      Erase (Keep Sharp)
                    </button>
                    <button
                      onClick={() => setBrush({ active: true, targetEffect: 'motion-blur', mode: 'restore' })}
                      className={`py-1 rounded text-[11px] font-medium ${
                        brush.mode === 'restore' ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-500/40' : 'text-zinc-400'
                      }`}
                    >
                      Restore Blur
                    </button>
                  </div>

                  <SliderRow
                    label="Brush Size"
                    value={brush.size}
                    min={16}
                    max={360}
                    defaultValue={140}
                    suffix=" px"
                    onChange={(v) => setBrush({ size: v })}
                  />
                  <SliderRow
                    label="Opacity"
                    value={brush.opacity}
                    min={10}
                    max={100}
                    defaultValue={100}
                    suffix="%"
                    onChange={(v) => setBrush({ opacity: v })}
                  />
                  <SliderRow
                    label="Feather"
                    value={brush.feather}
                    min={0}
                    max={100}
                    defaultValue={55}
                    suffix="%"
                    onChange={(v) => setBrush({ feather: v })}
                  />

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-zinc-400">Show area</span>
                    <div className="flex gap-1 bg-[#101013] p-0.5 rounded-md">
                      {(['auto', 'on', 'off'] as const).map((sa) => (
                        <button
                          key={sa}
                          onClick={() => updateEdits((d) => { d.effects.motionBlur.showArea = sa; })}
                          className={`px-2 py-0.5 rounded text-[10.5px] capitalize ${
                            fx.motionBlur.showArea === sa ? 'bg-zinc-100 text-black font-medium' : 'text-zinc-400'
                          }`}
                        >
                          {sa}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      onClick={triggerMaskInvert}
                      className="py-1 rounded-md bg-[#222228] hover:bg-[#2c2c34] text-[11px] text-zinc-200 border border-white/[0.06]"
                    >
                      Invert Mask
                    </button>
                    <button
                      onClick={triggerMaskClear}
                      className="py-1 rounded-md bg-[#222228] hover:bg-[#2c2c34] text-[11px] text-zinc-200 border border-white/[0.06]"
                    >
                      Clear Mask
                    </button>
                  </div>
                </div>
              </div>
            )}

            {motionTab === 'more' && (
              <div className="text-[11px] text-zinc-400 space-y-2 py-1">
                <p>Tip: Switch to the <strong className="text-zinc-200">Area</strong> tab and click <strong className="text-amber-300">Erase (Keep Sharp)</strong> to brush motion blur off your subject and racket—just like in the Chromogen demo.</p>
              </div>
            )}
          </div>
        )}

        {/* 2. CRYSTAL FILTER (Video 00:09 — Hexagon echoes + interactive overlay!) */}
        {id === 'crystal-filter' && (
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {CRYSTAL_SHAPES.map((cs) => {
                const active = fx.crystalFilter.shape === cs.id;
                return (
                  <button
                    key={cs.id}
                    onClick={() => updateEdits((d) => { d.effects.crystalFilter.shape = cs.id; })}
                    className={`flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-lg border transition-all ${
                      active
                        ? 'bg-[#2a2a32] border-amber-400 text-white shadow-sm'
                        : 'bg-[#121215] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <CrystalShapeGlyph shape={cs.id} />
                    <span className="text-[10.5px] font-medium">{cs.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-zinc-400">Show overlay</span>
              <div className="flex gap-1 bg-[#101013] p-0.5 rounded-md">
                {(['auto', 'on', 'off'] as const).map((ov) => (
                  <button
                    key={ov}
                    onClick={() => updateEdits((d) => { d.effects.crystalFilter.showOverlay = ov; })}
                    className={`px-2 py-0.5 rounded text-[10.5px] capitalize ${
                      fx.crystalFilter.showOverlay === ov ? 'bg-zinc-100 text-black font-medium' : 'text-zinc-400'
                    }`}
                  >
                    {ov}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-0.5 pt-1 border-t border-white/[0.06]">
              <SliderRow label="Angle" value={fx.crystalFilter.angle} min={-180} max={180} defaultValue={0} suffix="°"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.angle = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.angle = v; }, true)} />
              <SliderRow label="Size" value={fx.crystalFilter.size} min={10} max={100} defaultValue={56} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.size = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.size = v; }, true)} />
              <SliderRow label="Spread" value={fx.crystalFilter.spread} min={0} max={100} defaultValue={38} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.spread = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.spread = v; }, true)} />
              <SliderRow label="Feather" value={fx.crystalFilter.feather} min={0} max={100} defaultValue={75} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.feather = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.feather = v; }, true)} />
              <SliderRow label="Amount" value={fx.crystalFilter.amount} min={0} max={100} defaultValue={55} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.amount = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.amount = v; }, true)} />
              <SliderRow label="Rainbow" value={fx.crystalFilter.rainbow} min={0} max={100} defaultValue={18} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.rainbow = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.rainbow = v; }, true)} />
              <SliderRow label="Softness" value={fx.crystalFilter.softness} min={0} max={100} defaultValue={24} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.softness = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.softness = v; }, true)} />
              <SliderRow label="Center X" value={fx.crystalFilter.centerX} min={0} max={100} defaultValue={48} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.centerX = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.centerX = v; }, true)} />
              <SliderRow label="Center Y" value={fx.crystalFilter.centerY} min={0} max={100} defaultValue={46} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.centerY = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.centerY = v; }, true)} />
              <SliderRow label="Tilt X" value={fx.crystalFilter.tiltX} min={0} max={100} defaultValue={44} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.tiltX = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.tiltX = v; }, true)} />
              <SliderRow label="Tilt Y" value={fx.crystalFilter.tiltY} min={0} max={100} defaultValue={42} suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.crystalFilter.tiltY = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.crystalFilter.tiltY = v; }, true)} />
            </div>
          </div>
        )}

        {/* 3. LIGHT LEAK (Video 00:11 — Edge Fog 33%!) */}
        {id === 'light-leak' && (
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-3">
            <div className="grid grid-cols-2 gap-1 bg-[#101013] p-1 rounded-lg">
              {(['look', 'adjust'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setLeakTab(t)}
                  className={`py-1 rounded-md text-[11px] font-medium capitalize ${
                    leakTab === t ? 'bg-[#2a2a31] text-white' : 'text-zinc-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {leakTab === 'look' ? (
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-zinc-400">Character</span>
                    <span className="text-[11px] text-zinc-200 font-medium">
                      {LIGHT_LEAK_CHARACTERS.find((c) => c.id === fx.lightLeak.character)?.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LIGHT_LEAK_CHARACTERS.map((c) => {
                      const active = fx.lightLeak.character === c.id;
                      return (
                        <button
                          key={c.id}
                          onClick={() =>
                            updateEdits((d) => {
                              d.effects.lightLeak.character = c.id;
                              d.effects.lightLeak.enabled = c.id !== 'off';
                            })
                          }
                          className={`group flex flex-col items-center gap-1 p-1 rounded-lg border transition-all ${
                            active ? 'border-amber-400 bg-[#25252c]' : 'border-white/[0.06] bg-[#121215]'
                          }`}
                        >
                          <div className="w-full h-7 rounded" style={{ background: c.gradient }} />
                          <span className="text-[9.5px] text-zinc-300 truncate w-full text-center">{c.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <SliderRow
                  label="Amount"
                  value={fx.lightLeak.amount}
                  min={0}
                  max={100}
                  defaultValue={33}
                  suffix="%"
                  onChange={(v) => updateEdits((d) => { d.effects.lightLeak.amount = v; }, false)}
                  onCommit={(v) => updateEdits((d) => { d.effects.lightLeak.amount = v; }, true)}
                />
              </div>
            ) : (
              <div className="space-y-1">
                <SliderRow
                  label="Edge Position"
                  value={fx.lightLeak.position}
                  min={0}
                  max={100}
                  defaultValue={15}
                  suffix="%"
                  onChange={(v) => updateEdits((d) => { d.effects.lightLeak.position = v; }, false)}
                  onCommit={(v) => updateEdits((d) => { d.effects.lightLeak.position = v; }, true)}
                />
                <SliderRow
                  label="Rotation"
                  value={fx.lightLeak.rotation}
                  min={0}
                  max={360}
                  defaultValue={0}
                  suffix="°"
                  onChange={(v) => updateEdits((d) => { d.effects.lightLeak.rotation = v; }, false)}
                  onCommit={(v) => updateEdits((d) => { d.effects.lightLeak.rotation = v; }, true)}
                />
                <SliderRow
                  label="Softness"
                  value={fx.lightLeak.softness}
                  min={10}
                  max={100}
                  defaultValue={65}
                  suffix="%"
                  onChange={(v) => updateEdits((d) => { d.effects.lightLeak.softness = v; }, false)}
                  onCommit={(v) => updateEdits((d) => { d.effects.lightLeak.softness = v; }, true)}
                />
              </div>
            )}
          </div>
        )}

        {/* 4. GRAIN / HALATION / DATE STAMP / FRAME / ALL OTHER EFFECTS */}
        {id === 'grain' && (
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-1">
            <SliderRow label="Amount" value={edits.film.grain} min={0} max={100} defaultValue={26} suffix="%"
              onChange={(v) => updateEdits((d) => { d.film.grain = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.film.grain = v; }, true)} />
            <SliderRow label="Grain Size" value={edits.film.grainSize} min={0} max={100} defaultValue={45} suffix="%"
              onChange={(v) => updateEdits((d) => { d.film.grainSize = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.film.grainSize = v; }, true)} />
          </div>
        )}

        {id === 'halation' && (
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-1">
            <SliderRow label="Halation Strength" value={edits.film.halation} min={0} max={100} defaultValue={34} suffix="%"
              onChange={(v) => updateEdits((d) => { d.film.halation = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.film.halation = v; }, true)} />
          </div>
        )}

        {id === 'date-stamp' && (
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-3">
            <div>
              <label className="text-[11px] text-zinc-400 block mb-1">Imprint Text</label>
              <input
                type="text"
                value={fx.dateStamp.text}
                onChange={(e) => updateEdits((d) => { d.effects.dateStamp.text = e.target.value; })}
                className="w-full bg-[#101013] border border-white/[0.08] rounded-md px-2.5 py-1.5 text-xs font-mono text-amber-400 focus:outline-none focus:border-amber-400/50"
              />
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(['tl', 'tr', 'bl', 'br'] as const).map((pos) => (
                <button
                  key={pos}
                  onClick={() => updateEdits((d) => { d.effects.dateStamp.position = pos; })}
                  className={`py-1 rounded text-[10.5px] uppercase ${
                    fx.dateStamp.position === pos ? 'bg-zinc-100 text-black font-semibold' : 'bg-[#121215] text-zinc-400'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
          </div>
        )}

        {id === 'frame' && (
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-3">
            <div className="grid grid-cols-4 gap-1">
              {(['gallery', 'minimal', 'polaroid', 'editorial'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => updateEdits((d) => { d.effects.frame.style = st; })}
                  className={`py-1 rounded text-[10.5px] capitalize ${
                    fx.frame.style === st ? 'bg-zinc-100 text-black font-semibold' : 'bg-[#121215] text-zinc-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <SliderRow label="Thickness" value={fx.frame.thickness} min={2} max={18} defaultValue={8} suffix="%"
              onChange={(v) => updateEdits((d) => { d.effects.frame.thickness = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.effects.frame.thickness = v; }, true)} />
            <div className="flex items-center gap-2">
              {['#f5f5f2', '#ffffff', '#e8e2d5', '#18181b', '#000000'].map((c) => (
                <button
                  key={c}
                  onClick={() => updateEdits((d) => { d.effects.frame.color = c; })}
                  className={`w-6 h-6 rounded-full border-2 ${fx.frame.color === c ? 'border-amber-400' : 'border-white/20'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        )}

        {id === 'lens-correction' && (
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-1">
            <SliderRow label="Distortion" value={fx.lensCorrection.distortion} min={-100} max={100}
              onChange={(v) => updateEdits((d) => { d.effects.lensCorrection.distortion = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.effects.lensCorrection.distortion = v; }, true)} />
            <SliderRow label="Chromatic Aberration" value={fx.lensCorrection.chromaticAberration} min={-100} max={100}
              onChange={(v) => updateEdits((d) => { d.effects.lensCorrection.chromaticAberration = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.effects.lensCorrection.chromaticAberration = v; }, true)} />
            <SliderRow label="Corner Vignette Fix" value={fx.lensCorrection.vignetteFix} min={-100} max={100}
              onChange={(v) => updateEdits((d) => { d.effects.lensCorrection.vignetteFix = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.effects.lensCorrection.vignetteFix = v; }, true)} />
          </div>
        )}

        {/* Generic Amount Slider for all remaining effects */}
        {![
          'motion-blur',
          'crystal-filter',
          'light-leak',
          'grain',
          'halation',
          'date-stamp',
          'frame',
          'lens-correction',
        ].includes(id) && (
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-1">
            {id === 'dehaze' ? (
              <SliderRow
                label="Dehaze Amount"
                value={edits.develop.dehaze}
                min={-100}
                max={100}
                onChange={(v) => updateEdits((d) => { d.develop.dehaze = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.develop.dehaze = v; }, true)}
              />
            ) : id === 'film-border' ? (
              <SliderRow
                label="Sprocket Opacity"
                value={fx.filmBorder.opacity}
                min={10}
                max={100}
                defaultValue={92}
                suffix="%"
                onChange={(v) => updateEdits((d) => { d.effects.filmBorder.opacity = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.effects.filmBorder.opacity = v; }, true)}
              />
            ) : (
              (() => {
                const keyMap: Partial<Record<EffectId, keyof EditState['effects']>> = {
                  bloom: 'bloom',
                  'mist-filter': 'mistFilter',
                  vignetting: 'vignetting',
                  'prism-filter': 'prismFilter',
                  'star-filter': 'starFilter',
                  'streak-filter': 'streakFilter',
                  'textured-glass': 'texturedGlass',
                  'petal-lens': 'petalLens',
                  digicam: 'digicam',
                  'instant-film': 'instantFilm',
                  'super-8': 'super8',
                  vhs: 'vhs',
                  'pre-exposed': 'preExposed',
                  scan: 'scan',
                  'film-damage': 'filmDamage',
                  'subject-glow': 'subjectGlow',
                  relight: 'relight',
                  invert: 'invert',
                  thermal: 'thermal',
                  detail: 'detail',
                  acutance: 'acutance',
                  'ai-denoise': 'aiDenoise',
                  'lens-sharpen': 'lensSharpen',
                };
                const k = keyMap[id];
                if (!k) return null;
                const val = (fx[k] as any).amount ?? 50;
                return (
                  <SliderRow
                    label="Amount"
                    value={val}
                    min={0}
                    max={100}
                    defaultValue={40}
                    suffix="%"
                    onChange={(v) =>
                      updateEdits((d) => {
                        (d.effects[k] as any).amount = v;
                      }, false)
                    }
                    onCommit={(v) =>
                      updateEdits((d) => {
                        (d.effects[k] as any).amount = v;
                      }, true)
                    }
                  />
                );
              })()
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto px-3.5 py-3 space-y-3">
      <div>
        <h2 className="text-[13px] font-semibold text-zinc-100">Effects</h2>
        <p className="text-[11px] text-zinc-500">Film, lens, light, and print effects</p>
      </div>

      {/* ON THIS PHOTO Active Effects Pills (matching video 00:00 & 00:04!) */}
      {activeEffects.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
              ON THIS PHOTO · {activeEffects.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {activeEffects.map((item) => {
              const isSelected = selectedEffectId === item.id;
              return (
                <div
                  key={item.id}
                  className={`flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-md text-[11px] border transition-colors ${
                    isSelected
                      ? 'bg-zinc-100 text-black border-white font-semibold'
                      : 'bg-[#1c1c21] text-zinc-200 border-white/[0.09] hover:border-white/25'
                  }`}
                >
                  <button
                    onClick={() => setSelectedEffectId(item.id)}
                    className="flex items-center gap-1"
                  >
                    <Check className={`w-2.5 h-2.5 ${isSelected ? 'text-black' : 'text-amber-400'}`} />
                    <span>{item.name}</span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      updateEdits((d) => setEffectEnabled(d, item.id, false));
                      if (selectedEffectId === item.id) setSelectedEffectId(null);
                    }}
                    className={`p-0.5 rounded hover:bg-black/20 ${isSelected ? 'text-zinc-700' : 'text-zinc-500 hover:text-zinc-200'}`}
                    title={`Remove ${item.name}`}
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selectedEffectId ? (
        renderEffectDetail(selectedEffectId)
      ) : (
        <>
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find an effect or setting"
              className="w-full bg-[#111114] border border-white/[0.08] rounded-lg pl-8 pr-3 py-1.5 text-[11.5px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-white/25"
            />
          </div>

          {/* Category Filter Chips */}
          <div className="grid grid-cols-4 gap-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategory(c.id)}
                className={`py-1 rounded-md text-[11px] font-medium transition-colors ${
                  category === c.id
                    ? 'bg-[#2a2a31] text-white border border-white/[0.12]'
                    : 'bg-[#151519] text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          {/* Categorized Effects Grid */}
          <div className="space-y-4 pb-4">
            {GROUPS.map((group) => {
              const items = EFFECTS_CATALOG.filter((e) => {
                if (e.group !== group) return false;
                if (category !== 'all' && e.category !== category) return false;
                if (query.trim() && !e.name.toLowerCase().includes(query.toLowerCase())) return false;
                return true;
              });
              if (!items.length) return null;

              return (
                <div key={group} className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-medium text-zinc-500">
                    {getGroupIcon(group)}
                    <span>{group}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {items.map((item) => {
                      const on = isEffectEnabled(edits, item.id);
                      return (
                        <button
                          key={item.id}
                          onClick={() => openEffect(item.id)}
                          title={item.description}
                          className={`flex items-center justify-between px-2.5 py-2 rounded-lg border text-left transition-all ${
                            on
                              ? 'bg-[#222229] border-amber-400/50 text-white'
                              : 'bg-[#16161a] border-white/[0.06] text-zinc-300 hover:bg-[#1e1e24] hover:border-white/[0.14]'
                          }`}
                        >
                          <span className="text-[11.5px] font-medium truncate flex items-center gap-1.5">
                            <Sparkles className={`w-3 h-3 shrink-0 ${on ? 'text-amber-400' : 'text-zinc-500'}`} />
                            {item.name}
                          </span>
                          {on && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
