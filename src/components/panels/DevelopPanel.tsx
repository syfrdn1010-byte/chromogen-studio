import React from 'react';
import { Sparkles } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { SliderRow } from '../ui/SliderRow';
import { Histogram } from '../Histogram';

interface DevelopPanelProps {
  histogram: { r: number[]; g: number[]; b: number[]; l: number[] };
}

export const DevelopPanel: React.FC<DevelopPanelProps> = ({ histogram }) => {
  const photo = useEditorStore((s) => s.getActivePhoto());
  const updateEdits = useEditorStore((s) => s.updateEdits);
  const autoDevelop = useEditorStore((s) => s.autoDevelop);

  const dev = photo.edits.develop;

  const setField = (key: keyof typeof dev, value: number | boolean, commit = false) => {
    updateEdits((d) => {
      (d.develop as any)[key] = value;
    }, commit);
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto px-3.5 py-3 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[13px] font-semibold text-zinc-100">Develop</h2>
          <p className="text-[11px] text-zinc-500">Scene-linear exposure & zone-system tone</p>
        </div>
        <button
          onClick={autoDevelop}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#222228] hover:bg-[#2b2b33] border border-white/[0.08] text-amber-300 transition-colors"
        >
          <Sparkles className="w-3 h-3" />
          Auto
        </button>
      </div>

      <Histogram data={histogram} />

      {/* White Balance */}
      <div className="bg-[#18181c] border border-white/[0.06] rounded-xl p-3 space-y-1">
        <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium mb-1">
          White Balance
        </div>
        <SliderRow
          label="Temperature"
          value={dev.temperature}
          min={-100}
          max={100}
          onChange={(v) => setField('temperature', v, false)}
          onCommit={(v) => setField('temperature', v, true)}
        />
        <SliderRow
          label="Tint"
          value={dev.tint}
          min={-100}
          max={100}
          onChange={(v) => setField('tint', v, false)}
          onCommit={(v) => setField('tint', v, true)}
        />
      </div>

      {/* Tone / Light */}
      <div className="bg-[#18181c] border border-white/[0.06] rounded-xl p-3 space-y-1">
        <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium mb-1">
          Light & Zone System
        </div>
        <SliderRow
          label="Exposure"
          value={dev.exposure}
          min={-3}
          max={3}
          step={0.05}
          formatValue={(v) => `${v > 0 ? '+' : ''}${v.toFixed(2)} EV`}
          onChange={(v) => setField('exposure', v, false)}
          onCommit={(v) => setField('exposure', v, true)}
        />
        <SliderRow
          label="Contrast"
          value={dev.contrast}
          min={-100}
          max={100}
          onChange={(v) => setField('contrast', v, false)}
          onCommit={(v) => setField('contrast', v, true)}
        />
        <SliderRow
          label="Highlights"
          value={dev.highlights}
          min={-100}
          max={100}
          onChange={(v) => setField('highlights', v, false)}
          onCommit={(v) => setField('highlights', v, true)}
        />
        <SliderRow
          label="Shadows"
          value={dev.shadows}
          min={-100}
          max={100}
          onChange={(v) => setField('shadows', v, false)}
          onCommit={(v) => setField('shadows', v, true)}
        />
        <SliderRow
          label="Whites"
          value={dev.whites}
          min={-100}
          max={100}
          onChange={(v) => setField('whites', v, false)}
          onCommit={(v) => setField('whites', v, true)}
        />
        <SliderRow
          label="Blacks"
          value={dev.blacks}
          min={-100}
          max={100}
          onChange={(v) => setField('blacks', v, false)}
          onCommit={(v) => setField('blacks', v, true)}
        />

        <div className="flex items-center justify-between pt-2 mt-1 border-t border-white/[0.06]">
          <div>
            <div className="text-[11.5px] text-zinc-200">Anchor black point</div>
            <div className="text-[10px] text-zinc-500">Takes darkest tones to true neutral black</div>
          </div>
          <button
            onClick={() => setField('anchorBlackPoint', !dev.anchorBlackPoint, true)}
            className={`w-9 h-5 rounded-full transition-colors relative ${
              dev.anchorBlackPoint ? 'bg-amber-400' : 'bg-zinc-700'
            }`}
          >
            <div
              className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-transform ${
                dev.anchorBlackPoint ? 'translate-x-4.5' : 'translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Presence */}
      <div className="bg-[#18181c] border border-white/[0.06] rounded-xl p-3 space-y-1">
        <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium mb-1">
          Presence
        </div>
        <SliderRow
          label="Clarity"
          value={dev.clarity}
          min={-100}
          max={100}
          onChange={(v) => setField('clarity', v, false)}
          onCommit={(v) => setField('clarity', v, true)}
        />
        <SliderRow
          label="Dehaze"
          value={dev.dehaze}
          min={-100}
          max={100}
          onChange={(v) => setField('dehaze', v, false)}
          onCommit={(v) => setField('dehaze', v, true)}
        />
        <SliderRow
          label="Vibrance"
          value={dev.vibrance}
          min={-100}
          max={100}
          onChange={(v) => setField('vibrance', v, false)}
          onCommit={(v) => setField('vibrance', v, true)}
        />
        <SliderRow
          label="Saturation"
          value={dev.saturation}
          min={-100}
          max={100}
          onChange={(v) => setField('saturation', v, false)}
          onCommit={(v) => setField('saturation', v, true)}
        />
      </div>
    </div>
  );
};
