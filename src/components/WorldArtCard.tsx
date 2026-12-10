import React, { useState } from 'react';
import { WorldConfig } from '../types/game';

interface WorldArtCardProps {
  world: WorldConfig;
  className?: string;
}

export const WorldArtArtwork: React.FC<WorldArtCardProps> = ({ world, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  if (world.keyArtPath && !imgError) {
    return (
      <img
        src={world.keyArtPath}
        alt={`${world.name} — ${world.shortTag}`}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  // Handcrafted domain-matched SVG key art for Space, Deep Sea, and Boutique (plus fallback)
  if (world.id === 'space') {
    return (
      <svg viewBox="0 0 400 300" className={`w-full h-full object-cover ${className}`} aria-label={world.name}>
        <defs>
          <radialGradient id="spNebula" cx="62%" cy="42%" r="65%">
            <stop offset="0%" stopColor="#1e3a8a" />
            <stop offset="50%" stopColor="#0b122b" />
            <stop offset="100%" stopColor="#040712" />
          </radialGradient>
        </defs>
        <rect width="400" height="300" fill="url(#spNebula)" />
        <circle cx="268" cy="126" r="56" fill="#38bdf8" opacity="0.16" />
        <ellipse cx="268" cy="126" rx="96" ry="24" transform="rotate(-18 268 126)" fill="none" stroke="#bae6fd" strokeWidth="4" opacity="0.65" />
        <circle cx="268" cy="126" r="44" fill="#0ea5e9" />
        <path d="M236 105 Q268 122 308 112" stroke="#7dd3fc" strokeWidth="5" fill="none" opacity="0.45" />
        <circle cx="96" cy="84" r="16" fill="#f59e0b" opacity="0.85" />
        <path d="M126 196 L158 176 L146 212 L138 200 Z" fill="#f8fafc" />
        <path d="M84 222 L134 198" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" opacity="0.7" />
        {[
          [42, 48], [134, 42], [190, 62], [350, 56], [62, 160], [344, 210], [210, 240], [160, 128],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={i % 2 === 0 ? 1.8 : 1.2} fill="#e2e8f0" opacity="0.85" />
        ))}
      </svg>
    );
  }

  if (world.id === 'deep_sea') {
    return (
      <svg viewBox="0 0 400 300" className={`w-full h-full object-cover ${className}`} aria-label={world.name}>
        <defs>
          <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a2e46" />
            <stop offset="55%" stopColor="#04192b" />
            <stop offset="100%" stopColor="#020b14" />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill="url(#seaGrad)" />
        <polygon points="80,0 138,0 198,250 54,250" fill="#2dd4bf" opacity="0.08" />
        <polygon points="240,0 290,0 340,250 212,250" fill="#38bdf8" opacity="0.07" />
        <circle cx="272" cy="116" r="42" fill="#2dd4bf" opacity="0.16" />
        <path d="M254 116 A18 18 0 0 1 290 116 Z" fill="#2dd4bf" />
        <path d="M260 116 Q256 142 262 162 M272 116 Q276 144 270 168 M284 116 Q288 140 282 158" stroke="#5eead4" strokeWidth="2" fill="none" />
        <ellipse cx="144" cy="186" rx="34" ry="18" fill="#f59e0b" />
        <circle cx="158" cy="184" r="9" fill="#bae6fd" />
        <polygon points="178,180 310,126 310,236 178,192" fill="#fef08a" opacity="0.14" />
        <path d="M0 264 Q100 236 200 262 T400 250 L400 300 L0 300 Z" fill="#020810" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 400 300" className={`w-full h-full object-cover ${className}`} aria-label={world.name}>
      <defs>
        <linearGradient id="boutiqueBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#26173a" />
          <stop offset="55%" stopColor="#141024" />
          <stop offset="100%" stopColor="#090d1a" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#boutiqueBg)" />
      <circle cx="200" cy="108" r="96" fill="#e879f9" opacity="0.14" />
      <ellipse cx="200" cy="254" rx="92" ry="16" fill="none" stroke="#e879f9" strokeWidth="2" opacity="0.55" />
      <circle cx="200" cy="86" r="18" fill="#f8fafc" />
      <rect x="184" y="81" width="32" height="7" rx="3.5" fill="#38bdf8" />
      <path d="M168 112 L232 112 L248 228 L152 228 Z" fill="#1e1b2e" stroke="#f59e0b" strokeWidth="2.5" />
      <path d="M184 114 L200 150 L216 114" fill="none" stroke="#e879f9" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="44" y="62" width="54" height="150" rx="8" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
      <rect x="302" y="62" width="54" height="150" rx="8" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="1.5" />
    </svg>
  );
};
