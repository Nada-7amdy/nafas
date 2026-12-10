import React from 'react';
import { ArrowRight, X } from 'lucide-react';
import { WORLD_LIST } from '../data/worlds';
import { WorldId, WorldProgress } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { WorldArtArtwork } from './WorldArtCard';

interface WorldSelectOverlayProps {
  progress: Partial<Record<WorldId, WorldProgress>>;
  onSelectWorld: (worldId: WorldId) => void;
  onOpenStoryStudio: () => void;
  onClose: () => void;
}

export const WorldSelectOverlay: React.FC<WorldSelectOverlayProps> = ({
  progress,
  onSelectWorld,
  onOpenStoryStudio,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-40 bg-[#060911]/96 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10 bg-[#090d17]">
        <div>
          <h2 className="text-lg font-display font-bold text-white tracking-tight">
            All Eight Interactive Worlds
          </h2>
          <p className="text-xs text-slate-400">
            Every world is open to every player—pick any experience directly or personalize it with your story
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenStoryStudio();
            }}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 whitespace-nowrap"
          >
            Personalize with Story
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Close World Select"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-8">
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORLD_LIST.map((world, idx) => {
            const prog = progress[world.id];
            return (
              <div
                key={world.id}
                className="group rounded-2xl border border-white/10 bg-[#0c111e] overflow-hidden flex flex-col justify-between hover:border-amber-400/40 transition-colors"
              >
                <div>
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-950">
                    <WorldArtArtwork
                      world={world}
                      className="transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c111e] via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-[11px] text-slate-300">
                      <span>{world.scenarioCode}</span>
                      <span className="font-mono tabular-nums text-slate-400">Key {idx + 1}</span>
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="text-xs text-amber-300/90 font-medium">{world.shortTag}</div>
                    <h3 className="text-lg font-display font-bold text-white leading-tight">
                      {world.name}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {world.emotionalPurpose}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-2 space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                    <span>Best {prog?.bestScore ?? 0}</span>
                    <span>{prog?.plays ?? 0} plays</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playTransition();
                      onSelectWorld(world.id);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold rounded-lg bg-white/10 text-white hover:bg-amber-400 hover:text-slate-950 transition-colors"
                  >
                    Play World
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
