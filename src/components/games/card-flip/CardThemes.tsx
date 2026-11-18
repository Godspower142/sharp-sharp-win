/**
 * Card Themes, Icons, Backs and Table Felt Palettes
 *
 * Provides:
 * - 8 original thematic icon sets (10 SVG icons each = 80 original vector icons)
 * - Distinct silhouettes and color palettes so color is never the only cue
 * - Deterministic seeded selector mapping 8 icons to engine CARD_SYMBOLS
 * - 4 distinct card-back designs and 3 table felt tints
 * - 3-round non-repetition memory in demo mode
 */

import { CardSymbol, CARD_SYMBOLS } from '@engines/card-flip/types';
import { createMulberry32, hashStringToSeed, shuffleArray } from '@engines/common/prng';

export type CardThemeId =
  | 'street-food'
  | 'animals'
  | 'space'
  | 'sports'
  | 'music'
  | 'gems'
  | 'transport'
  | 'weather';

export interface ThemedIconDef {
  id: string;
  name: string;
  silhouette: string; // Brief description of distinct outline
  renderSvg: (className?: string) => React.ReactNode;
}

export interface CardThemeDef {
  id: CardThemeId;
  name: string;
  accentColor: string;
  borderColor: string;
  icons: ThemedIconDef[];
}

export type CardBackDesignId = 'royal-crest' | 'cosmic-nebula' | 'geometric-circuit' | 'baroque-filigree';

export interface CardBackDef {
  id: CardBackDesignId;
  name: string;
  accentColor: string;
  emblemSvg: () => React.ReactNode;
  patternSvg: () => React.ReactNode;
}

export type TableFeltId = 'royal-purple' | 'midnight-violet' | 'imperial-plum';

export interface TableFeltDef {
  id: TableFeltId;
  name: string;
  bgGradient: string;
  rimColor: string;
}

export interface SeededRoundVisuals {
  theme: CardThemeDef;
  cardBack: CardBackDef;
  tableFelt: TableFeltDef;
  symbolToIconMap: Record<CardSymbol, ThemedIconDef>;
}

// Storage key for 3-round non-repetition in demo mode
const STORAGE_KEY_RECENT_THEMES = 'ssw_card_flip_recent_themes';

// ─────────────────────────────────────────────────────────────────────────────
// 8 THEMES (10 ICONS EACH = 80 UNIQUE ICONS)
// ─────────────────────────────────────────────────────────────────────────────

export const CARD_THEMES: Record<CardThemeId, CardThemeDef> = {
  'street-food': {
    id: 'street-food',
    name: 'Street Food',
    accentColor: '#F59E0B',
    borderColor: '#D97706',
    icons: [
      {
        id: 'taco',
        name: 'Taco',
        silhouette: 'crescent shell with scalloped top fillings',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Taco Shell Crescent */}
            <path d="M6 34 C6 18, 42 18, 42 34 Z" fill="#FBBF24" stroke="#D97706" strokeWidth="2.5" />
            {/* Fillings */}
            <path d="M12 28 Q16 22 20 28 Q24 22 28 28 Q32 22 36 28" fill="#10B981" stroke="#047857" strokeWidth="2" />
            <circle cx="16" cy="24" r="2.5" fill="#EF4444" />
            <circle cx="24" cy="23" r="2.5" fill="#EF4444" />
            <circle cx="32" cy="24" r="2.5" fill="#EF4444" />
            <path d="M8 34 C12 30, 36 30, 40 34" stroke="#B45309" strokeWidth="1.5" strokeDasharray="2 2" />
          </svg>
        ),
      },
      {
        id: 'burger',
        name: 'Burger',
        silhouette: 'stacked dome bun and patty sandwich',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Top Bun Dome */}
            <path d="M10 20 C10 10, 38 10, 38 20 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
            {/* Seeds */}
            <circle cx="18" cy="14" r="1" fill="#FEF08A" />
            <circle cx="24" cy="13" r="1" fill="#FEF08A" />
            <circle cx="30" cy="15" r="1" fill="#FEF08A" />
            {/* Lettuce & Tomato */}
            <path d="M8 22 Q12 20 16 22 Q20 20 24 22 Q28 20 32 22 Q36 20 40 22" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
            <rect x="10" y="24" width="28" height="3" rx="1.5" fill="#EF4444" />
            {/* Patty */}
            <rect x="8" y="28" width="32" height="6" rx="3" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
            {/* Bottom Bun */}
            <path d="M10 35 H38 C38 39, 10 39, 10 35 Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          </svg>
        ),
      },
      {
        id: 'noodles',
        name: 'Noodle Bowl',
        silhouette: 'deep round bowl with chopsticks protruding diagonally',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Chopsticks */}
            <line x1="8" y1="8" x2="38" y2="28" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="12" y1="6" x2="40" y2="25" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
            {/* Noodles Heap */}
            <path d="M14 22 Q24 16 34 22" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
            {/* Bowl */}
            <path d="M10 22 H38 C38 36, 10 36, 10 22 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" />
            <rect x="18" y="36" width="12" height="3" rx="1" fill="#B91C1C" />
          </svg>
        ),
      },
      {
        id: 'boba',
        name: 'Boba Tea',
        silhouette: 'tapered drink cup with wide straw and dark pearls',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Thick Straw */}
            <line x1="24" y1="6" x2="24" y2="22" stroke="#F43F5E" strokeWidth="4" strokeLinecap="round" />
            {/* Cup */}
            <path d="M14 16 H34 L31 40 H17 Z" fill="#FED7AA" stroke="#EA580C" strokeWidth="2" />
            <rect x="12" y="14" width="24" height="4" rx="2" fill="#FB923C" />
            {/* Boba Pearls */}
            <circle cx="20" cy="35" r="2.5" fill="#431407" />
            <circle cx="27" cy="35" r="2.5" fill="#431407" />
            <circle cx="24" cy="30" r="2.5" fill="#431407" />
          </svg>
        ),
      },
      {
        id: 'pizza',
        name: 'Pizza Slice',
        silhouette: 'triangular wedge with rounded crust arc',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Crust Arc */}
            <path d="M10 14 Q24 8 38 14" stroke="#D97706" strokeWidth="4.5" strokeLinecap="round" />
            {/* Cheese Triangle */}
            <path d="M11 15 L24 40 L37 15 Q24 10 11 15 Z" fill="#FBBF24" stroke="#D97706" strokeWidth="1.5" />
            {/* Pepperoni */}
            <circle cx="21" cy="22" r="3" fill="#DC2626" />
            <circle cx="28" cy="26" r="2.5" fill="#DC2626" />
            <circle cx="23" cy="33" r="2" fill="#DC2626" />
          </svg>
        ),
      },
      {
        id: 'hotdog',
        name: 'Hot Dog',
        silhouette: 'horizontal oblong sausage nestled in bun with mustard squiggles',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Bun */}
            <rect x="8" y="20" width="32" height="15" rx="7.5" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
            {/* Sausage */}
            <rect x="6" y="17" width="36" height="8" rx="4" fill="#DC2626" stroke="#991B1B" strokeWidth="1.5" />
            {/* Mustard Zigzag */}
            <path d="M12 21 Q15 18 18 21 Q21 24 24 21 Q27 18 30 21 Q33 24 36 21" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" fill="none" />
          </svg>
        ),
      },
      {
        id: 'pretzel',
        name: 'Pretzel',
        silhouette: 'interlocking three-loop knotted pastry',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path
              d="M16 16 C8 16 8 30 18 34 L24 38 L30 34 C40 30 40 16 32 16 C26 16 24 22 24 26 C24 22 22 16 16 16 Z"
              stroke="#92400E"
              strokeWidth="4"
              strokeLinejoin="round"
              fill="#D97706"
            />
            <circle cx="14" cy="22" r="1" fill="#FEF08A" />
            <circle cx="34" cy="22" r="1" fill="#FEF08A" />
            <circle cx="24" cy="33" r="1" fill="#FEF08A" />
          </svg>
        ),
      },
      {
        id: 'sushi',
        name: 'Sushi Roll',
        silhouette: 'cylindrical roll with dark nori wrap and bright rice center',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Nori Ring */}
            <ellipse cx="24" cy="24" rx="16" ry="14" fill="#14532D" stroke="#052E16" strokeWidth="2" />
            {/* Rice */}
            <ellipse cx="24" cy="24" rx="12" ry="10" fill="#F8FAFC" />
            {/* Salmon & Cucumber centers */}
            <circle cx="22" cy="24" r="3.5" fill="#F97316" />
            <circle cx="27" cy="23" r="2.5" fill="#22C55E" />
          </svg>
        ),
      },
      {
        id: 'icecream',
        name: 'Ice Cream',
        silhouette: 'conical waffle base with scalloped scoop topping',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Waffle Cone */}
            <path d="M16 24 L24 42 L32 24 Z" fill="#D97706" stroke="#92400E" strokeWidth="2" />
            {/* Crosshatch */}
            <line x1="18" y1="28" x2="30" y2="28" stroke="#B45309" strokeWidth="1" />
            <line x1="20" y1="33" x2="28" y2="33" stroke="#B45309" strokeWidth="1" />
            {/* Scoop */}
            <circle cx="24" cy="18" r="9" fill="#EC4899" stroke="#BE185D" strokeWidth="2" />
            <circle cx="24" cy="11" r="2.5" fill="#DC2626" />
          </svg>
        ),
      },
      {
        id: 'donut',
        name: 'Glazed Donut',
        silhouette: 'torus ring with wavy frosting and sprinkles',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Doughnut Body */}
            <circle cx="24" cy="24" r="16" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
            {/* Frosting */}
            <circle cx="24" cy="24" r="13" fill="#F43F5E" />
            {/* Hole */}
            <circle cx="24" cy="24" r="5.5" fill="#FFFDF8" stroke="#B45309" strokeWidth="2" />
            {/* Sprinkles */}
            <line x1="15" y1="20" x2="18" y2="18" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
            <line x1="29" y1="18" x2="32" y2="21" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
            <line x1="22" y1="33" x2="26" y2="33" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ),
      },
    ],
  },

  'animals': {
    id: 'animals',
    name: 'Animals',
    accentColor: '#10B981',
    borderColor: '#059669',
    icons: [
      {
        id: 'lion',
        name: 'Lion',
        silhouette: 'radiating circular mane framing a proud feline face',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Mane */}
            <circle cx="24" cy="24" r="16" fill="#F59E0B" stroke="#B45309" strokeWidth="2" strokeDasharray="4 2" />
            {/* Face */}
            <circle cx="24" cy="25" r="10" fill="#FCD34D" />
            <circle cx="20" cy="23" r="1.5" fill="#78350F" />
            <circle cx="28" cy="23" r="1.5" fill="#78350F" />
            <polygon points="24,26 22,29 26,29" fill="#92400E" />
          </svg>
        ),
      },
      {
        id: 'owl',
        name: 'Owl',
        silhouette: 'compact rounded body with two huge ocular rings and ear tufts',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Body & Ear Tufts */}
            <path d="M14 12 L18 16 H30 L34 12 V34 C34 40, 14 40, 14 34 Z" fill="#7C3AED" stroke="#5B21B6" strokeWidth="2" />
            {/* Big Eyes */}
            <circle cx="19" cy="22" r="5" fill="#FEF08A" stroke="#5B21B6" strokeWidth="1.5" />
            <circle cx="29" cy="22" r="5" fill="#FEF08A" stroke="#5B21B6" strokeWidth="1.5" />
            <circle cx="19" cy="22" r="2.5" fill="#1E1B4B" />
            <circle cx="29" cy="22" r="2.5" fill="#1E1B4B" />
            <polygon points="24,25 22,29 26,29" fill="#F59E0B" />
          </svg>
        ),
      },
      {
        id: 'elephant',
        name: 'Elephant',
        silhouette: 'massive head with arched trunk reaching upward and floppy ears',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Left & Right Big Ears */}
            <circle cx="13" cy="22" r="7" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
            <circle cx="35" cy="22" r="7" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
            {/* Head */}
            <circle cx="24" cy="22" r="10" fill="#CBD5E1" stroke="#475569" strokeWidth="2" />
            {/* Trunk Up */}
            <path d="M22 28 Q24 38 30 36 Q32 34 30 32" stroke="#64748B" strokeWidth="3" strokeLinecap="round" fill="none" />
            <circle cx="20" cy="20" r="1.5" fill="#1E293B" />
            <circle cx="28" cy="20" r="1.5" fill="#1E293B" />
          </svg>
        ),
      },
      {
        id: 'fox',
        name: 'Fox',
        silhouette: 'triangular tapered muzzle with sharp tall triangular ears',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Pointy Ears */}
            <polygon points="12,12 18,24 10,22" fill="#EA580C" stroke="#9A3412" strokeWidth="1.5" />
            <polygon points="36,12 38,22 30,24" fill="#EA580C" stroke="#9A3412" strokeWidth="1.5" />
            {/* Triangular Face */}
            <polygon points="12,22 36,22 24,38" fill="#F97316" stroke="#C2410C" strokeWidth="2" />
            {/* White Cheeks */}
            <polygon points="14,24 24,36 18,30" fill="#FFFFFF" />
            <polygon points="34,24 24,36 30,30" fill="#FFFFFF" />
            <circle cx="24" cy="37" r="2" fill="#18181B" />
          </svg>
        ),
      },
      {
        id: 'panda',
        name: 'Panda',
        silhouette: 'two prominent black round ear disks on a white bear dome',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Black Ears */}
            <circle cx="14" cy="14" r="5" fill="#18181B" />
            <circle cx="34" cy="14" r="5" fill="#18181B" />
            {/* White Head */}
            <circle cx="24" cy="25" r="13" fill="#F8FAFC" stroke="#334155" strokeWidth="2" />
            {/* Eye Patches */}
            <ellipse cx="19" cy="24" rx="3.5" ry="4.5" fill="#18181B" />
            <ellipse cx="29" cy="24" rx="3.5" ry="4.5" fill="#18181B" />
            <circle cx="19" cy="24" r="1.2" fill="#FFFFFF" />
            <circle cx="29" cy="24" r="1.2" fill="#FFFFFF" />
            <ellipse cx="24" cy="30" rx="2" ry="1.5" fill="#18181B" />
          </svg>
        ),
      },
      {
        id: 'turtle',
        name: 'Turtle',
        silhouette: 'segmented dome carapace with four paddled flippers',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Flippers */}
            <circle cx="13" cy="17" r="3.5" fill="#15803D" />
            <circle cx="35" cy="17" r="3.5" fill="#15803D" />
            <circle cx="14" cy="33" r="3" fill="#15803D" />
            <circle cx="34" cy="33" r="3" fill="#15803D" />
            {/* Head */}
            <circle cx="24" cy="12" r="4" fill="#15803D" />
            {/* Shell */}
            <ellipse cx="24" cy="25" rx="12" ry="10" fill="#22C55E" stroke="#166534" strokeWidth="2" />
            <polygon points="24,19 28,24 24,29 20,24" stroke="#166534" strokeWidth="1.5" fill="#4ADE80" />
          </svg>
        ),
      },
      {
        id: 'dolphin',
        name: 'Dolphin',
        silhouette: 'graceful leaping arched crescent with dorsal fin and flukes',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path
              d="M10 32 C12 18, 30 14, 38 20 C34 26, 26 28, 20 28 L12 36 L16 30 Z"
              fill="#0284C7"
              stroke="#0369A1"
              strokeWidth="2"
            />
            {/* Dorsal Fin */}
            <path d="M22 17 L25 10 L28 17 Z" fill="#0284C7" />
            <circle cx="34" cy="21" r="1.5" fill="#FFFFFF" />
          </svg>
        ),
      },
      {
        id: 'penguin',
        name: 'Penguin',
        silhouette: 'teardrop tuxedo silhouette with white belly and orange flipper feet',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Black Body */}
            <ellipse cx="24" cy="25" rx="11" ry="14" fill="#0F172A" stroke="#020617" strokeWidth="1.5" />
            {/* White Belly */}
            <ellipse cx="24" cy="27" rx="7" ry="10" fill="#F8FAFC" />
            {/* Beak & Feet */}
            <polygon points="24,18 21,21 27,21" fill="#F97316" />
            <circle cx="20" cy="17" r="1" fill="#FFFFFF" />
            <circle cx="28" cy="17" r="1" fill="#FFFFFF" />
            <rect x="18" y="38" width="4" height="2" rx="1" fill="#F97316" />
            <rect x="26" y="38" width="4" height="2" rx="1" fill="#F97316" />
          </svg>
        ),
      },
      {
        id: 'rabbit',
        name: 'Rabbit',
        silhouette: 'two very tall vertical ears towering over a round bunny chin',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Tall Ears */}
            <ellipse cx="19" cy="14" rx="3" ry="8" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
            <ellipse cx="29" cy="14" rx="3" ry="8" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
            <ellipse cx="19" cy="14" rx="1.5" ry="5.5" fill="#F472B6" />
            <ellipse cx="29" cy="14" rx="1.5" ry="5.5" fill="#F472B6" />
            {/* Head */}
            <circle cx="24" cy="29" r="9" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" />
            <circle cx="21" cy="28" r="1.2" fill="#1E293B" />
            <circle cx="27" cy="28" r="1.2" fill="#1E293B" />
            <polygon points="24,31 23,32.5 25,32.5" fill="#F43F5E" />
          </svg>
        ),
      },
      {
        id: 'bee',
        name: 'Bee',
        silhouette: 'striped oval thorax with dual gossamer wings and stinger',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Wings */}
            <ellipse cx="18" cy="16" rx="5" ry="7" transform="rotate(-30 18 16)" fill="#BAE6FD" opacity="0.8" stroke="#0284C7" strokeWidth="1" />
            <ellipse cx="30" cy="16" rx="5" ry="7" transform="rotate(30 30 16)" fill="#BAE6FD" opacity="0.8" stroke="#0284C7" strokeWidth="1" />
            {/* Body */}
            <ellipse cx="24" cy="26" rx="10" ry="8" fill="#FACC15" stroke="#713F12" strokeWidth="1.5" />
            <line x1="21" y1="18" x2="21" y2="34" stroke="#18181B" strokeWidth="2.5" />
            <line x1="27" y1="18" x2="27" y2="34" stroke="#18181B" strokeWidth="2.5" />
            <polygon points="34,26 38,25 38,27" fill="#18181B" />
          </svg>
        ),
      },
    ],
  },

  'space': {
    id: 'space',
    name: 'Space',
    accentColor: '#38BDF8',
    borderColor: '#0284C7',
    icons: [
      {
        id: 'saturn',
        name: 'Saturn',
        silhouette: 'central spherical sphere sliced by an angled equatorial ring',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="10" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
            {/* Ring */}
            <ellipse cx="24" cy="24" rx="18" ry="5" transform="rotate(-25 24 24)" stroke="#FDE047" strokeWidth="2.5" />
          </svg>
        ),
      },
      {
        id: 'helmet',
        name: 'Astronaut Helmet',
        silhouette: 'spherical bubble dome with large reflective gold visor',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="23" r="14" fill="#F8FAFC" stroke="#64748B" strokeWidth="2" />
            {/* Gold Visor */}
            <rect x="15" y="17" width="18" height="12" rx="6" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
            <path d="M18 19 L28 19" stroke="#FEF08A" strokeWidth="1.5" strokeLinecap="round" />
            <rect x="18" y="37" width="12" height="4" rx="1.5" fill="#475569" />
          </svg>
        ),
      },
      {
        id: 'comet',
        name: 'Comet',
        silhouette: 'blazing nucleus trailed by three diagonal streaming tails',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <line x1="12" y1="12" x2="28" y2="28" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
            <line x1="8" y1="20" x2="26" y2="34" stroke="#818CF8" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            <line x1="20" y1="8" x2="34" y2="26" stroke="#818CF8" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
            <circle cx="32" cy="32" r="7" fill="#FACC15" stroke="#EAB308" strokeWidth="2" />
            <circle cx="32" cy="32" r="4" fill="#FFFFFF" />
          </svg>
        ),
      },
      {
        id: 'satellite',
        name: 'Satellite',
        silhouette: 'central rectangular probe flanked by two solar panel wings',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Left Solar Panel */}
            <rect x="6" y="20" width="11" height="8" rx="1" fill="#0284C7" stroke="#0369A1" strokeWidth="1.5" />
            <line x1="11.5" y1="20" x2="11.5" y2="28" stroke="#BAE6FD" strokeWidth="1" />
            {/* Core */}
            <rect x="20" y="19" width="8" height="10" rx="1.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
            <circle cx="24" cy="24" r="2" fill="#F43F5E" />
            {/* Right Solar Panel */}
            <rect x="31" y="20" width="11" height="8" rx="1" fill="#0284C7" stroke="#0369A1" strokeWidth="1.5" />
            <line x1="36.5" y1="20" x2="36.5" y2="28" stroke="#BAE6FD" strokeWidth="1" />
          </svg>
        ),
      },
      {
        id: 'telescope',
        name: 'Telescope',
        silhouette: 'long diagonal optical barrel perched on a tripod',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Barrel */}
            <rect x="12" y="14" width="26" height="7" rx="2" transform="rotate(-30 25 17.5)" fill="#6366F1" stroke="#4338CA" strokeWidth="2" />
            {/* Lens Cap */}
            <rect x="31" y="8" width="5" height="10" rx="1" transform="rotate(-30 33.5 13)" fill="#F59E0B" />
            {/* Tripod Legs */}
            <line x1="23" y1="23" x2="15" y2="40" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="23" y1="23" x2="31" y2="40" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'ufo',
        name: 'Flying Saucer',
        silhouette: 'horizontal saucer disc surmounted by a glowing glass bubble dome',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Glass Cockpit */}
            <path d="M17 22 C17 14, 31 14, 31 22 Z" fill="#67E8F9" opacity="0.85" stroke="#0891B2" strokeWidth="1.5" />
            {/* Saucer Disc */}
            <ellipse cx="24" cy="24" rx="16" ry="5.5" fill="#8B5CF6" stroke="#6D28D9" strokeWidth="2" />
            {/* Port Lights */}
            <circle cx="16" cy="25" r="1.5" fill="#FDE047" />
            <circle cx="24" cy="26" r="1.5" fill="#FDE047" />
            <circle cx="32" cy="25" r="1.5" fill="#FDE047" />
          </svg>
        ),
      },
      {
        id: 'shuttle',
        name: 'Space Shuttle',
        silhouette: 'winged spacecraft with swept delta wings and tail fin',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path
              d="M24 8 L29 20 L38 32 L28 32 L26 36 H22 L20 32 L10 32 L19 20 Z"
              fill="#F8FAFC"
              stroke="#334155"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <rect x="22" y="16" width="4" height="4" fill="#0284C7" />
            <rect x="21" y="36" width="6" height="3" rx="1" fill="#F97316" />
          </svg>
        ),
      },
      {
        id: 'constellation',
        name: 'Constellation',
        silhouette: 'four linked star nodes connected by thin geometric lines',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <line x1="12" y1="32" x2="20" y2="16" stroke="#BAE6FD" strokeWidth="2" strokeDasharray="2 2" />
            <line x1="20" y1="16" x2="34" y2="18" stroke="#BAE6FD" strokeWidth="2" strokeDasharray="2 2" />
            <line x1="34" y1="18" x2="36" y2="34" stroke="#BAE6FD" strokeWidth="2" strokeDasharray="2 2" />
            <circle cx="12" cy="32" r="3.5" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.5" />
            <circle cx="20" cy="16" r="4.5" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.5" />
            <circle cx="34" cy="18" r="3" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.5" />
            <circle cx="36" cy="34" r="3.5" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'radar',
        name: 'Radar Dish',
        silhouette: 'curved parabolic dish pointing toward sky on sturdy pivot',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Parabolic Bowl */}
            <path d="M12 28 C12 14, 32 14, 34 26" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            {/* Receiver Feed */}
            <line x1="23" y1="20" x2="23" y2="11" stroke="#F43F5E" strokeWidth="2" />
            <circle cx="23" cy="10" r="2" fill="#F43F5E" />
            {/* Stand */}
            <line x1="23" y1="28" x2="23" y2="38" stroke="#475569" strokeWidth="3" />
            <line x1="16" y1="38" x2="30" y2="38" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'solar-flare',
        name: 'Solar Flare',
        silhouette: 'bright sun sphere erupting with a massive looped prominence arc',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Sun Core */}
            <circle cx="20" cy="26" r="10" fill="#EF4444" stroke="#B91C1C" strokeWidth="2" />
            {/* Erupting Loop Flare */}
            <path d="M22 17 C24 6, 38 8, 33 22" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <circle cx="34" cy="14" r="2" fill="#FEF08A" />
          </svg>
        ),
      },
    ],
  },

  'sports': {
    id: 'sports',
    name: 'Sports',
    accentColor: '#F43F5E',
    borderColor: '#BE123C',
    icons: [
      {
        id: 'soccer',
        name: 'Soccer Ball',
        silhouette: 'circle with prominent black hexagonal center patch',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="14" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
            <polygon points="24,19 28,22 26.5,27 21.5,27 20,22" fill="#0F172A" />
            <line x1="24" y1="19" x2="24" y2="11" stroke="#0F172A" strokeWidth="1.5" />
            <line x1="28" y1="22" x2="35" y2="19" stroke="#0F172A" strokeWidth="1.5" />
            <line x1="26.5" y1="27" x2="32" y2="34" stroke="#0F172A" strokeWidth="1.5" />
            <line x1="21.5" y1="27" x2="16" y2="34" stroke="#0F172A" strokeWidth="1.5" />
            <line x1="20" y1="22" x2="13" y2="19" stroke="#0F172A" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'basketball',
        name: 'Basketball',
        silhouette: 'orange sphere crossed by signature curved black ribbed seams',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="14" fill="#EA580C" stroke="#9A3412" strokeWidth="2" />
            <line x1="10" y1="24" x2="38" y2="24" stroke="#7C2D12" strokeWidth="1.8" />
            <line x1="24" y1="10" x2="24" y2="38" stroke="#7C2D12" strokeWidth="1.8" />
            <path d="M14 14 Q24 24 14 34" stroke="#7C2D12" strokeWidth="1.8" fill="none" />
            <path d="M34 14 Q24 24 34 34" stroke="#7C2D12" strokeWidth="1.8" fill="none" />
          </svg>
        ),
      },
      {
        id: 'tennis',
        name: 'Tennis Racket',
        silhouette: 'oval cross-strung racket head extended to a gripped handle',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Racket Head */}
            <ellipse cx="27" cy="18" rx="10" ry="11" fill="#FEF08A" stroke="#EAB308" strokeWidth="2.5" />
            <line x1="22" y1="10" x2="22" y2="26" stroke="#CA8A04" strokeWidth="1" />
            <line x1="27" y1="8" x2="27" y2="28" stroke="#CA8A04" strokeWidth="1" />
            <line x1="32" y1="10" x2="32" y2="26" stroke="#CA8A04" strokeWidth="1" />
            <line x1="18" y1="15" x2="36" y2="15" stroke="#CA8A04" strokeWidth="1" />
            <line x1="18" y1="21" x2="36" y2="21" stroke="#CA8A04" strokeWidth="1" />
            {/* Handle */}
            <line x1="20" y1="27" x2="10" y2="40" stroke="#0F172A" strokeWidth="3.5" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'bowling',
        name: 'Bowling Pin',
        silhouette: 'tall hourglass bottle shape with two red neck bands',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path
              d="M21 11 C21 9, 27 9, 27 11 C27 15, 23 18, 23 23 C19 26, 17 33, 17 37 H31 C31 33, 29 26, 25 23 C25 18, 21 15, 21 11 Z"
              fill="#F8FAFC"
              stroke="#64748B"
              strokeWidth="2"
            />
            <line x1="22" y1="15" x2="26" y2="15" stroke="#EF4444" strokeWidth="2" />
            <line x1="22" y1="18" x2="26" y2="18" stroke="#EF4444" strokeWidth="2" />
          </svg>
        ),
      },
      {
        id: 'boxing',
        name: 'Boxing Glove',
        silhouette: 'padded mitten with rounded thumb fold and tied wrist cuff',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Main Fist Body */}
            <path d="M14 18 C14 11, 32 11, 32 24 C32 30, 20 32, 17 32 Z" fill="#DC2626" stroke="#991B1B" strokeWidth="2" />
            {/* Thumb */}
            <path d="M14 20 C10 20, 10 28, 16 28" fill="#EF4444" stroke="#991B1B" strokeWidth="1.5" />
            {/* Wrist Cuff */}
            <rect x="15" y="32" width="16" height="6" rx="2" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'skateboard',
        name: 'Skateboard',
        silhouette: 'horizontal curved deck elevated on two small round wheels',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Deck */}
            <path d="M7 23 Q24 26 41 23" stroke="#8B5CF6" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            {/* Trucks & Wheels */}
            <circle cx="14" cy="30" r="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
            <circle cx="34" cy="30" r="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'target',
        name: 'Archery Target',
        silhouette: 'three concentric bullseye rings pierced by an arrow',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="14" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2" />
            <circle cx="24" cy="24" r="9" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.5" />
            <circle cx="24" cy="24" r="4" fill="#FACC15" />
          </svg>
        ),
      },
      {
        id: 'trophy',
        name: 'Trophy Cup',
        silhouette: 'chalice cup with two looped side handles resting on square pedestal',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M14 11 H34 V22 C34 27, 29 30, 24 30 C19 30, 14 27, 14 22 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
            <path d="M14 14 H9 C7 14, 7 21, 14 21" stroke="#CA8A04" strokeWidth="2" fill="none" />
            <path d="M34 14 H39 C41 14, 41 21, 34 21" stroke="#CA8A04" strokeWidth="2" fill="none" />
            <line x1="24" y1="30" x2="24" y2="36" stroke="#CA8A04" strokeWidth="3" />
            <rect x="17" y="36" width="14" height="4" rx="1.5" fill="#B45309" />
          </svg>
        ),
      },
      {
        id: 'whistle',
        name: 'Whistle',
        silhouette: 'cylindrical chamber connected to horizontal mouth blowpiece',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="30" cy="25" r="8" fill="#F8FAFC" stroke="#475569" strokeWidth="2" />
            <rect x="12" y="19" width="14" height="7" rx="2" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
            <circle cx="16" cy="16" r="2.5" stroke="#0284C7" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'medal',
        name: 'Gold Medal',
        silhouette: 'circular medallion suspended from a V-shaped draped ribbon',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* V-Ribbon */}
            <path d="M16 8 L24 23 L32 8" stroke="#3B82F6" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            {/* Coin */}
            <circle cx="24" cy="29" r="8" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
            <polygon points="24,25 25.5,28 29,28 26,30 27,33 24,31.5 21,33 22,30 19,28 22.5,28" fill="#FFFFFF" />
          </svg>
        ),
      },
    ],
  },

  'music': {
    id: 'music',
    name: 'Music',
    accentColor: '#A855F7',
    borderColor: '#7E22CE',
    icons: [
      {
        id: 'guitar',
        name: 'Electric Guitar',
        silhouette: 'double-cutaway solid body guitar with long fretboard neck',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M12 28 C12 22, 22 22, 24 28 C26 34, 18 38, 12 36 Z" fill="#DC2626" stroke="#991B1B" strokeWidth="1.5" />
            <line x1="22" y1="26" x2="36" y2="12" stroke="#78350F" strokeWidth="3" />
            <polygon points="35,10 39,10 37,13" fill="#D97706" />
          </svg>
        ),
      },
      {
        id: 'piano',
        name: 'Piano Keys',
        silhouette: 'alternating black and white keyboard teeth',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <rect x="10" y="14" width="28" height="20" rx="3" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" />
            <line x1="17" y1="14" x2="17" y2="34" stroke="#0F172A" strokeWidth="1.5" />
            <line x1="24" y1="14" x2="24" y2="34" stroke="#0F172A" strokeWidth="1.5" />
            <line x1="31" y1="14" x2="31" y2="34" stroke="#0F172A" strokeWidth="1.5" />
            {/* Black Keys */}
            <rect x="15" y="14" width="4" height="12" fill="#0F172A" />
            <rect x="22" y="14" width="4" height="12" fill="#0F172A" />
            <rect x="29" y="14" width="4" height="12" fill="#0F172A" />
          </svg>
        ),
      },
      {
        id: 'trumpet',
        name: 'Trumpet',
        silhouette: 'flared brass bell mouth with horizontal valve pistons',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M10 24 H30 L38 18 V30 L30 24 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" strokeLinejoin="round" />
            {/* Valves */}
            <line x1="20" y1="18" x2="20" y2="24" stroke="#92400E" strokeWidth="2" />
            <line x1="24" y1="18" x2="24" y2="24" stroke="#92400E" strokeWidth="2" />
          </svg>
        ),
      },
      {
        id: 'drums',
        name: 'Drum Kit',
        silhouette: 'snare drum rim crossed diagonally by two drumsticks',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <ellipse cx="24" cy="24" rx="14" ry="7" fill="#F8FAFC" stroke="#DC2626" strokeWidth="2.5" />
            <path d="M10 24 V32 C10 36, 38 36, 38 32 V24" fill="#EF4444" stroke="#DC2626" strokeWidth="2" />
            {/* Drumsticks */}
            <line x1="12" y1="12" x2="26" y2="24" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
            <line x1="36" y1="12" x2="22" y2="24" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'saxophone',
        name: 'Saxophone',
        silhouette: 'curved J-shaped golden bell with key cups along the neck',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path
              d="M18 10 H22 V26 Q22 34 28 34 Q34 34 34 26 L38 23"
              stroke="#FACC15"
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="34" cy="23" r="3" fill="#CA8A04" />
          </svg>
        ),
      },
      {
        id: 'violin',
        name: 'Violin',
        silhouette: 'waisted hour-glass soundbox with elegant F-holes',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path
              d="M19 14 C15 17, 15 21, 18 24 C14 27, 14 32, 19 35 H29 C34 32, 34 27, 30 24 C33 21, 33 17, 29 14 Z"
              fill="#D97706"
              stroke="#92400E"
              strokeWidth="1.8"
            />
            <line x1="24" y1="8" x2="24" y2="38" stroke="#1E293B" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'harp',
        name: 'Concert Harp',
        silhouette: 'graceful curved pillar holding vertical plucked strings',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M14 10 C14 10, 24 16, 34 12 C34 28, 20 38, 14 38 Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
            <line x1="18" y1="18" x2="18" y2="36" stroke="#CA8A04" strokeWidth="1" />
            <line x1="22" y1="20" x2="22" y2="34" stroke="#CA8A04" strokeWidth="1" />
            <line x1="26" y1="21" x2="26" y2="31" stroke="#CA8A04" strokeWidth="1" />
          </svg>
        ),
      },
      {
        id: 'maracas',
        name: 'Maracas',
        silhouette: 'two bulbous rattling gourds crossed on slender wooden handles',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="18" cy="18" r="6" fill="#10B981" stroke="#047857" strokeWidth="1.5" />
            <line x1="22" y1="22" x2="34" y2="34" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="30" cy="18" r="6" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
            <line x1="26" y1="22" x2="14" y2="34" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'synth',
        name: 'Synthesizer',
        silhouette: 'grid of glowing electronic dials above a musical keyboard',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <rect x="8" y="14" width="32" height="20" rx="3" fill="#1E1B4B" stroke="#6366F1" strokeWidth="2" />
            <circle cx="14" cy="20" r="2" fill="#22D3EE" />
            <circle cx="20" cy="20" r="2" fill="#F43F5E" />
            <circle cx="26" cy="20" r="2" fill="#FACC15" />
            {/* Small Keys */}
            <rect x="10" y="26" width="28" height="6" fill="#FFFFFF" />
            <line x1="17" y1="26" x2="17" y2="32" stroke="#0F172A" strokeWidth="1" />
            <line x1="24" y1="26" x2="24" y2="32" stroke="#0F172A" strokeWidth="1" />
            <line x1="31" y1="26" x2="31" y2="32" stroke="#0F172A" strokeWidth="1" />
          </svg>
        ),
      },
      {
        id: 'headphones',
        name: 'Headphones',
        silhouette: 'overhead arched headband connecting two padded ear cups',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Arch */}
            <path d="M12 26 C12 12, 36 12, 36 26" stroke="#9333EA" strokeWidth="3" strokeLinecap="round" fill="none" />
            {/* Ear Cups */}
            <rect x="8" y="24" width="6" height="12" rx="3" fill="#18181B" stroke="#9333EA" strokeWidth="1.5" />
            <rect x="34" y="24" width="6" height="12" rx="3" fill="#18181B" stroke="#9333EA" strokeWidth="1.5" />
          </svg>
        ),
      },
    ],
  },

  'gems': {
    id: 'gems',
    name: 'Gems & Minerals',
    accentColor: '#06B6D4',
    borderColor: '#0891B2',
    icons: [
      {
        id: 'round-diamond',
        name: 'Round Diamond',
        silhouette: 'flat table facet leading down to sharp brilliant pavilion point',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <polygon points="14,14 34,14 40,22 24,38 8,22" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2" strokeLinejoin="round" />
            <line x1="8" y1="22" x2="40" y2="22" stroke="#38BDF8" strokeWidth="1.5" />
            <line x1="14" y1="14" x2="24" y2="38" stroke="#38BDF8" strokeWidth="1" />
            <line x1="34" y1="14" x2="24" y2="38" stroke="#38BDF8" strokeWidth="1" />
          </svg>
        ),
      },
      {
        id: 'emerald-cut',
        name: 'Emerald Cut',
        silhouette: 'stepped rectangular bevel with cut corners',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <polygon points="14,10 34,10 40,16 40,32 34,38 14,38 8,32 8,16" fill="#10B981" stroke="#047857" strokeWidth="2" strokeLinejoin="round" />
            <rect x="14" y="16" width="20" height="16" fill="#34D399" stroke="#047857" strokeWidth="1.2" />
          </svg>
        ),
      },
      {
        id: 'crystal-cluster',
        name: 'Crystal Cluster',
        silhouette: 'trio of crystalline prisms jutting upward at angles',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <polygon points="24,8 28,14 26,38 22,38 20,14" fill="#C084FC" stroke="#7E22CE" strokeWidth="1.5" />
            <polygon points="14,18 17,22 16,38 12,38 10,24" fill="#A855F7" stroke="#7E22CE" strokeWidth="1.5" />
            <polygon points="34,16 38,22 36,38 32,38 30,22" fill="#E9D5FF" stroke="#7E22CE" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'shard',
        name: 'Amethyst Shard',
        silhouette: 'jagged asymmetrical geometric prism',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <polygon points="24,6 36,20 30,40 18,36 12,18" fill="#8B5CF6" stroke="#5B21B6" strokeWidth="2" strokeLinejoin="round" />
            <line x1="24" y1="6" x2="24" y2="38" stroke="#DDD6FE" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'pearl',
        name: 'Oyster Pearl',
        silhouette: 'scalloped clamshell protecting a glowing spherical orb',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            {/* Clam */}
            <path d="M10 28 C10 16, 38 16, 38 28 Z" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="2" />
            {/* Pearl */}
            <circle cx="24" cy="28" r="6" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
            <circle cx="22" cy="26" r="1.5" fill="#FFFFFF" />
          </svg>
        ),
      },
      {
        id: 'gold-ingot',
        name: 'Gold Ingot',
        silhouette: 'trapezoidal stackable bullion brick',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <polygon points="14,16 34,16 40,32 8,32" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" strokeLinejoin="round" />
            <polygon points="14,16 34,16 32,20 16,20" fill="#FEF08A" />
            <text x="24" y="28" textAnchor="middle" fontSize="6" fontWeight="bold" fill="#B45309">999.9</text>
          </svg>
        ),
      },
      {
        id: 'obsidian',
        name: 'Obsidian Point',
        silhouette: 'sharp volcanic glass spearhead facet',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <polygon points="24,6 34,24 24,42 14,24" fill="#1E293B" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
            <line x1="24" y1="6" x2="24" y2="42" stroke="#64748B" strokeWidth="1.2" />
          </svg>
        ),
      },
      {
        id: 'ruby-heart',
        name: 'Ruby Heart',
        silhouette: 'faceted sweetheart gemstone with deep red facets',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path
              d="M24 38 L10 24 C4 18, 12 8, 24 16 C36 8, 44 18, 38 24 Z"
              fill="#E11D48"
              stroke="#9F1239"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M24 16 V38" stroke="#FDA4AF" strokeWidth="1" />
          </svg>
        ),
      },
      {
        id: 'topaz-star',
        name: 'Topaz Star',
        silhouette: 'five-pointed golden star gemstone with central diamond facet',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <polygon
              points="24,6 29,17 41,18 32,26 35,38 24,31 13,38 16,26 7,18 19,17"
              fill="#FBBF24"
              stroke="#D97706"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="24" cy="22" r="3" fill="#FFFBEB" stroke="#D97706" strokeWidth="1" />
          </svg>
        ),
      },
      {
        id: 'opal',
        name: 'Teardrop Opal',
        silhouette: 'pear-shaped iridescent cabochon',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path
              d="M24 8 C24 8, 12 24, 12 30 C12 36, 17 40, 24 40 C31 40, 36 36, 36 30 C36 24, 24 8, 24 8 Z"
              fill="#A5F3FC"
              stroke="#0891B2"
              strokeWidth="2"
            />
            <ellipse cx="22" cy="26" rx="4" ry="7" fill="#FDE047" opacity="0.6" />
            <ellipse cx="26" cy="30" rx="3" ry="5" fill="#F472B6" opacity="0.6" />
          </svg>
        ),
      },
    ],
  },

  'transport': {
    id: 'transport',
    name: 'Transport',
    accentColor: '#3B82F6',
    borderColor: '#1D4ED8',
    icons: [
      {
        id: 'car',
        name: 'Retro Car',
        silhouette: 'streamlined beetle automobile with dual chrome wheels',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M8 28 L14 18 H32 L40 28 V34 H8 Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="2" />
            <circle cx="16" cy="34" r="4.5" fill="#18181B" stroke="#CBD5E1" strokeWidth="1.5" />
            <circle cx="32" cy="34" r="4.5" fill="#18181B" stroke="#CBD5E1" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'bicycle',
        name: 'Bicycle',
        silhouette: 'two large spoked wheels connected by triangular frame tubes',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="14" cy="30" r="7" stroke="#0284C7" strokeWidth="2" />
            <circle cx="34" cy="30" r="7" stroke="#0284C7" strokeWidth="2" />
            <polygon points="14,30 24,30 29,18 19,18" stroke="#0284C7" strokeWidth="2" fill="none" />
            <line x1="29" y1="18" x2="34" y2="30" stroke="#0284C7" strokeWidth="2" />
          </svg>
        ),
      },
      {
        id: 'sailboat',
        name: 'Sailboat',
        silhouette: 'slender hull under billowing triangular canvas sails',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M8 32 L12 38 H36 L40 32 Z" fill="#D97706" stroke="#92400E" strokeWidth="2" />
            <polygon points="22,10 22,30 10,30" fill="#F8FAFC" stroke="#0284C7" strokeWidth="1.5" />
            <polygon points="25,6 38,30 25,30" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'helicopter',
        name: 'Helicopter',
        silhouette: 'cockpit cabin beneath horizontal rotor blade with tail boom',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <line x1="8" y1="14" x2="36" y2="14" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
            <rect x="14" y="18" width="16" height="12" rx="6" fill="#10B981" stroke="#047857" strokeWidth="2" />
            <line x1="30" y1="23" x2="42" y2="23" stroke="#047857" strokeWidth="2" />
            <line x1="12" y1="34" x2="32" y2="34" stroke="#475569" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'train',
        name: 'Steam Train',
        silhouette: 'box locomotive with smokestack puffing plumes',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <rect x="10" y="20" width="28" height="14" rx="2" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
            <rect x="28" y="14" width="10" height="10" rx="1" fill="#475569" />
            <rect x="13" y="14" width="4" height="6" fill="#DC2626" />
            <circle cx="16" cy="35" r="3.5" fill="#F59E0B" />
            <circle cx="24" cy="35" r="3.5" fill="#F59E0B" />
            <circle cx="32" cy="35" r="3.5" fill="#F59E0B" />
          </svg>
        ),
      },
      {
        id: 'balloon',
        name: 'Hot Air Balloon',
        silhouette: 'massive inverted teardrop envelope over suspended wicker basket',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M24 6 C14 6, 12 20, 18 30 H30 C36 20, 34 6, 24 6 Z" fill="#F43F5E" stroke="#BE123C" strokeWidth="2" />
            <rect x="21" y="36" width="6" height="5" rx="1" fill="#D97706" />
          </svg>
        ),
      },
      {
        id: 'submarine',
        name: 'Submarine',
        silhouette: 'cigar-shaped submersible with vertical periscope conning tower',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <rect x="8" y="22" width="30" height="12" rx="6" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
            <rect x="20" y="14" width="6" height="8" rx="1" fill="#EAB308" stroke="#CA8A04" strokeWidth="1.5" />
            <line x1="23" y1="14" x2="23" y2="10" stroke="#CA8A04" strokeWidth="2" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'motorcycle',
        name: 'Motorcycle',
        silhouette: 'compact two-wheeler with forward-canted windshield and exhaust',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="12" cy="32" r="5" stroke="#0F172A" strokeWidth="2.5" />
            <circle cx="36" cy="32" r="5" stroke="#0F172A" strokeWidth="2.5" />
            <path d="M12 32 L20 22 L30 22 L36 32" stroke="#DC2626" strokeWidth="3" fill="none" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'rocket-ship',
        name: 'Rocket Ship',
        silhouette: 'sleek pointed fuselage with tri-fin booster thruster',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M24 6 C18 16, 16 28, 16 34 H32 C32 28, 30 16, 24 6 Z" fill="#F8FAFC" stroke="#0284C7" strokeWidth="2" />
            <circle cx="24" cy="20" r="3" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
            <polygon points="16,30 8,36 16,34" fill="#EF4444" />
            <polygon points="32,30 40,36 32,34" fill="#EF4444" />
          </svg>
        ),
      },
      {
        id: 'cargo-ship',
        name: 'Cargo Ship',
        silhouette: 'long flat freighter vessel stacked with colorful shipping crates',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M6 30 L10 36 H38 L42 30 Z" fill="#334155" stroke="#0F172A" strokeWidth="2" />
            <rect x="12" y="24" width="7" height="6" fill="#EF4444" />
            <rect x="20" y="24" width="7" height="6" fill="#3B82F6" />
            <rect x="28" y="24" width="7" height="6" fill="#FACC15" />
          </svg>
        ),
      },
    ],
  },

  'weather': {
    id: 'weather',
    name: 'Weather & Nature',
    accentColor: '#0EA5E9',
    borderColor: '#0284C7',
    icons: [
      {
        id: 'thundercloud',
        name: 'Thundercloud',
        silhouette: 'puffy billowed cumulus cloud pierced by a jagged lightning bolt',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M12 28 C8 28 8 20 14 19 C14 12 26 10 28 16 C34 14 38 20 36 28 Z" fill="#64748B" stroke="#334155" strokeWidth="2" />
            <polygon points="24,24 18,34 23,34 20,42 30,30 25,30" fill="#FACC15" stroke="#CA8A04" strokeWidth="1" />
          </svg>
        ),
      },
      {
        id: 'rainbow',
        name: 'Rainbow',
        silhouette: 'multi-banded concentric arch rising above ground',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M10 34 C10 18, 38 18, 38 34" stroke="#EF4444" strokeWidth="3" fill="none" />
            <path d="M14 34 C14 22, 34 22, 34 34" stroke="#F59E0B" strokeWidth="3" fill="none" />
            <path d="M18 34 C18 26, 30 26, 30 34" stroke="#10B981" strokeWidth="3" fill="none" />
          </svg>
        ),
      },
      {
        id: 'snowflake',
        name: 'Snowflake',
        silhouette: 'six-pointed radial star with delicate crystalline side barbs',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <line x1="24" y1="8" x2="24" y2="40" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="10" y1="16" x2="38" y2="32" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="10" y1="32" x2="38" y2="16" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="24" cy="24" r="3" fill="#BAE6FD" />
          </svg>
        ),
      },
      {
        id: 'tornado',
        name: 'Tornado',
        silhouette: 'inverted vortex cone tapering from broad sky down to a point',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <line x1="10" y1="14" x2="38" y2="14" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
            <line x1="14" y1="21" x2="34" y2="21" stroke="#94A3B8" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="18" y1="28" x2="30" y2="28" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            <line x1="22" y1="35" x2="26" y2="35" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'volcano',
        name: 'Volcano',
        silhouette: 'cratered mountain peak erupting fiery molten lava',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <polygon points="10,38 20,20 28,20 38,38" fill="#78350F" stroke="#451A03" strokeWidth="2" />
            <path d="M20 20 Q24 10 24 6 Q24 10 28 20" stroke="#EF4444" strokeWidth="3" fill="none" />
            <circle cx="24" cy="8" r="2" fill="#FACC15" />
          </svg>
        ),
      },
      {
        id: 'sunburst',
        name: 'Sunburst',
        silhouette: 'blazing central circle surrounded by 8 pointed solar rays',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <circle cx="24" cy="24" r="9" fill="#FACC15" stroke="#EAB308" strokeWidth="2" />
            <line x1="24" y1="7" x2="24" y2="11" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
            <line x1="24" y1="37" x2="24" y2="41" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
            <line x1="7" y1="24" x2="11" y2="24" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
            <line x1="37" y1="24" x2="41" y2="24" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          </svg>
        ),
      },
      {
        id: 'shooting-star',
        name: 'Shooting Star',
        silhouette: 'star head with blazing parabolic trail',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <line x1="8" y1="36" x2="28" y2="16" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
            <polygon points="32,8 34,14 40,16 35,20 36,26 31,22 26,26 27,20 22,16 28,14" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.5" />
          </svg>
        ),
      },
      {
        id: 'maple-leaf',
        name: 'Maple Leaf',
        silhouette: 'five-pointed jagged leaf crown on central stalk',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path
              d="M24 8 L27 16 L35 15 L32 22 L40 25 L34 30 L36 36 L26 34 L24 42 L22 34 L12 36 L14 30 L8 25 L16 22 L13 15 L21 16 Z"
              fill="#EA580C"
              stroke="#9A3412"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        ),
      },
      {
        id: 'moon',
        name: 'Crescent Moon',
        silhouette: 'slender illuminated lunar crescent',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M28 10 C18 10 14 18 14 26 C14 34 22 38 30 38 C22 36 20 24 28 10 Z" fill="#FDE047" stroke="#CA8A04" strokeWidth="2" />
          </svg>
        ),
      },
      {
        id: 'raindrops',
        name: 'Raindrops',
        silhouette: 'cluster of three teardrop precipitation drops',
        renderSvg: (cn = 'w-10 h-10') => (
          <svg className={cn} viewBox="0 0 48 48" fill="none">
            <path d="M16 16 C16 16 10 24 10 28 C10 32 13 34 16 34 C19 34 22 32 22 28 C22 24 16 16 16 16 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
            <path d="M32 18 C32 18 26 26 26 30 C26 34 29 36 32 36 C35 36 38 34 38 30 C38 26 32 18 32 18 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.5" />
          </svg>
        ),
      },
    ],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 4 CARD BACK DESIGNS
// ─────────────────────────────────────────────────────────────────────────────

export const CARD_BACKS: Record<CardBackDesignId, CardBackDef> = {
  'royal-crest': {
    id: 'royal-crest',
    name: 'Royal Crest',
    accentColor: '#FACC15',
    emblemSvg: () => (
      <svg className="w-6 h-6 text-yellow-300 drop-shadow-md" viewBox="0 0 24 24" fill="currentColor">
        <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5m14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
      </svg>
    ),
    patternSvg: () => (
      <svg className="absolute inset-0 w-full h-full opacity-15" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="pat-royal" width="16" height="16" patternUnits="userSpaceOnUse">
            <path d="M8 0 L16 8 L8 16 L0 8 Z" fill="none" stroke="#FDE047" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-royal)" />
      </svg>
    ),
  },

  'cosmic-nebula': {
    id: 'cosmic-nebula',
    name: 'Cosmic Nebula',
    accentColor: '#38BDF8',
    emblemSvg: () => (
      <svg className="w-6 h-6 text-cyan-300 drop-shadow-md" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2L14.4 8.6L21 11L14.4 13.4L12 20L9.6 13.4L3 11L9.6 8.6L12 2Z" />
      </svg>
    ),
    patternSvg: () => (
      <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="pat-cosmic" width="20" height="20" patternUnits="userSpaceOnUse">
            <circle cx="10" cy="10" r="1.5" fill="#38BDF8" />
            <circle cx="2" cy="2" r="0.8" fill="#BAE6FD" />
            <circle cx="18" cy="18" r="0.8" fill="#BAE6FD" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-cosmic)" />
      </svg>
    ),
  },

  'geometric-circuit': {
    id: 'geometric-circuit',
    name: 'Geometric Circuit',
    accentColor: '#A855F7',
    emblemSvg: () => (
      <svg className="w-6 h-6 text-purple-300 drop-shadow-md" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </svg>
    ),
    patternSvg: () => (
      <svg className="absolute inset-0 w-full h-full opacity-15" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="pat-circuit" width="18" height="18" patternUnits="userSpaceOnUse">
            <line x1="0" y1="0" x2="18" y2="18" stroke="#E9D5FF" strokeWidth="0.8" />
            <line x1="18" y1="0" x2="0" y2="18" stroke="#E9D5FF" strokeWidth="0.8" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-circuit)" />
      </svg>
    ),
  },

  'baroque-filigree': {
    id: 'baroque-filigree',
    name: 'Baroque Filigree',
    accentColor: '#F59E0B',
    emblemSvg: () => (
      <svg className="w-6 h-6 text-amber-300 drop-shadow-md" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2C6.5 2 2 6.5 2 12C2 17.5 6.5 22 12 22C17.5 22 22 17.5 22 12C22 6.5 17.5 2 12 2ZM12 20C7.6 20 4 16.4 4 12C4 7.6 7.6 4 12 4C16.4 4 20 7.6 20 12C20 16.4 16.4 20 12 20Z" opacity="0.6" />
      </svg>
    ),
    patternSvg: () => (
      <svg className="absolute inset-0 w-full h-full opacity-20" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="pat-baroque" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M12 0 C12 6 6 12 0 12 C6 12 12 18 12 24 C12 18 18 12 24 12 C18 12 12 6 12 0 Z" fill="none" stroke="#FDE047" strokeWidth="0.9" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pat-baroque)" />
      </svg>
    ),
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// 3 TABLE FELT TINTS
// ─────────────────────────────────────────────────────────────────────────────

export const TABLE_FELTS: Record<TableFeltId, TableFeltDef> = {
  'royal-purple': {
    id: 'royal-purple',
    name: 'Royal Purple Felt',
    bgGradient: 'from-[#2A084E] via-[#20053E] to-[#140228]',
    rimColor: 'border-purple-600/60 shadow-purple-950/80',
  },
  'midnight-violet': {
    id: 'midnight-violet',
    name: 'Midnight Violet Felt',
    bgGradient: 'from-[#1E083B] via-[#16042E] to-[#0E0220]',
    rimColor: 'border-violet-600/60 shadow-violet-950/80',
  },
  'imperial-plum': {
    id: 'imperial-plum',
    name: 'Imperial Plum Felt',
    bgGradient: 'from-[#330954] via-[#250540] to-[#18022B]',
    rimColor: 'border-fuchsia-700/60 shadow-fuchsia-950/80',
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// SEEDED SELECTION HELPER WITH 3-ROUND NON-REPETITION MEMORY
// ─────────────────────────────────────────────────────────────────────────────

interface RecentChoice {
  themeId: CardThemeId;
  backId: CardBackDesignId;
}

function getRecentChoices(): RecentChoice[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_RECENT_THEMES);
    if (!raw) return [];
    return JSON.parse(raw) as RecentChoice[];
  } catch {
    return [];
  }
}

function recordRecentChoice(themeId: CardThemeId, backId: CardBackDesignId): void {
  if (typeof window === 'undefined') return;
  try {
    const recents = getRecentChoices();
    const updated = [{ themeId, backId }, ...recents].slice(0, 3);
    localStorage.setItem(STORAGE_KEY_RECENT_THEMES, JSON.stringify(updated));
  } catch {
    // Storage restricted
  }
}

export function clearRecentChoicesForTests(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY_RECENT_THEMES);
  } catch {
    // ok
  }
}

const THEME_KEYS = Object.keys(CARD_THEMES) as CardThemeId[];
const BACK_KEYS = Object.keys(CARD_BACKS) as CardBackDesignId[];
const FELT_KEYS = Object.keys(TABLE_FELTS) as TableFeltId[];

/**
 * Pure deterministic selection from seed.
 * When isDemoMode is true, checks localStorage history to avoid repeating
 * the exact same theme and back design across 3 consecutive rounds.
 */
export function getSeededRoundVisuals(
  seed: string,
  options: { isDemoMode?: boolean } = {}
): SeededRoundVisuals {
  const { isDemoMode = false } = options;
  const recentChoices = isDemoMode ? getRecentChoices() : [];

  let effectiveSeed = seed;
  let attempts = 0;
  let themeIndex = 0;
  let backIndex = 0;
  let feltIndex = 0;
  let selectedThemeId: CardThemeId = THEME_KEYS[0];
  let selectedBackId: CardBackDesignId = BACK_KEYS[0];

  while (attempts < 20) {
    const seedInt = hashStringToSeed(effectiveSeed);
    const prng = createMulberry32(seedInt);

    themeIndex = Math.floor(prng() * THEME_KEYS.length);
    backIndex = Math.floor(prng() * BACK_KEYS.length);
    feltIndex = Math.floor(prng() * FELT_KEYS.length);

    selectedThemeId = THEME_KEYS[themeIndex];
    selectedBackId = BACK_KEYS[backIndex];

    if (!isDemoMode || recentChoices.length === 0) {
      break;
    }

    // Check if matches any of last 3 choices
    const isRepeated = recentChoices.some(
      (c) => c.themeId === selectedThemeId && c.backId === selectedBackId
    );

    if (!isRepeated) {
      break;
    }

    // Advance seed deterministically to find non-repeating permutation
    effectiveSeed = `${seed}:alt:${attempts}`;
    attempts++;
  }

  if (isDemoMode) {
    recordRecentChoice(selectedThemeId, selectedBackId);
  }

  const theme = CARD_THEMES[selectedThemeId];
  const cardBack = CARD_BACKS[selectedBackId];
  const tableFelt = TABLE_FELTS[FELT_KEYS[feltIndex]];

  // Pick 8 of the 10 icons from this theme using Mulberry32
  const seedInt = hashStringToSeed(effectiveSeed);
  const prng = createMulberry32(seedInt + 77);
  const shuffledIcons = shuffleArray([...theme.icons], prng);
  const selected8Icons = shuffledIcons.slice(0, 8);

  // Map 1:1 to engine's CARD_SYMBOLS
  const symbolToIconMap = {} as Record<CardSymbol, ThemedIconDef>;
  CARD_SYMBOLS.forEach((sym, idx) => {
    symbolToIconMap[sym] = selected8Icons[idx];
  });

  return {
    theme,
    cardBack,
    tableFelt,
    symbolToIconMap,
  };
}
