import React, { useState } from 'react';
import { X, Download, CheckCircle2 } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';
import { ExportOptions } from '../types/editor';
import { SliderRow } from './ui/SliderRow';

interface ExportModalProps {
  onExport: (opts: ExportOptions) => Promise<void>;
}

export const ExportModal: React.FC<ExportModalProps> = ({ onExport }) => {
  const showExportModal = useEditorStore((s) => s.showExportModal);
  const setShowExportModal = useEditorStore((s) => s.setShowExportModal);
  const photo = useEditorStore((s) => s.getActivePhoto());

  const [opts, setOpts] = useState<ExportOptions>({
    format: 'jpeg',
    quality: 94,
    maxEdge: 'full',
    colorSpace: 'Display P3',
    watermarkEnabled: false,
    watermarkText: 'Chromogen Studio',
    watermarkOpacity: 65,
    filenameSuffix: '_developed',
  });
  const [exporting, setExporting] = useState(false);

  if (!showExportModal) return null;

  const handleRun = async () => {
    setExporting(true);
    try {
      await onExport(opts);
      setShowExportModal(false);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#16161b] border border-white/[0.12] rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Export Developed Photo</h3>
            <p className="text-[11px] text-zinc-400 truncate max-w-[300px]">{photo.name}</p>
          </div>
          <button onClick={() => setShowExportModal(false)} className="text-zinc-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Format */}
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1.5">File Format</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['jpeg', 'png', 'webp'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setOpts({ ...opts, format: fmt })}
                  className={`py-1.5 rounded-lg text-xs uppercase font-semibold border ${
                    opts.format === fmt
                      ? 'bg-zinc-100 text-black border-white'
                      : 'bg-[#101014] text-zinc-400 border-white/[0.07]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {opts.format !== 'png' && (
            <SliderRow
              label="Compression Quality"
              value={opts.quality}
              min={60}
              max={100}
              defaultValue={94}
              suffix="%"
              onChange={(v) => setOpts({ ...opts, quality: v })}
            />
          )}

          {/* Resolution Preset */}
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1.5">Output Size</label>
            <div className="grid grid-cols-3 gap-1.5">
              {([
                ['full', 'Full Res'],
                ['2048', '2048 px'],
                ['1080', 'Web 1080px'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  onClick={() => setOpts({ ...opts, maxEdge: id })}
                  className={`py-1.5 rounded-lg text-[11.5px] font-medium border ${
                    opts.maxEdge === id
                      ? 'bg-[#2a2a33] text-white border-amber-400/60'
                      : 'bg-[#101014] text-zinc-400 border-white/[0.07]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Profile */}
          <div>
            <label className="text-[11px] text-zinc-400 block mb-1.5">ICC Colour Profile</label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['sRGB', 'Display P3', 'Adobe RGB'] as const).map((cs) => (
                <button
                  key={cs}
                  onClick={() => setOpts({ ...opts, colorSpace: cs })}
                  className={`py-1.5 rounded-lg text-[11px] font-medium border ${
                    opts.colorSpace === cs
                      ? 'bg-[#2a2a33] text-white border-white/25'
                      : 'bg-[#101014] text-zinc-400 border-white/[0.07]'
                  }`}
                >
                  {cs}
                </button>
              ))}
            </div>
          </div>

          {/* Watermark */}
          <div className="pt-2 border-t border-white/[0.07] space-y-2">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-[11.5px] text-zinc-200">Include Signature Watermark</span>
              <input
                type="checkbox"
                checked={opts.watermarkEnabled}
                onChange={(e) => setOpts({ ...opts, watermarkEnabled: e.target.checked })}
                className="accent-amber-400"
              />
            </label>
            {opts.watermarkEnabled && (
              <input
                type="text"
                value={opts.watermarkText}
                onChange={(e) => setOpts({ ...opts, watermarkText: e.target.value })}
                className="w-full bg-[#101014] border border-white/[0.08] rounded-lg px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-amber-400/50"
              />
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#121216] border-t border-white/[0.07] flex items-center justify-end gap-2">
          <button
            onClick={() => setShowExportModal(false)}
            className="px-3.5 py-1.5 rounded-lg text-xs text-zinc-300 hover:text-white"
          >
            Cancel
          </button>
          <button
            onClick={handleRun}
            disabled={exporting}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-zinc-100 text-black hover:bg-white disabled:opacity-50"
          >
            {exporting ? <CheckCircle2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            {exporting ? 'Exporting…' : 'Export Photo'}
          </button>
        </div>
      </div>
    </div>
  );
};
