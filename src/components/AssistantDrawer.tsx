import React, { useState } from 'react';
import { Sparkles, X, Wand2, Film, Aperture, Sun, Send } from 'lucide-react';
import { useEditorStore } from '../store/useEditorStore';

export const AssistantDrawer: React.FC = () => {
  const showAssistant = useEditorStore((s) => s.showAssistant);
  const setShowAssistant = useEditorStore((s) => s.setShowAssistant);
  const applyVideoRecipe = useEditorStore((s) => s.applyVideoRecipe);
  const autoDevelop = useEditorStore((s) => s.autoDevelop);
  const selectFilmStock = useEditorStore((s) => s.selectFilmStock);
  const updateEdits = useEditorStore((s) => s.updateEdits);
  const showToast = useEditorStore((s) => s.showToast);

  const [prompt, setPrompt] = useState('');

  if (!showAssistant) return null;

  const runPrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const q = prompt.trim().toLowerCase();
    if (!q) return;

    if (q.includes('yellow') || q.includes('b&w') || q.includes('mono') || q.includes('hitam putih')) {
      selectFilmStock('argent-400');
      updateEdits((d) => {
        d.film.bwFilter = q.includes('red') ? 'red' : 'yellow';
      });
      showToast('Assistant: Switched to Argent 400 B&W with optical filter');
    } else if (q.includes('motion') || q.includes('blur') || q.includes('tennis') || q.includes('video')) {
      applyVideoRecipe();
    } else if (q.includes('night') || q.includes('neon') || q.includes('cine') || q.includes('halation')) {
      selectFilmStock('nocta-500t');
      updateEdits((d) => {
        d.film.halation = 68;
        d.effects.mistFilter.enabled = true;
        d.effects.mistFilter.amount = 35;
      });
      showToast('Assistant: Applied Nocta 500T Cine Halation + Black Mist');
    } else if (q.includes('warm') || q.includes('golden') || q.includes('solia')) {
      selectFilmStock('solia-200');
      updateEdits((d) => {
        d.film.variant = 'Warm';
        d.effects.lightLeak.enabled = true;
        d.effects.lightLeak.character = 'edge-fog';
        d.effects.lightLeak.amount = 33;
      });
      showToast('Assistant: Applied Solia 200 Warm + Edge Fog Light Leak');
    } else {
      autoDevelop();
    }
    setPrompt('');
  };

  return (
    <div className="fixed top-14 right-4 z-50 w-80 bg-[#16161b]/95 backdrop-blur-xl border border-white/[0.12] rounded-2xl shadow-2xl overflow-hidden">
      <div className="px-4 py-3 border-b border-white/[0.07] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="text-[12.5px] font-semibold text-white">Darkroom Assistant</span>
        </div>
        <button onClick={() => setShowAssistant(false)} className="text-zinc-400 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3.5 space-y-2.5">
        <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 font-medium">
          One-Click Recipes
        </div>

        <button
          onClick={applyVideoRecipe}
          className="w-full p-2.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-orange-500/15 border border-amber-400/35 hover:border-amber-400/70 text-left transition-all"
        >
          <div className="flex items-center gap-1.5 text-[12px] font-semibold text-amber-200">
            <Wand2 className="w-3.5 h-3.5" />
            Chromogen Video Look (Tennis Demo)
          </div>
          <p className="text-[10.5px] text-zinc-300 mt-0.5">
            Solia 200 + Linear Motion Blur (77%) + Crystal Hexagon + Edge Fog Light Leak (33%)
          </p>
        </button>

        <button
          onClick={() => {
            selectFilmStock('nocta-500t');
            updateEdits((d) => {
              d.film.halation = 72;
              d.effects.mistFilter.enabled = true;
              d.effects.mistFilter.amount = 38;
              d.effects.streakFilter.enabled = true;
              d.effects.streakFilter.amount = 32;
            });
            showToast('Applied Tokyo Neon Cine Look');
          }}
          className="w-full p-2.5 rounded-xl bg-[#1d1d23] hover:bg-[#25252d] border border-white/[0.07] text-left transition-colors"
        >
          <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-zinc-100">
            <Film className="w-3.5 h-3.5 text-cyan-400" />
            Tokyo Night 500T Cine
          </div>
          <p className="text-[10.5px] text-zinc-400 mt-0.5">
            Nocta 500T + Heavy Halation + Mist + Anamorphic Streak
          </p>
        </button>

        <button
          onClick={() => {
            selectFilmStock('argent-400');
            updateEdits((d) => {
              d.film.bwFilter = 'orange';
              d.film.development = 1.5;
              d.develop.anchorBlackPoint = true;
              d.effects.frame.enabled = true;
              d.effects.frame.style = 'gallery';
            });
            showToast('Applied Argent 400 Push +1.5 Gallery Print');
          }}
          className="w-full p-2.5 rounded-xl bg-[#1d1d23] hover:bg-[#25252d] border border-white/[0.07] text-left transition-colors"
        >
          <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-zinc-100">
            <Aperture className="w-3.5 h-3.5 text-zinc-300" />
            Argent 400 High-Contrast B&W
          </div>
          <p className="text-[10.5px] text-zinc-400 mt-0.5">
            Push +1.5 + Orange Filter + Anchor Black + Gallery Frame
          </p>
        </button>

        <button
          onClick={autoDevelop}
          className="w-full p-2.5 rounded-xl bg-[#1d1d23] hover:bg-[#25252d] border border-white/[0.07] text-left transition-colors"
        >
          <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-zinc-100">
            <Sun className="w-3.5 h-3.5 text-amber-300" />
            Metered Auto Develop
          </div>
          <p className="text-[10.5px] text-zinc-400 mt-0.5">
            Balanced highlight recovery, shadow lift & true black point
          </p>
        </button>

        <form onSubmit={runPrompt} className="pt-2 border-t border-white/[0.07] flex gap-1.5">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='Ask e.g. "add yellow filter b&w"...'
            className="flex-1 bg-[#0e0e11] border border-white/[0.08] rounded-lg px-2.5 py-1.5 text-[11.5px] text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-amber-400/50"
          />
          <button
            type="submit"
            className="px-2.5 rounded-lg bg-zinc-100 text-black hover:bg-white flex items-center justify-center"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
