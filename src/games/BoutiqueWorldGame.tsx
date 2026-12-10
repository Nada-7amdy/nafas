import React, { useEffect, useRef, useState } from 'react';
import { ActiveGameProps } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

const BRIEFS = [
  {
    id: 1,
    title: 'Midnight Gallery Opening',
    preferredStyle: 'avant',
    preferredPalette: 'obsidian',
    hint: 'Pair an Avant-Garde Jacket with Obsidian Gold tones.',
  },
  {
    id: 2,
    title: 'Sunlit Riviera Promenade',
    preferredStyle: 'silk',
    preferredPalette: 'pastel',
    hint: 'Try Cosmic Silk silhouette with Soft Pastel Mist colors.',
  },
  {
    id: 3,
    title: 'Neo-Tokyo Streetwear Drop',
    preferredStyle: 'street',
    preferredPalette: 'cobalt',
    hint: 'Combine Urban Streetwear with Electric Cobalt accents.',
  },
];

const STYLES = [
  { id: 'avant', label: 'Avant-Garde Coat' },
  { id: 'silk', label: 'Draped Silk Cape' },
  { id: 'street', label: 'Techwear Bomber' },
  { id: 'classic', label: 'Tailored Blazer' },
];

const PALETTES = [
  { id: 'obsidian', label: 'Obsidian Gold', primary: '#1e1b2e', accent: '#f59e0b', trim: '#fde68a' },
  { id: 'pastel', label: 'Pastel Mist', primary: '#f472b6', accent: '#38bdf8', trim: '#fce7f3' },
  { id: 'cobalt', label: 'Electric Cobalt', primary: '#0284c7', accent: '#22d3ee', trim: '#e0f2fe' },
  { id: 'emerald', label: 'Velvet Emerald', primary: '#059669', accent: '#fcd34d', trim: '#d1fae5' },
];

const ACCESSORIES = [
  { id: 'visor', label: 'Prism Visor' },
  { id: 'beret', label: 'Atelier Beret' },
  { id: 'halo', label: 'Luminous Scarf' },
  { id: 'tote', label: 'Sculptural Clutch' },
];

export const BoutiqueWorldGame: React.FC<ActiveGameProps> = ({
  experience,
  paused,
  onHudUpdate,
  onFinish,
}) => {
  const [briefIdx, setBriefIdx] = useState(0);
  const [styleId, setStyleId] = useState('avant');
  const [paletteId, setPaletteId] = useState('obsidian');
  const [accessoryId, setAccessoryId] = useState('visor');
  const [runwayFlash, setRunwayFlash] = useState(false);
  const [completedBriefs, setCompletedBriefs] = useState(0);
  const [bestHarmony, setBestHarmony] = useState(0);
  const [score, setScore] = useState(0);
  const [toast, setToast] = useState(
    `${experience.heroName} opens Atelier Prism. Match the brief or craft your signature look.`,
  );

  const startRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const brief = BRIEFS[briefIdx];
  const palette = PALETTES.find((p) => p.id === paletteId) ?? PALETTES[0];

  const computeHarmony = () => {
    let pct = 64;
    if (styleId === brief.preferredStyle) pct += 18;
    if (paletteId === brief.preferredPalette) pct += 16;
    if (accessoryId) pct += 2;
    return Math.min(100, pct);
  };

  useEffect(() => {
    onHudUpdate({
      primaryLabel: 'Style Score',
      primaryValue: `${score}`,
      secondaryLabel: 'Briefs',
      secondaryValue: `${completedBriefs} / 3`,
      tertiaryLabel: 'Best Fit',
      tertiaryValue: `${bestHarmony}%`,
      healthPct: (completedBriefs / 3) * 100,
      healthText: `Active Brief: ${brief.title}`,
      missionProgress: [
        completedBriefs >= 3,
        bestHarmony >= 90,
        accessoryId !== '',
      ],
      toastMessage: toast,
    });
  }, [accessoryId, bestHarmony, brief.title, completedBriefs, onHudUpdate, score, toast]);

  const submitRunwayLook = () => {
    if (paused) return;
    soundEngine.playStyleRunway();
    setRunwayFlash(true);
    setTimeout(() => setRunwayFlash(false), 520);

    const harmony = computeHarmony();
    const earned = harmony * 5;
    const nextScore = score + earned;
    const nextBest = Math.max(bestHarmony, harmony);
    const nextDone = completedBriefs + 1;

    setScore(nextScore);
    setBestHarmony(nextBest);
    setCompletedBriefs(nextDone);
    setToast(`Runway Showcase scored ${harmony}% harmony! +${earned}`);

    if (nextDone >= 3) {
      if (!finishedRef.current) {
        finishedRef.current = true;
        setTimeout(() => {
          soundEngine.playVictory();
          onFinish({
            worldId: 'boutique',
            score: nextScore,
            durationSec: Math.max(1, Math.round((Date.now() - startRef.current) / 1000)),
            missionsCompleted: (nextDone >= 3 ? 1 : 0) + (nextBest >= 90 ? 1 : 0) + 1,
            totalMissions: 3,
            rank: nextBest >= 96 ? 'S' : nextBest >= 82 ? 'A' : 'B',
            outcome: 'victory',
            highlights: [
              `All 3 Atelier runway briefs presented`,
              `Peak ${nextBest}% curator palette harmony`,
              `Signature piece: ${ACCESSORIES.find((a) => a.id === accessoryId)?.label}`,
            ],
            unlockedItem: 'Iridescent Runway Halo',
          });
        }, 650);
      }
    } else {
      setBriefIdx((i) => (i + 1) % BRIEFS.length);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paused) return;
      if (e.key === ' ') {
        e.preventDefault();
        submitRunwayLook();
      } else if (e.key.toLowerCase() === 'r') {
        soundEngine.playStyleSnap();
        setStyleId(STYLES[Math.floor(Math.random() * STYLES.length)].id);
        setPaletteId(PALETTES[Math.floor(Math.random() * PALETTES.length)].id);
        setAccessoryId(ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)].id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="relative w-full h-full bg-gradient-to-br from-[#161124] via-[#100d1a] to-[#0a0c14] flex items-center justify-center px-6 pt-24 pb-10 overflow-y-auto">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Illuminated Runway Showcase Stage */}
        <div
          className={`lg:col-span-6 relative rounded-2xl border border-white/12 bg-gradient-to-b from-[#1f1933] to-[#0c0a14] p-6 flex flex-col items-center justify-between min-h-[420px] overflow-hidden transition-transform duration-200 ${
            runwayFlash ? 'scale-[1.01] border-fuchsia-300/60' : ''
          }`}
        >
          {/* Studio spotlight glow */}
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full opacity-35 blur-3xl"
            style={{ backgroundColor: palette.accent }}
          />

          <div className="relative z-10 w-full flex items-center justify-between text-xs text-slate-300">
            <span>Runway Stage · Look {briefIdx + 1} of 3</span>
            <span className="font-mono tabular-nums text-fuchsia-300">
              Preview Harmony {computeHarmony()}%
            </span>
          </div>

          {/* Stylized Editorial Avatar SVG */}
          <svg viewBox="0 0 220 310" className="relative z-10 w-56 h-72 my-2 drop-shadow-2xl">
            {/* Runway pedestal ring */}
            <ellipse cx="110" cy="288" rx="76" ry="14" fill="rgba(255,255,255,0.08)" stroke={palette.accent} strokeWidth="1.5" />

            {/* Legs & boots */}
            <path d="M92 200 L86 276 L98 276 L104 205 Z" fill="#1e293b" />
            <path d="M128 200 L134 276 L122 276 L116 205 Z" fill="#1e293b" />

            {/* Silhouette Garment */}
            {styleId === 'silk' ? (
              <path
                d="M72 104 Q110 88 148 104 L168 232 Q110 248 52 232 Z"
                fill={palette.primary}
                stroke={palette.trim}
                strokeWidth="2.5"
              />
            ) : styleId === 'avant' ? (
              <path
                d="M64 102 L156 102 L144 218 L110 206 L76 218 Z"
                fill={palette.primary}
                stroke={palette.accent}
                strokeWidth="3"
              />
            ) : styleId === 'street' ? (
              <>
                <rect x="70" y="102" width="80" height="74" rx="18" fill={palette.primary} stroke={palette.accent} strokeWidth="2.5" />
                <rect x="82" y="172" width="56" height="46" rx="8" fill="#0f172a" stroke={palette.trim} strokeWidth="1.5" />
              </>
            ) : (
              <path
                d="M74 104 L146 104 L138 202 L82 202 Z"
                fill={palette.primary}
                stroke={palette.trim}
                strokeWidth="2"
              />
            )}

            {/* Accent belt / lapel line */}
            <path d="M92 106 L110 144 L128 106" fill="none" stroke={palette.accent} strokeWidth="4" strokeLinecap="round" />

            {/* Head */}
            <circle cx="110" cy="68" r="22" fill="#f1f5f9" />
            <path d="M88 64 Q110 38 132 64" fill="#1e293b" />

            {/* Accessories */}
            {accessoryId === 'visor' && (
              <rect x="92" y="61" width="36" height="9" rx="4.5" fill={palette.accent} />
            )}
            {accessoryId === 'beret' && (
              <ellipse cx="114" cy="46" rx="24" ry="9" transform="rotate(-12 114 46)" fill={palette.accent} />
            )}
            {accessoryId === 'halo' && (
              <path d="M74 102 Q110 126 146 102" fill="none" stroke={palette.trim} strokeWidth="8" strokeLinecap="round" />
            )}
            {accessoryId === 'tote' && (
              <rect x="148" y="176" width="24" height="30" rx="5" fill={palette.accent} stroke="#ffffff" strokeWidth="1.5" />
            )}
          </svg>

          <div className="relative z-10 text-center">
            <p className="text-sm font-semibold text-white">{brief.title}</p>
            <p className="text-xs text-slate-400 mt-1">{brief.hint}</p>
          </div>
        </div>

        {/* Wardrobe Controls */}
        <div className="lg:col-span-6 rounded-2xl border border-white/10 bg-[#12101c]/90 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-2.5">Silhouette</h3>
              <div className="grid grid-cols-2 gap-2">
                {STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playStyleSnap();
                      setStyleId(st.id);
                    }}
                    className={`px-3.5 py-2.5 text-left text-xs font-semibold rounded-lg border transition-colors ${
                      styleId === st.id
                        ? 'bg-fuchsia-400 text-slate-950 border-fuchsia-300'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-2.5">Color Palette</h3>
              <div className="grid grid-cols-2 gap-2">
                {PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playStyleSnap();
                      setPaletteId(pal.id);
                    }}
                    className={`px-3.5 py-2.5 text-left text-xs font-semibold rounded-lg border flex items-center gap-2.5 transition-colors ${
                      paletteId === pal.id
                        ? 'bg-white text-slate-950 border-white'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/30"
                      style={{ background: `linear-gradient(135deg, ${pal.primary}, ${pal.accent})` }}
                    />
                    <span className="truncate">{pal.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-400 mb-2.5">Signature Accessory</h3>
              <div className="grid grid-cols-2 gap-2">
                {ACCESSORIES.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playStyleSnap();
                      setAccessoryId(acc.id);
                    }}
                    className={`px-3.5 py-2.5 text-left text-xs font-semibold rounded-lg border transition-colors ${
                      accessoryId === acc.id
                        ? 'bg-sky-400 text-slate-950 border-sky-300'
                        : 'bg-white/5 text-slate-200 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playStyleSnap();
                setStyleId(STYLES[Math.floor(Math.random() * STYLES.length)].id);
                setPaletteId(PALETTES[Math.floor(Math.random() * PALETTES.length)].id);
                setAccessoryId(ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)].id);
              }}
              className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-white/15 text-slate-200 hover:bg-white/10 whitespace-nowrap"
            >
              Shuffle (R)
            </button>
            <button
              type="button"
              onClick={submitRunwayLook}
              className="flex-1 px-5 py-2.5 text-sm font-semibold rounded-lg bg-fuchsia-400 text-slate-950 hover:bg-fuchsia-300 transition-colors whitespace-nowrap"
            >
              Present Look on Runway (Space)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
