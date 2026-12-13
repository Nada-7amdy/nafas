import React, { useEffect, useRef } from 'react';
import { ActiveGameProps } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface Planet {
  id: number;
  name: string;
  x: number;
  y: number;
  r: number;
  color: string;
  ringColor?: string;
  scanned: boolean;
  scanProgress: number;
}

interface Beacon {
  x: number;
  y: number;
  activated: boolean;
}

interface Shard {
  x: number;
  y: number;
  collected: boolean;
  phase: number;
}

interface Asteroid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export const SpaceWorldGame: React.FC<ActiveGameProps> = ({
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
    let shake = 0;

    const held = new Set<string>();
    const justPressed = new Set<string>();

    const ship = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      angle: -Math.PI * 0.5,
      hull: 100,
      invuln: 0,
    };

    const pulseWaves: { x: number; y: number; r: number; maxR: number; alpha: number }[] = [];
    const stars = Array.from({ length: 140 }, () => ({
      x: (Math.random() - 0.5) * 2400,
      y: (Math.random() - 0.5) * 1800,
      size: 0.8 + Math.random() * 2,
      depth: 0.25 + Math.random() * 0.75,
    }));

    const planets: Planet[] = [
      { id: 1, name: 'Vespera Prime', x: -380, y: -240, r: 52, color: '#38bdf8', ringColor: '#bae6fd', scanned: false, scanProgress: 0 },
      { id: 2, name: 'Amber Halo', x: 430, y: -260, r: 44, color: '#f59e0b', scanned: false, scanProgress: 0 },
      { id: 3, name: 'Celestia IV', x: 460, y: 310, r: 58, color: '#a78bfa', ringColor: '#ddd6fe', scanned: false, scanProgress: 0 },
      { id: 4, name: 'Borealis Verge', x: -420, y: 290, r: 48, color: '#34d399', scanned: false, scanProgress: 0 },
    ];

    const beacons: Beacon[] = [
      { x: 0, y: -420, activated: false },
      { x: 0, y: 420, activated: false },
    ];

    const shards: Shard[] = Array.from({ length: 14 }, (_, idx) => {
      const a = (idx / 14) * Math.PI * 2;
      const dist = 190 + (idx % 3) * 125;
      return {
        x: Math.cos(a) * dist,
        y: Math.sin(a) * dist,
        collected: false,
        phase: idx * 0.6,
      };
    });

    const asteroids: Asteroid[] = Array.from({ length: 10 }, (_, idx) => {
      const a = (idx / 10) * Math.PI * 2 + 0.4;
      return {
        x: Math.cos(a) * 340,
        y: Math.sin(a) * 270,
        vx: (Math.random() - 0.5) * 48,
        vy: (Math.random() - 0.5) * 48,
        r: 15 + Math.random() * 14,
      };
    });

    let score = 0;
    let scannedCount = 0;
    let activatedBeacons = 0;
    let shardsCollected = 0;
    let toastMessage = `${experience.heroName}: Chart the 4 planets & awaken 2 beacons`;
    let toastTimer = 3.2;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const completeVoyage = (outcome: 'victory' | 'complete' | 'ended') => {
      if (finished) return;
      finished = true;
      if (outcome === 'victory') soundEngine.playVictory();
      const missionsCompleted =
        (scannedCount >= 4 ? 1 : 0) +
        (activatedBeacons >= 2 ? 1 : 0) +
        (shardsCollected >= 10 ? 1 : 0);
      const rank =
        missionsCompleted === 3 ? 'S' : scannedCount >= 3 ? 'A' : score >= 900 ? 'B' : 'C';
      onFinish({
        worldId: 'space',
        score,
        durationSec: Math.round(elapsed),
        missionsCompleted,
        totalMissions: 3,
        rank,
        outcome,
        highlights: [
          `${scannedCount} / 4 uncharted worlds cataloged`,
          `${activatedBeacons} / 2 cosmic beacons awakened`,
          `${shardsCollected} starlight shards recovered`,
        ],
        unlockedItem: outcome === 'victory' ? 'Nebula Cartographer Emblem' : undefined,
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
        pointerDy = -1;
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
        ship.invuln = Math.max(0, ship.invuln - dt);
        shake = Math.max(0, shake - dt * 28);

        let ax = pointerActive ? pointerDx : 0;
        let ay = pointerActive ? pointerDy : 0;
        if (held.has('w') || held.has('arrowup')) ay -= 1;
        if (held.has('s') || held.has('arrowdown')) ay += 1;
        if (held.has('a') || held.has('arrowleft')) ax -= 1;
        if (held.has('d') || held.has('arrowright')) ax += 1;

        const boost = held.has('shift') ? 1.55 : 1;
        const mag = Math.hypot(ax, ay);
        if (mag > 0) {
          ax /= mag;
          ay /= mag;
          ship.vx += ax * 480 * boost * dt;
          ship.vy += ay * 480 * boost * dt;
          ship.angle = Math.atan2(ay, ax);
        }

        ship.vx *= Math.pow(0.24, dt);
        ship.vy *= Math.pow(0.24, dt);
        ship.x = Math.max(-720, Math.min(720, ship.x + ship.vx * dt));
        ship.y = Math.max(-560, Math.min(560, ship.y + ship.vy * dt));

        // Scan Pulse (Space)
        if (justPressed.has(' ')) {
          soundEngine.playSpaceScan();
          pulseWaves.push({ x: ship.x, y: ship.y, r: 16, maxR: 230, alpha: 1 });

          for (const pl of planets) {
            if (!pl.scanned && Math.hypot(pl.x - ship.x, pl.y - ship.y) < pl.r + 165) {
              pl.scanned = true;
              scannedCount += 1;
              score += 280;
              soundEngine.playSpaceCollect();
              toastMessage = `Discovered ${pl.name}! +280`;
              toastTimer = 2.2;
            }
          }
          for (const b of beacons) {
            if (!b.activated && Math.hypot(b.x - ship.x, b.y - ship.y) < 175) {
              b.activated = true;
              activatedBeacons += 1;
              score += 320;
              soundEngine.playSpaceCollect();
              toastMessage = 'Ancient Star Beacon awakened! +320';
              toastTimer = 2.2;
            }
          }
          // Pulse gently pushes nearby asteroids
          for (const ast of asteroids) {
            const dx = ast.x - ship.x;
            const dy = ast.y - ship.y;
            const d = Math.hypot(dx, dy) || 1;
            if (d < 200) {
              ast.vx += (dx / d) * 160;
              ast.vy += (dy / d) * 160;
            }
          }
        }

        // Collect starlight shards
        for (const sh of shards) {
          if (!sh.collected && Math.hypot(sh.x - ship.x, sh.y - ship.y) < 34) {
            sh.collected = true;
            shardsCollected += 1;
            score += 80;
            soundEngine.playSpaceCollect();
          }
        }

        // Asteroids drift & bounce
        for (const ast of asteroids) {
          ast.x += ast.vx * dt;
          ast.y += ast.vy * dt;
          if (ast.x < -700 || ast.x > 700) ast.vx *= -1;
          if (ast.y < -540 || ast.y > 540) ast.vy *= -1;
          if (ship.invuln <= 0 && Math.hypot(ast.x - ship.x, ast.y - ship.y) < ast.r + 14) {
            ship.hull = Math.max(0, ship.hull - 16);
            ship.invuln = 1.0;
            shake = 10;
            soundEngine.playHeavyImpact();
            if (ship.hull <= 0) completeVoyage('ended');
          }
        }

        for (let i = pulseWaves.length - 1; i >= 0; i--) {
          const pw = pulseWaves[i];
          pw.r += 340 * dt;
          pw.alpha = Math.max(0, 1 - pw.r / pw.maxR);
          if (pw.r >= pw.maxR) pulseWaves.splice(i, 1);
        }

        if (scannedCount >= 4 && activatedBeacons >= 2) {
          completeVoyage('victory');
        }

        hudTimer += dt;
        if (hudTimer >= 0.12) {
          hudTimer = 0;
          onHudUpdate({
            primaryLabel: 'Score',
            primaryValue: `${score}`,
            secondaryLabel: 'Planets',
            secondaryValue: `${scannedCount} / 4`,
            tertiaryLabel: 'Shards',
            tertiaryValue: `${shardsCollected} / 10`,
            healthPct: ship.hull,
            healthText: `Hull Integrity ${ship.hull}%`,
            missionProgress: [
              scannedCount >= 4,
              activatedBeacons >= 2,
              shardsCollected >= 10,
            ],
            toastMessage: toastTimer > 0 ? toastMessage : undefined,
          });
        }
      }

      justPressed.clear();

      // Render Cosmic Sector centered on Ship Camera
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.8);
      bg.addColorStop(0, '#0d1833');
      bg.addColorStop(0.55, '#070b18');
      bg.addColorStop(1, '#03050c');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Parallax starfield
      for (const st of stars) {
        const sx = ((st.x - ship.x * st.depth) % w + w * 1.5) % w;
        const sy = ((st.y - ship.y * st.depth) % h + h * 1.5) % h;
        ctx.fillStyle = `rgba(226, 232, 240, ${0.35 + st.depth * 0.55})`;
        ctx.beginPath();
        ctx.arc(sx, sy, st.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // World space camera transform
      ctx.save();
      ctx.translate(w * 0.5 - ship.x, h * 0.5 - ship.y);

      // Sector boundary ring
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-720, -560, 1440, 1120);

      // Planets
      for (const pl of planets) {
        const g = ctx.createRadialGradient(pl.x - pl.r * 0.3, pl.y - pl.r * 0.3, 4, pl.x, pl.y, pl.r * 1.6);
        g.addColorStop(0, `${pl.color}55`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r * 1.6, 0, Math.PI * 2);
        ctx.fill();

        if (pl.ringColor) {
          ctx.strokeStyle = pl.ringColor;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(pl.x, pl.y, pl.r * 1.7, pl.r * 0.45, -0.35, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = pl.color;
        ctx.beginPath();
        ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pl.scanned ? '#34d399' : '#e2e8f0';
        ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(pl.scanned ? `${pl.name} · Charted` : `${pl.name} (Space to Scan)`, pl.x, pl.y + pl.r + 22);
      }

      // Cosmic Beacons
      for (const b of beacons) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(elapsed * 0.8);
        ctx.strokeStyle = b.activated ? '#34d399' : '#f59e0b';
        ctx.lineWidth = 3;
        ctx.strokeRect(-18, -18, 36, 36);
        ctx.fillStyle = b.activated ? '#34d399' : '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Starlight Shards
      for (const sh of shards) {
        if (sh.collected) continue;
        const bob = Math.sin(elapsed * 3.5 + sh.phase) * 4;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(sh.x, sh.y - 10 + bob);
        ctx.lineTo(sh.x + 8, sh.y + bob);
        ctx.lineTo(sh.x, sh.y + 10 + bob);
        ctx.lineTo(sh.x - 8, sh.y + bob);
        ctx.closePath();
        ctx.fill();
      }

      // Asteroids
      for (const ast of asteroids) {
        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ast.x, ast.y, ast.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Scan Pulse Waves
      for (const pw of pulseWaves) {
        ctx.strokeStyle = `rgba(56, 189, 248, ${pw.alpha})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pw.x, pw.y, pw.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Player Starship
      ctx.save();
      ctx.translate(ship.x, ship.y);
      ctx.rotate(ship.angle);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.moveTo(20, 0);
      ctx.lineTo(-14, -12);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(3, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.restore(); // end world camera

      // Mini-compass indicators toward nearest unscanned planet
      const target = planets.find((p) => !p.scanned) || beacons.find((b) => !b.activated);
      if (target) {
        const ang = Math.atan2(target.y - ship.y, target.x - ship.x);
        const ix = w * 0.5 + Math.cos(ang) * 76;
        const iy = h * 0.5 + Math.sin(ang) * 76;
        ctx.save();
        ctx.translate(ix, iy);
        ctx.rotate(ang);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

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
        aria-label="Astral Drift Space Exploration Canvas"
      />
      <div className="md:hidden pointer-events-auto absolute bottom-5 right-5 flex items-center gap-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
            setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' })), 80);
          }}
          className="px-4 py-2.5 rounded-xl bg-sky-500/25 border border-sky-400/50 text-xs font-semibold text-sky-100 active:bg-sky-500/40"
        >
          Scan Pulse
        </button>
      </div>
    </div>
  );
};
