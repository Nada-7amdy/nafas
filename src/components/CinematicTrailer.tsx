import React, { useEffect, useState } from 'react';
import { Pause, Play, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { HERO_BACKDROP_PATH, WORLD_LIST, WORLDS } from '../data/worlds';
import { WorldId } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { WorldArtArtwork } from './WorldArtCard';

interface CinematicTrailerProps {
  onClose: () => void;
  onLaunchWorld: (worldId: WorldId) => void;
  onOpenStoryStudio: () => void;
}

interface TrailerScene {
  id: number;
  actLabel: string;
  title: string;
  durationSec: number;
  narration: string;
  onScreenText: string;
  cameraNote: string;
  soundCue: string;
}

const SCENES: TrailerScene[] = [
  {
    id: 1,
    actLabel: 'Scene 1 · 0:00 – 0:14',
    title: 'The Human Experience',
    durationSec: 12,
    narration: '“What if your everyday experiences could become something extraordinary?”',
    onScreenText: 'Every day carries an unspoken story.',
    cameraNote: 'Slow anamorphic dolly across four intimate everyday portraits: a weary student, a frustrated creator, a restless mind, and a quiet seeker.',
    soundCue: 'Warm solo piano over subtle city rain and muffled breath.',
  },
  {
    id: 2,
    actLabel: 'Scene 2 · 0:14 – 0:28',
    title: 'The AI Listens',
    durationSec: 12,
    narration: '“An intelligent experience that listens to your story, understands what you express, and creates a world tailored to you.”',
    onScreenText: 'Natural language → Approximate mood signals → Tailored quest.',
    cameraNote: 'Macro push-in onto the voice & text canvas as golden light threads parse feelings and preferences transparently.',
    soundCue: 'Crystalline synth pulse building in sync with spoken cadence.',
  },
  {
    id: 3,
    actLabel: 'Scene 3 · 0:28 – 0:38',
    title: 'The Transformation',
    durationSec: 10,
    narration: '“Your words become the terrain, the mission, and the hero you step into.”',
    onScreenText: 'Real life refracted into interactive play.',
    cameraNote: 'Match-cut orbital sweep through the floating AuraForge glass prism splitting one story into eight luminous corridors.',
    soundCue: 'Sub-bass riser culminating in a crisp harmonic prism chime.',
  },
  {
    id: 4,
    actLabel: 'Scene 4 · 0:38 – 1:12',
    title: 'The Eight Playable Worlds',
    durationSec: 24,
    narration: '“Slash through obsidian citadels, step under championship boxing lights, drift neon coastal highways, or unwind in sunlit gardens and cozy cat cafés.”',
    onScreenText: 'Action · Garden · Cat Café · Boutique · Space · Deep Sea · Boxing · Racing',
    cameraNote: 'Whip-pan match cuts synced to live gameplay beats — featuring dedicated Boxing counter-punch slow motion and 320 km/h Car Racing nitro drifts.',
    soundCue: 'Adaptive genre percussion: boxing bell, turbo whine, harp arpeggio, sonar ping.',
  },
  {
    id: 5,
    actLabel: 'Scene 5 · 1:12 – 1:22',
    title: 'The Personalized Experience',
    durationSec: 10,
    narration: '“No two players receive the same story. You stay in control—adjust your mood, switch worlds anytime, and own your narrative.”',
    onScreenText: 'Your preferences lead. Zero assumptions. Full choice.',
    cameraNote: 'Dual split-frame tracking two distinct players entering contrasting worlds generated from their own words.',
    soundCue: 'Uplifting orchestral strings blending with warm electronic pads.',
  },
  {
    id: 6,
    actLabel: 'Scene 6 · 1:22 – 1:30',
    title: 'Your Story. Your Mood. Your World.',
    durationSec: 10,
    narration: '“Turn your feelings into experiences. Welcome to AuraForge.”',
    onScreenText: 'Your Story. Your Mood. Your World.',
    cameraNote: 'Pull back to the calm twilight studio vista as the AuraForge prism settles into the final title lockup.',
    soundCue: 'Resonant final chord fading to tranquil silence.',
  },
];

// Showcase order inside Scene 4 giving explicit spotlight focus to Boxing & Racing alongside all 8 worlds
const SCENE4_SEQUENCE: Array<{ worldId: WorldId; actionCaption: string }> = [
  { worldId: 'action', actionCaption: 'Slashing energy arcs & dashing past obsidian sentinels' },
  { worldId: 'boxing', actionCaption: 'EXPLICIT GAMEPLAY · Slipping hooks & slow-motion counter uppercuts under ring spotlights' },
  { worldId: 'racing', actionCaption: 'EXPLICIT GAMEPLAY · Drifting at 320 km/h through neon speed gates & overtaking rivals' },
  { worldId: 'garden', actionCaption: 'Planting lavender, pouring water ripples & unlocking golden-hour sunbeams' },
  { worldId: 'cat_cafe', actionCaption: 'Petting Mochi & Espresso, serving treats & decorating Whisker Hearth' },
  { worldId: 'boutique', actionCaption: 'Curating silhouettes, palettes & walking Atelier Prism runway briefs' },
  { worldId: 'space', actionCaption: 'Thrusting across nebulae, orbiting uncharted planets & firing scan waves' },
  { worldId: 'deep_sea', actionCaption: 'Pulsing abyssal sonar to reveal glowing jellyfish & sunken relics' },
];

export const CinematicTrailer: React.FC<CinematicTrailerProps> = ({
  onClose,
  onLaunchWorld,
  onOpenStoryStudio,
}) => {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [sceneElapsed, setSceneElapsed] = useState(0);
  const [worldBeatIdx, setWorldBeatIdx] = useState(0);
  const [muted, setMuted] = useState(soundEngine.isMuted());

  const scene = SCENES[sceneIdx];

  useEffect(() => {
    soundEngine.playTrailerCue(sceneIdx);
  }, [sceneIdx]);

  useEffect(() => {
    if (!playing) return;
    const interval = window.setInterval(() => {
      setSceneElapsed((prev) => {
        const next = prev + 0.1;
        if (next >= scene.durationSec) {
          if (sceneIdx < SCENES.length - 1) {
            setSceneIdx((i) => i + 1);
            return 0;
          }
          setPlaying(false);
          return scene.durationSec;
        }
        return next;
      });
    }, 100);
    return () => clearInterval(interval);
  }, [playing, scene.durationSec, sceneIdx]);

  useEffect(() => {
    if (sceneIdx !== 3) return;
    const beat = Math.min(
      SCENE4_SEQUENCE.length - 1,
      Math.floor((sceneElapsed / scene.durationSec) * SCENE4_SEQUENCE.length),
    );
    setWorldBeatIdx(beat);
  }, [sceneElapsed, scene.durationSec, sceneIdx]);

  const activeBeat = SCENE4_SEQUENCE[worldBeatIdx];
  const activeWorld = WORLDS[activeBeat.worldId];

  return (
    <div className="fixed inset-0 z-50 bg-[#05070d] text-slate-100 flex flex-col overflow-hidden">
      {/* Top Cinema Control Bar */}
      <div className="relative z-20 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/85 to-transparent">
        <div className="flex items-center gap-3 text-xs text-slate-300">
          <span className="font-display font-bold text-sm text-white tracking-tight">AuraForge Promo Reel</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300 font-mono tabular-nums">{scene.actLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted(soundEngine.toggleMute())}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            Exit Reel
          </button>
        </div>
      </div>

      {/* Main Widescreen Cinema Stage */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden px-6">
        {/* Ambient backdrop */}
        <div className="absolute inset-0">
          {sceneIdx === 3 ? (
            <WorldArtArtwork
              world={activeWorld}
              className="opacity-40 scale-105 transition-all duration-700"
            />
          ) : (
            <img
              src={HERO_BACKDROP_PATH}
              alt="AuraForge Cinematic Studio Backdrop"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-35 scale-105"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#05070d] via-[#05070d]/55 to-[#05070d]/70" />
        </div>

        {/* Scene-Specific Choreographed Visual Centerpiece */}
        <div className="relative z-10 w-full max-w-5xl mx-auto">
          {sceneIdx === 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {[
                { who: 'Late-Night Student', feeling: 'Overwhelmed by stacks of notes & exam pressure', tone: 'from-emerald-950/80 to-slate-950/90' },
                { who: 'Frustrated Creator', feeling: 'Unfair critique after hours of hard effort', tone: 'from-amber-950/80 to-slate-950/90' },
                { who: 'Restless Commuter', feeling: 'Craving speed, motion, and a break from routine', tone: 'from-sky-950/80 to-slate-950/90' },
                { who: 'Rainy-Evening Dreamer', feeling: 'Hoping for warm company and a gentle moment', tone: 'from-orange-950/80 to-slate-950/90' },
              ].map((card) => (
                <div
                  key={card.who}
                  className={`rounded-xl border border-white/12 bg-gradient-to-b ${card.tone} p-5 flex flex-col justify-between min-h-[168px]`}
                >
                  <span className="text-xs text-slate-400">{card.who}</span>
                  <p className="text-sm font-medium text-slate-100 leading-relaxed mt-3">
                    “{card.feeling}”
                  </p>
                </div>
              ))}
            </div>
          )}

          {sceneIdx === 1 && (
            <div className="rounded-2xl border border-white/15 bg-[#0b101d]/90 p-6 md:p-8 mb-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-7 space-y-3">
                <span className="text-xs text-amber-300 font-medium">Live Story Input</span>
                <p className="text-lg md:text-xl font-display text-white leading-snug">
                  “I had a terrible day. Someone treated me unfairly, and I am buzzing with frustration—I want an exciting challenge.”
                </p>
                <p className="text-xs text-slate-400">
                  Approximate signal · Frustrated & energetic · Interest: active challenge · Non-diagnostic interpretation
                </p>
              </div>
              <div className="md:col-span-5 rounded-xl bg-white/5 border border-white/10 p-4 space-y-2">
                <span className="text-xs text-sky-300 font-medium">AI World Recommendation</span>
                <p className="text-base font-display font-bold text-white">Your Story: The Forgotten Hero</p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Custom hero Vael · 3 tailored missions · Also ready: Iron Ring Boxing & Neon Horizon Racing.
                </p>
              </div>
            </div>
          )}

          {sceneIdx === 2 && (
            <div className="flex flex-col items-center justify-center py-6 mb-6">
              <div className="relative w-32 h-32 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border border-amber-400/40 animate-ping" />
                <svg viewBox="0 0 120 120" className="w-28 h-28 drop-shadow-2xl">
                  <polygon
                    points="60,10 108,94 12,94"
                    fill="rgba(245,158,11,0.18)"
                    stroke="#fbbf24"
                    strokeWidth="2.5"
                  />
                  <polygon
                    points="60,30 90,84 30,84"
                    fill="rgba(56,189,248,0.22)"
                    stroke="#38bdf8"
                    strokeWidth="1.5"
                  />
                </svg>
              </div>
              <p className="text-xs text-slate-300 mt-4">
                Real-Life Story → Emotional Prism → Hero Persona · Setting · Interactive Missions
              </p>
            </div>
          )}

          {sceneIdx === 3 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center mb-6">
              <div className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-white/20 aspect-video bg-slate-950 shadow-2xl">
                <WorldArtArtwork world={activeWorld} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent flex flex-col justify-end p-5">
                  <div className="text-xs text-amber-300 font-medium">
                    {activeWorld.scenarioCode} · {activeWorld.shortTag}
                  </div>
                  <h3 className="text-2xl font-display font-bold text-white mt-0.5">
                    {activeWorld.name}
                  </h3>
                  <p className="text-xs text-slate-200 mt-1">{activeBeat.actionCaption}</p>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {SCENE4_SEQUENCE.map((item, idx) => {
                    const wCfg = WORLDS[item.worldId];
                    const isCur = idx === worldBeatIdx;
                    return (
                      <button
                        key={item.worldId}
                        type="button"
                        onClick={() => {
                          setWorldBeatIdx(idx);
                          setSceneElapsed((idx / SCENE4_SEQUENCE.length) * scene.durationSec + 0.1);
                        }}
                        className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${
                          isCur
                            ? 'bg-amber-400 text-slate-950 border-amber-300 font-semibold'
                            : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <div className="truncate">{wCfg.name}</div>
                        <div className={`text-[11px] truncate ${isCur ? 'text-slate-800' : 'text-slate-400'}`}>
                          {wCfg.shortTag}
                        </div>
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => onLaunchWorld(activeWorld.id)}
                  className="w-full mt-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-white text-slate-950 hover:bg-slate-200 transition-colors"
                >
                  Play {activeWorld.name} Live Now
                </button>
              </div>
            </div>
          )}

          {sceneIdx === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-8">
              <div className="rounded-xl border border-white/15 bg-[#0c1220]/90 p-5 space-y-2">
                <div className="text-xs text-sky-300">Player A · “Need fast momentum after a long week”</div>
                <div className="text-lg font-display font-bold text-white">Neon Horizon · Midnight Apex</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  High-speed coastal highway customized with Cobalt GT paint, rival pace-setter Valkyrie, and nitro drift checkpoints.
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-[#0e1a16]/90 p-5 space-y-2">
                <div className="text-xs text-emerald-300">Player B · “Want a quiet corner with cats and tea”</div>
                <div className="text-lg font-display font-bold text-white">Whisker Hearth · Sunbeam Afternoon</div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Cozy wooden café lounge with Mochi & Espresso, warm fairy lights, soft purrs, and gentle decorating.
                </p>
              </div>
            </div>
          )}

          {sceneIdx === 5 && (
            <div className="text-center py-6 space-y-4 mb-4">
              <h2 className="text-4xl md:text-6xl font-display font-extrabold tracking-tight text-white">
                Your Story. Your Mood. Your World.
              </h2>
              <p className="text-sm md:text-base text-slate-300 max-w-xl mx-auto">
                AI understands your story. AI creates your experience. You become the hero of your own world.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
                <button
                  type="button"
                  onClick={onOpenStoryStudio}
                  className="px-6 py-3 text-sm font-semibold rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
                >
                  Share Your Story Now
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchWorld('boxing')}
                  className="px-5 py-3 text-sm font-semibold rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Try Iron Ring Boxing
                </button>
                <button
                  type="button"
                  onClick={() => onLaunchWorld('racing')}
                  className="px-5 py-3 text-sm font-semibold rounded-lg border border-white/20 text-white hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  Try Neon Horizon Racing
                </button>
              </div>
            </div>
          )}

          {/* Voice-Over Caption & Director Telemetry */}
          <div className="max-w-3xl mx-auto text-center space-y-2">
            <p className="text-base md:text-xl font-medium text-white leading-relaxed">
              {scene.narration}
            </p>
            <p className="text-xs text-slate-400">
              {scene.cameraNote} · Sound: {scene.soundCue}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Timeline Scrubber */}
      <div className="relative z-20 px-6 py-4 bg-[#070a12]/95 border-t border-white/10">
        <div className="max-w-5xl mx-auto flex flex-col gap-3">
          <div className="grid grid-cols-6 gap-2">
            {SCENES.map((sc, idx) => {
              const pct =
                idx < sceneIdx
                  ? 100
                  : idx === sceneIdx
                    ? Math.min(100, (sceneElapsed / sc.durationSec) * 100)
                    : 0;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => {
                    setSceneIdx(idx);
                    setSceneElapsed(0);
                    setPlaying(true);
                  }}
                  className="text-left group"
                >
                  <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all duration-100"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div
                    className={`mt-1.5 text-[11px] truncate ${
                      idx === sceneIdx ? 'text-white font-semibold' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  >
                    {idx + 1}. {sc.title}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-medium"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {playing ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = (sceneIdx + 1) % SCENES.length;
                  setSceneIdx(next);
                  setSceneElapsed(0);
                  setPlaying(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 text-slate-200"
              >
                <SkipForward className="w-3.5 h-3.5" />
                Next Scene
              </button>
            </div>
            <span className="hidden sm:inline">
              All {WORLD_LIST.length} worlds playable live · Featuring Boxing & Car Racing
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
