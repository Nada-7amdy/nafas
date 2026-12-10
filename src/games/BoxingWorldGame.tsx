import React, { useEffect, useRef, useState } from 'react';
import { ActiveGameProps } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

const GLOVE_THEMES = [
  { name: 'Crimson Gold', glove: '#ef4444', trim: '#f59e0b' },
  { name: 'Cobalt Volt', glove: '#38bdf8', trim: '#e0f2fe' },
  { name: 'Emerald Strike', glove: '#10b981', trim: '#fef08a' },
];

export const BoxingWorldGame: React.FC<ActiveGameProps> = ({
  experience,
  paused,
  onHudUpdate,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const [gloveIdx, setGloveIdx] = useState(0);
  const gloveIdxRef = useRef(0);
  gloveIdxRef.current = gloveIdx;

  const actionQueueRef = useRef<Array<'jab' | 'hook' | 'uppercut' | 'dodgeL' | 'dodgeR'>>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    soundEngine.playBoxingBell();

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudTimer = 0;
    let finished = false;
    let slowMoTimer = 0;
    let hitstop = 0;
    let shake = 0;

    const held = new Set<string>();
    const justPressed = new Set<string>();

    const player = {
      hp: 100,
      stamina: 100,
      dodge: 0, // -1 left, +1 right
      dodgeTimer: 0,
      guarding: false,
      punchType: null as null | 'jab' | 'hook' | 'uppercut',
      punchTimer: 0,
      punchHitApplied: false,
      combo: 0,
      maxCombo: 0,
      hitsLanded: 0,
      slips: 0,
      score: 0,
    };

    const opponent = {
      hp: 120,
      maxHp: 120,
      state: 'idle' as 'idle' | 'guard' | 'windup_left' | 'windup_right' | 'strike' | 'staggered',
      stateTimer: 1.2,
      strikeSide: 'left' as 'left' | 'right',
      hitFlash: 0,
      bobPhase: 0,
    };

    const sparks: { x: number; y: number; vx: number; vy: number; life: number; color: string; r: number }[] = [];
    let bannerText = `Round 1 · ${experience.heroName} vs ${experience.companionOrRival.split('—')[0].trim()}`;
    let bannerTimer = 2.8;
    const ROUND_SECONDS = 75;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const spawnSparks = (x: number, y: number, color: string, count: number) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 120 + Math.random() * 260;
        sparks.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 40,
          life: 0.24 + Math.random() * 0.25,
          color,
          r: 2 + Math.random() * 3.5,
        });
      }
    };

    const finishBout = (outcome: 'victory' | 'complete' | 'ended') => {
      if (finished) return;
      finished = true;
      soundEngine.playBoxingBell();
      if (outcome === 'victory') soundEngine.playVictory();
      const missionsCompleted =
        (player.hitsLanded >= 10 ? 1 : 0) +
        (player.slips >= 3 ? 1 : 0) +
        (outcome === 'victory' ? 1 : 0);
      const rank =
        outcome === 'victory' && missionsCompleted === 3
          ? 'S'
          : outcome === 'victory'
            ? 'A'
            : player.score >= 800
              ? 'B'
              : 'C';
      onFinish({
        worldId: 'boxing',
        score: player.score,
        durationSec: Math.round(elapsed),
        missionsCompleted,
        totalMissions: 3,
        rank,
        outcome,
        highlights: [
          `${player.hitsLanded} clean strikes landed`,
          `${player.slips} counter-ready slips dodged`,
          `Best ${player.maxCombo}x ring combo`,
        ],
        unlockedItem: outcome === 'victory' ? 'Golden Spotlight Championship Belt' : undefined,
      });
    };

    const triggerAction = (act: 'jab' | 'hook' | 'uppercut' | 'dodgeL' | 'dodgeR') => {
      if (act === 'dodgeL' || act === 'dodgeR') {
        if (player.dodgeTimer > 0) return;
        player.dodge = act === 'dodgeL' ? -1 : 1;
        player.dodgeTimer = 0.36;
        soundEngine.playBoxingDodge();
        return;
      }

      if (player.punchTimer > 0) return;
      const cost = act === 'uppercut' ? 26 : act === 'hook' ? 16 : 10;
      if (player.stamina < cost) return;

      player.stamina = Math.max(0, player.stamina - cost);
      player.punchType = act;
      player.punchTimer = act === 'uppercut' ? 0.36 : act === 'hook' ? 0.28 : 0.2;
      player.punchHitApplied = false;
      if (act === 'jab') soundEngine.playBoxingJab();
      else soundEngine.playBoxingHeavy();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowleft', 'arrowright', 'arrowdown'].includes(k)) e.preventDefault();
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

    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      let dt = Math.min(rawDt, 0.05);

      if (!pausedRef.current && !finished) {
        if (hitstop > 0) {
          hitstop = Math.max(0, hitstop - dt);
        } else {
          if (slowMoTimer > 0) {
            slowMoTimer = Math.max(0, slowMoTimer - dt);
            dt *= 0.38; // Cinematic slow-motion counter moment!
          }
          elapsed += dt;
          if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
          shake = Math.max(0, shake - dt * 36);

          // Drain queued UI button actions
          while (actionQueueRef.current.length > 0) {
            const act = actionQueueRef.current.shift();
            if (act) triggerAction(act);
          }

          // Keyboard controls
          player.guarding = held.has('s') || held.has('arrowdown');
          if (justPressed.has('a') || justPressed.has('arrowleft')) triggerAction('dodgeL');
          if (justPressed.has('d') || justPressed.has('arrowright')) triggerAction('dodgeR');
          if (justPressed.has('j')) triggerAction('jab');
          if (justPressed.has('k')) triggerAction('hook');
          if (justPressed.has(' ')) triggerAction('uppercut');

          // Stamina regeneration
          const regen = player.guarding ? 12 : 24;
          player.stamina = Math.min(100, player.stamina + regen * dt);

          if (player.dodgeTimer > 0) {
            player.dodgeTimer -= dt;
            if (player.dodgeTimer <= 0) player.dodge = 0;
          }

          // Player punch hit resolution
          if (player.punchTimer > 0) {
            player.punchTimer -= dt;
            if (!player.punchHitApplied && player.punchTimer <= 0.14) {
              player.punchHitApplied = true;
              const cx = window.innerWidth * 0.5;
              const cy = window.innerHeight * 0.42;

              if (opponent.state === 'guard' && player.punchType !== 'uppercut') {
                // Blocked lightly
                player.score += 15;
                spawnSparks(cx, cy, '#94a3b8', 6);
                bannerText = 'Blocked — break guard with Uppercut (Space)';
                bannerTimer = 1.4;
              } else {
                const isCounter = opponent.state === 'windup_left' || opponent.state === 'windup_right' || opponent.state === 'staggered';
                const baseDmg =
                  player.punchType === 'uppercut' ? 16 : player.punchType === 'hook' ? 11 : 7;
                const dmg = isCounter ? Math.round(baseDmg * 1.45) : baseDmg;
                opponent.hp = Math.max(0, opponent.hp - dmg);
                opponent.hitFlash = 0.2;
                player.hitsLanded += 1;
                player.combo += 1;
                player.maxCombo = Math.max(player.maxCombo, player.combo);
                player.score += dmg * 14 + player.combo * 25;

                if (isCounter || player.punchType === 'uppercut') {
                  opponent.state = 'staggered';
                  opponent.stateTimer = 0.72;
                  hitstop = 0.065;
                  slowMoTimer = 0.42;
                  shake = 14;
                  spawnSparks(cx, cy - 20, '#fbbf24', 22);
                  bannerText = isCounter ? 'COUNTER IMPACT!' : 'CLEAN UPPERCUT!';
                  bannerTimer = 1.3;
                } else {
                  hitstop = 0.03;
                  shake = 6;
                  spawnSparks(cx, cy - 10, '#f87171', 12);
                }

                if (opponent.hp <= 0) {
                  player.score += 500;
                  finishBout('victory');
                }
              }
            }
            if (player.punchTimer <= 0) player.punchType = null;
          }

          // Opponent AI state machine with crystal-clear telegraphs
          opponent.bobPhase += dt * 3.8;
          opponent.hitFlash = Math.max(0, opponent.hitFlash - dt);
          opponent.stateTimer -= dt;

          if (opponent.stateTimer <= 0) {
            if (opponent.state === 'idle' || opponent.state === 'staggered') {
              const roll = Math.random();
              if (roll < 0.24) {
                opponent.state = 'guard';
                opponent.stateTimer = 1.1;
              } else {
                opponent.strikeSide = Math.random() < 0.5 ? 'left' : 'right';
                opponent.state =
                  opponent.strikeSide === 'left' ? 'windup_left' : 'windup_right';
                opponent.stateTimer = Math.max(0.46, 0.72 - elapsed * 0.003);
              }
            } else if (opponent.state === 'guard') {
              opponent.state = 'idle';
              opponent.stateTimer = 0.65;
            } else if (
              opponent.state === 'windup_left' ||
              opponent.state === 'windup_right'
            ) {
              opponent.state = 'strike';
              opponent.stateTimer = 0.26;
              // Resolve opponent swing against player
              const dodged = player.dodgeTimer > 0;
              if (dodged) {
                player.slips += 1;
                player.score += 140;
                slowMoTimer = 0.35;
                bannerText = 'CLEAN SLIP! Counter window open!';
                bannerTimer = 1.4;
                soundEngine.playBoxingDodge();
              } else if (player.guarding) {
                player.hp = Math.max(0, player.hp - 4);
                shake = 5;
                soundEngine.playBoxingJab();
                bannerText = 'Guarded impact';
                bannerTimer = 0.9;
              } else {
                player.hp = Math.max(0, player.hp - 13);
                player.combo = 0;
                shake = 12;
                hitstop = 0.05;
                soundEngine.playBoxingHeavy();
                spawnSparks(window.innerWidth * 0.5, window.innerHeight * 0.65, '#ef4444', 14);
                if (player.hp <= 0) {
                  finishBout('ended');
                }
              }
            } else if (opponent.state === 'strike') {
              opponent.state = 'idle';
              opponent.stateTimer = 0.85 + Math.random() * 0.45;
            }
          }

          for (let i = sparks.length - 1; i >= 0; i--) {
            const sp = sparks[i];
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.vy += 460 * dt;
            sp.life -= dt;
            if (sp.life <= 0) sparks.splice(i, 1);
          }

          if (elapsed >= ROUND_SECONDS) {
            finishBout(opponent.hp < player.hp ? 'victory' : 'complete');
          }

          hudTimer += dt;
          if (hudTimer >= 0.1) {
            hudTimer = 0;
            onHudUpdate({
              primaryLabel: 'Score',
              primaryValue: `${player.score}`,
              secondaryLabel: 'Rival Poise',
              secondaryValue: `${Math.ceil((opponent.hp / opponent.maxHp) * 100)}%`,
              tertiaryLabel: 'Clock',
              tertiaryValue: `${Math.max(0, Math.ceil(ROUND_SECONDS - elapsed))}s`,
              healthPct: player.hp,
              healthText: `Energy ${Math.round(player.hp)}% · Stamina ${Math.round(player.stamina)}%`,
              missionProgress: [
                player.hitsLanded >= 10,
                player.slips >= 3,
                opponent.hp <= 0,
              ],
              toastMessage: bannerTimer > 0 ? bannerText : undefined,
            });
          }
        }
      }

      justPressed.clear();

      // Render Championship Boxing Ring
      const w = window.innerWidth;
      const h = window.innerHeight;
      const theme = GLOVE_THEMES[gloveIdxRef.current];

      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // Arena backdrop
      const arenaGrad = ctx.createLinearGradient(0, 0, 0, h);
      arenaGrad.addColorStop(0, '#120d10');
      arenaGrad.addColorStop(0.55, '#1d1316');
      arenaGrad.addColorStop(1, '#090708');
      ctx.fillStyle = arenaGrad;
      ctx.fillRect(0, 0, w, h);

      // Dramatic volumetric overhead tungsten spotlights
      const drawSpotlight = (sx: number, targetX: number, alpha: number) => {
        const g = ctx.createLinearGradient(sx, 0, targetX, h * 0.78);
        g.addColorStop(0, `rgba(254, 240, 138, ${alpha})`);
        g.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(sx - 28, 0);
        ctx.lineTo(sx + 28, 0);
        ctx.lineTo(targetX + 210, h * 0.78);
        ctx.lineTo(targetX - 210, h * 0.78);
        ctx.closePath();
        ctx.fill();
      };
      drawSpotlight(w * 0.28, w * 0.45, 0.16);
      drawSpotlight(w * 0.72, w * 0.55, 0.16);

      // Stylized perspective ring canvas floor
      const floorTop = h * 0.56;
      ctx.fillStyle = '#242029';
      ctx.beginPath();
      ctx.moveTo(w * 0.12, floorTop);
      ctx.lineTo(w * 0.88, floorTop);
      ctx.lineTo(w * 1.06, h);
      ctx.lineTo(-w * 0.06, h);
      ctx.closePath();
      ctx.fill();

      // Ring ropes
      const ropeYs = [h * 0.36, h * 0.44, h * 0.52];
      ropeYs.forEach((ry, idx) => {
        ctx.strokeStyle = idx === 1 ? '#f59e0b' : '#dc2626';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, ry + 14);
        ctx.quadraticCurveTo(w * 0.5, ry - 4, w, ry + 14);
        ctx.stroke();
      });

      // Opponent Fighter (stylized athletic silhouette with clear readable gloves)
      const oppX =
        w * 0.5 +
        Math.sin(opponent.bobPhase) * 24 +
        (opponent.state === 'staggered' ? Math.sin(elapsed * 45) * 14 : 0);
      const oppY = h * 0.47 + Math.abs(Math.cos(opponent.bobPhase)) * 8;

      ctx.save();
      ctx.translate(oppX, oppY);

      // Opponent poised health arc above head
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-68, -135);
      ctx.lineTo(68, -135);
      ctx.stroke();
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(-68, -135);
      ctx.lineTo(-68 + 136 * (opponent.hp / opponent.maxHp), -135);
      ctx.stroke();

      // Opponent torso
      ctx.fillStyle = opponent.hitFlash > 0 ? '#ffffff' : '#334155';
      ctx.beginPath();
      ctx.roundRect(-48, -62, 96, 118, 28);
      ctx.fill();

      // Opponent shorts
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-44, 48, 88, 52);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(-44, 48, 88, 10);

      // Opponent head
      ctx.fillStyle = opponent.hitFlash > 0 ? '#fef3c7' : '#cbd5e1';
      ctx.beginPath();
      ctx.arc(0, -86, 30, 0, Math.PI * 2);
      ctx.fill();

      // Telegraphing opponent gloves!
      const leftWind = opponent.state === 'windup_left';
      const rightWind = opponent.state === 'windup_right';
      const isStrike = opponent.state === 'strike';
      const isGuard = opponent.state === 'guard';

      const drawOppGlove = (gx: number, gy: number, telegraph: boolean, scale = 1) => {
        if (telegraph) {
          ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.beginPath();
          ctx.arc(gx, gy, 38, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = telegraph ? '#fbbf24' : '#e11d48';
        ctx.beginPath();
        ctx.arc(gx, gy, 22 * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff1f2';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      };

      const lGx = isGuard ? -24 : leftWind ? -95 : isStrike && opponent.strikeSide === 'left' ? -15 : -62;
      const lGy = isGuard ? -74 : leftWind ? -42 : isStrike && opponent.strikeSide === 'left' ? 18 : -28;
      const rGx = isGuard ? 24 : rightWind ? 95 : isStrike && opponent.strikeSide === 'right' ? 15 : 62;
      const rGy = isGuard ? -74 : rightWind ? -42 : isStrike && opponent.strikeSide === 'right' ? 18 : -28;

      drawOppGlove(lGx, lGy, leftWind, isStrike && opponent.strikeSide === 'left' ? 1.55 : 1);
      drawOppGlove(rGx, rGy, rightWind, isStrike && opponent.strikeSide === 'right' ? 1.55 : 1);
      ctx.restore();

      // Player First-Person / Over-Shoulder Gloves
      const pShiftX = player.dodge * 135;
      const guardRaise = player.guarding ? -95 : 0;
      const jabExt = player.punchType === 'jab' ? Math.sin((player.punchTimer / 0.2) * Math.PI) : 0;
      const hookExt = player.punchType === 'hook' ? Math.sin((player.punchTimer / 0.28) * Math.PI) : 0;
      const upExt = player.punchType === 'uppercut' ? Math.sin((player.punchTimer / 0.36) * Math.PI) : 0;

      const drawPlayerGlove = (x: number, y: number, r: number) => {
        ctx.save();
        ctx.fillStyle = theme.glove;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = theme.trim;
        ctx.lineWidth = 5;
        ctx.stroke();
        // Cuff
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(x - r * 0.55, y + r * 0.65, r * 1.1, 22);
        ctx.restore();
      };

      drawPlayerGlove(
        w * 0.34 + pShiftX + jabExt * 125 + upExt * 110,
        h * 0.8 + guardRaise - jabExt * 195 - upExt * 245,
        44 - jabExt * 6,
      );
      drawPlayerGlove(
        w * 0.66 + pShiftX - hookExt * 155,
        h * 0.8 + guardRaise - hookExt * 205,
        44 - hookExt * 6,
      );

      // Slow-motion gold vignette border
      if (slowMoTimer > 0) {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, w - 10, h - 10);
      }

      // Impact sparks
      for (const sp of sparks) {
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life * 2.5);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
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
    };
  }, [experience.companionOrRival, experience.heroName, onFinish, onHudUpdate]);

  return (
    <div className="relative w-full h-full">
      <canvas
        ref={canvasRef}
        className="block w-full h-full select-none touch-none"
        aria-label="Iron Ring Boxing Arena Canvas"
      />
      {/* Compact bottom-corner interactive controls for mouse/touch & glove color customization */}
      <div className="pointer-events-auto absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-[#120d10]/90 border border-white/15 rounded-lg p-1.5">
          <span className="text-xs text-slate-400 px-2">Gloves</span>
          {GLOVE_THEMES.map((t, i) => (
            <button
              key={t.name}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setGloveIdx(i);
              }}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                gloveIdx === i
                  ? 'bg-white text-slate-950'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => actionQueueRef.current.push('dodgeL')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#120d10]/90 border border-white/20 text-slate-100 hover:bg-white/15 whitespace-nowrap"
          >
            Slip Left (A)
          </button>
          <button
            type="button"
            onClick={() => actionQueueRef.current.push('jab')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-red-600/90 hover:bg-red-500 text-white whitespace-nowrap"
          >
            Jab (J)
          </button>
          <button
            type="button"
            onClick={() => actionQueueRef.current.push('hook')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 whitespace-nowrap"
          >
            Hook (K)
          </button>
          <button
            type="button"
            onClick={() => actionQueueRef.current.push('uppercut')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-white hover:bg-slate-200 text-slate-950 whitespace-nowrap"
          >
            Uppercut (Space)
          </button>
          <button
            type="button"
            onClick={() => actionQueueRef.current.push('dodgeR')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#120d10]/90 border border-white/20 text-slate-100 hover:bg-white/15 whitespace-nowrap"
          >
            Slip Right (D)
          </button>
        </div>
      </div>
    </div>
  );
};
