import React, { useEffect, useRef, useState } from 'react';
import { ActiveGameProps } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface CatEntity {
  id: string;
  name: string;
  personality: string;
  fur: string;
  accent: string;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  purr: number; // 0..100
  happyTimer: number;
  phase: number;
}

type CafeAction = 'pet' | 'treat' | 'brush';

const DECOR_ITEMS = [
  { id: 'cushions', label: 'Velvet Window Cushions' },
  { id: 'lights', label: 'Warm Fairy String Lights' },
  { id: 'matcha', label: 'Artisan Matcha Counter' },
];

export const CatCafeWorldGame: React.FC<ActiveGameProps> = ({
  experience,
  paused,
  onHudUpdate,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const [action, setAction] = useState<CafeAction>('pet');
  const actionRef = useRef<CafeAction>('pet');
  actionRef.current = action;

  const [decorUnlocked, setDecorUnlocked] = useState<string[]>([]);
  const decorRef = useRef<string[]>([]);
  decorRef.current = decorUnlocked;

  const statsRef = useRef({ score: 0, harmonyCats: 0, treatsGiven: 0 });
  const startTimeRef = useRef(Date.now());
  const finishedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    let hudTimer = 0;

    const cats: CatEntity[] = [
      { id: 'mochi', name: 'Mochi', personality: 'Sleepy Calico', fur: '#fed7aa', accent: '#c2410c', x: 280, y: 310, targetX: 280, targetY: 310, purr: 35, happyTimer: 0, phase: 0 },
      { id: 'espresso', name: 'Espresso', personality: 'Curious Tabby', fur: '#a16207', accent: '#451a03', x: 540, y: 360, targetX: 540, targetY: 360, purr: 25, happyTimer: 0, phase: 1.2 },
      { id: 'luna', name: 'Luna', personality: 'Velvet Tuxedo', fur: '#334155', accent: '#f8fafc', x: 760, y: 290, targetX: 760, targetY: 290, purr: 40, happyTimer: 0, phase: 2.5 },
      { id: 'ginger', name: 'Ginger', personality: 'Sunny Marmalade', fur: '#fb923c', accent: '#fef3c7', x: 420, y: 460, targetX: 420, targetY: 460, purr: 20, happyTimer: 0, phase: 3.7 },
    ];

    const hearts: { x: number; y: number; vy: number; life: number; text: string; color: string }[] = [];
    let toastMessage = `Click any cat at Whisker Hearth to pet, treat, or brush them`;
    let toastTimer = 3.5;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cats.forEach((c, idx) => {
        c.x = window.innerWidth * (0.24 + idx * 0.17);
        c.y = window.innerHeight * (0.45 + (idx % 2) * 0.14);
        c.targetX = c.x;
        c.targetY = c.y;
      });
    };
    resize();

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      const mx = e.clientX;
      const my = e.clientY;
      for (const cat of cats) {
        if (Math.hypot(mx - cat.x, my - cat.y) < 56) {
          const act = actionRef.current;
          const gain = act === 'treat' ? 28 : act === 'brush' ? 24 : 18;
          cat.purr = Math.min(100, cat.purr + gain);
          cat.happyTimer = 1.4;
          statsRef.current.score += gain * 5;
          if (act === 'treat' || act === 'brush') {
            statsRef.current.treatsGiven += 1;
            soundEngine.playCatTreat();
          } else {
            soundEngine.playCatPurr();
          }
          toastMessage =
            cat.purr >= 100
              ? `${cat.name} (${cat.personality}) reached Purr Harmony!`
              : `${cat.name} loved the ${act === 'treat' ? 'salmon treat' : act === 'brush' ? 'soft brush' : 'chin scratch'}!`;
          toastTimer = 2.4;

          for (let i = 0; i < 6; i++) {
            hearts.push({
              x: cat.x + (Math.random() - 0.5) * 44,
              y: cat.y - 24,
              vy: 38 + Math.random() * 28,
              life: 1.0,
              text: act === 'treat' ? '★' : '♥',
              color: act === 'treat' ? '#fbbf24' : '#fb7185',
            });
          }
          break;
        }
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '1') setAction('pet');
      else if (e.key === '2') setAction('treat');
      else if (e.key === '3') setAction('brush');
    };

    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown);
    canvas.addEventListener('pointerdown', onPointerDown);

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (!pausedRef.current) {
        elapsed += dt;
        if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);

        const w = window.innerWidth;
        const h = window.innerHeight;

        for (const cat of cats) {
          cat.phase += dt * 2.4;
          cat.happyTimer = Math.max(0, cat.happyTimer - dt);
          const dx = cat.targetX - cat.x;
          const dy = cat.targetY - cat.y;
          const d = Math.hypot(dx, dy);
          if (d < 8) {
            if (Math.random() < 0.012) {
              cat.targetX = w * 0.18 + Math.random() * (w * 0.64);
              cat.targetY = h * 0.36 + Math.random() * (h * 0.34);
            }
          } else {
            cat.x += (dx / d) * 48 * dt;
            cat.y += (dy / d) * 48 * dt;
          }
        }

        for (let i = hearts.length - 1; i >= 0; i--) {
          hearts[i].y -= hearts[i].vy * dt;
          hearts[i].life -= dt * 0.85;
          if (hearts[i].life <= 0) hearts.splice(i, 1);
        }

        statsRef.current.harmonyCats = cats.filter((c) => c.purr >= 100).length;

        hudTimer += dt;
        if (hudTimer >= 0.14) {
          hudTimer = 0;
          const decorCount = decorRef.current.length;
          onHudUpdate({
            primaryLabel: 'Warmth',
            primaryValue: `${statsRef.current.score + decorCount * 150}`,
            secondaryLabel: 'Purr Harmony',
            secondaryValue: `${statsRef.current.harmonyCats} / 3`,
            tertiaryLabel: 'Decor',
            tertiaryValue: `${decorCount} / 2`,
            healthPct: Math.min(100, (cats.reduce((acc, c) => acc + c.purr, 0) / 400) * 100),
            healthText: `Café Cozy Mood · ${statsRef.current.treatsGiven} Treats & Brushes`,
            missionProgress: [
              statsRef.current.harmonyCats >= 3,
              statsRef.current.treatsGiven >= 4,
              decorCount >= 2,
            ],
            toastMessage: toastTimer > 0 ? toastMessage : undefined,
          });
        }
      }

      // Render Cozy Sunlit Cat Café Room
      const w = window.innerWidth;
      const h = window.innerHeight;
      const wallGrad = ctx.createLinearGradient(0, 0, 0, h);
      wallGrad.addColorStop(0, '#2c1e16');
      wallGrad.addColorStop(0.45, '#3b281d');
      wallGrad.addColorStop(0.46, '#291b13');
      wallGrad.addColorStop(1, '#1d130d');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, w, h);

      // Sunlit café window on left
      ctx.fillStyle = '#fef3c7';
      ctx.globalAlpha = 0.18;
      ctx.fillRect(w * 0.08, h * 0.14, w * 0.24, h * 0.26);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 6;
      ctx.strokeRect(w * 0.08, h * 0.14, w * 0.24, h * 0.26);

      // Optional Fairy Lights decor
      if (decorRef.current.includes('lights')) {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.13);
        ctx.quadraticCurveTo(w * 0.5, h * 0.2, w, h * 0.13);
        ctx.stroke();
        for (let i = 1; i < 12; i++) {
          const lx = (w / 12) * i;
          const ly = h * 0.13 + Math.sin((i / 12) * Math.PI) * (h * 0.036);
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Warm oak floor planks
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.08)';
      ctx.lineWidth = 1;
      for (let fy = h * 0.48; fy < h; fy += 34) {
        ctx.beginPath();
        ctx.moveTo(0, fy);
        ctx.lineTo(w, fy);
        ctx.stroke();
      }

      // Plush central café rug
      ctx.fillStyle = decorRef.current.includes('cushions') ? '#7c2d12' : '#4a2c20';
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.62, w * 0.34, h * 0.19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(253, 186, 116, 0.24)';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Matcha Counter decor
      if (decorRef.current.includes('matcha')) {
        ctx.fillStyle = '#5c3a21';
        ctx.beginPath();
        ctx.roundRect(w * 0.68, h * 0.32, 160, 56, 10);
        ctx.fill();
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.arc(w * 0.68 + 50, h * 0.32, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('Matcha Bar', w * 0.68 + 75, h * 0.32 + 32);
      }

      // Draw expressive cats
      for (const cat of cats) {
        const bounce = cat.happyTimer > 0 ? Math.abs(Math.sin(elapsed * 16)) * 7 : Math.sin(cat.phase) * 2;
        ctx.save();
        ctx.translate(cat.x, cat.y - bounce);

        // Soft shadow
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.ellipse(0, 26 + bounce, 28, 9, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wagging tail
        ctx.strokeStyle = cat.fur;
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-20, 8);
        ctx.quadraticCurveTo(-36, -6 + Math.sin(cat.phase * 2) * 8, -28, -22);
        ctx.stroke();

        // Body
        ctx.fillStyle = cat.fur;
        ctx.beginPath();
        ctx.ellipse(0, 8, 25, 19, 0, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.beginPath();
        ctx.arc(10, -14, 18, 0, Math.PI * 2);
        ctx.fill();

        // Ears
        ctx.beginPath();
        ctx.moveTo(-4, -22);
        ctx.lineTo(-2, -39);
        ctx.lineTo(10, -28);
        ctx.moveTo(12, -28);
        ctx.lineTo(24, -39);
        ctx.lineTo(26, -22);
        ctx.fill();

        // Patch accent
        ctx.fillStyle = cat.accent;
        ctx.beginPath();
        ctx.arc(4, -18, 6, 0, Math.PI * 2);
        ctx.fill();

        // Expressive eyes (happy arcs when purring/petted!)
        ctx.strokeStyle = '#0f172a';
        ctx.fillStyle = '#0f172a';
        ctx.lineWidth = 2;
        if (cat.happyTimer > 0 || cat.purr >= 100) {
          ctx.beginPath();
          ctx.arc(4, -13, 3.5, Math.PI, 0);
          ctx.arc(17, -13, 3.5, Math.PI, 0);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(4, -13, 2.5, 0, Math.PI * 2);
          ctx.arc(17, -13, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }

        // Purr progress bar under cat
        ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
        ctx.fillRect(-26, 34 + bounce, 52, 5);
        ctx.fillStyle = cat.purr >= 100 ? '#34d399' : '#fb923c';
        ctx.fillRect(-26, 34 + bounce, 52 * (cat.purr / 100), 5);

        ctx.fillStyle = '#fef3c7';
        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(cat.name, 0, 52 + bounce);
        ctx.restore();
      }

      // Floating hearts & stars
      for (const hrt of hearts) {
        ctx.fillStyle = hrt.color;
        ctx.globalAlpha = Math.max(0, hrt.life);
        ctx.font = '700 18px sans-serif';
        ctx.fillText(hrt.text, hrt.x, hrt.y);
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, [onHudUpdate]);

  const toggleDecor = (id: string) => {
    if (decorUnlocked.includes(id)) return;
    soundEngine.playGardenBloom();
    setDecorUnlocked((prev) => [...prev, id]);
  };

  const handleCompleteCafe = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    soundEngine.playVictory();
    const score = statsRef.current.score + decorUnlocked.length * 150;
    const missionsCompleted =
      (statsRef.current.harmonyCats >= 3 ? 1 : 0) +
      (statsRef.current.treatsGiven >= 4 ? 1 : 0) +
      (decorUnlocked.length >= 2 ? 1 : 0);
    onFinish({
      worldId: 'cat_cafe',
      score,
      durationSec: Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000)),
      missionsCompleted,
      totalMissions: 3,
      rank: missionsCompleted === 3 ? 'S' : statsRef.current.harmonyCats >= 2 ? 'A' : 'B',
      outcome: missionsCompleted >= 2 ? 'victory' : 'complete',
      highlights: [
        `${statsRef.current.harmonyCats} cats reached Purr Harmony`,
        `${statsRef.current.treatsGiven} treats and brush sessions shared`,
        `${decorUnlocked.length} cozy café upgrades unlocked`,
      ],
      unlockedItem: missionsCompleted >= 2 ? 'Nimbus the Cloud Ragdoll Cat' : undefined,
    });
  };

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-pointer select-none touch-none"
        aria-label="Whisker Hearth Cat Cafe Canvas"
      />
      <div className="pointer-events-auto absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-[#1c1512]/95 border border-orange-200/15 rounded-xl p-1.5">
          {([
            ['pet', 'Pet Cat (1)'],
            ['treat', 'Salmon Treat (2)'],
            ['brush', 'Soft Brush (3)'],
          ] as [CafeAction, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setAction(key);
              }}
              className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                action === key
                  ? 'bg-orange-400 text-slate-950'
                  : 'text-orange-100/80 hover:bg-white/10'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {DECOR_ITEMS.map((item) => {
            const placed = decorUnlocked.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleDecor(item.id)}
                disabled={placed}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  placed
                    ? 'bg-emerald-500/20 border-emerald-400/30 text-emerald-200'
                    : 'bg-[#1c1512]/90 border-white/15 text-slate-200 hover:bg-white/10'
                }`}
              >
                {placed ? `${item.label} · Placed` : `+ ${item.label}`}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleCompleteCafe}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-orange-400 text-slate-950 hover:bg-orange-300 whitespace-nowrap"
          >
            Finish Visit
          </button>
        </div>
      </div>
    </div>
  );
};
