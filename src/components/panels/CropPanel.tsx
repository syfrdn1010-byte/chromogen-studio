import React from 'react';
import { FlipHorizontal2, FlipVertical2, RotateCcw } from 'lucide-react';
import { useEditorStore } from '../../store/useEditorStore';
import { CropSettings } from '../../types/editor';
import { SliderRow } from '../ui/SliderRow';

const ASPECTS: Array<CropSettings['aspectRatio']> = ['free', '1:1', '4:5', '3:2', '4:3', '16:9', '9:16'];

export const CropPanel: React.FC = () => {
  const photo = useEditorStore((s) => s.getActivePhoto());
  const updateEdits = useEditorStore((s) => s.updateEdits);
  const crop = photo.edits.crop;

  const resetCrop = () => {
    updateEdits((d) => {
      d.crop = { aspectRatio: 'free', rotation: 0, flipH: false, flipV: false, zoom: 1, offsetX: 0, offsetY: 0 };
    });
  };

  return (
    <div className="flex flex-col h-full overflow-y-auto px-3.5 py-3 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[13px] font-semibold text-zinc-100">Crop & Transform</h2>
          <p className="text-[11px] text-zinc-500">Straighten, rotate, flip, and frame</p>
        </div>
        <button onClick={resetCrop} className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1">
          <RotateCcw className="w-3 h-3" /> Reset
        </button>
      </div>

      <div className="bg-[#18181c] border border-white/[0.06] rounded-xl p-3 space-y-3">
        <div>
          <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium mb-1.5">
            Aspect Ratio
          </div>
          <div className="grid grid-cols-4 gap-1">
            {ASPECTS.map((ar) => (
              <button
                key={ar}
                onClick={() => updateEdits((d) => { d.crop.aspectRatio = ar; })}
                className={`py-1.5 rounded-md text-[11px] uppercase border transition-colors ${
                  crop.aspectRatio === ar
                    ? 'bg-zinc-100 text-black border-white font-semibold'
                    : 'bg-[#121215] text-zinc-400 border-white/[0.06] hover:text-white'
                }`}
              >
                {ar}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            onClick={() => updateEdits((d) => { d.crop.flipH = !d.crop.flipH; })}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] ${
              crop.flipH
                ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                : 'bg-[#121215] border-white/[0.07] text-zinc-300 hover:bg-[#1e1e24]'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" /> Flip Horizontal
          </button>
          <button
            onClick={() => updateEdits((d) => { d.crop.flipV = !d.crop.flipV; })}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] ${
              crop.flipV
                ? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
                : 'bg-[#121215] border-white/[0.07] text-zinc-300 hover:bg-[#1e1e24]'
            }`}
          >
            <FlipVertical2 className="w-3.5 h-3.5" /> Flip Vertical
          </button>
        </div>

        <div className="space-y-1 pt-2 border-t border-white/[0.06]">
          <SliderRow
            label="Straighten / Rotate"
            value={crop.rotation}
            min={-45}
            max={45}
            step={0.5}
            defaultValue={0}
            suffix="°"
            onChange={(v) => updateEdits((d) => { d.crop.rotation = v; }, false)}
            onCommit={(v) => updateEdits((d) => { d.crop.rotation = v; }, true)}
          />
          <SliderRow
            label="Crop Zoom"
            value={crop.zoom}
            min={1}
            max={2}
            step={0.02}
            defaultValue={1}
            formatValue={(v) => `${Math.round(v * 100)}%`}
            onChange={(v) => updateEdits((d) => { d.crop.zoom = v; }, false)}
            onCommit={(v) => updateEdits((d) => { d.crop.zoom = v; }, true)}
          />
          <SliderRow
            label="Horizontal Pan"
            value={Math.round(crop.offsetX * 100)}
            min={-40}
            max={40}
            defaultValue={0}
            suffix="%"
            onChange={(v) => updateEdits((d) => { d.crop.offsetX = v / 100; }, false)}
            onCommit={(v) => updateEdits((d) => { d.crop.offsetX = v / 100; }, true)}
          />
          <SliderRow
            label="Vertical Pan"
            value={Math.round(crop.offsetY * 100)}
            min={-40}
            max={40}
            defaultValue={0}
            suffix="%"
            onChange={(v) => updateEdits((d) => { d.crop.offsetY = v / 100; }, false)}
            onCommit={(v) => updateEdits((d) => { d.crop.offsetY = v / 100; }, true)}
          />
        </div>
      </div>
    </div>
  );
};
