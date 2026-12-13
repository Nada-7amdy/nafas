import React, { useEffect, useRef } from 'react';
import { ActiveGameProps } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface Relic {
  id: number;
  name: string;
  x: number;
  y: number;
  revealed: boolean;
  collected: boolean;
  color: string;
}

interface Creature {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: 'jelly' | 'manta';
  phase: number;
  met: boolean;
  color: string;
}

export const DeepSeaWorldGame: React.FC<ActiveGameProps> = ({
  experience,
  paused,
  onHudUpdate,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudTimer = 0;
    let finished = false;

    const held = new Set<string>();
    const justPressed = new Set<string>();

    const sub = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      oxygen: 100,
    };

    const sonarWaves: { x: number; y: number; r: number; maxR: number }[] = [];
    const bubbles: { x: number; y: number; r: number; speed: number }[] = Array.from(
      { length: 40 },
      () => ({
        x: (Math.random() - 0.5) * 1600,
        y: (Math.random() - 0.5) * 1100,
        r: 1.5 + Math.random() * 3.5,
        speed: 18 + Math.random() * 26,
      }),
    );

    const relics: Relic[] = [
      { id: 1, name: 'Sunken Astrolabe', x: -340, y: 180, revealed: false, collected: false, color: '#fbbf24' },
      { id: 2, name: 'Luminous Amphora', x: 320, y: 210, revealed: false, collected: false, color: '#2dd4bf' },
      { id: 3, name: 'Coral Crown', x: -420, y: -170, revealed: false, collected: false, color: '#fb7185' },
      { id: 4, name: 'Abyssal Pearl', x: 420, y: -190, revealed: false, collected: false, color: '#38bdf8' },
      { id: 5, name: 'Trench Compass', x: 10, y: 310, revealed: false, collected: false, color: '#a78bfa' },
    ];

    const creatures: Creature[] = [
      { x: -210, y: -90, vx: 22, vy: 8, type: 'manta', phase: 0, met: false, color: '#38bdf8' },
      { x: 240, y: -120, vx: -18, vy: 11, type: 'jelly', phase: 1.2, met: false, color: '#f472b6' },
      { x: -160, y: 230, vx: 20, vy: -9, type: 'jelly', phase: 2.3, met: false, color: '#2dd4bf' },
      { x: 260, y: 120, vx: -26, vy: -7, type: 'manta', phase: 3.1, met: false, color: '#818cf8' },
    ];

    let score = 0;
    let sonarCount = 0;
    let relicsFound = 0;
    let creaturesMet = 0;
    let toastMessage = `${experience.heroName}: Press Space to pulse sonar and reveal sunken relics`;
    let toastTimer = 3.5;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const finishDive = (outcome: 'victory' | 'complete' | 'ended') => {
      if (finished) return;
      finished = true;
      if (outcome === 'victory') soundEngine.playVictory();
      const missionsCompleted =
        (sonarCount >= 3 ? 1 : 0) +
        (relicsFound >= 5 ? 1 : 0) +
        (creaturesMet >= 4 ? 1 : 0);
      const rank =
        missionsCompleted === 3 ? 'S' : relicsFound >= 4 ? 'A' : score >= 750 ? 'B' : 'C';
      onFinish({
        worldId: 'deep_sea',
        score,
        durationSec: Math.round(elapsed),
        missionsCompleted,
        totalMissions: 3,
        rank,
        outcome,
        highlights: [
          `${relicsFound} / 5 sunken relics recovered`,
          `${creaturesMet} / 4 bioluminescent creatures greeted`,
          `${sonarCount} sonar echoes cast into the trench`,
        ],
        unlockedItem: outcome === 'victory' ? 'Bioluminescent Reef Lantern' : undefined,
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (!held.has(k)) justPressed.add(k);
      held.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      held.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      held.clear();
      justPressed.clear();
    };

    let pointerActive = false;
    let pointerDx = 0;
    let pointerDy = 0;

    const updatePointerVector = (clientX: number, clientY: number) => {
      const cx = window.innerWidth * 0.5;
      const cy = window.innerHeight * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > 12) {
        pointerDx = dx / dist;
        pointerDy = dy / dist;
      } else {
        pointerDx = 0;
        pointerDy = 1;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerActive = true;
      updatePointerVector(e.clientX, e.clientY);
      justPressed.add(' ');
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!pointerActive) return;
      updatePointerVector(e.clientX, e.clientY);
    };
    const onPointerUp = () => {
      pointerActive = false;
      pointerDx = 0;
      pointerDy = 0;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (!pausedRef.current && !finished) {
        elapsed += dt;
        if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);

        let ix = pointerActive ? pointerDx : 0;
        let iy = pointerActive ? pointerDy : 0;
        if (held.has('w') || held.has('arrowup')) iy -= 1;
        if (held.has('s') || held.has('arrowdown')) iy += 1;
        if (held.has('a') || held.has('arrowleft')) ix -= 1;
        if (held.has('d') || held.has('arrowright')) ix += 1;
        const mag = Math.hypot(ix, iy);
        if (mag > 0) {
          ix /= mag;
          iy /= mag;
          if (ix !== 0) sub.facing = ix > 0 ? 1 : -1;
        }

        sub.vx += (ix * 235 - sub.vx) * Math.min(1, dt * 6);
        sub.vy += (iy * 215 - sub.vy) * Math.min(1, dt * 6);
        sub.x = Math.max(-560, Math.min(560, sub.x + sub.vx * dt));
        sub.y = Math.max(-340, Math.min(390, sub.y + sub.vy * dt));

        // Sonar Ping (Space)
        if (justPressed.has(' ')) {
          sonarCount += 1;
          soundEngine.playDeepSonar();
          sonarWaves.push({ x: sub.x, y: sub.y, r: 16, maxR: 380 });
          for (const rel of relics) {
            if (!rel.revealed && Math.hypot(rel.x - sub.x, rel.y - sub.y) < 380) {
              rel.revealed = true;
              score += 50;
              toastMessage = `Sonar echo detected: ${rel.name}`;
              toastTimer = 2.0;
            }
          }
        }

        // Collect relics on proximity
        for (const rel of relics) {
          if (!rel.collected && Math.hypot(rel.x - sub.x, rel.y - sub.y) < 42) {
            rel.revealed = true;
            rel.collected = true;
            relicsFound += 1;
            score += 240;
            sub.oxygen = Math.min(100, sub.oxygen + 18);
            soundEngine.playDeepRelic();
            toastMessage = `Recovered ${rel.name}! +240`;
            toastTimer = 2.2;
          }
        }

        // Creatures glide gently
        for (const cr of creatures) {
          cr.phase += dt * 2.2;
          cr.x += cr.vx * dt;
          cr.y += (cr.vy + Math.sin(cr.phase) * 14) * dt;
          if (cr.x < -520 || cr.x > 520) cr.vx *= -1;
          if (cr.y < -300 || cr.y > 320) cr.vy *= -1;

          if (!cr.met && Math.hypot(cr.x - sub.x, cr.y - sub.y) < 76) {
            cr.met = true;
            creaturesMet += 1;
            score += 140;
            soundEngine.playGardenBloom();
            toastMessage = `Encountered bioluminescent ${cr.type === 'manta' ? 'Manta Ray' : 'Moon Jelly'}! +140`;
            toastTimer = 2.0;
          }
        }

        for (const b of bubbles) {
          b.y -= b.speed * dt;
          if (b.y < -480) b.y = 480;
        }

        for (let i = sonarWaves.length - 1; i >= 0; i--) {
          sonarWaves[i].r += 290 * dt;
          if (sonarWaves[i].r >= sonarWaves[i].maxR) sonarWaves.splice(i, 1);
        }

        if (relicsFound >= 5) {
          finishDive('victory');
        }

        hudTimer += dt;
        if (hudTimer >= 0.12) {
          hudTimer = 0;
          const depth = Math.round(180 + (sub.y + 340) * 1.4);
          onHudUpdate({
            primaryLabel: 'Score',
            primaryValue: `${score}`,
            secondaryLabel: 'Relics',
            secondaryValue: `${relicsFound} / 5`,
            tertiaryLabel: 'Depth',
            tertiaryValue: `${depth}m`,
            healthPct: Math.min(100, (relicsFound / 5) * 100),
            healthText: `Bioluminescent Encounters ${creaturesMet}/4`,
            missionProgress: [
              sonarCount >= 3,
              relicsFound >= 5,
              creaturesMet >= 4,
            ],
            toastMessage: toastTimer > 0 ? toastMessage : undefined,
          });
        }
      }

      justPressed.clear();

      // Render Abyssal Glow underwater scene
      const w = window.innerWidth;
      const h = window.innerHeight;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#072236');
      bg.addColorStop(0.55, '#041424');
      bg.addColorStop(1, '#020912');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Volumetric ocean surface caustics shafts
      for (let i = 0; i < 4; i++) {
        const sx = w * (0.18 + i * 0.22) + Math.sin(elapsed * 0.4 + i) * 30;
        const beam = ctx.createLinearGradient(sx, 0, sx + 90, h * 0.72);
        beam.addColorStop(0, 'rgba(45, 212, 191, 0.11)');
        beam.addColorStop(1, 'rgba(45, 212, 191, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(sx - 35, 0);
        ctx.lineTo(sx + 35, 0);
        ctx.lineTo(sx + 140, h * 0.78);
        ctx.lineTo(sx - 40, h * 0.78);
        ctx.closePath();
        ctx.fill();
      }

      ctx.save();
      ctx.translate(w * 0.5 - sub.x * 0.65, h * 0.5 - sub.y * 0.65);

      // Seabed silhouette ridge
      ctx.fillStyle = '#030d18';
      ctx.beginPath();
      ctx.moveTo(-760, 440);
      for (let rx = -760; rx <= 760; rx += 95) {
        ctx.lineTo(rx, 355 + Math.sin(rx * 0.012) * 32);
      }
      ctx.lineTo(760, 520);
      ctx.lineTo(-760, 520);
      ctx.closePath();
      ctx.fill();

      // Rising bubbles
      for (const b of bubbles) {
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Sonar ripples
      for (const sw of sonarWaves) {
        const alpha = Math.max(0, 1 - sw.r / sw.maxR);
        ctx.strokeStyle = `rgba(45, 212, 191, ${alpha * 0.75})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Marine creatures
      for (const cr of creatures) {
        ctx.save();
        ctx.translate(cr.x, cr.y);
        const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, 46);
        halo.addColorStop(0, `${cr.color}55`);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, 46, 0, Math.PI * 2);
        ctx.fill();

        if (cr.type === 'jelly') {
          ctx.fillStyle = cr.color;
          ctx.beginPath();
          ctx.arc(0, 0, 16, Math.PI, 0);
          ctx.fill();
          ctx.strokeStyle = `${cr.color}aa`;
          ctx.lineWidth = 2;
          for (let t = -10; t <= 10; t += 5) {
            ctx.beginPath();
            ctx.moveTo(t, 0);
            ctx.quadraticCurveTo(t + Math.sin(cr.phase + t) * 5, 16, t, 30);
            ctx.stroke();
          }
        } else {
          const wing = Math.sin(cr.phase * 1.4) * 8;
          ctx.fillStyle = cr.color;
          ctx.beginPath();
          ctx.moveTo(22, 0);
          ctx.quadraticCurveTo(0, -24 + wing, -18, -4);
          ctx.lineTo(-30, 0);
          ctx.lineTo(-18, 4);
          ctx.quadraticCurveTo(0, 24 - wing, 22, 0);
          ctx.fill();
        }
        ctx.restore();
      }

      // Sunken relics
      for (const rel of relics) {
        if (rel.collected) continue;
        const dist = Math.hypot(rel.x - sub.x, rel.y - sub.y);
        const visible = rel.revealed || dist < 130;
        if (!visible) continue;

        ctx.save();
        ctx.translate(rel.x, rel.y);
        const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 36);
        glow.addColorStop(0, `${rel.color}88`);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = rel.color;
        ctx.beginPath();
        ctx.moveTo(0, -13);
        ctx.lineTo(12, 0);
        ctx.lineTo(0, 13);
        ctx.lineTo(-12, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#e2e8f0';
        ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(rel.name, 0, 27);
        ctx.restore();
      }

      // Bathysphere Submersible + headlight cone
      ctx.save();
      ctx.translate(sub.x, sub.y);
      ctx.scale(sub.facing, 1);

      const cone = ctx.createLinearGradient(18, 0, 220, 0);
      cone.addColorStop(0, 'rgba(254, 249, 195, 0.35)');
      cone.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(18, -6);
      ctx.lineTo(220, -78);
      ctx.lineTo(220, 78);
      ctx.lineTo(18, 6);
      ctx.closePath();
      ctx.fill();

      // Hull
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glass viewport
      ctx.fillStyle = '#bae6fd';
      ctx.beginPath();
      ctx.arc(10, -1, 8, 0, Math.PI * 2);
      ctx.fill();

      // Fin
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-30, -5, 7, 10);
      ctx.restore();

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  }, [experience.heroName, onFinish, onHudUpdate]);

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="block w-full h-full select-none touch-none"
        aria-label="Abyssal Glow Deep-Sea Exploration Canvas"
      />
      <div className="md:hidden pointer-events-auto absolute bottom-5 right-5 flex items-center gap-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
            setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' })), 80);
          }}
          className="px-4 py-2.5 rounded-xl bg-teal-500/25 border border-teal-400/50 text-xs font-semibold text-teal-100 active:bg-teal-500/40"
        >
          Sonar Ping
        </button>
      </div>
    </div>
  );
};
