import React, { useEffect, useRef, useState } from 'react';
import { ActiveGameProps } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

type FlowerKind = 'lavender' | 'hydrangea' | 'rose' | 'lotus';
type ToolKind = FlowerKind | 'water' | 'lantern';

interface GardenPlot {
  id: number;
  flower: FlowerKind | null;
  stage: number; // 0 empty, 1 sprout, 2 bud, 3 full bloom
  watered: boolean;
  hasLantern: boolean;
}

const FLOWERS: Record<FlowerKind, { label: string; petal: string; center: string }> = {
  lavender: { label: 'Lavender', petal: '#c084fc', center: '#f3e8ff' },
  hydrangea: { label: 'Hydrangea', petal: '#7dd3fc', center: '#e0f2fe' },
  rose: { label: 'Tea Rose', petal: '#fda4af', center: '#fef08a' },
  lotus: { label: 'Sun Lotus', petal: '#fcd34d', center: '#fffbeb' },
};

export const GardenWorldGame: React.FC<ActiveGameProps> = ({
  experience,
  paused,
  onHudUpdate,
  onFinish,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const [tool, setTool] = useState<ToolKind>('lavender');
  const [plots, setPlots] = useState<GardenPlot[]>(() =>
    Array.from({ length: 12 }, (_, id) => ({
      id,
      flower: id === 0 ? 'lavender' : id === 5 ? 'hydrangea' : null,
      stage: id === 0 || id === 5 ? 1 : 0,
      watered: false,
      hasLantern: false,
    })),
  );
  const [serenity, setSerenity] = useState(120);
  const [sunbeamPulse, setSunbeamPulse] = useState(false);
  const [toast, setToast] = useState(
    `Welcome to ${experience.gameTitle}. Plant seeds and pour cool water at your own pace.`,
  );
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  const plantedCount = plots.filter((p) => p.flower !== null).length;
  const bloomedCount = plots.filter((p) => p.stage >= 3).length;
  const lanternCount = plots.filter((p) => p.hasLantern).length;

  useEffect(() => {
    onHudUpdate({
      primaryLabel: 'Serenity',
      primaryValue: `${serenity}`,
      secondaryLabel: 'Bloomed',
      secondaryValue: `${bloomedCount} / 4`,
      tertiaryLabel: 'Lanterns',
      tertiaryValue: `${lanternCount} / 2`,
      healthPct: Math.min(100, ((plantedCount + bloomedCount * 2 + lanternCount * 2) / 18) * 100),
      healthText: `Garden Radiance · ${plantedCount} Beds Planted`,
      missionProgress: [plantedCount >= 6, bloomedCount >= 4, lanternCount >= 2],
      toastMessage: toast,
    });
  }, [bloomedCount, lanternCount, onHudUpdate, plantedCount, serenity, toast]);

  // Ambient drifting golden butterflies & sunlight dust on background canvas
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let t = 0;

    const butterflies = Array.from({ length: 8 }, (_, idx) => ({
      x: Math.random() * window.innerWidth,
      y: 120 + Math.random() * (window.innerHeight - 240),
      vx: (idx % 2 === 0 ? 1 : -1) * (24 + Math.random() * 24),
      phase: idx * 1.1,
      color: idx % 2 === 0 ? '#fbbf24' : '#fda4af',
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!pausedRef.current) t += dt;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#172924');
      sky.addColorStop(0.55, '#1e352d');
      sky.addColorStop(1, '#12201b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Warm golden-hour diagonal sunbeams
      for (let i = 0; i < 3; i++) {
        const g = ctx.createLinearGradient(w * (0.65 + i * 0.14), 0, w * (0.2 + i * 0.2), h);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.13)');
        g.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(w * (0.58 + i * 0.15), 0);
        ctx.lineTo(w * (0.72 + i * 0.15), 0);
        ctx.lineTo(w * (0.32 + i * 0.2), h);
        ctx.lineTo(w * (0.14 + i * 0.2), h);
        ctx.closePath();
        ctx.fill();
      }

      // Drifting butterflies
      for (const b of butterflies) {
        if (!pausedRef.current) {
          b.x += b.vx * dt;
          b.y += Math.sin(t * 2.4 + b.phase) * 18 * dt;
          if (b.x < -30) b.x = w + 30;
          if (b.x > w + 30) b.x = -30;
        }
        const wing = 4 + Math.abs(Math.sin(t * 9 + b.phase)) * 7;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.ellipse(b.x - 4, b.y, wing, 4, -0.3, 0, Math.PI * 2);
        ctx.ellipse(b.x + 4, b.y, wing, 4, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  // Keyboard shortcuts 1-4 tools, Space warm sunbeam boost
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.key === '1') setTool('lavender');
      else if (e.key === '2') setTool('hydrangea');
      else if (e.key === '3') setTool('water');
      else if (e.key === '4') setTool('lantern');
      else if (e.key === ' ') {
        e.preventDefault();
        soundEngine.playGardenBloom();
        setSunbeamPulse(true);
        setTimeout(() => setSunbeamPulse(false), 650);
        setPlots((prev) =>
          prev.map((p) =>
            p.flower && p.stage < 3 ? { ...p, stage: Math.min(3, p.stage + 1), watered: true } : p,
          ),
        );
        setSerenity((s) => s + 90);
        setToast('Golden sunbeam warmed every planted bed!');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handlePlotClick = (id: number) => {
    if (paused) return;
    setPlots((prev) =>
      prev.map((plot) => {
        if (plot.id !== id) return plot;

        if (tool === 'lantern') {
          if (plot.hasLantern) return plot;
          soundEngine.playGardenBloom();
          setSerenity((s) => s + 140);
          setToast('Warm stone lantern placed — twilight fireflies gather nearby.');
          return { ...plot, hasLantern: true };
        }

        if (tool === 'water') {
          if (!plot.flower) {
            setToast('Plant a seed first, then pour water to help it bloom.');
            return plot;
          }
          const nextStage = Math.min(3, plot.stage + 1);
          if (nextStage === 3 && plot.stage < 3) {
            soundEngine.playGardenBloom();
            setSerenity((s) => s + 160);
            setToast(`${FLOWERS[plot.flower].label} reached full golden bloom!`);
          } else {
            soundEngine.playGardenWater();
            setSerenity((s) => s + 60);
            setToast(`Watered ${FLOWERS[plot.flower].label} — gentle growth ripples.`);
          }
          return { ...plot, stage: nextStage, watered: true };
        }

        // Planting a flower seed
        soundEngine.playGardenPlant();
        setSerenity((s) => s + 75);
        setToast(`Planted ${FLOWERS[tool].label}. Switch to Water to bloom it!`);
        return { ...plot, flower: tool, stage: Math.max(1, plot.stage), watered: false };
      }),
    );
  };

  const handleFinishGarden = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    soundEngine.playVictory();
    const missionsCompleted =
      (plantedCount >= 6 ? 1 : 0) +
      (bloomedCount >= 4 ? 1 : 0) +
      (lanternCount >= 2 ? 1 : 0);
    onFinish({
      worldId: 'garden',
      score: serenity,
      durationSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
      missionsCompleted,
      totalMissions: 3,
      rank: missionsCompleted === 3 ? 'S' : bloomedCount >= 2 ? 'A' : 'B',
      outcome: missionsCompleted >= 2 ? 'victory' : 'complete',
      highlights: [
        `${plantedCount} flower beds planted on the terrace`,
        `${bloomedCount} beds blossomed to golden radiance`,
        `${lanternCount} warm lanterns lit along the path`,
      ],
      unlockedItem: missionsCompleted >= 2 ? 'Moonlight Pergola Arch' : undefined,
    });
  };

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full" />

      <div
        className={`relative z-10 w-full h-full flex flex-col items-center justify-center px-6 pt-24 pb-24 transition-opacity duration-300 ${
          sunbeamPulse ? 'brightness-115' : ''
        }`}
      >
        {/* Flagstone Botanical Terrace Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-4 max-w-3xl w-full">
          {plots.map((plot) => {
            const flowerMeta = plot.flower ? FLOWERS[plot.flower] : null;
            return (
              <button
                key={plot.id}
                type="button"
                onClick={() => handlePlotClick(plot.id)}
                className="group relative h-28 sm:h-32 rounded-2xl border border-emerald-200/15 bg-[#1b2e26]/85 hover:bg-[#233c32]/90 hover:border-amber-300/40 transition-transform duration-150 active:scale-[0.97] flex flex-col items-center justify-center overflow-hidden focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                {/* Soil Mound */}
                <div className="absolute bottom-3 w-20 h-4 rounded-full bg-[#3b2f26]/80" />

                {/* Lantern */}
                {plot.hasLantern && (
                  <div className="absolute top-2.5 right-3 flex flex-col items-center">
                    <div className="w-3.5 h-4 rounded-sm bg-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.9)]" />
                    <div className="w-5 h-1 rounded bg-stone-400" />
                  </div>
                )}

                {/* Animated Flower SVG */}
                {flowerMeta ? (
                  <svg viewBox="0 0 80 80" className="w-16 h-16 transition-transform duration-300 group-hover:scale-105">
                    <path
                      d={plot.stage === 1 ? 'M40 66 L40 48' : plot.stage === 2 ? 'M40 66 Q38 48 40 34' : 'M40 66 Q36 46 40 24'}
                      stroke="#4ade80"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      fill="none"
                    />
                    <ellipse cx="33" cy="52" rx="7" ry="3.5" transform="rotate(-24 33 52)" fill="#22c55e" />
                    <ellipse cx="47" cy="50" rx="7" ry="3.5" transform="rotate(24 47 50)" fill="#22c55e" />

                    {plot.stage >= 2 && (
                      <circle cx="40" cy={plot.stage === 2 ? 32 : 24} r={plot.stage === 2 ? 7 : 10} fill={flowerMeta.petal} />
                    )}
                    {plot.stage === 3 && (
                      <>
                        {[0, 60, 120, 180, 240, 300].map((deg) => (
                          <ellipse
                            key={deg}
                            cx={40 + Math.cos((deg * Math.PI) / 180) * 11}
                            cy={24 + Math.sin((deg * Math.PI) / 180) * 11}
                            rx="7"
                            ry="5"
                            fill={flowerMeta.petal}
                          />
                        ))}
                        <circle cx="40" cy="24" r="6" fill={flowerMeta.center} />
                      </>
                    )}
                  </svg>
                ) : (
                  <span className="text-xs text-emerald-200/45 font-medium">Empty Bed</span>
                )}

                <span className="mt-0.5 text-[11px] text-emerald-100/75 font-medium">
                  {flowerMeta
                    ? `${flowerMeta.label} · ${plot.stage === 3 ? 'Full Bloom' : plot.stage === 2 ? 'Budding' : 'Sprout'}`
                    : 'Click to Plant'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Garden Toolbelt */}
      <div className="pointer-events-auto absolute bottom-5 left-5 right-5 z-20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#11201b]/95 border border-emerald-200/15 rounded-xl p-1.5">
          {(['lavender', 'hydrangea', 'rose', 'lotus'] as FlowerKind[]).map((fk) => (
            <button
              key={fk}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTool(fk);
              }}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                tool === fk ? 'bg-emerald-400 text-slate-950' : 'text-emerald-100/80 hover:bg-white/10'
              }`}
            >
              {FLOWERS[fk].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setTool('water');
            }}
            className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tool === 'water' ? 'bg-sky-400 text-slate-950' : 'text-sky-200 hover:bg-white/10'
            }`}
          >
            Water Can (3)
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setTool('lantern');
            }}
            className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              tool === 'lantern' ? 'bg-amber-400 text-slate-950' : 'text-amber-200 hover:bg-white/10'
            }`}
          >
            Lantern (4)
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playGardenBloom();
              setPlots((prev) =>
                prev.map((p) => (p.flower && p.stage < 3 ? { ...p, stage: p.stage + 1 } : p)),
              );
              setSerenity((s) => s + 90);
              setToast('Warm sunbeam washed across the terrace!');
            }}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-200 hover:bg-amber-400/30 whitespace-nowrap"
          >
            Sunbeam (Space)
          </button>
          <button
            type="button"
            onClick={handleFinishGarden}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-400 text-slate-950 hover:bg-emerald-300 whitespace-nowrap"
          >
            Complete Sanctuary
          </button>
        </div>
      </div>
    </div>
  );
};
