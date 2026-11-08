import React from 'react';
import { createMulberry32, hashStringToSeed } from '@engines/common/prng';

export interface PuzzleScene {
  id: string;
  title: string;
  theme: string;
  fingerprint: string;
  cellFeatureCounts: number[];
  renderArtwork: () => React.ReactNode;
}

export const SKY_PALETTES = [
  { id: 'day-blue', name: 'Sunny Blue Sky', stops: ['#0284C7', '#38BDF8', '#BAE6FD'] },
  { id: 'sunset-gold', name: 'Sunset Glow', stops: ['#1E1B4B', '#7C2D12', '#C2410C', '#FBBF24'] },
  { id: 'dawn-rose', name: 'Dawn Rose', stops: ['#3B0764', '#9D174D', '#F43F5E', '#FED7AA'] },
  { id: 'night-star', name: 'Starry Midnight', stops: ['#020617', '#0F172A', '#1E1B4B'] },
  { id: 'storm-grey', name: 'Storm Approaching', stops: ['#0F172A', '#334155', '#475569', '#0D9488'] },
  { id: 'golden-hour', name: 'Golden Hour', stops: ['#78350F', '#B45309', '#F59E0B', '#FEF08A'] },
  { id: 'twilight-purple', name: 'Twilight Purple', stops: ['#2E1065', '#581C87', '#9333EA', '#E9D5FF'] },
  { id: 'aurora-emerald', name: 'Northern Emerald', stops: ['#022C22', '#064E3B', '#047857', '#6EE7B7'] },
] as const;

export const HORIZON_TYPES = [
  'sea',
  'savannah',
  'city',
  'hills',
  'desert',
  'village',
] as const;

export const OBJECT_TYPES = [
  'palm',
  'acacia',
  'building',
  'boat',
  'umbrella',
  'kite',
  'bird_flock',
  'cloud',
  'sun',
  'moon',
  'hut',
  'market_stall',
  'hill',
  'flower_cluster',
] as const;

export type HorizonType = (typeof HORIZON_TYPES)[number];
export type ObjectType = (typeof OBJECT_TYPES)[number];

interface SceneObject {
  type: ObjectType;
  x: number;
  y: number;
  scale: number;
  cell: number;
}

export function generatePuzzleScene(seed: string): PuzzleScene {
  const seedNum = hashStringToSeed(seed + '_puzzle_scene_v2');
  const prng = createMulberry32(seedNum);

  // 1. Pick Sky Palette (at least 8)
  const skyIndex = Math.floor(prng() * SKY_PALETTES.length);
  const sky = SKY_PALETTES[skyIndex];

  // 2. Pick Horizon Type (at least 6)
  const horizonIndex = Math.floor(prng() * HORIZON_TYPES.length);
  const horizon = HORIZON_TYPES[horizonIndex];

  // 3. Pick Celestial Body
  const celestialType: 'sun' | 'moon' = sky.id === 'night-star' ? 'moon' : prng() < 0.75 ? 'sun' : 'moon';
  const celestialCol = Math.floor(prng() * 4); // 0..3
  const celestialX = celestialCol * 100 + 30 + prng() * 40;
  const celestialY = 25 + prng() * 45;

  // Track feature counts per cell (12 cells: 4 columns x 3 rows)
  const cellFeatureCounts = Array(12).fill(0);

  // Base features:
  // Sky in row 0
  for (let c = 0; c < 4; c++) cellFeatureCounts[c] += 1;
  // Celestial body adds feature to its cell
  cellFeatureCounts[celestialCol] += 1;
  // Horizon in row 1
  for (let c = 0; c < 4; c++) cellFeatureCounts[4 + c] += 1;
  // Ground/water in row 2
  for (let c = 0; c < 4; c++) cellFeatureCounts[8 + c] += 1;

  // 4. Place Scene Objects across cells
  const objects: SceneObject[] = [];

  // Celestial object
  objects.push({
    type: celestialType,
    x: celestialX,
    y: celestialY,
    scale: 1,
    cell: celestialCol,
  });

  // Clouds in sky
  const cloudCount = 1 + Math.floor(prng() * 3);
  for (let i = 0; i < cloudCount; i++) {
    const col = (celestialCol + 1 + i) % 4;
    const cx = col * 100 + 20 + prng() * 50;
    const cy = 25 + prng() * 45;
    objects.push({ type: 'cloud', x: cx, y: cy, scale: 0.8 + prng() * 0.4, cell: col });
    cellFeatureCounts[col] += 1;
  }

  // Horizon-specific midground elements (row 1, cells 4..7)
  if (horizon === 'sea') {
    const boatCol = Math.floor(prng() * 4);
    objects.push({ type: 'boat', x: boatCol * 100 + 30 + prng() * 40, y: 155 + prng() * 20, scale: 0.9, cell: 4 + boatCol });
    cellFeatureCounts[4 + boatCol] += 1;
  } else if (horizon === 'savannah') {
    const acaciaCol = Math.floor(prng() * 4);
    objects.push({ type: 'acacia', x: acaciaCol * 100 + 30 + prng() * 40, y: 135 + prng() * 20, scale: 0.95, cell: 4 + acaciaCol });
    cellFeatureCounts[4 + acaciaCol] += 1;
  } else if (horizon === 'city') {
    for (let c = 0; c < 4; c++) {
      objects.push({ type: 'building', x: c * 100 + 15 + prng() * 30, y: 110 + prng() * 30, scale: 0.85 + prng() * 0.3, cell: 4 + c });
      cellFeatureCounts[4 + c] += 1;
    }
  } else if (horizon === 'hills') {
    const hillCol = Math.floor(prng() * 4);
    objects.push({ type: 'hill', x: hillCol * 100 + 20 + prng() * 50, y: 140 + prng() * 20, scale: 1, cell: 4 + hillCol });
    cellFeatureCounts[4 + hillCol] += 1;
  } else if (horizon === 'desert') {
    const palmCol = Math.floor(prng() * 4);
    objects.push({ type: 'palm', x: palmCol * 100 + 35 + prng() * 30, y: 140 + prng() * 20, scale: 0.9, cell: 4 + palmCol });
    cellFeatureCounts[4 + palmCol] += 1;
  } else if (horizon === 'village') {
    const hutCol = Math.floor(prng() * 4);
    objects.push({ type: 'hut', x: hutCol * 100 + 30 + prng() * 35, y: 145 + prng() * 20, scale: 0.9, cell: 4 + hutCol });
    cellFeatureCounts[4 + hutCol] += 1;
  }

  // COMPOSITION RULE ENFORCEMENT:
  // Every cell in all 12 cells must contain at least 2 features!
  // If any cell has < 2 features, add a contextual object from our 14 types.
  for (let cell = 0; cell < 12; cell++) {
    const col = cell % 4;
    const row = Math.floor(cell / 4);
    const cellLeft = col * 100;
    const cellTop = row * 100;

    while (cellFeatureCounts[cell] < 2) {
      let chosenType: ObjectType;
      let ox: number;
      let oy: number;
      const sc: number = 0.85 + prng() * 0.25;

      if (row === 0) {
        // Sky row: bird_flock, cloud, kite, or celestial
        const skyChoices: ObjectType[] = ['bird_flock', 'cloud', 'kite'];
        chosenType = skyChoices[Math.floor(prng() * skyChoices.length)];
        ox = cellLeft + 25 + prng() * 50;
        oy = cellTop + 25 + prng() * 50;
      } else if (row === 1) {
        // Horizon row: palm, acacia, building, boat, hill, hut
        const midChoices: ObjectType[] = ['palm', 'acacia', 'hill', 'boat', 'building', 'bird_flock'];
        chosenType = midChoices[Math.floor(prng() * midChoices.length)];
        ox = cellLeft + 25 + prng() * 50;
        oy = cellTop + 30 + prng() * 45;
      } else {
        // Ground row: flower_cluster, market_stall, umbrella, hut, palm
        const groundChoices: ObjectType[] = ['flower_cluster', 'umbrella', 'market_stall', 'hut', 'palm'];
        chosenType = groundChoices[Math.floor(prng() * groundChoices.length)];
        ox = cellLeft + 25 + prng() * 50;
        oy = cellTop + 30 + prng() * 45;
      }

      objects.push({
        type: chosenType,
        x: ox,
        y: oy,
        scale: sc,
        cell,
      });

      cellFeatureCounts[cell] += 1;
    }
  }

  // Generate fingerprint
  const fingerprint = `sky:${sky.id}_hor:${horizon}_cel:${celestialType}_objs:${objects.length}_${objects
    .map((o) => `${o.type}@${Math.round(o.x)},${Math.round(o.y)}`)
    .slice(0, 8)
    .join(';')}`;

  // Descriptive Title
  const title = `${sky.name} over ${horizon.charAt(0).toUpperCase() + horizon.slice(1)}`;

  // SVG Artwork Renderer
  const renderArtwork = () => (
    <g id={`generated-scene-${sky.id}-${horizon}`}>
      <defs>
        <linearGradient id={`sky-grad-${seedNum}`} x1="0" y1="0" x2="0" y2="1">
          {sky.stops.map((color, idx) => (
            <stop
              key={idx}
              offset={`${(idx / (sky.stops.length - 1)) * 100}%`}
              stopColor={color}
            />
          ))}
        </linearGradient>

        {/* Water or Ground Gradient */}
        <linearGradient id={`ground-grad-${seedNum}`} x1="0" y1="0" x2="0" y2="1">
          {horizon === 'sea' ? (
            <>
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="45%" stopColor="#0369A1" />
              <stop offset="100%" stopColor="#0284C7" />
            </>
          ) : horizon === 'savannah' ? (
            <>
              <stop offset="0%" stopColor="#B45309" />
              <stop offset="50%" stopColor="#D97706" />
              <stop offset="100%" stopColor="#78350F" />
            </>
          ) : horizon === 'desert' ? (
            <>
              <stop offset="0%" stopColor="#C2410C" />
              <stop offset="40%" stopColor="#EA580C" />
              <stop offset="100%" stopColor="#F59E0B" />
            </>
          ) : horizon === 'hills' ? (
            <>
              <stop offset="0%" stopColor="#15803D" />
              <stop offset="55%" stopColor="#16A34A" />
              <stop offset="100%" stopColor="#14532D" />
            </>
          ) : horizon === 'village' ? (
            <>
              <stop offset="0%" stopColor="#991B1B" />
              <stop offset="50%" stopColor="#B45309" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </>
          ) : (
            // city
            <>
              <stop offset="0%" stopColor="#1E1B4B" />
              <stop offset="50%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#020617" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* Sky Background */}
      <rect x="0" y="0" width="400" height="300" fill={`url(#sky-grad-${seedNum})`} />

      {/* Horizon Terrain / Water */}
      {horizon === 'sea' && (
        <g>
          <rect x="0" y="175" width="400" height="125" fill={`url(#ground-grad-${seedNum})`} />
          {/* Waves */}
          <path d="M 0 195 Q 50 190 100 195 T 200 195 T 300 195 T 400 195" stroke="#BAE6FD" strokeWidth="1.5" fill="none" opacity="0.6" />
          <path d="M 0 225 Q 70 220 140 225 T 280 225 T 400 225" stroke="#E0F2FE" strokeWidth="1.8" fill="none" opacity="0.7" />
          <path d="M 0 255 Q 60 250 120 255 T 240 255 T 360 255 T 400 255" stroke="#FFFFFF" strokeWidth="2" fill="none" opacity="0.8" />
          {/* Shoreline Beach at bottom */}
          <path d="M 0 280 Q 150 265 400 278 L 400 300 L 0 300 Z" fill="#FDE68A" />
        </g>
      )}

      {horizon === 'savannah' && (
        <g>
          {/* Distant Ridge */}
          <path d="M 0 160 Q 100 150 200 158 T 400 155 L 400 300 L 0 300 Z" fill="#78350F" opacity="0.45" />
          {/* Main Plains */}
          <path d="M 0 178 Q 80 170 160 176 T 320 174 T 400 177 L 400 300 L 0 300 Z" fill={`url(#ground-grad-${seedNum})`} />
          {/* Dirt Path */}
          <path d="M 120 180 Q 170 230 210 300 L 250 300 Q 200 230 145 180 Z" fill="#78350F" opacity="0.6" />
        </g>
      )}

      {horizon === 'city' && (
        <g>
          {/* Distant building blocks */}
          <rect x="20" y="90" width="35" height="120" fill="#312E81" opacity="0.7" />
          <rect x="70" y="65" width="40" height="145" fill="#1E1B4B" opacity="0.8" />
          <line x1="90" y1="40" x2="90" y2="65" stroke="#FBBF24" strokeWidth="1.5" />
          <rect x="130" y="80" width="45" height="130" fill="#312E81" opacity="0.7" />
          <rect x="210" y="55" width="38" height="155" fill="#1E1B4B" opacity="0.8" />
          <line x1="229" y1="30" x2="229" y2="55" stroke="#FBBF24" strokeWidth="1.5" />
          <rect x="270" y="85" width="42" height="125" fill="#312E81" opacity="0.7" />
          <rect x="330" y="70" width="45" height="140" fill="#1E1B4B" opacity="0.8" />
          {/* Waterfront / Street Ground */}
          <rect x="0" y="210" width="400" height="90" fill={`url(#ground-grad-${seedNum})`} />
          <line x1="0" y1="255" x2="400" y2="255" stroke="#FBBF24" strokeWidth="2" strokeDasharray="16 12" />
        </g>
      )}

      {horizon === 'hills' && (
        <g>
          {/* Distant Blue Ridge */}
          <path d="M 0 145 Q 90 120 180 142 T 360 135 T 400 140 L 400 300 L 0 300 Z" fill="#312E81" opacity="0.4" />
          {/* Midground Hills */}
          <path d="M 0 170 Q 110 150 220 168 T 400 160 L 400 300 L 0 300 Z" fill="#15803D" opacity="0.85" />
          {/* Foreground Rolling Knolls */}
          <path d="M 0 215 Q 120 190 240 212 T 400 205 L 400 300 L 0 300 Z" fill={`url(#ground-grad-${seedNum})`} />
        </g>
      )}

      {horizon === 'desert' && (
        <g>
          {/* Distant Dunes */}
          <path d="M 0 155 Q 120 135 240 152 T 400 145 L 400 300 L 0 300 Z" fill="#9A3412" opacity="0.5" />
          {/* Midground Ridge */}
          <path d="M 0 180 Q 90 165 180 178 T 360 172 T 400 178 L 400 300 L 0 300 Z" fill="#EA580C" opacity="0.85" />
          {/* Foreground Sweeping Dune */}
          <path d="M 0 225 Q 140 200 280 222 T 400 215 L 400 300 L 0 300 Z" fill={`url(#ground-grad-${seedNum})`} />
        </g>
      )}

      {horizon === 'village' && (
        <g>
          {/* Distant Bush/Tree Ridge */}
          <path d="M 0 155 Q 70 140 140 152 T 280 148 T 400 152 L 400 300 L 0 300 Z" fill="#365314" opacity="0.5" />
          {/* Village Red Earth Clearing */}
          <path d="M 0 175 Q 100 168 200 174 T 400 170 L 400 300 L 0 300 Z" fill={`url(#ground-grad-${seedNum})`} />
          {/* Winding Footpath */}
          <path d="M 70 180 Q 140 230 180 300 L 220 300 Q 170 230 100 180 Z" fill="#B45309" opacity="0.65" />
        </g>
      )}

      {/* Render Placed Objects */}
      {objects.map((obj, i) => (
        <g key={`obj-${i}`} transform={`translate(${obj.x}, ${obj.y}) scale(${obj.scale})`}>
          {renderVectorObject(obj.type)}
        </g>
      ))}
    </g>
  );

  return {
    id: `scene-${seedNum}`,
    title,
    theme: horizon,
    fingerprint,
    cellFeatureCounts,
    renderArtwork,
  };
}

export function getSceneBySeed(seed: string): PuzzleScene {
  return generatePuzzleScene(seed);
}

export function getSceneCellFeatureCounts(scene: PuzzleScene): number[] {
  return scene.cellFeatureCounts;
}

export function getPictureFingerprint(seed: string): string {
  return generatePuzzleScene(seed).fingerprint;
}

/**
 * Clean vector rendering of the 14 object types
 */
function renderVectorObject(type: ObjectType): React.ReactNode {
  switch (type) {
    case 'sun':
      return (
        <g id="obj-sun">
          <circle cx="0" cy="0" r="28" fill="#FDE047" opacity="0.25" />
          <circle cx="0" cy="0" r="20" fill="#FBBF24" opacity="0.5" />
          <circle cx="0" cy="0" r="14" fill="#FFFBEB" />
        </g>
      );
    case 'moon':
      return (
        <g id="obj-moon">
          <circle cx="0" cy="0" r="20" fill="#FEF08A" opacity="0.2" />
          <path
            d="M 0 -14 A 14 14 0 1 0 14 0 A 10 10 0 1 1 0 -14 Z"
            fill="#FEF08A"
          />
        </g>
      );
    case 'cloud':
      return (
        <g id="obj-cloud" fill="#FFFFFF" opacity="0.88">
          <circle cx="-16" cy="0" r="12" />
          <circle cx="0" cy="-6" r="15" />
          <circle cx="16" cy="0" r="12" />
          <ellipse cx="0" cy="5" rx="24" ry="7" />
        </g>
      );
    case 'bird_flock':
      return (
        <g id="obj-bird-flock" stroke="#1E1B4B" strokeWidth="1.8" fill="none" strokeLinecap="round">
          <path d="M -16 -6 Q -12 -12 -8 -6 Q -4 -12 0 -6" />
          <path d="M 6 -12 Q 10 -18 14 -12 Q 18 -18 22 -12" />
          <path d="M -6 6 Q -2 0 2 6 Q 6 0 10 6" />
        </g>
      );
    case 'kite':
      return (
        <g id="obj-kite">
          {/* Diamond sail */}
          <polygon points="0,-16 12,0 0,16 -12,0" fill="#EC4899" stroke="#BE185D" strokeWidth="1" />
          <line x1="0" y1="-16" x2="0" y2="16" stroke="#FDE047" strokeWidth="1" />
          <line x1="-12" y1="0" x2="12" y2="0" stroke="#FDE047" strokeWidth="1" />
          {/* Trailing tail */}
          <path d="M 0 16 Q 10 26 4 36 T 12 50" fill="none" stroke="#FACC15" strokeWidth="1" />
          <polygon points="2,26 8,24 6,28" fill="#38BDF8" />
          <polygon points="6,38 12,36 10,40" fill="#4ADE80" />
        </g>
      );
    case 'palm':
      return (
        <g id="obj-palm">
          {/* Trunk */}
          <path d="M -3 30 Q 0 12 8 -6 L 12 -6 Q 4 12 2 30 Z" fill="#78350F" />
          {/* Fronds */}
          <path d="M 10 -6 Q 24 -18 32 -10 Q 24 -6 10 -6" fill="#15803D" />
          <path d="M 10 -6 Q 16 -24 8 -26 Q 6 -14 10 -6" fill="#16A34A" />
          <path d="M 10 -6 Q -6 -24 -14 -16 Q -2 -10 10 -6" fill="#15803D" />
          <path d="M 10 -6 Q -16 -8 -22 2 Q -8 2 10 -6" fill="#16A34A" />
          <path d="M 10 -6 Q 22 2 28 10 Q 18 6 10 -6" fill="#15803D" />
          {/* Coconuts */}
          <circle cx="8" cy="-4" r="2.5" fill="#451A03" />
          <circle cx="12" cy="-4" r="2.5" fill="#451A03" />
        </g>
      );
    case 'acacia':
      return (
        <g id="obj-acacia">
          {/* Branching Trunk */}
          <path d="M -3 35 L -1 16 L -16 6 L -14 4 L 0 12 L 14 4 L 16 6 L 1 16 L 3 35 Z" fill="#451A03" />
          {/* Layered Flat Umbrella Canopy */}
          <ellipse cx="-16" cy="2" rx="18" ry="4.5" fill="#14532D" />
          <ellipse cx="16" cy="2" rx="18" ry="4.5" fill="#15803D" />
          <ellipse cx="0" cy="-6" rx="24" ry="5.5" fill="#166534" />
        </g>
      );
    case 'building':
      return (
        <g id="obj-building">
          <rect x="-16" y="-30" width="32" height="60" fill="#1E293B" stroke="#0F172A" strokeWidth="1" />
          {/* Lit Windows */}
          <g fill="#FDE047" opacity="0.85">
            <rect x="-11" y="-24" width="4" height="4" />
            <rect x="-3" y="-24" width="4" height="4" />
            <rect x="5" y="-24" width="4" height="4" />
            <rect x="-11" y="-12" width="4" height="4" />
            <rect x="5" y="-12" width="4" height="4" />
            <rect x="-11" y="0" width="4" height="4" />
            <rect x="-3" y="0" width="4" height="4" />
            <rect x="5" y="0" width="4" height="4" />
            <rect x="-11" y="12" width="4" height="4" />
            <rect x="5" y="12" width="4" height="4" />
          </g>
          {/* Spire */}
          <line x1="0" y1="-30" x2="0" y2="-42" stroke="#F59E0B" strokeWidth="1.5" />
        </g>
      );
    case 'boat':
      return (
        <g id="obj-boat">
          {/* Hull */}
          <path d="M -22 6 L -16 16 L 16 16 L 24 6 Z" fill="#9A3412" stroke="#451A03" strokeWidth="1" />
          {/* Mast */}
          <line x1="2" y1="6" x2="2" y2="-18" stroke="#78350F" strokeWidth="1.8" />
          {/* Sail */}
          <polygon points="4,-16 20,4 4,4" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
          <polygon points="0,-14 -12,4 0,4" fill="#BAE6FD" opacity="0.9" />
        </g>
      );
    case 'umbrella':
      return (
        <g id="obj-umbrella">
          {/* Pole */}
          <line x1="0" y1="-6" x2="0" y2="28" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
          {/* Canopy */}
          <path d="M -22 -6 A 22 22 0 0 1 22 -6 Z" fill="#EF4444" />
          <path d="M -11 -6 A 22 22 0 0 1 11 -6 Z" fill="#FACC15" />
          <circle cx="0" cy="-6" r="2" fill="#FFFFFF" />
        </g>
      );
    case 'hut':
      return (
        <g id="obj-hut">
          {/* Round Wall Base */}
          <rect x="-16" y="0" width="32" height="18" rx="2" fill="#B45309" stroke="#78350F" strokeWidth="1" />
          {/* Arched Door */}
          <path d="M -4 18 L -4 8 A 4 4 0 0 1 4 8 L 4 18 Z" fill="#451A03" />
          {/* Thatched Conical Roof */}
          <polygon points="0,-16 22,2 -22,2" fill="#CA8A04" stroke="#A16207" strokeWidth="1" />
          <line x1="0" y1="-16" x2="0" y2="-19" stroke="#78350F" strokeWidth="1.5" />
        </g>
      );
    case 'market_stall':
      return (
        <g id="obj-market-stall">
          {/* Table / Counter */}
          <rect x="-20" y="4" width="40" height="16" fill="#78350F" stroke="#451A03" strokeWidth="1" />
          {/* Fruit Crates */}
          <circle cx="-10" cy="0" r="3.5" fill="#EA580C" />
          <circle cx="0" cy="0" r="3.5" fill="#EAB308" />
          <circle cx="10" cy="0" r="3.5" fill="#16A34A" />
          {/* Awning Poles */}
          <line x1="-18" y1="4" x2="-18" y2="-12" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="18" y1="4" x2="18" y2="-12" stroke="#94A3B8" strokeWidth="1.5" />
          {/* Striped Canopy Awning */}
          <polygon points="-22,-8 22,-8 20,-18 -20,-18" fill="#DC2626" />
          <polygon points="-12,-8 -4,-8 -5,-18 -11,-18" fill="#FFFFFF" />
          <polygon points="4,-8 12,-8 11,-18 5,-18" fill="#FFFFFF" />
        </g>
      );
    case 'hill':
      return (
        <g id="obj-hill">
          {/* Dome Rock Outcrop */}
          <path d="M -35 24 Q 0 -18 35 24 Z" fill="#15803D" stroke="#166534" strokeWidth="1.2" />
          <path d="M 0 -18 Q 18 4 35 24 L 0 24 Z" fill="#14532D" opacity="0.4" />
        </g>
      );
    case 'flower_cluster':
      return (
        <g id="obj-flower-cluster">
          {/* Leaves */}
          <ellipse cx="-8" cy="4" rx="7" ry="3" transform="rotate(-30 -8 4)" fill="#16A34A" />
          <ellipse cx="8" cy="4" rx="7" ry="3" transform="rotate(30 8 4)" fill="#15803D" />
          {/* Flowers */}
          <circle cx="-7" cy="-2" r="5" fill="#F43F5E" />
          <circle cx="-7" cy="-2" r="1.8" fill="#FDE047" />
          <circle cx="7" cy="-2" r="5" fill="#EC4899" />
          <circle cx="7" cy="-2" r="1.8" fill="#FDE047" />
          <circle cx="0" cy="-8" r="6" fill="#FB7185" />
          <circle cx="0" cy="-8" r="2.2" fill="#FDE047" />
        </g>
      );
    default:
      return null;
  }
}
