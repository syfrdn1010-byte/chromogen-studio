import React from 'react';

interface HistogramProps {
  data: { r: number[]; g: number[]; b: number[]; l: number[] };
}

export const Histogram: React.FC<HistogramProps> = ({ data }) => {
  const buildPath = (arr: number[]) => {
    if (!arr.length) return '';
    const w = 240;
    const h = 58;
    let d = `M 0 ${h}`;
    arr.forEach((v, i) => {
      const x = (i / (arr.length - 1)) * w;
      const y = h - Math.min(1, v) * (h - 4);
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    });
    d += ` L ${w} ${h} Z`;
    return d;
  };

  return (
    <div className="bg-[#111114] border border-white/[0.06] rounded-lg p-2">
      <div className="flex items-center justify-between mb-1 px-0.5">
        <span className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">Histogram</span>
        <span className="text-[10px] text-zinc-500">16-bit Linear</span>
      </div>
      <svg viewBox="0 0 240 58" className="w-full h-[54px] overflow-hidden rounded bg-[#0a0a0c]">
        <line x1="60" y1="0" x2="60" y2="58" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        <line x1="120" y1="0" x2="120" y2="58" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        <line x1="180" y1="0" x2="180" y2="58" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        <path d={buildPath(data.r)} fill="rgba(239, 68, 68, 0.35)" />
        <path d={buildPath(data.g)} fill="rgba(34, 197, 94, 0.35)" />
        <path d={buildPath(data.b)} fill="rgba(59, 130, 246, 0.35)" />
        <path d={buildPath(data.l)} fill="rgba(244, 244, 245, 0.22)" stroke="rgba(244, 244, 245, 0.45)" strokeWidth="0.7" />
      </svg>
    </div>
  );
};
