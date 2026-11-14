import React from 'react';
import { deviceTierManager } from '@/lib/perf/deviceTier';

/**
 * Detailed SVG Starfighter Ship
 * Features hull gradients, cockpit specular highlights, wing accents, and dynamic flame.
 */
export function ShipGraphic({
  isBoosting = false,
  isBroken = false,
}: {
  isBoosting?: boolean;
  isBroken?: boolean;
}) {
  const isLowTier = deviceTierManager.getTier() === 'low';

  if (isBroken) {
    // Tier-capped Animated Debris Fragments on Crash
    return (
      <div className="relative w-16 h-16 pointer-events-none">
        {/* Cockpit shard */}
        <div className="absolute top-1 left-4 w-7 h-7 animate-debris-1">
          <svg viewBox="0 0 28 28" className="w-full h-full">
            <polygon points="14,2 6,24 22,24" fill="#E0E7FF" stroke="#38BDF8" strokeWidth="1.5" />
          </svg>
        </div>
        {/* Left wing fragment */}
        <div className="absolute top-6 left-0 w-8 h-8 animate-debris-2">
          <svg viewBox="0 0 32 32" className="w-full h-full">
            <polygon points="2,10 26,2 18,28" fill="#4338CA" stroke="#FACC15" strokeWidth="1.5" />
          </svg>
        </div>
        {!isLowTier && (
          <>
            {/* Right wing fragment */}
            <div className="absolute top-6 right-0 w-8 h-8 animate-debris-3">
              <svg viewBox="0 0 32 32" className="w-full h-full">
                <polygon points="30,10 6,2 14,28" fill="#4338CA" stroke="#FACC15" strokeWidth="1.5" />
              </svg>
            </div>
            {/* Engine core fragment */}
            <div className="absolute bottom-0 left-5 w-6 h-6 animate-debris-4">
              <svg viewBox="0 0 24 24" className="w-full h-full">
                <rect x="4" y="4" width="16" height="16" rx="3" fill="#F43F5E" stroke="#FACC15" strokeWidth="1.5" />
              </svg>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="relative w-16 h-18 flex flex-col items-center pointer-events-none">
      {/* Main Starfighter SVG (Crisp vector rendering without blurry filter glow) */}
      <svg
        viewBox="0 0 64 64"
        className="w-16 h-16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="ship-hull" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6366F1" />
            <stop offset="50%" stopColor="#4338CA" />
            <stop offset="100%" stopColor="#312E81" />
          </linearGradient>
          <linearGradient id="ship-cockpit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="60%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0284C7" />
          </linearGradient>
        </defs>

        {/* Outer Wings */}
        <path
          d="M32 4 L6 46 L14 48 L26 40 L38 40 L50 48 L58 46 L32 4 Z"
          fill="url(#ship-hull)"
          stroke="#818CF8"
          strokeWidth="1.8"
        />

        {/* Wing Tip Weapon / Stabilizer Accents (Brand Yellow) */}
        <polygon points="6,46 10,47 9,53 5,52" fill="#FACC15" />
        <polygon points="58,46 54,47 55,53 59,52" fill="#FACC15" />

        {/* Forward Fuselage Armor */}
        <polygon
          points="32,8 24,38 32,35 40,38"
          fill="#3730A3"
          stroke="#A5B4FC"
          strokeWidth="1.2"
        />

        {/* Cockpit Glass with Specular Reflection */}
        <polygon
          points="32,12 26,30 32,28 38,30"
          fill="url(#ship-cockpit)"
          stroke="#BAE6FD"
          strokeWidth="1"
        />
        {/* Cockpit Glint */}
        <line x1="31" y1="16" x2="28" y2="24" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />

        {/* Dual Thruster Nozzles */}
        <rect x="23" y="42" width="6" height="5" rx="1.5" fill="#1E1B4B" stroke="#4F46E5" strokeWidth="1" />
        <rect x="35" y="42" width="6" height="5" rx="1.5" fill="#1E1B4B" stroke="#4F46E5" strokeWidth="1" />
      </svg>

      {/* Dual Thruster Flame (Flickering & Stretching) */}
      <div className="flex gap-2.5 -mt-3.5 z-0">
        <div
          className={`w-2.5 rounded-b-full bg-gradient-to-b from-white via-cyan-300 to-amber-400 animate-ship-flame shadow-[0_0_10px_rgba(56,189,248,0.9)] ${
            isBoosting ? 'h-7 scale-y-125' : 'h-4'
          }`}
        />
        <div
          className={`w-2.5 rounded-b-full bg-gradient-to-b from-white via-cyan-300 to-amber-400 animate-ship-flame shadow-[0_0_10px_rgba(56,189,248,0.9)] ${
            isBoosting ? 'h-7 scale-y-125' : 'h-4'
          }`}
        />
      </div>
    </div>
  );
}

/**
 * Rocky Asteroid with rough edges, crater shading, and slow rotation
 */
export function AsteroidGraphic({ size = 48 }: { size?: number }) {
  return (
    <div
      style={{ width: `${size}px`, height: `${size}px` }}
      className="relative flex items-center justify-center animate-asteroid-spin pointer-events-none"
    >
      <svg viewBox="0 0 60 60" className="w-full h-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)]">
        <defs>
          <linearGradient id="rock-shade" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="45%" stopColor="#475569" />
            <stop offset="85%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>

        {/* Rough Rocky Silhouette */}
        <polygon
          points="28,2 45,8 55,22 58,40 46,54 26,58 12,50 4,36 6,18 16,6"
          fill="url(#rock-shade)"
          stroke="#94A3B8"
          strokeWidth="1.6"
        />

        {/* Inner Rocky Facet Shading */}
        <polygon points="28,2 38,18 20,24 16,6" fill="#64748B" opacity="0.6" />
        <polygon points="45,8 55,22 38,18" fill="#475569" opacity="0.5" />
        <polygon points="58,40 46,54 36,36 40,24" fill="#1E293B" opacity="0.8" />
        <polygon points="12,50 26,58 36,36 18,38" fill="#0F172A" opacity="0.8" />

        {/* Craters */}
        <ellipse cx="24" cy="18" rx="5" ry="4" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <ellipse cx="40" cy="32" rx="6" ry="5" fill="#0F172A" stroke="#334155" strokeWidth="1" />
        <ellipse cx="22" cy="42" rx="4" ry="3" fill="#0F172A" stroke="#334155" strokeWidth="0.8" />
      </svg>
    </div>
  );
}

/**
 * Glowing Laser Barrier Gate
 */
export function LaserBarrierGraphic({
  lanesCount = 1,
  size = 64,
}: {
  lanesCount?: number;
  size?: number;
}) {
  const width = size * (lanesCount > 1 ? 1.8 : 1);
  return (
    <div
      style={{ width: `${width}px`, height: `${size * 0.55}px` }}
      className="relative flex items-center justify-center animate-laser-pulse pointer-events-none"
    >
      <svg viewBox="0 0 100 40" className="w-full h-full">
        {/* Left Emitter Pylon */}
        <rect x="2" y="4" width="10" height="32" rx="3" fill="#1E1B4B" stroke="#F43F5E" strokeWidth="1.5" />
        <circle cx="7" cy="20" r="3" fill="#FACC15" />

        {/* Right Emitter Pylon */}
        <rect x="88" y="4" width="10" height="32" rx="3" fill="#1E1B4B" stroke="#F43F5E" strokeWidth="1.5" />
        <circle cx="93" cy="20" r="3" fill="#FACC15" />

        {/* Pulsing Outer Glow Laser Beam */}
        <line x1="12" y1="20" x2="88" y2="20" stroke="#F43F5E" strokeWidth="12" strokeLinecap="round" opacity="0.4" />
        <line x1="12" y1="20" x2="88" y2="20" stroke="#FACC15" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
        {/* Intense White Core */}
        <line x1="12" y1="20" x2="88" y2="20" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />

        {/* Center Danger Warning Sign */}
        <g transform="translate(42, 10)">
          <polygon points="8,0 16,18 0,18" fill="#FACC15" stroke="#78350F" strokeWidth="0.8" />
          <line x1="8" y1="6" x2="8" y2="12" stroke="#000000" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="8" cy="15" r="1" fill="#000000" />
        </g>
      </svg>
    </div>
  );
}

/**
 * 3D Spinning Gold Energy Star/Token (+5 pts)
 */
export function EnergyTokenGraphic({ size = 32 }: { size?: number }) {
  return (
    <div
      style={{ width: `${size}px`, height: `${size}px` }}
      className="relative flex items-center justify-center animate-token-spin pointer-events-none"
    >
      <div className="absolute inset-0 bg-yellow-400/30 rounded-full blur-sm" />
      <svg viewBox="0 0 36 36" className="w-full h-full drop-shadow-[0_0_8px_rgba(250,204,21,0.85)]">
        <defs>
          <linearGradient id="token-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="45%" stopColor="#FACC15" />
            <stop offset="90%" stopColor="#CA8A04" />
            <stop offset="100%" stopColor="#854D0E" />
          </linearGradient>
        </defs>

        {/* Outer Coin Rim */}
        <circle cx="18" cy="18" r="16" fill="url(#token-gold)" stroke="#FEF08A" strokeWidth="1.5" />
        <circle cx="18" cy="18" r="13" fill="#EAB308" stroke="#CA8A04" strokeWidth="0.8" />

        {/* Raised Inner Energy Star */}
        <polygon
          points="18,7 21,14 29,15 23,20 25,28 18,24 11,28 13,20 7,15 15,14"
          fill="#FFFBEB"
          stroke="#FACC15"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

/**
 * Horizon Glow with Planet Silhouette and Nebula
 */
export function HorizonBackdrop() {
  return (
    <div className="absolute inset-x-0 top-0 h-28 pointer-events-none overflow-hidden">
      {/* Soft purple/magenta horizon gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-purple-900/60 via-fuchsia-950/40 to-transparent" />

      {/* Distant Ringed Planet */}
      <div className="absolute top-2 right-6 w-12 h-12 opacity-40">
        <svg viewBox="0 0 48 48" className="w-full h-full">
          {/* Planet Body */}
          <circle cx="24" cy="24" r="12" fill="#7C3AED" />
          <circle cx="21" cy="21" r="10" fill="#9333EA" opacity="0.6" />
          {/* Planetary Ring */}
          <ellipse cx="24" cy="24" rx="22" ry="5" fill="none" stroke="#F472B6" strokeWidth="1.8" transform="rotate(-25 24 24)" />
        </svg>
      </div>

      {/* Nebula Cloud Glow */}
      <div className="absolute top-4 left-1/3 w-32 h-14 bg-gradient-to-r from-purple-500/20 via-pink-500/25 to-indigo-500/10 blur-xl rounded-full" />

      {/* Horizon Laser Edge */}
      <div className="absolute bottom-0 inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent shadow-[0_0_8px_#38BDF8]" />
    </div>
  );
}

