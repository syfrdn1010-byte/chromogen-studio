import React, { useState } from 'react';
import {
  ScanFace,
  Sparkles,
  ShieldCheck,
  Eraser,
  Undo2,
  Trash2,
  Eye,
  Crosshair,
  RotateCcw,
} from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { SliderRow } from '../ui/SliderRow';

const LIP_SWATCHES = [
  { name: 'Natural Rose', color: '#c94a58' },
  { name: 'Classic Red', color: '#b91c2c' },
  { name: 'Berry', color: '#8f2448' },
  { name: 'Coral Peach', color: '#de6b58' },
  { name: 'Nude Mauve', color: '#b57b78' },
  { name: 'Plum', color: '#6b2747' },
];

const BLUSH_SWATCHES = [
  { name: 'Soft Peach', color: '#e87a7a' },
  { name: 'Rose Pink', color: '#df6485' },
  { name: 'Terracotta', color: '#c86852' },
  { name: 'Warm Coral', color: '#ea7557' },
  { name: 'Berry Flush', color: '#b84c73' },
];

const EYESHADOW_SWATCHES = [
  { name: 'Warm Bronze', color: '#8c624d' },
  { name: 'Champagne', color: '#b89476' },
  { name: 'Smoky Taupe', color: '#5c5358' },
  { name: 'Rose Gold', color: '#b27574' },
  { name: 'Deep Plum', color: '#5e3854' },
];

export const RetouchPanel: React.FC = () => {
  const photo = useEditorStore((s) => s.getActivePhoto());
  const updateEdits = useEditorStore((s) => s.updateEdits);
  const spotHealActive = useEditorStore((s) => s.spotHealActive);
  const setSpotHealActive = useEditorStore((s) => s.setSpotHealActive);
  const spotHealSize = useEditorStore((s) => s.spotHealSize);
  const setSpotHealSize = useEditorStore((s) => s.setSpotHealSize);
  const undoLastBlemish = useEditorStore((s) => s.undoLastBlemish);
  const clearBlemishes = useEditorStore((s) => s.clearBlemishes);
  const triggerDetectFace = useEditorStore((s) => s.triggerDetectFace);

  const [subTab, setSubTab] = useState<'skin' | 'makeup'>('skin');
  const rt = photo.edits.retouch;

  const resetRetouch = () => {
    updateEdits((d) => {
      const keepFace = d.retouch.faceRegion;
      d.retouch = {
        ...d.retouch,
        faceRegion: keepFace,
        skinSmooth: 0,
        texturePreserve: 55,
        preserveMakeup: true,
        preserveMakeupStrength: 80,
        evenSkinTone: 0,
        skinWarmth: 0,
        autoBlemish: 0,
        blemishes: [],
        underEyeBrighten: 0,
        eyeClarity: 0,
        teethWhiten: 0,
        lipstickAmount: 0,
        lipGloss: 0,
        blushAmount: 0,
        eyeshadowAmount: 0,
        eyelinerAmount: 0,
        highlighterAmount: 0,
      };
    });
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto px-3.5 py-3 space-y-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[13px] font-semibold text-zinc-100">Face Retouch & Makeup</h2>
          <p className="text-[11px] text-zinc-500">Skin detection, acne heal & makeup studio</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => updateEdits((d) => { d.retouch.enabled = !d.retouch.enabled; })}
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              rt.enabled
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-zinc-800 text-zinc-400 border-white/10'
            }`}
          >
            {rt.enabled ? 'On' : 'Off'}
          </button>
          <button
            onClick={resetRetouch}
            title="Reset retouch & makeup"
            className="p-1 rounded text-zinc-400 hover:text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Face & Skin Detection Card */}
      <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-zinc-200 flex items-center gap-1.5">
            <ScanFace className="w-3.5 h-3.5 text-teal-400" />
            Face & Skin Detection
          </span>
          <span className="text-[10px] text-teal-300/90 font-mono">
            {rt.faceDetected ? 'Detected' : 'Ready'}
          </span>
        </div>

        <button
          onClick={triggerDetectFace}
          className="w-full py-1.5 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <ScanFace className="w-3.5 h-3.5" />
          Auto Detect Face & Skin
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => updateEdits((d) => { d.retouch.showSkinMask = !d.retouch.showSkinMask; }, false)}
            className={`py-1 px-2 rounded-md text-[10.5px] font-medium border flex items-center justify-center gap-1 transition-colors ${
              rt.showSkinMask
                ? 'bg-teal-500/25 border-teal-400/60 text-teal-200'
                : 'bg-[#121215] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Eye className="w-3 h-3" />
            Skin Mask
          </button>
          <button
            onClick={() => updateEdits((d) => { d.retouch.showFaceGuides = !d.retouch.showFaceGuides; }, false)}
            className={`py-1 px-2 rounded-md text-[10.5px] font-medium border flex items-center justify-center gap-1 transition-colors ${
              rt.showFaceGuides
                ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                : 'bg-[#121215] border-white/[0.06] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            Face Guides
          </button>
        </div>

        {rt.showSkinMask && (
          <p className="text-[10px] text-zinc-400 leading-relaxed">
            <span className="text-teal-300 font-medium">Teal</span> = detected skin area ·{' '}
            <span className="text-pink-400 font-medium">Rose</span> = protected makeup & eyes/lips.
          </p>
        )}
      </div>

      {/* Sub-Tabs: Skin & Acne | Makeup Studio */}
      <div className="grid grid-cols-2 gap-1 bg-[#101013] p-1 rounded-lg border border-white/[0.06]">
        <button
          onClick={() => setSubTab('skin')}
          className={`py-1.5 rounded-md text-[11.5px] font-semibold transition-all ${
            subTab === 'skin' ? 'bg-zinc-100 text-black shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Skin & Acne
        </button>
        <button
          onClick={() => setSubTab('makeup')}
          className={`py-1.5 rounded-md text-[11.5px] font-semibold transition-all ${
            subTab === 'makeup' ? 'bg-zinc-100 text-black shadow-sm' : 'text-zinc-400 hover:text-zinc-200'
          }`}
        >
          Makeup Studio
        </button>
      </div>

      {subTab === 'skin' ? (
        <div className="space-y-3 pb-4">
          {/* Preserve Makeup Protection Card */}
          <div className="bg-[#18181c] border border-pink-500/20 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-pink-400" />
                <div>
                  <div className="text-[11.5px] font-semibold text-zinc-100">Preserve Makeup</div>
                  <div className="text-[10px] text-zinc-500">Protects lips, blush, lashes & eyes</div>
                </div>
              </div>
              <button
                onClick={() =>
                  updateEdits((d) => {
                    d.retouch.preserveMakeup = !d.retouch.preserveMakeup;
                  })
                }
                className={`w-9 h-5 rounded-full transition-colors relative ${
                  rt.preserveMakeup ? 'bg-pink-500' : 'bg-zinc-700'
                }`}
              >
                <div
                  className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-transform ${
                    rt.preserveMakeup ? 'translate-x-4.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
            {rt.preserveMakeup && (
              <SliderRow
                label="Makeup Protection"
                value={rt.preserveMakeupStrength}
                min={0}
                max={100}
                defaultValue={80}
                suffix="%"
                onChange={(v) => updateEdits((d) => { d.retouch.preserveMakeupStrength = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.retouch.preserveMakeupStrength = v; }, true)}
              />
            )}
          </div>

          {/* Blemish / Acne Removal Card */}
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] uppercase tracking-wider text-zinc-400 font-semibold">
                Blemish & Acne Removal
              </span>
              {rt.blemishes.length > 0 && (
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300">
                  {rt.blemishes.length} spots
                </span>
              )}
            </div>

            <SliderRow
              label="Auto Blemish Heal"
              value={rt.autoBlemish}
              min={0}
              max={100}
              defaultValue={0}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.autoBlemish = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.autoBlemish = v; }, true)}
            />

            <div className="pt-1.5 border-t border-white/[0.06] space-y-2">
              <button
                onClick={() => setSpotHealActive(!spotHealActive)}
                className={`w-full py-1.5 rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                  spotHealActive
                    ? 'bg-amber-400 text-black border-amber-300'
                    : 'bg-[#23232a] text-zinc-100 border-white/[0.08] hover:bg-[#2c2c35]'
                }`}
              >
                <Eraser className="w-3.5 h-3.5" />
                {spotHealActive ? 'Spot Heal Active (Click Acne on Photo)' : 'Spot Heal Tool (Click Acne)'}
              </button>

              {spotHealActive && (
                <SliderRow
                  label="Spot Brush Size"
                  value={spotHealSize}
                  min={10}
                  max={80}
                  defaultValue={28}
                  suffix=" px"
                  onChange={(v) => setSpotHealSize(v)}
                />
              )}

              {rt.blemishes.length > 0 && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={undoLastBlemish}
                    className="py-1 rounded-md bg-[#121215] hover:bg-[#1e1e24] border border-white/[0.06] text-[10.5px] text-zinc-300 flex items-center justify-center gap-1"
                  >
                    <Undo2 className="w-3 h-3" /> Undo Spot
                  </button>
                  <button
                    onClick={clearBlemishes}
                    className="py-1 rounded-md bg-[#121215] hover:bg-rose-500/20 border border-white/[0.06] text-[10.5px] text-zinc-300 hover:text-rose-300 flex items-center justify-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" /> Clear All
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Skin Smoothing & Face Detail Card */}
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-1">
            <div className="text-[10.5px] uppercase tracking-wider text-zinc-400 font-semibold mb-1">
              Skin Frequency Separation
            </div>
            <SliderRow
              label="Skin Smoothing"
              value={rt.skinSmooth}
              min={0}
              max={100}
              defaultValue={0}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.skinSmooth = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.skinSmooth = v; }, true)}
            />
            <SliderRow
              label="Preserve Pores / Texture"
              value={rt.texturePreserve}
              min={0}
              max={100}
              defaultValue={55}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.texturePreserve = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.texturePreserve = v; }, true)}
            />
            <SliderRow
              label="Even Skin Tone"
              value={rt.evenSkinTone}
              min={0}
              max={100}
              defaultValue={0}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.evenSkinTone = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.evenSkinTone = v; }, true)}
            />
            <SliderRow
              label="Skin Warmth"
              value={rt.skinWarmth}
              min={-50}
              max={50}
              defaultValue={0}
              onChange={(v) => updateEdits((d) => { d.retouch.skinWarmth = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.skinWarmth = v; }, true)}
            />
            <div className="pt-2 mt-1 border-t border-white/[0.06] space-y-1">
              <SliderRow
                label="Under-Eye Brighten"
                value={rt.underEyeBrighten}
                min={0}
                max={100}
                defaultValue={0}
                suffix="%"
                onChange={(v) => updateEdits((d) => { d.retouch.underEyeBrighten = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.retouch.underEyeBrighten = v; }, true)}
              />
              <SliderRow
                label="Eye Clarity & Catchlight"
                value={rt.eyeClarity}
                min={0}
                max={100}
                defaultValue={0}
                suffix="%"
                onChange={(v) => updateEdits((d) => { d.retouch.eyeClarity = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.retouch.eyeClarity = v; }, true)}
              />
              <SliderRow
                label="Teeth Whiten"
                value={rt.teethWhiten}
                min={0}
                max={100}
                defaultValue={0}
                suffix="%"
                onChange={(v) => updateEdits((d) => { d.retouch.teethWhiten = v; }, false)}
                onCommit={(v) => updateEdits((d) => { d.retouch.teethWhiten = v; }, true)}
              />
            </div>
          </div>
        </div>
      ) : (
        /* ================= MAKEUP STUDIO TAB ================= */
        <div className="space-y-3 pb-4">
          {/* Lipstick & Lip Gloss */}
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-zinc-200">Lipstick & Lip Gloss</span>
              <input
                type="color"
                value={rt.lipstickColor}
                onChange={(e) => updateEdits((d) => { d.retouch.lipstickColor = e.target.value; })}
                className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
                title="Custom lip shade"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {LIP_SWATCHES.map((sw) => (
                <button
                  key={sw.name}
                  title={sw.name}
                  onClick={() =>
                    updateEdits((d) => {
                      d.retouch.lipstickColor = sw.color;
                      if (d.retouch.lipstickAmount === 0) d.retouch.lipstickAmount = 35;
                    })
                  }
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                    rt.lipstickColor === sw.color ? 'border-white scale-110' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: sw.color }}
                />
              ))}
            </div>
            <SliderRow
              label="Lipstick Intensity"
              value={rt.lipstickAmount}
              min={0}
              max={100}
              defaultValue={0}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.lipstickAmount = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.lipstickAmount = v; }, true)}
            />
            <SliderRow
              label="Lip Gloss / Shine"
              value={rt.lipGloss}
              min={0}
              max={100}
              defaultValue={0}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.lipGloss = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.lipGloss = v; }, true)}
            />
          </div>

          {/* Blush */}
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-zinc-200">Blush (Cheeks)</span>
              <input
                type="color"
                value={rt.blushColor}
                onChange={(e) => updateEdits((d) => { d.retouch.blushColor = e.target.value; })}
                className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {BLUSH_SWATCHES.map((sw) => (
                <button
                  key={sw.name}
                  title={sw.name}
                  onClick={() =>
                    updateEdits((d) => {
                      d.retouch.blushColor = sw.color;
                      if (d.retouch.blushAmount === 0) d.retouch.blushAmount = 30;
                    })
                  }
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                    rt.blushColor === sw.color ? 'border-white scale-110' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: sw.color }}
                />
              ))}
            </div>
            <SliderRow
              label="Blush Intensity"
              value={rt.blushAmount}
              min={0}
              max={100}
              defaultValue={0}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.blushAmount = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.blushAmount = v; }, true)}
            />
          </div>

          {/* Eyeshadow, Eyeliner & Highlighter */}
          <div className="bg-[#18181c] border border-white/[0.07] rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-zinc-200">Eyes & Highlighter</span>
              <input
                type="color"
                value={rt.eyeshadowColor}
                onChange={(e) => updateEdits((d) => { d.retouch.eyeshadowColor = e.target.value; })}
                className="w-5 h-5 rounded cursor-pointer bg-transparent border-0"
              />
            </div>
            <div className="flex items-center gap-1.5">
              {EYESHADOW_SWATCHES.map((sw) => (
                <button
                  key={sw.name}
                  title={sw.name}
                  onClick={() =>
                    updateEdits((d) => {
                      d.retouch.eyeshadowColor = sw.color;
                      if (d.retouch.eyeshadowAmount === 0) d.retouch.eyeshadowAmount = 30;
                    })
                  }
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${
                    rt.eyeshadowColor === sw.color ? 'border-white scale-110' : 'border-white/20'
                  }`}
                  style={{ backgroundColor: sw.color }}
                />
              ))}
            </div>
            <SliderRow
              label="Eyeshadow"
              value={rt.eyeshadowAmount}
              min={0}
              max={100}
              defaultValue={0}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.eyeshadowAmount = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.eyeshadowAmount = v; }, true)}
            />
            <SliderRow
              label="Eyeliner / Lash Define"
              value={rt.eyelinerAmount}
              min={0}
              max={100}
              defaultValue={0}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.eyelinerAmount = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.eyelinerAmount = v; }, true)}
            />
            <SliderRow
              label="Highlighter Glow"
              value={rt.highlighterAmount}
              min={0}
              max={100}
              defaultValue={0}
              suffix="%"
              onChange={(v) => updateEdits((d) => { d.retouch.highlighterAmount = v; }, false)}
              onCommit={(v) => updateEdits((d) => { d.retouch.highlighterAmount = v; }, true)}
            />

            <div className="pt-1 text-[10px] text-zinc-500 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400 shrink-0" />
              Turn on <strong className="text-zinc-300">Face Guides</strong> above to drag/align makeup zones precisely.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
