import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ChromogenWebGLEngine } from '../engine/webglEngine';
import { detectFaceAndSkin } from '../engine/faceSkinDetector';
import { useEditorStore } from '../store/useEditorStore';
import { ExportOptions } from '../types/editor';

interface CanvasStageProps {
  onEngineReady: (exporter: (opts: ExportOptions) => string) => void;
  onHistogramUpdate: (hist: { r: number[]; g: number[]; b: number[]; l: number[] }) => void;
  onDropFiles: (files: FileList) => void;
}

export const CanvasStage: React.FC<CanvasStageProps> = ({
  onEngineReady,
  onHistogramUpdate,
  onDropFiles,
}) => {
  const activePhoto = useEditorStore((s) => s.getActivePhoto());
  const activeTab = useEditorStore((s) => s.activeTab);
  const selectedEffectId = useEditorStore((s) => s.selectedEffectId);
  const zoom = useEditorStore((s) => s.zoom);
  const compareOriginal = useEditorStore((s) => s.compareOriginal);
  const splitEnabled = useEditorStore((s) => s.splitEnabled);
  const splitPos = useEditorStore((s) => s.splitPos);
  const setSplitPos = useEditorStore((s) => s.setSplitPos);
  const brush = useEditorStore((s) => s.brush);
  const setBrush = useEditorStore((s) => s.setBrush);
  const spotHealActive = useEditorStore((s) => s.spotHealActive);
  const setSpotHealActive = useEditorStore((s) => s.setSpotHealActive);
  const spotHealSize = useEditorStore((s) => s.spotHealSize);
  const setSpotHealSize = useEditorStore((s) => s.setSpotHealSize);
  const addBlemishSpot = useEditorStore((s) => s.addBlemishSpot);
  const updateEdits = useEditorStore((s) => s.updateEdits);
  const showToast = useEditorStore((s) => s.showToast);
  const maskClearSignal = useEditorStore((s) => s.maskClearSignal);
  const maskInvertSignal = useEditorStore((s) => s.maskInvertSignal);
  const detectFaceSignal = useEditorStore((s) => s.detectFaceSignal);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ChromogenWebGLEngine | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const isPaintingRef = useRef(false);
  const lastBrushPtRef = useRef<{ x: number; y: number } | null>(null);
  const draggingCrystalRef = useRef(false);
  const draggingFaceRef = useRef(false);
  const draggingSplitRef = useRef(false);

  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });
  const [isDragOver, setIsDragOver] = useState(false);
  const [imgDimensions, setImgDimensions] = useState({ w: 1200, h: 1600 });

  // Initialize WebGL2 engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new ChromogenWebGLEngine(canvas);
    engineRef.current = engine;

    const maskC = document.createElement('canvas');
    maskC.width = 512;
    maskC.height = 512;
    const mctx = maskC.getContext('2d')!;
    mctx.fillStyle = '#ffffff';
    mctx.fillRect(0, 0, 512, 512);
    maskCanvasRef.current = maskC;
    engine.uploadMaskCanvas(maskC);

    onEngineReady((opts: ExportOptions) => {
      const currentPhoto = useEditorStore.getState().getActivePhoto();
      return engine.exportFinalDataUrl(currentPhoto.edits, opts);
    });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [onEngineReady]);

  // Load image whenever active photo changes
  useEffect(() => {
    if (!activePhoto?.dataUrl || !engineRef.current) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!engineRef.current) return;
      loadedImageRef.current = img;
      setImgDimensions({ w: img.naturalWidth, h: img.naturalHeight });
      engineRef.current.setImage(img, 1600);

      // Reset brush mask for newly selected photo
      if (maskCanvasRef.current) {
        const ctx = maskCanvasRef.current.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
        engineRef.current.uploadMaskCanvas(maskCanvasRef.current);
      }

      engineRef.current.render(activePhoto.edits, {
        compareOriginal,
        splitEnabled,
        splitPos,
      });
      onHistogramUpdate(engineRef.current.computeHistogram());
    };
    img.src = activePhoto.dataUrl;
  }, [activePhoto.id, activePhoto.dataUrl]);

  // Run offline Face & Skin Detection when triggered from RetouchPanel
  useEffect(() => {
    if (detectFaceSignal === 0 || !loadedImageRef.current) return;
    const result = detectFaceAndSkin(loadedImageRef.current);
    if (result.faces.length > 0) {
      const f = result.faces[0];
      updateEdits((d) => {
        d.retouch.faceDetected = true;
        d.retouch.faceRegion = { cx: f.cx, cy: f.cy, rx: f.rx, ry: f.ry };
        d.retouch.showSkinMask = true;
      });
      showToast(`Face & skin detected (${Math.round(result.skinRatio * 100)}% skin coverage)`);
    }
  }, [detectFaceSignal]);

  // Handle mask clear signal
  useEffect(() => {
    if (maskClearSignal === 0 || !maskCanvasRef.current || !engineRef.current) return;
    const ctx = maskCanvasRef.current.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    engineRef.current.uploadMaskCanvas(maskCanvasRef.current);
    engineRef.current.render(activePhoto.edits, { compareOriginal, splitEnabled, splitPos });
  }, [maskClearSignal]);

  // Handle mask invert signal
  useEffect(() => {
    if (maskInvertSignal === 0 || !maskCanvasRef.current || !engineRef.current) return;
    const c = maskCanvasRef.current;
    const ctx = c.getContext('2d')!;
    const imgData = ctx.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < imgData.data.length; i += 4) {
      imgData.data[i] = 255 - imgData.data[i];
      imgData.data[i + 1] = 255 - imgData.data[i + 1];
      imgData.data[i + 2] = 255 - imgData.data[i + 2];
    }
    ctx.putImageData(imgData, 0, 0);
    engineRef.current.uploadMaskCanvas(c);
    engineRef.current.render(activePhoto.edits, { compareOriginal, splitEnabled, splitPos });
  }, [maskInvertSignal]);

  const showMaskOverlay =
    activePhoto.edits.effects.motionBlur.enabled &&
    (activePhoto.edits.effects.motionBlur.showArea === 'on' ||
      (activePhoto.edits.effects.motionBlur.showArea === 'auto' && brush.active));

  // Re-render WebGL whenever edits or compare state change
  useEffect(() => {
    if (!engineRef.current) return;
    const raf = requestAnimationFrame(() => {
      engineRef.current?.render(activePhoto.edits, {
        compareOriginal,
        splitEnabled,
        splitPos,
        showMaskOverlay,
      });
    });
    const histTimer = setTimeout(() => {
      if (engineRef.current) {
        onHistogramUpdate(engineRef.current.computeHistogram());
      }
    }, 120);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(histTimer);
    };
  }, [activePhoto.edits, compareOriginal, splitEnabled, splitPos, showMaskOverlay]);

  // Paint onto offscreen mask canvas (white = blur applied, black = erased / protected subject)
  const paintMaskAt = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      const maskC = maskCanvasRef.current;
      const engine = engineRef.current;
      if (!canvas || !maskC || !engine) return;

      const rect = canvas.getBoundingClientRect();
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      const mx = nx * maskC.width;
      const my = ny * maskC.height;

      const ctx = maskC.getContext('2d')!;
      const radius = Math.max(4, (brush.size / Math.max(rect.width, 1)) * maskC.width * 0.5);
      const innerR = radius * Math.max(0.05, 1 - brush.feather / 100);
      const alpha = brush.opacity / 100;
      const col = brush.mode === 'erase' ? `0, 0, 0` : `255, 255, 255`;

      const stamp = (x: number, y: number) => {
        const grad = ctx.createRadialGradient(x, y, innerR, x, y, radius);
        grad.addColorStop(0, `rgba(${col}, ${alpha})`);
        grad.addColorStop(1, `rgba(${col}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      };

      const prev = lastBrushPtRef.current;
      if (prev) {
        const dist = Math.hypot(mx - prev.x, my - prev.y);
        const steps = Math.max(1, Math.ceil(dist / Math.max(2, radius * 0.25)));
        for (let i = 1; i <= steps; i++) {
          const t = i / steps;
          stamp(prev.x + (mx - prev.x) * t, prev.y + (my - prev.y) * t);
        }
      } else {
        stamp(mx, my);
      }
      lastBrushPtRef.current = { x: mx, y: my };

      engine.uploadMaskCanvas(maskC);
      engine.render(activePhoto.edits, {
        compareOriginal,
        splitEnabled,
        splitPos,
        showMaskOverlay: true,
      });
    },
    [brush, activePhoto.edits, compareOriginal, splitEnabled, splitPos]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (spotHealActive && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      if (nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        const normRadius = Math.max(0.008, Math.min(0.06, (spotHealSize / Math.max(rect.height, 1)) * 0.55));
        addBlemishSpot({
          id: `spot-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          x: Number(nx.toFixed(4)),
          y: Number(ny.toFixed(4)),
          radius: Number(normRadius.toFixed(4)),
        });
      }
      return;
    }
    if (brush.active) {
      isPaintingRef.current = true;
      lastBrushPtRef.current = null;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      paintMaskAt(e.clientX, e.clientY);
      return;
    }
    if (splitEnabled && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width;
      if (Math.abs(nx - splitPos) < 0.06) {
        draggingSplitRef.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, visible: true });

      if (isPaintingRef.current && brush.active) {
        paintMaskAt(e.clientX, e.clientY);
      } else if (draggingCrystalRef.current) {
        const cx = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
        const cy = Math.max(5, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
        updateEdits((d) => {
          d.effects.crystalFilter.centerX = Math.round(cx);
          d.effects.crystalFilter.centerY = Math.round(cy);
        }, false);
      } else if (draggingFaceRef.current) {
        const cx = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width));
        const cy = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / rect.height));
        updateEdits((d) => {
          d.retouch.faceRegion.cx = Number(cx.toFixed(3));
          d.retouch.faceRegion.cy = Number(cy.toFixed(3));
        }, false);
      } else if (draggingSplitRef.current) {
        setSplitPos((e.clientX - rect.left) / rect.width);
      }
    }
  };

  const handlePointerUp = () => {
    isPaintingRef.current = false;
    lastBrushPtRef.current = null;
    draggingCrystalRef.current = false;
    draggingFaceRef.current = false;
    draggingSplitRef.current = false;
  };

  const fx = activePhoto.edits.effects;
  const cf = fx.crystalFilter;
  const showCrystalOverlay =
    cf.enabled &&
    !compareOriginal &&
    (cf.showOverlay === 'on' || (cf.showOverlay === 'auto' && activeTab === 'effects' && selectedEffectId === 'crystal-filter'));

  // Build SVG polygon points for interactive Crystal Filter overlay
  const buildCrystalPolygon = () => {
    const sides =
      cf.shape === 'triangle' ? 3 : cf.shape === 'square' ? 4 : cf.shape === 'hexagon' ? 6 : 0;
    if (sides === 0) return null;
    const r = 12 + (cf.size / 100) * 32;
    const rot = ((cf.angle - 90) * Math.PI) / 180;
    const pts: string[] = [];
    for (let i = 0; i < sides; i++) {
      const a = rot + (i * Math.PI * 2) / sides;
      pts.push(`${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r).toFixed(2)}`);
    }
    return pts.join(' ');
  };

  const frameEnabled = fx.frame.enabled && !compareOriginal;
  const framePad = frameEnabled ? Math.max(8, fx.frame.thickness * 2.4) : 0;

  return (
    <div
      className={`relative flex-1 bg-[#0a0a0c] flex flex-col items-center justify-center overflow-hidden ${
        isDragOver ? 'ring-2 ring-inset ring-amber-400/70 bg-amber-500/5' : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files?.length) {
          onDropFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Floating Brush Mask Top Toolbar (matching Chromogen video 00:07!) */}
      {brush.active && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 bg-[#16161a]/95 backdrop-blur-md border border-white/[0.12] rounded-full px-4 py-1.5 shadow-2xl">
          <div className="flex items-center gap-1 bg-[#0c0c0e] rounded-full p-0.5 border border-white/[0.06]">
            <button
              onClick={() => setBrush({ mode: 'erase' })}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                brush.mode === 'erase' ? 'bg-zinc-100 text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Erase
            </button>
            <button
              onClick={() => setBrush({ mode: 'restore' })}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium transition-colors ${
                brush.mode === 'restore' ? 'bg-zinc-100 text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Restore
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-400">Size</span>
            <input
              type="range"
              className="cg-slider !w-20"
              min={16}
              max={360}
              value={brush.size}
              onChange={(e) => setBrush({ size: Number(e.target.value) })}
            />
            <span className="text-[11px] tabular-nums text-zinc-300 w-9">{brush.size}px</span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-400">Opacity</span>
            <input
              type="range"
              className="cg-slider !w-16"
              min={10}
              max={100}
              value={brush.opacity}
              onChange={(e) => setBrush({ opacity: Number(e.target.value) })}
            />
            <span className="text-[11px] tabular-nums text-zinc-300 w-8">{brush.opacity}%</span>
          </div>

          <button
            onClick={() => setBrush({ active: false })}
            className="px-3 py-0.5 rounded-full text-[11px] font-semibold bg-amber-400 text-black hover:bg-amber-300 transition-colors"
          >
            Done
          </button>
        </div>
      )}

      {/* Before/After Indicator Pill */}
      {compareOriginal && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 bg-black/80 backdrop-blur border border-white/15 px-3 py-1 rounded-full text-[11px] font-medium text-amber-300 tracking-wide">
          ORIGINAL (Release Spacebar)
        </div>
      )}

      {/* Floating Spot Heal Top Toolbar */}
      {spotHealActive && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3 bg-[#16161a]/95 backdrop-blur-md border border-amber-400/40 rounded-full px-4 py-1.5 shadow-2xl">
          <span className="text-[11px] font-semibold text-amber-300">Spot Heal (Click Acne)</span>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-zinc-400">Size</span>
            <input
              type="range"
              className="cg-slider !w-20"
              min={10}
              max={80}
              value={spotHealSize}
              onChange={(e) => setSpotHealSize(Number(e.target.value))}
            />
            <span className="text-[11px] tabular-nums text-zinc-300 w-8">{spotHealSize}px</span>
          </div>
          <button
            onClick={() => setSpotHealActive(false)}
            className="px-3 py-0.5 rounded-full text-[11px] font-semibold bg-amber-400 text-black hover:bg-amber-300"
          >
            Done
          </button>
        </div>
      )}

      {/* Main Canvas Wrapper */}
      <div
        className="relative flex items-center justify-center transition-transform duration-100 ease-out"
        style={{
          transform: `scale(${zoom})`,
          cursor: brush.active || spotHealActive ? 'none' : splitEnabled ? 'ew-resize' : 'default',
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => setCursorPos((p) => ({ ...p, visible: false }))}
      >
        <div
          className="relative shadow-[0_24px_80px_rgba(0,0,0,0.75)] transition-all"
          style={{
            backgroundColor: frameEnabled ? fx.frame.color : 'transparent',
            paddingTop: framePad,
            paddingLeft: framePad,
            paddingRight: framePad,
            paddingBottom: frameEnabled && fx.frame.style === 'polaroid' ? framePad * 2.6 : framePad,
          }}
        >
          <div className="relative overflow-hidden">
            <canvas
              ref={canvasRef}
              className="block max-w-[calc(100vw-430px)] max-h-[calc(100vh-190px)] w-auto h-auto object-contain"
            />

            {/* 35mm / 120mm Film Border Live Preview */}
            {fx.filmBorder.enabled && !compareOriginal && (
              <div
                className="pointer-events-none absolute inset-0 flex justify-between"
                style={{ opacity: fx.filmBorder.opacity / 100 }}
              >
                {[0, 1].map((side) => (
                  <div key={side} className="w-5 bg-zinc-950/95 flex flex-col justify-around items-center py-2">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <div key={i} className="w-2.5 h-3.5 rounded-[2px] bg-zinc-300/80" />
                    ))}
                  </div>
                ))}
              </div>
            )}

            {/* Quartz Date Stamp Live Preview */}
            {fx.dateStamp.enabled && !compareOriginal && (
              <div
                className={`pointer-events-none absolute font-mono font-bold tracking-widest text-sm px-3 py-2 ${
                  fx.dateStamp.position === 'br'
                    ? 'bottom-1 right-1'
                    : fx.dateStamp.position === 'bl'
                    ? 'bottom-1 left-1'
                    : fx.dateStamp.position === 'tr'
                    ? 'top-1 right-1'
                    : 'top-1 left-1'
                }`}
                style={{
                  color: fx.dateStamp.color,
                  textShadow: `0 0 8px ${fx.dateStamp.color}, 0 0 2px #000`,
                }}
              >
                {fx.dateStamp.text}
              </div>
            )}

            {/* Interactive Face & Makeup Alignment Guides Overlay */}
            {activePhoto.edits.retouch.showFaceGuides && !compareOriginal && (
              <div className="absolute inset-0 pointer-events-none">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                  {(() => {
                    const fr = activePhoto.edits.retouch.faceRegion;
                    const cx = fr.cx * 100;
                    const cy = fr.cy * 100;
                    const rx = fr.rx * 100;
                    const ry = fr.ry * 100;
                    return (
                      <g fill="none">
                        <ellipse cx={cx} cy={cy} rx={rx} ry={ry} stroke="rgba(45,212,191,0.85)" strokeWidth="0.4" strokeDasharray="1.5 1" />
                        {/* Eye guides */}
                        <ellipse cx={cx - rx * 0.34} cy={cy - ry * 0.16} rx={rx * 0.18} ry={ry * 0.08} stroke="rgba(251,191,36,0.75)" strokeWidth="0.3" />
                        <ellipse cx={cx + rx * 0.34} cy={cy - ry * 0.16} rx={rx * 0.18} ry={ry * 0.08} stroke="rgba(251,191,36,0.75)" strokeWidth="0.3" />
                        {/* Cheek blush guides */}
                        <circle cx={cx - rx * 0.52} cy={cy + ry * 0.1} r={rx * 0.22} stroke="rgba(244,114,182,0.7)" strokeWidth="0.3" strokeDasharray="1 1" />
                        <circle cx={cx + rx * 0.52} cy={cy + ry * 0.1} r={rx * 0.22} stroke="rgba(244,114,182,0.7)" strokeWidth="0.3" strokeDasharray="1 1" />
                        {/* Lip guide */}
                        <ellipse cx={cx} cy={cy + ry * 0.42} rx={rx * 0.26} ry={ry * 0.11} stroke="rgba(244,63,94,0.85)" strokeWidth="0.35" />
                      </g>
                    );
                  })()}
                </svg>
                <div
                  className="pointer-events-auto absolute w-7 h-7 -ml-3.5 -mt-3.5 rounded-full border-2 border-teal-300 bg-teal-400/20 hover:bg-teal-400/35 cursor-grab active:cursor-grabbing flex items-center justify-center shadow"
                  style={{
                    left: `${activePhoto.edits.retouch.faceRegion.cx * 100}%`,
                    top: `${activePhoto.edits.retouch.faceRegion.cy * 100}%`,
                  }}
                  title="Drag to align Face & Makeup zone"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    draggingFaceRef.current = true;
                  }}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-teal-300" />
                </div>
              </div>
            )}

            {/* Interactive Crystal Filter Geometric Overlay (matching Chromogen video 00:09!) */}
            {showCrystalOverlay && (
              <div className="absolute inset-0 pointer-events-none">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
                  <g
                    transform={`translate(${cf.centerX - 50} ${cf.centerY - 50})`}
                    stroke="rgba(255,255,255,0.75)"
                    strokeWidth="0.35"
                    fill="none"
                  >
                    {buildCrystalPolygon() ? (
                      <polygon points={buildCrystalPolygon()!} />
                    ) : (
                      <circle cx="50" cy="50" r={12 + (cf.size / 100) * 30} strokeDasharray="1.5 1.5" />
                    )}
                    <circle cx="50" cy="50" r="6" stroke="rgba(255,255,255,0.9)" strokeWidth="0.45" />
                    <line x1="46" y1="50" x2="54" y2="50" strokeWidth="0.4" />
                    <line x1="50" y1="46" x2="50" y2="54" strokeWidth="0.4" />
                  </g>
                </svg>
                {/* Draggable Center Target Handle */}
                <div
                  className="pointer-events-auto absolute w-8 h-8 -ml-4 -mt-4 rounded-full border-2 border-white/90 bg-white/10 hover:bg-amber-400/25 cursor-grab active:cursor-grabbing shadow-lg flex items-center justify-center"
                  style={{ left: `${cf.centerX}%`, top: `${cf.centerY}%` }}
                  title="Drag to move Crystal Filter center"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    draggingCrystalRef.current = true;
                  }}
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>
              </div>
            )}

            {/* Live Brush / Spot Heal Circle Cursor */}
            {(brush.active || spotHealActive) && cursorPos.visible && (
              <div
                className="pointer-events-none absolute rounded-full border-2 border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.8)]"
                style={{
                  width: spotHealActive ? spotHealSize : brush.size,
                  height: spotHealActive ? spotHealSize : brush.size,
                  left: cursorPos.x - (spotHealActive ? spotHealSize : brush.size) / 2,
                  top: cursorPos.y - (spotHealActive ? spotHealSize : brush.size) / 2,
                  backgroundColor: spotHealActive
                    ? 'rgba(251,191,36,0.2)'
                    : brush.mode === 'erase'
                    ? 'rgba(244,63,94,0.14)'
                    : 'rgba(52,211,153,0.14)',
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Subtle Photo EXIF Metadata Footer */}
      <div className="absolute bottom-2.5 left-4 flex items-center gap-3 text-[11px] text-zinc-500 pointer-events-none">
        <span className="text-zinc-300 font-medium">{activePhoto.name}</span>
        <span>
          {imgDimensions.w} × {imgDimensions.h}
        </span>
        {activePhoto.camera && <span>{activePhoto.camera}</span>}
        {activePhoto.lens && <span className="hidden xl:inline">{activePhoto.lens}</span>}
        <span className="text-amber-400/80">
          {activePhoto.edits.film.stockId.replace('-', ' ').toUpperCase()}
        </span>
      </div>

      {isDragOver && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-40 pointer-events-none">
          <div className="px-6 py-4 rounded-xl bg-[#18181c] border border-amber-400/50 text-amber-200 font-medium">
            Drop photos to open in Chromogen Studio
          </div>
        </div>
      )}
    </div>
  );
};
