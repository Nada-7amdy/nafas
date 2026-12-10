import React, { useEffect, useRef } from 'react';
import { ActiveGameProps } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface Enemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  radius: number;
  type: 'drone' | 'arbiter';
  state: 'chase' | 'windup' | 'lunge' | 'stun';
  stateTimer: number;
  lungeDx: number;
  lungeDy: number;
  hitFlash: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface SlashArc {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
  radius: number;
}

export const ActionWorldGame: React.FC<ActiveGameProps> = ({
  experience,
  paused,
  onHudUpdate,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const accent = experience.themeAccentHex || '#f59e0b';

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
    let hitstop = 0;
    let shake = 0;
    let nextEnemyId = 1;

    const held = new Set<string>();
    const justPressed = new Set<string>();
    let mouseX = window.innerWidth * 0.6;
    let mouseY = window.innerHeight * 0.5;
    let mouseClicked = false;

    const player = {
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      aimAngle: 0,
      hp: 100,
      maxHp: 100,
      dashCooldown: 0,
      dashTimer: 0,
      slashCooldown: 0,
      invulnTimer: 0,
      squash: 1,
    };

    const enemies: Enemy[] = [];
    const particles: Particle[] = [];
    const slashes: SlashArc[] = [];
    const embers: { x: number; y: number; r: number; speed: number; alpha: number }[] = [];

    let score = 0;
    let defeated = 0;
    let combo = 0;
    let maxCombo = 0;
    let comboTimer = 0;
    let cleanDashes = 0;
    let spawnTimer = 0.6;
    let toastMessage = `Hero ${experience.heroName} enters the Citadel`;
    let toastTimer = 3.2;

    const TARGET_DEFEATS = 18;
    const DURATION_LIMIT = 75;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (player.x === 0 && player.y === 0) {
        player.x = window.innerWidth * 0.5;
        player.y = window.innerHeight * 0.54;
      }
    };
    resize();

    for (let i = 0; i < 42; i++) {
      embers.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1 + Math.random() * 2.4,
        speed: 14 + Math.random() * 28,
        alpha: 0.2 + Math.random() * 0.55,
      });
    }

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number,
      speed = 210,
    ) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = speed * (0.35 + Math.random() * 0.8);
        particles.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          life: 0.25 + Math.random() * 0.35,
          maxLife: 0.55,
          size: 2 + Math.random() * 3.5,
          color,
        });
      }
    };

    const spawnEnemy = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const edge = Math.floor(Math.random() * 4);
      let x = 0;
      let y = 0;
      if (edge === 0) {
        x = Math.random() * w;
        y = 70;
      } else if (edge === 1) {
        x = w - 40;
        y = 80 + Math.random() * (h - 140);
      } else if (edge === 2) {
        x = Math.random() * w;
        y = h - 40;
      } else {
        x = 40;
        y = 80 + Math.random() * (h - 140);
      }
      const isArbiter = defeated >= 3 && Math.random() < 0.34;
      enemies.push({
        id: nextEnemyId++,
        x,
        y,
        vx: 0,
        vy: 0,
        hp: isArbiter ? 3 : 2,
        maxHp: isArbiter ? 3 : 2,
        radius: isArbiter ? 22 : 17,
        type: isArbiter ? 'arbiter' : 'drone',
        state: 'chase',
        stateTimer: 1.5 + Math.random() * 1.2,
        lungeDx: 0,
        lungeDy: 0,
        hitFlash: 0,
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
      }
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

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
    };

    const onPointerDown = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      mouseClicked = true;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);

    const endGame = (outcome: 'victory' | 'complete' | 'ended') => {
      if (finished) return;
      finished = true;
      if (outcome === 'victory') soundEngine.playVictory();
      const missionsCompleted =
        (defeated >= 12 ? 1 : 0) +
        (maxCombo >= 5 ? 1 : 0) +
        (cleanDashes >= 4 ? 1 : 0);
      const rank =
        score >= 2200 || missionsCompleted === 3
          ? 'S'
          : score >= 1400
            ? 'A'
            : score >= 800
              ? 'B'
              : 'C';
      onFinish({
        worldId: 'action',
        score,
        durationSec: Math.round(elapsed),
        missionsCompleted,
        totalMissions: 3,
        rank,
        outcome,
        highlights: [
          `${defeated} Shadow Sentinels shattered`,
          `Peak ${maxCombo}x Strike Combo`,
          `${cleanDashes} clean Phantom Dashes`,
        ],
        unlockedItem: outcome === 'victory' ? 'Ember Crest Mantle' : undefined,
      });
    };

    const performSlash = () => {
      player.slashCooldown = 0.24;
      player.squash = 1.22;
      soundEngine.playActionSlash();
      const angle = Math.atan2(mouseY - player.y, mouseX - player.x);
      player.aimAngle = angle;

      slashes.push({
        x: player.x,
        y: player.y,
        angle,
        life: 0.19,
        maxLife: 0.19,
        radius: 92,
      });

      let hitAny = false;
      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        const dx = en.x - player.x;
        const dy = en.y - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 108 + en.radius) {
          const toEnemy = Math.atan2(dy, dx);
          let diff = toEnemy - angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (Math.abs(diff) <= 1.25 || dist < 44) {
            hitAny = true;
            en.hp -= 1;
            en.hitFlash = 0.15;
            const push = en.hp <= 0 ? 290 : 180;
            const nx = dist > 0.001 ? dx / dist : Math.cos(angle);
            const ny = dist > 0.001 ? dy / dist : Math.sin(angle);
            en.vx = nx * push;
            en.vy = ny * push;
            en.state = 'stun';
            en.stateTimer = 0.22;

            combo += 1;
            maxCombo = Math.max(maxCombo, combo);
            comboTimer = 2.8;
            score += 65 + combo * 15;

            if (en.hp <= 0) {
              defeated += 1;
              score += en.type === 'arbiter' ? 180 : 110;
              hitstop = 0.055;
              shake = Math.min(14, shake + 9);
              soundEngine.playHeavyImpact();
              spawnParticles(en.x, en.y, accent, 18, 280);
              spawnParticles(en.x, en.y, '#fb7185', 10, 210);
              enemies.splice(i, 1);
            } else {
              shake = Math.min(10, shake + 4);
              spawnParticles(en.x, en.y, '#fef3c7', 9, 170);
            }
          }
        }
      }

      if (hitAny && combo === 5) {
        toastMessage = '5x Momentum Surge achieved!';
        toastTimer = 2.4;
      }
      if (defeated >= TARGET_DEFEATS) {
        endGame('victory');
      }
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (!pausedRef.current && !finished) {
        if (hitstop > 0) {
          hitstop = Math.max(0, hitstop - dt);
        } else {
          elapsed += dt;
          if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);
          if (comboTimer > 0) {
            comboTimer -= dt;
            if (comboTimer <= 0) combo = 0;
          }

          player.dashCooldown = Math.max(0, player.dashCooldown - dt);
          player.dashTimer = Math.max(0, player.dashTimer - dt);
          player.slashCooldown = Math.max(0, player.slashCooldown - dt);
          player.invulnTimer = Math.max(0, player.invulnTimer - dt);
          player.squash += (1 - player.squash) * Math.min(1, dt * 12);

          let ix = 0;
          let iy = 0;
          if (held.has('w') || held.has('arrowup')) iy -= 1;
          if (held.has('s') || held.has('arrowdown')) iy += 1;
          if (held.has('a') || held.has('arrowleft')) ix -= 1;
          if (held.has('d') || held.has('arrowright')) ix += 1;
          const mag = Math.hypot(ix, iy);
          if (mag > 0) {
            ix /= mag;
            iy /= mag;
          }

          if (justPressed.has('shift') && player.dashCooldown <= 0) {
            const dashDirX = mag > 0 ? ix : Math.cos(player.aimAngle);
            const dashDirY = mag > 0 ? iy : Math.sin(player.aimAngle);
            player.vx = dashDirX * 740;
            player.vy = dashDirY * 740;
            player.dashTimer = 0.17;
            player.invulnTimer = 0.28;
            player.dashCooldown = 0.85;
            player.squash = 0.78;
            soundEngine.playActionDash();
            spawnParticles(player.x, player.y, '#fde68a', 12, 160);

            // Check if dodging near an enemy windup/lunge
            const nearThreat = enemies.some(
              (en) => Math.hypot(en.x - player.x, en.y - player.y) < 165,
            );
            if (nearThreat) {
              cleanDashes += 1;
              score += 75;
              toastMessage = 'Phantom Dash! +75';
              toastTimer = 1.6;
            }
          }

          if ((justPressed.has(' ') || mouseClicked) && player.slashCooldown <= 0) {
            performSlash();
          }

          const moveSpeed = 310;
          if (player.dashTimer <= 0) {
            player.vx += (ix * moveSpeed - player.vx) * Math.min(1, dt * 14);
            player.vy += (iy * moveSpeed - player.vy) * Math.min(1, dt * 14);
          }

          player.x += player.vx * dt;
          player.y += player.vy * dt;

          const padX = 56;
          const padTop = 92;
          const padBottom = 56;
          player.x = Math.max(padX, Math.min(window.innerWidth - padX, player.x));
          player.y = Math.max(padTop, Math.min(window.innerHeight - padBottom, player.y));
          player.aimAngle = Math.atan2(mouseY - player.y, mouseX - player.x);

          // Spawn enemies smoothly ramping up
          spawnTimer -= dt;
          const maxConcurrent = Math.min(7, 3 + Math.floor(elapsed / 12));
          if (spawnTimer <= 0 && enemies.length < maxConcurrent) {
            spawnEnemy();
            spawnTimer = Math.max(0.95, 2.05 - elapsed * 0.015);
          }

          // Update enemies
          for (const en of enemies) {
            en.hitFlash = Math.max(0, en.hitFlash - dt);
            const dx = player.x - en.x;
            const dy = player.y - en.y;
            const dist = Math.hypot(dx, dy) || 1;

            if (en.state === 'stun') {
              en.vx *= Math.pow(0.05, dt);
              en.vy *= Math.pow(0.05, dt);
              en.stateTimer -= dt;
              if (en.stateTimer <= 0) {
                en.state = 'chase';
                en.stateTimer = 1.3;
              }
            } else if (en.state === 'chase') {
              const spd = en.type === 'arbiter' ? 115 : 145;
              en.vx += ((dx / dist) * spd - en.vx) * Math.min(1, dt * 6);
              en.vy += ((dy / dist) * spd - en.vy) * Math.min(1, dt * 6);
              en.stateTimer -= dt;
              if (en.type === 'arbiter' && dist < 260 && en.stateTimer <= 0) {
                en.state = 'windup';
                en.stateTimer = 0.58; // Clear visible windup telegraph
                en.lungeDx = dx / dist;
                en.lungeDy = dy / dist;
                en.vx = 0;
                en.vy = 0;
              }
            } else if (en.state === 'windup') {
              en.stateTimer -= dt;
              if (en.stateTimer <= 0) {
                en.state = 'lunge';
                en.stateTimer = 0.34;
                en.vx = en.lungeDx * 470;
                en.vy = en.lungeDy * 470;
              }
            } else if (en.state === 'lunge') {
              en.stateTimer -= dt;
              if (en.stateTimer <= 0) {
                en.state = 'chase';
                en.stateTimer = 1.8;
              }
            }

            en.x += en.vx * dt;
            en.y += en.vy * dt;

            // Player collision check
            if (dist < en.radius + 18 && player.invulnTimer <= 0) {
              player.hp = Math.max(0, player.hp - (en.type === 'arbiter' ? 18 : 12));
              player.invulnTimer = 0.85;
              combo = 0;
              shake = 12;
              hitstop = 0.05;
              soundEngine.playHeavyImpact();
              spawnParticles(player.x, player.y, '#fb7185', 14, 220);
              if (player.hp <= 0) {
                endGame('ended');
              }
            }
          }

          // Update slashes & particles
          for (let i = slashes.length - 1; i >= 0; i--) {
            slashes[i].life -= dt;
            if (slashes[i].life <= 0) slashes.splice(i, 1);
          }

          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= Math.pow(0.18, dt);
            p.vy *= Math.pow(0.18, dt);
            p.life -= dt;
            if (p.life <= 0) particles.splice(i, 1);
          }

          for (const em of embers) {
            em.y -= em.speed * dt;
            if (em.y < -10) {
              em.y = window.innerHeight + 10;
              em.x = Math.random() * window.innerWidth;
            }
          }

          shake = Math.max(0, shake - dt * 32);

          if (elapsed >= DURATION_LIMIT) {
            endGame(defeated >= 10 ? 'victory' : 'complete');
          }

          hudTimer += dt;
          if (hudTimer >= 0.12) {
            hudTimer = 0;
            onHudUpdate({
              primaryLabel: 'Score',
              primaryValue: `${score}`,
              secondaryLabel: 'Sentinels',
              secondaryValue: `${defeated} / ${TARGET_DEFEATS}`,
              tertiaryLabel: 'Combo',
              tertiaryValue: combo > 1 ? `${combo}x` : `${Math.max(0, Math.ceil(DURATION_LIMIT - elapsed))}s`,
              healthPct: (player.hp / player.maxHp) * 100,
              healthText: `Resolve ${player.hp}/${player.maxHp}`,
              missionProgress: [defeated >= 12, maxCombo >= 5, cleanDashes >= 4],
              toastMessage: toastTimer > 0 ? toastMessage : undefined,
            });
          }
        }
      }

      justPressed.clear();
      mouseClicked = false;

      // Render world
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      }

      // Dramatic obsidian sky gradient
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      bg.addColorStop(0, '#1e1628');
      bg.addColorStop(0.55, '#110d17');
      bg.addColorStop(1, '#07060b');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Ancient obsidian arena platform with glowing rune rings
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.52, Math.min(w, h) * 0.36, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.08)';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.52, Math.min(w, h) * 0.22, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle architectural floor flagstones
      const gridStep = 72;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
      ctx.lineWidth = 1;
      for (let gx = (w % gridStep) / 2; gx < w; gx += gridStep) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = (h % gridStep) / 2; gy < h; gy += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }
      ctx.restore();

      // Floating embers
      for (const em of embers) {
        ctx.fillStyle = `rgba(251, 191, 36, ${em.alpha})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw slash arcs
      for (const sl of slashes) {
        const t = sl.life / sl.maxLife;
        ctx.save();
        ctx.translate(sl.x, sl.y);
        ctx.rotate(sl.angle);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = t;
        ctx.lineWidth = 16 * t;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 0, sl.radius, -1.05, 1.05);
        ctx.stroke();

        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 5 * t;
        ctx.beginPath();
        ctx.arc(0, 0, sl.radius - 6, -0.9, 0.9);
        ctx.stroke();
        ctx.restore();
      }

      // Draw enemies
      for (const en of enemies) {
        // Telegraph beam during windup
        if (en.state === 'windup') {
          ctx.save();
          ctx.strokeStyle = 'rgba(251, 113, 133, 0.65)';
          ctx.setLineDash([8, 6]);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(en.x, en.y);
          ctx.lineTo(en.x + en.lungeDx * 210, en.y + en.lungeDy * 210);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(en.x, en.y);
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, en.radius * 1.9);
        glow.addColorStop(
          0,
          en.state === 'windup' ? 'rgba(251, 113, 133, 0.55)' : 'rgba(139, 92, 246, 0.3)',
        );
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, en.radius * 1.9, 0, Math.PI * 2);
        ctx.fill();

        // Geometric armored sentinel silhouette
        ctx.fillStyle =
          en.hitFlash > 0
            ? '#ffffff'
            : en.type === 'arbiter'
              ? '#fb7185'
              : '#a78bfa';
        ctx.beginPath();
        const sides = en.type === 'arbiter' ? 6 : 4;
        for (let s = 0; s < sides; s++) {
          const ang = (s / sides) * Math.PI * 2 + elapsed * (en.type === 'arbiter' ? 1.2 : 2.1);
          const rx = Math.cos(ang) * en.radius;
          const ry = Math.sin(ang) * en.radius;
          if (s === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();

        // Inner core
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, en.radius * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw Player Hero
      ctx.save();
      ctx.translate(player.x, player.y);
      ctx.rotate(player.aimAngle);
      ctx.scale(player.squash, 2 - player.squash);

      // Spotlight aura under player
      const aura = ctx.createRadialGradient(0, 0, 4, 0, 0, 48);
      aura.addColorStop(0, `${accent}55`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();

      // Flowing hero cloak triangle
      ctx.fillStyle = player.invulnTimer > 0 && Math.floor(elapsed * 20) % 2 === 0 ? '#ffffff' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(-22, -13);
      ctx.lineTo(-22, 13);
      ctx.lineTo(8, 0);
      ctx.closePath();
      ctx.fill();

      // Hero body & luminous visor
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(7, 0, 6, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.fill();

      // Energy blade hint
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(12, 10);
      ctx.lineTo(28, 16);
      ctx.stroke();
      ctx.restore();

      // Draw particles
      for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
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
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
    };
  }, [accent, experience.heroName, onFinish, onHudUpdate]);

  return (
    <canvas
      ref={canvasRef}
      className="block w-full h-full cursor-crosshair select-none touch-none"
      aria-label="Obsidian Citadel Action Game Canvas"
    />
  );
};
