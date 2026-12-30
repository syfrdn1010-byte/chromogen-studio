import React, { useState } from 'react';
import { useEditorStore } from '../../store/useEditorStore';
import { HslChannel } from '../../types/editor';
import { SliderRow } from '../ui/SliderRow';
import { RotateCcw, Eye } from 'lucide-react';

const CHANNELS: Array<{ id: HslChannel; short: string; label: string; color: string }> = [
  { id: 'red', short: 'R', label: 'Red', color: '#ef4444' },
  { id: 'orange', short: 'O', label: 'Orange', color: '#f97316' },
  { id: 'yellow', short: 'Y', label: 'Yellow', color: '#eab308' },
  { id: 'green', short: 'G', label: 'Green', color: '#22c55e' },
  { id: 'aqua', short: 'C', label: 'Cyan', color: '#06b6d4' },
  { id: 'blue', short: 'B', label: 'Blue', color: '#3b82f6' },
  { id: 'purple', short: 'P', label: 'Purple', color: '#a855f7' },
  { id: 'magenta', short: 'M', label: 'Magenta', color: '#ec4899' },
];

export const ColorPanel: React.FC = () => {
  const photo = useEditorStore((s) => s.getActivePhoto());
  const updateEdits = useEditorStore((s) => s.updateEdits);
  const [activeChannel, setActiveChannel] = useState<HslChannel>('red');
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);

  const color = photo.edits.color;
  const hsl = color.hsl[activeChannel];

  const handleCurvePointer = (e: React.PointerEvent<SVGSVGElement>, idx: number) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const y = Math.max(0, Math.min(1, 1 - (e.clientY - rect.top) / rect.height));
    updateEdits((d) => {
      d.color.curvePoints[idx].y = Number(y.toFixed(3));
    }, false);
  };

  const resetCurve = () => {
    updateEdits((d) => {
      d.color.curvePoints = [
        { x: 0, y: 0 },
        { x: 0.25, y: 0.25 },
        { x: 0.5, y: 0.5 },
        { x: 0.75, y: 0.75 },
        { x: 1, y: 1 },
      ];
    });
  };

  const curvePath = color.curvePoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${(p.x * 200).toFixed(1)} ${((1 - p.y) * 140).toFixed(1)}`)
    .join(' ');

  return (
    <div className="flex flex-col h-full overflow-y-auto px-3.5 py-3 space-y-4">
      <div>
        <h2 className="text-[13px] font-semibold text-zinc-100">Color & Tone Curve</h2>
        <p className="text-[11px] text-zinc-500">HSL color map, single-color isolate & split toning</p>
      </div>

      {/* Tone Curve */}
      <div className="bg-[#18181c] border border-white/[0.06] rounded-xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium">
            Tone Curve (RGB)
          </span>
          <button
            onClick={resetCurve}
            className="text-[10.5px] text-zinc-400 hover:text-white flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Reset
          </button>
        </div>

        <svg
          viewBox="0 0 200 140"
          className="w-full h-36 bg-[#0d0d10] rounded-lg border border-white/[0.06] cursor-crosshair touch-none"
          onPointerMove={(e) => {
            if (draggingIdx !== null) handleCurvePointer(e, draggingIdx);
          }}
          onPointerUp={() => setDraggingIdx(null)}
          onPointerLeave={() => setDraggingIdx(null)}
        >
          {/* Grid */}
          {[50, 100, 150].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="140" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          ))}
          {[35, 70, 105].map((y) => (
            <line key={y} x1="0" y1={y} x2="200" y2={y} stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
          ))}
          <line x1="0" y1="140" x2="200" y2="0" stroke="rgba(255,255,255,0.12)" strokeDasharray="3 3" />

          <path d={curvePath} fill="none" stroke="#f59e0b" strokeWidth="2" />
          {color.curvePoints.map((p, i) => (
            <circle
              key={i}
              cx={p.x * 200}
              cy={(1 - p.y) * 140}
              r={draggingIdx === i ? 6 : 4.5}
              fill={draggingIdx === i ? '#fbbf24' : '#f4f4f5'}
              stroke="#09090b"
              strokeWidth="1.5"
              className="cursor-ns-resize"
              onPointerDown={(e) => {
                e.stopPropagation();
                setDraggingIdx(i);
              }}
            />
          ))}
        </svg>
      </div>

      {/* Colour Map + Single-Color Isolate (Chromogen signature feature!) */}
      <div className="bg-[#18181c] border border-white/[0.06] rounded-xl p-3 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium">
            Colour Map (HSL)
          </span>
          <button
            onClick={() =>
              updateEdits((d) => {
                d.color.isolateChannel = d.color.isolateChannel === activeChannel ? null : activeChannel;
              })
            }
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] border transition-colors ${
              color.isolateChannel === activeChannel
                ? 'bg-amber-400 text-black border-amber-300 font-semibold'
                : 'bg-[#121215] text-zinc-400 border-white/[0.08] hover:text-zinc-200'
            }`}
            title="See only this colour on its own (rest in B&W)"
          >
            <Eye className="w-3 h-3" />
            {color.isolateChannel === activeChannel ? 'Isolated' : 'Solo Colour'}
          </button>
        </div>

        <div className="grid grid-cols-8 gap-1">
          {CHANNELS.map((ch) => {
            const active = activeChannel === ch.id;
            const isolated = color.isolateChannel === ch.id;
            return (
              <button
                key={ch.id}
                onClick={() => setActiveChannel(ch.id)}
                className={`flex flex-col items-center gap-1 py-1.5 rounded-md border transition-all ${
                  active
                    ? 'bg-[#26262d] border-white/25 text-white'
                    : 'bg-[#121215] border-white/[0.05] text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <span
                  className={`w-3.5 h-3.5 rounded-full ${isolated ? 'ring-2 ring-white' : ''}`}
                  style={{ backgroundColor: ch.color }}
                />
                <span className="text-[9.5px] font-semibold">{ch.short}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <SliderRow
            label="Hue"
            value={hsl.hue}
            min={-100}
            max={100}
            onChange={(v) => updateEdits((d) => { d.color.hsl[activeChannel].hue = v; }, false)}
            onCommit={(v) => updateEdits((d) => { d.color.hsl[activeChannel].hue = v; }, true)}
          />
          <SliderRow
            label="Saturation"
            value={hsl.saturation}
            min={-100}
            max={100}
            onChange={(v) => updateEdits((d) => { d.color.hsl[activeChannel].saturation = v; }, false)}
            onCommit={(v) => updateEdits((d) => { d.color.hsl[activeChannel].saturation = v; }, true)}
          />
          <SliderRow
            label="Luminance"
            value={hsl.luminance}
            min={-100}
            max={100}
            onChange={(v) => updateEdits((d) => { d.color.hsl[activeChannel].luminance = v; }, false)}
            onCommit={(v) => updateEdits((d) => { d.color.hsl[activeChannel].luminance = v; }, true)}
          />
        </div>
      </div>

      {/* Split Toning */}
      <div className="bg-[#18181c] border border-white/[0.06] rounded-xl p-3 space-y-1">
        <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium mb-1">
          Split Toning
        </div>
        <SliderRow
          label="Highlights Hue"
          value={color.highlightHue}
          min={0}
          max={360}
          defaultValue={40}
          suffix="°"
          onChange={(v) => updateEdits((d) => { d.color.highlightHue = v; }, false)}
          onCommit={(v) => updateEdits((d) => { d.color.highlightHue = v; }, true)}
        />
        <SliderRow
          label="Highlights Saturation"
          value={color.highlightSat}
          min={0}
          max={100}
          suffix="%"
          onChange={(v) => updateEdits((d) => { d.color.highlightSat = v; }, false)}
          onCommit={(v) => updateEdits((d) => { d.color.highlightSat = v; }, true)}
        />
        <SliderRow
          label="Shadows Hue"
          value={color.shadowHue}
          min={0}
          max={360}
          defaultValue={220}
          suffix="°"
          onChange={(v) => updateEdits((d) => { d.color.shadowHue = v; }, false)}
          onCommit={(v) => updateEdits((d) => { d.color.shadowHue = v; }, true)}
        />
        <SliderRow
          label="Shadows Saturation"
          value={color.shadowSat}
          min={0}
          max={100}
          suffix="%"
          onChange={(v) => updateEdits((d) => { d.color.shadowSat = v; }, false)}
          onCommit={(v) => updateEdits((d) => { d.color.shadowSat = v; }, true)}
        />
        <SliderRow
          label="Balance"
          value={color.splitBalance}
          min={-100}
          max={100}
          onChange={(v) => updateEdits((d) => { d.color.splitBalance = v; }, false)}
          onCommit={(v) => updateEdits((d) => { d.color.splitBalance = v; }, true)}
        />
      </div>
    </div>
  );
};
