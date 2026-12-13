import React, { useEffect, useRef, useState } from 'react';
import { ActiveGameProps } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

const CAR_PAINTS = [
  { name: 'Cobalt GT', body: '#0ea5e9', stripe: '#f59e0b' },
  { name: 'Solar Amber', body: '#f59e0b', stripe: '#fef3c7' },
  { name: 'Crimson Apex', body: '#f43f5e', stripe: '#38bdf8' },
];

interface RivalCar {
  id: number;
  lane: number; // -1 to 1
  z: number; // distance ahead 0..1
  speed: number;
  color: string;
  passed: boolean;
}

interface SpeedGate {
  id: number;
  lane: number;
  z: number;
  collected: boolean;
}

export const RacingWorldGame: React.FC<ActiveGameProps> = ({
  experience,
  paused,
  onHudUpdate,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const [paintIdx, setPaintIdx] = useState(0);
  const paintIdxRef = useRef(0);
  paintIdxRef.current = paintIdx;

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
    let nextId = 1;

    const held = new Set<string>();
    const justPressed = new Set<string>();

    const car = {
      lane: 0, // -1.1 to 1.1
      steerVel: 0,
      speed: 175, // km/h
      nitro: 100,
      nitroActive: false,
      distance: 0, // meters
      score: 0,
      overtakes: 0,
      gates: 0,
    };

    const FINISH_DISTANCE = 5400;
    const TIME_LIMIT = 68;

    const rivals: RivalCar[] = [];
    const gates: SpeedGate[] = [];
    const rivalColors = ['#fb7185', '#a78bfa', '#34d399', '#fbbf24'];
    let spawnRivalTimer = 0.8;
    let spawnGateTimer = 1.6;
    let toastMessage = `${experience.heroName} hits the Coastal Express`;
    let toastTimer = 2.6;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const finishRace = (outcome: 'victory' | 'complete' | 'ended') => {
      if (finished) return;
      finished = true;
      if (outcome === 'victory') soundEngine.playVictory();
      const missionsCompleted =
        (car.overtakes >= 8 ? 1 : 0) +
        (car.gates >= 5 ? 1 : 0) +
        (car.distance >= FINISH_DISTANCE ? 1 : 0);
      const rank =
        missionsCompleted === 3
          ? 'S'
          : outcome === 'victory'
            ? 'A'
            : car.score >= 1200
              ? 'B'
              : 'C';
      onFinish({
        worldId: 'racing',
        score: Math.round(car.score),
        durationSec: Math.round(elapsed),
        missionsCompleted,
        totalMissions: 3,
        rank,
        outcome,
        highlights: [
          `${car.overtakes} rival racers overtaken`,
          `${car.gates} luminous speed gates cleared`,
          `${Math.round(car.distance)}m coastal expressway covered`,
        ],
        unlockedItem: outcome === 'victory' ? 'Hyperion Carbon Aero Kit' : undefined,
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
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

    let pointerSteer = 0;

    const onPointerDown = (e: PointerEvent) => {
      pointerSteer = e.clientX < window.innerWidth * 0.5 ? -1 : 1;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (pointerSteer === 0) return;
      pointerSteer = e.clientX < window.innerWidth * 0.5 ? -1 : 1;
    };
    const onPointerUp = () => {
      pointerSteer = 0;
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
        shake = Math.max(0, shake - dt * 30);

        const curve = Math.sin(elapsed * 0.55) * 0.55 + Math.cos(elapsed * 0.28) * 0.35;

        // Steering (Keyboard + Touch Left/Right screen halves)
        let steerInput = pointerSteer;
        if (held.has('a') || held.has('arrowleft')) steerInput -= 1;
        if (held.has('d') || held.has('arrowright')) steerInput += 1;
        car.steerVel += (steerInput * 2.15 - car.steerVel) * Math.min(1, dt * 11);
        car.lane += (car.steerVel - curve * 0.32) * dt;
        car.lane = Math.max(-1.05, Math.min(1.05, car.lane));

        // Nitro boost
        const wantsNitro = (held.has(' ') || held.has('shift')) && car.nitro > 4;
        if (wantsNitro && !car.nitroActive) {
          soundEngine.playRacingNitro();
        }
        car.nitroActive = wantsNitro;

        const braking = held.has('s') || held.has('arrowdown');
        const targetSpeed = car.nitroActive ? 328 : braking ? 135 : 238;
        if (car.nitroActive) {
          car.nitro = Math.max(0, car.nitro - 28 * dt);
        } else {
          car.nitro = Math.min(100, car.nitro + 11 * dt);
        }

        // Slight off-shoulder drag
        const shoulderPenalty = Math.abs(car.lane) > 0.94 ? 0.82 : 1;
        car.speed += (targetSpeed * shoulderPenalty - car.speed) * Math.min(1, dt * 4.5);

        const metersStep = (car.speed / 3.6) * 1.45 * dt;
        car.distance += metersStep;
        car.score += metersStep * (car.nitroActive ? 1.8 : 1.0);

        // Spawn rivals
        spawnRivalTimer -= dt;
        if (spawnRivalTimer <= 0 && rivals.length < 5) {
          rivals.push({
            id: nextId++,
            lane: (Math.floor(Math.random() * 3) - 1) * 0.62,
            z: 1.0,
            speed: 115 + Math.random() * 55,
            color: rivalColors[nextId % rivalColors.length],
            passed: false,
          });
          spawnRivalTimer = 0.95 + Math.random() * 0.7;
        }

        // Spawn speed gates
        spawnGateTimer -= dt;
        if (spawnGateTimer <= 0 && gates.length < 2) {
          gates.push({
            id: nextId++,
            lane: (Math.random() - 0.5) * 1.3,
            z: 1.0,
            collected: false,
          });
          spawnGateTimer = 3.1;
        }

        // Update rivals
        for (let i = rivals.length - 1; i >= 0; i--) {
          const rv = rivals[i];
          const relSpeed = Math.max(40, car.speed - rv.speed);
          rv.z -= (relSpeed / 390) * dt;

          if (!rv.passed && rv.z < 0.13) {
            const laneDiff = Math.abs(rv.lane - car.lane);
            if (laneDiff < 0.27 && rv.z > 0.02) {
              // Collision bump
              rv.passed = true;
              car.speed = Math.max(105, car.speed - 75);
              shake = 13;
              soundEngine.playRacingBump();
              toastMessage = 'Clipped rival bumper!';
              toastTimer = 1.2;
            } else if (rv.z <= 0.04) {
              rv.passed = true;
              car.overtakes += 1;
              car.score += 130;
              car.nitro = Math.min(100, car.nitro + 12);
              toastMessage = `Clean Overtake #${car.overtakes} · +130`;
              toastTimer = 1.1;
            }
          }
          if (rv.z < -0.1) rivals.splice(i, 1);
        }

        // Update speed gates
        for (let i = gates.length - 1; i >= 0; i--) {
          const g = gates[i];
          g.z -= (car.speed / 360) * dt;
          if (!g.collected && g.z < 0.13 && g.z > 0.01) {
            if (Math.abs(g.lane - car.lane) < 0.38) {
              g.collected = true;
              car.gates += 1;
              car.score += 220;
              car.nitro = Math.min(100, car.nitro + 30);
              soundEngine.playRacingGate();
              toastMessage = 'Speed Gate Boost! +220';
              toastTimer = 1.2;
            }
          }
          if (g.z < -0.1) gates.splice(i, 1);
        }

        if (car.distance >= FINISH_DISTANCE) {
          car.score += 650;
          finishRace('victory');
        } else if (elapsed >= TIME_LIMIT) {
          finishRace('complete');
        }

        hudTimer += dt;
        if (hudTimer >= 0.1) {
          hudTimer = 0;
          onHudUpdate({
            primaryLabel: 'Speed',
            primaryValue: `${Math.round(car.speed)} km/h`,
            secondaryLabel: 'Distance',
            secondaryValue: `${Math.min(100, Math.round((car.distance / FINISH_DISTANCE) * 100))}%`,
            tertiaryLabel: 'Clock',
            tertiaryValue: `${Math.max(0, Math.ceil(TIME_LIMIT - elapsed))}s`,
            healthPct: car.nitro,
            healthText: `Nitro ${Math.round(car.nitro)}% · Overtakes ${car.overtakes}`,
            missionProgress: [
              car.overtakes >= 8,
              car.gates >= 5,
              car.distance >= FINISH_DISTANCE,
            ],
            toastMessage: toastTimer > 0 ? toastMessage : undefined,
          });
        }
      }

      justPressed.clear();

      // Render Pseudo-3D Coastal Neon Highway
      const w = window.innerWidth;
      const h = window.innerHeight;
      const horizonY = h * 0.43;
      const curve = Math.sin(elapsed * 0.55) * 0.55 + Math.cos(elapsed * 0.28) * 0.35;

      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // Deep night sky
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, '#040814');
      sky.addColorStop(0.65, '#0c1b33');
      sky.addColorStop(1, '#1e3a5f');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizonY + 4);

      // Coastal skyline silhouettes with glowing windows
      const skylineShift = -curve * 90 - car.lane * 28;
      ctx.fillStyle = '#071122';
      for (let i = -2; i < 22; i++) {
        const bx = i * (w / 18) + skylineShift;
        const bh = 42 + ((i * 53) % 95);
        const bw = w / 18 - 6;
        ctx.fillRect(bx, horizonY - bh, bw, bh);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(56, 189, 248, 0.45)' : 'rgba(251, 191, 36, 0.38)';
        for (let wy = horizonY - bh + 8; wy < horizonY - 8; wy += 14) {
          ctx.fillRect(bx + 6, wy, bw - 12, 3);
        }
        ctx.fillStyle = '#071122';
      }

      // Ocean dark water strip
      ctx.fillStyle = '#071324';
      ctx.fillRect(0, horizonY, w, h - horizonY);

      // Road perspective strips
      const strips = 54;
      const roadPhase = (car.distance * 0.14) % 2;

      for (let i = strips; i >= 1; i--) {
        const z1 = i / strips;
        const z2 = (i - 1) / strips;
        const p1 = Math.pow(1 - z1, 1.85);
        const p2 = Math.pow(1 - z2, 1.85);

        const y1 = horizonY + p1 * (h - horizonY);
        const y2 = horizonY + p2 * (h - horizonY);

        const roadW1 = 44 + p1 * (w * 0.78);
        const roadW2 = 44 + p2 * (w * 0.78);

        const cx1 = w * 0.5 + curve * Math.pow(z1, 1.7) * 260 - car.lane * p1 * 190;
        const cx2 = w * 0.5 + curve * Math.pow(z2, 1.7) * 260 - car.lane * p2 * 190;

        const stripeAlt = Math.floor(i * 0.4 + roadPhase * 2) % 2 === 0;

        // Asphalt polygon
        ctx.fillStyle = stripeAlt ? '#111827' : '#162033';
        ctx.beginPath();
        ctx.moveTo(cx1 - roadW1 * 0.5, y1);
        ctx.lineTo(cx1 + roadW1 * 0.5, y1);
        ctx.lineTo(cx2 + roadW2 * 0.5, y2);
        ctx.lineTo(cx2 - roadW2 * 0.5, y2);
        ctx.closePath();
        ctx.fill();

        // Warm amber & cyan guardrails
        ctx.fillStyle = stripeAlt ? '#f59e0b' : '#0ea5e9';
        const railW1 = Math.max(2, roadW1 * 0.025);
        const railW2 = Math.max(2, roadW2 * 0.025);
        ctx.beginPath();
        ctx.moveTo(cx1 - roadW1 * 0.5 - railW1, y1);
        ctx.lineTo(cx1 - roadW1 * 0.5, y1);
        ctx.lineTo(cx2 - roadW2 * 0.5, y2);
        ctx.lineTo(cx2 - roadW2 * 0.5 - railW2, y2);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(cx1 + roadW1 * 0.5, y1);
        ctx.lineTo(cx1 + roadW1 * 0.5 + railW1, y1);
        ctx.lineTo(cx2 + roadW2 * 0.5 + railW2, y2);
        ctx.lineTo(cx2 + roadW2 * 0.5, y2);
        ctx.closePath();
        ctx.fill();

        // Lane dashes
        if (stripeAlt) {
          ctx.strokeStyle = 'rgba(226, 232, 240, 0.34)';
          ctx.lineWidth = Math.max(1, p2 * 4);
          [-0.17, 0.17].forEach((offset) => {
            ctx.beginPath();
            ctx.moveTo(cx1 + roadW1 * offset, y1);
            ctx.lineTo(cx2 + roadW2 * offset, y2);
            ctx.stroke();
          });
        }
      }

      // Helper to project road (lane, z) to screen coordinates
      const project = (lane: number, z: number) => {
        const p = Math.pow(Math.max(0, 1 - z), 1.85);
        const y = horizonY + p * (h - horizonY);
        const roadW = 44 + p * (w * 0.78);
        const cx = w * 0.5 + curve * Math.pow(Math.max(0, z), 1.7) * 260 - car.lane * p * 190;
        return {
          x: cx + lane * (roadW * 0.34),
          y,
          scale: Math.max(0.12, p),
        };
      };

      // Draw Speed Gates
      for (const g of gates) {
        if (g.collected || g.z <= 0) continue;
        const pos = project(g.lane, g.z);
        const gw = 110 * pos.scale;
        const gh = 86 * pos.scale;
        ctx.save();
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = Math.max(2, 6 * pos.scale);
        ctx.beginPath();
        ctx.moveTo(pos.x - gw * 0.5, pos.y);
        ctx.lineTo(pos.x - gw * 0.5, pos.y - gh);
        ctx.lineTo(pos.x + gw * 0.5, pos.y - gh);
        ctx.lineTo(pos.x + gw * 0.5, pos.y);
        ctx.stroke();
        ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
        ctx.fillRect(pos.x - gw * 0.5, pos.y - gh, gw, gh);
        ctx.restore();
      }

      // Draw Rival Cars sorted far-to-near
      [...rivals]
        .sort((a, b) => b.z - a.z)
        .forEach((rv) => {
          if (rv.z <= 0.01) return;
          const pos = project(rv.lane, rv.z);
          const cw = 112 * pos.scale;
          const ch = 56 * pos.scale;
          ctx.save();
          ctx.translate(pos.x, pos.y);
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(-cw * 0.54, -ch * 0.15, cw * 1.08, ch * 0.25);
          ctx.fillStyle = rv.color;
          ctx.beginPath();
          ctx.roundRect(-cw * 0.5, -ch * 0.85, cw, ch * 0.72, 8 * pos.scale);
          ctx.fill();
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(-cw * 0.34, -ch * 1.15, cw * 0.68, ch * 0.38);
          // Tail lights
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-cw * 0.44, -ch * 0.55, cw * 0.22, ch * 0.16);
          ctx.fillRect(cw * 0.22, -ch * 0.55, cw * 0.22, ch * 0.16);
          ctx.restore();
        });

      // Draw Player Grand Touring Car
      const paint = CAR_PAINTS[paintIdxRef.current];
      const px = w * 0.5 + car.steerVel * 26;
      const py = h * 0.85;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(car.steerVel * 0.05);

      // Road reflection glow
      const underGlow = ctx.createRadialGradient(0, 12, 10, 0, 12, 95);
      underGlow.addColorStop(0, car.nitroActive ? 'rgba(34, 211, 238, 0.55)' : 'rgba(245, 158, 11, 0.26)');
      underGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = underGlow;
      ctx.beginPath();
      ctx.ellipse(0, 14, 96, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      // Rear tires
      ctx.fillStyle = '#090b10';
      ctx.fillRect(-74, -22, 24, 38);
      ctx.fillRect(50, -22, 24, 38);

      // Chassis body
      ctx.fillStyle = paint.body;
      ctx.beginPath();
      ctx.roundRect(-72, -46, 144, 52, 14);
      ctx.fill();

      // Canopy & rear glass
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-48, -46);
      ctx.lineTo(-34, -76);
      ctx.lineTo(34, -76);
      ctx.lineTo(48, -46);
      ctx.closePath();
      ctx.fill();

      // Racing stripe
      ctx.fillStyle = paint.stripe;
      ctx.fillRect(-10, -76, 20, 82);

      // Rear spoiler
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-66, -54, 132, 7);

      // Tail LED bar
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(-60, -28, 36, 9);
      ctx.fillRect(24, -28, 36, 9);

      // Nitro exhaust jets
      if (car.nitroActive) {
        const flameLen = 28 + Math.random() * 24;
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.moveTo(-34, 6);
        ctx.lineTo(-22, 6);
        ctx.lineTo(-28, 6 + flameLen);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(22, 6);
        ctx.lineTo(34, 6);
        ctx.lineTo(28, 6 + flameLen);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Nitro speedlines around viewport edges
      if (car.nitroActive) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
        ctx.lineWidth = 2;
        for (let s = 0; s < 14; s++) {
          const side = s % 2 === 0 ? 0 : w;
          const sy = (s / 14) * h;
          ctx.beginPath();
          ctx.moveTo(side, sy);
          ctx.lineTo(side + (side === 0 ? 90 : -90), sy + (sy - h * 0.5) * 0.2);
          ctx.stroke();
        }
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
        aria-label="Neon Horizon High-Speed Car Racing Canvas"
      />
      <div className="md:hidden pointer-events-auto absolute bottom-5 right-5 flex items-center gap-2">
        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }));
          }}
          onPointerCancel={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: ' ' }))}
          className="px-4 py-2.5 rounded-xl bg-amber-400/25 border border-amber-400/60 text-xs font-bold text-amber-100 active:bg-amber-400/45"
        >
          HOLD NITRO
        </button>
      </div>
      <div className="hidden sm:flex pointer-events-auto absolute bottom-5 left-5 items-center gap-1.5 bg-[#070e1a]/90 border border-white/15 rounded-lg p-1.5">
        <span className="text-xs text-slate-400 px-2">Paint</span>
        {CAR_PAINTS.map((p, i) => (
          <button
            key={p.name}
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setPaintIdx(i);
            }}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              paintIdx === i
                ? 'bg-white text-slate-950'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
};
