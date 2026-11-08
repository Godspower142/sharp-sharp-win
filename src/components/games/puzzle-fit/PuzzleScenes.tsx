import React from 'react';

export interface PuzzleScene {
  id: string;
  title: string;
  theme: string;
  renderArtwork: () => React.ReactNode;
}

/**
 * Scene 0: Sunset City Skyline
 * Indigo-to-magenta-to-gold sky, glowing sun, skyscraper silhouettes, lit windows,
 * suspension bridge towers, cables, and reflective waterfront.
 */
function SunsetCityArtwork() {
  return (
    <g id="scene-sunset-city">
      <defs>
        <linearGradient id="sc0-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="35%" stopColor="#4C1D95" />
          <stop offset="65%" stopColor="#BE185D" />
          <stop offset="88%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FBBF24" />
        </linearGradient>
        <linearGradient id="sc0-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="40%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#030712" />
        </linearGradient>
        <radialGradient id="sc0-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="40%" stopColor="#FDE047" />
          <stop offset="80%" stopColor="#F59E0B" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Sky */}
      <rect x="0" y="0" width="400" height="225" fill="url(#sc0-sky)" />

      {/* Glowing Sunset Sun */}
      <circle cx="210" cy="145" r="48" fill="url(#sc0-sun)" />
      <circle cx="210" cy="145" r="28" fill="#FFFBEB" opacity="0.95" />

      {/* Distant Mountains / Low Hills */}
      <path d="M 0 190 Q 70 170 140 185 T 280 180 T 400 185 L 400 225 L 0 225 Z" fill="#3B0764" opacity="0.6" />

      {/* Background Tall Skyscrapers */}
      <rect x="15" y="85" width="28" height="140" fill="#2E1065" />
      <rect x="55" y="60" width="34" height="165" fill="#3B0764" />
      <polygon points="72,35 62,60 82,60" fill="#3B0764" />
      <line x1="72" y1="20" x2="72" y2="35" stroke="#FBBF24" strokeWidth="1.5" />

      <rect x="100" y="95" width="30" height="130" fill="#2E1065" />
      <rect x="140" y="75" width="38" height="150" fill="#312E81" />
      <rect x="250" y="80" width="42" height="145" fill="#312E81" />
      <polygon points="271,55 258,80 284,80" fill="#312E81" />
      <line x1="271" y1="40" x2="271" y2="55" stroke="#FBBF24" strokeWidth="1.5" />

      <rect x="305" y="90" width="32" height="135" fill="#2E1065" />
      <rect x="345" y="65" width="40" height="160" fill="#3B0764" />

      {/* Midground City Silhouettes */}
      <rect x="35" y="115" width="32" height="110" fill="#1E1B4B" />
      <rect x="80" y="130" width="35" height="95" fill="#0F172A" />
      <rect x="125" y="110" width="45" height="115" fill="#1E1B4B" />
      <rect x="180" y="125" width="36" height="100" fill="#0F172A" />
      <rect x="225" y="105" width="38" height="120" fill="#1E1B4B" />
      <rect x="275" y="120" width="40" height="105" fill="#0F172A" />
      <rect x="325" y="110" width="35" height="115" fill="#1E1B4B" />

      {/* Lit Windows in Buildings */}
      <g fill="#FDE047" opacity="0.8">
        <rect x="62" y="70" width="3" height="3" />
        <rect x="70" y="70" width="3" height="3" />
        <rect x="78" y="70" width="3" height="3" />
        <rect x="62" y="82" width="3" height="3" />
        <rect x="78" y="82" width="3" height="3" />
        <rect x="62" y="94" width="3" height="3" />
        <rect x="70" y="94" width="3" height="3" />
        <rect x="146" y="85" width="4" height="4" />
        <rect x="156" y="85" width="4" height="4" />
        <rect x="166" y="85" width="4" height="4" />
        <rect x="146" y="100" width="4" height="4" />
        <rect x="166" y="100" width="4" height="4" />
        <rect x="258" y="90" width="3" height="3" />
        <rect x="268" y="90" width="3" height="3" />
        <rect x="278" y="90" width="3" height="3" />
        <rect x="258" y="105" width="3" height="3" />
        <rect x="278" y="105" width="3" height="3" />
        <rect x="352" y="75" width="3" height="3" />
        <rect x="362" y="75" width="3" height="3" />
        <rect x="372" y="75" width="3" height="3" />
        <rect x="362" y="90" width="3" height="3" />
        <rect x="42" y="125" width="3" height="3" />
        <rect x="52" y="125" width="3" height="3" />
        <rect x="135" y="120" width="3" height="3" />
        <rect x="145" y="120" width="3" height="3" />
        <rect x="155" y="120" width="3" height="3" />
        <rect x="235" y="115" width="3" height="3" />
        <rect x="245" y="115" width="3" height="3" />
        <rect x="335" y="120" width="3" height="3" />
        <rect x="345" y="120" width="3" height="3" />
      </g>

      {/* Water Body */}
      <rect x="0" y="220" width="400" height="80" fill="url(#sc0-water)" />

      {/* Water Sunset Ripples & Reflections */}
      <g stroke="#F59E0B" strokeWidth="1.5" opacity="0.75" strokeLinecap="round">
        <line x1="170" y1="226" x2="250" y2="226" strokeWidth="2.5" />
        <line x1="185" y1="232" x2="235" y2="232" strokeWidth="2" />
        <line x1="160" y1="238" x2="260" y2="238" strokeWidth="2.2" />
        <line x1="190" y1="245" x2="230" y2="245" strokeWidth="1.8" />
        <line x1="150" y1="252" x2="270" y2="252" strokeWidth="2" />
        <line x1="180" y1="260" x2="240" y2="260" strokeWidth="1.5" />
        <line x1="165" y1="270" x2="255" y2="270" strokeWidth="1.8" />
        <line x1="180" y1="282" x2="240" y2="282" strokeWidth="1.2" />
      </g>
      <g stroke="#EC4899" strokeWidth="1" opacity="0.4" strokeLinecap="round">
        <line x1="60" y1="235" x2="110" y2="235" />
        <line x1="290" y1="238" x2="350" y2="238" />
        <line x1="75" y1="255" x2="120" y2="255" />
        <line x1="310" y1="258" x2="365" y2="258" />
      </g>

      {/* Foreground Suspension Bridge */}
      <line x1="0" y1="218" x2="400" y2="218" stroke="#0F172A" strokeWidth="6" />
      <line x1="0" y1="216" x2="400" y2="216" stroke="#FBBF24" strokeWidth="1" opacity="0.6" />

      {/* Bridge Tower 1 */}
      <path d="M 85 220 L 92 120 L 102 120 L 109 220 Z" fill="#0F172A" />
      <polygon points="90,118 97,95 104,118" fill="#F59E0B" />
      {/* Bridge Tower 2 */}
      <path d="M 295 220 L 302 120 L 312 120 L 319 220 Z" fill="#0F172A" />
      <polygon points="300,118 307,95 314,118" fill="#F59E0B" />

      {/* Suspension Main Cables */}
      <path d="M 0 170 Q 45 200 97 120 Q 198 210 307 120 Q 355 200 400 170" fill="none" stroke="#FBBF24" strokeWidth="1.8" opacity="0.85" />

      {/* Vertical Stay Cables */}
      <g stroke="#FBBF24" strokeWidth="0.8" opacity="0.6">
        <line x1="125" y1="165" x2="125" y2="218" />
        <line x1="150" y1="188" x2="150" y2="218" />
        <line x1="175" y1="200" x2="175" y2="218" />
        <line x1="200" y1="204" x2="200" y2="218" />
        <line x1="225" y1="200" x2="225" y2="218" />
        <line x1="250" y1="188" x2="250" y2="218" />
        <line x1="275" y1="165" x2="275" y2="218" />
      </g>
    </g>
  );
}

/**
 * Scene 1: Tropical Beach & Palms
 * Azure-to-cyan sky, bright golden sun, calm ocean with sailboat, curving sandy beach,
 * two palm trees with lush fronds, starfish and seafoam.
 */
function TropicalBeachArtwork() {
  return (
    <g id="scene-tropical-beach">
      <defs>
        <linearGradient id="sc1-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0284C7" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#BAE6FD" />
        </linearGradient>
        <linearGradient id="sc1-ocean" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0369A1" />
          <stop offset="50%" stopColor="#0891B2" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <linearGradient id="sc1-sand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#FCD34D" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect x="0" y="0" width="400" height="150" fill="url(#sc1-sky)" />

      {/* Sun */}
      <circle cx="330" cy="45" r="28" fill="#FACC15" />
      <circle cx="330" cy="45" r="38" fill="#FEF08A" opacity="0.35" />

      {/* Clouds */}
      <g fill="#FFFFFF" opacity="0.9">
        <path d="M 60 40 Q 75 25 95 35 Q 115 20 135 35 Q 155 30 160 45 Q 155 60 60 55 Z" />
        <path d="M 210 50 Q 225 38 240 45 Q 255 35 270 48 Q 285 45 285 58 Q 280 68 210 65 Z" opacity="0.75" />
      </g>

      {/* Distant Ocean */}
      <rect x="0" y="140" width="400" height="65" fill="url(#sc1-ocean)" />

      {/* Sailboat */}
      <g transform="translate(260, 142)">
        <polygon points="12,0 12,18 24,18" fill="#FFFFFF" />
        <polygon points="10,4 10,18 0,18" fill="#E0F2FE" />
        <path d="M -2 19 L 26 19 L 22 24 L 2 24 Z" fill="#78350F" />
      </g>

      {/* Gentle Wave Crests */}
      <path d="M 0 175 Q 50 170 100 175 T 200 175 T 300 175 T 400 175" fill="none" stroke="#E0F2FE" strokeWidth="1.5" opacity="0.7" />
      <path d="M 0 195 Q 60 190 120 195 T 240 195 T 360 195 T 400 195" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />

      {/* Sandy Beach curving from bottom left to bottom right */}
      <path d="M 0 200 Q 140 190 260 215 T 400 240 L 400 300 L 0 300 Z" fill="url(#sc1-sand)" />

      {/* Beach Towel & Umbrella */}
      <g transform="translate(310, 240)">
        {/* Towel */}
        <polygon points="0,15 35,5 42,22 7,32" fill="#EC4899" />
        <polygon points="5,13 12,11 16,28 9,30" fill="#F472B6" />
        {/* Beach Ball */}
        <circle cx="48" cy="24" r="8" fill="#EF4444" />
        <path d="M 48 16 A 8 8 0 0 1 48 32 A 8 8 0 0 0 48 16" fill="#3B82F6" />
        <path d="M 48 16 A 4 8 0 0 1 48 32 A 4 8 0 0 0 48 16" fill="#FACC15" />
      </g>

      {/* Starfish on sand */}
      <g transform="translate(190, 255) scale(0.9)">
        <polygon points="10,0 13,7 20,7 15,12 17,19 10,15 3,19 5,12 0,7 7,7" fill="#EF4444" />
        <circle cx="10" cy="10" r="2" fill="#FDE047" />
      </g>

      {/* Two Palm Trees on Left */}
      {/* Palm 1 Trunk */}
      <path d="M 45 300 Q 65 220 78 120 L 68 120 Q 55 220 35 300 Z" fill="#854D0E" />
      <g stroke="#713F12" strokeWidth="1.5">
        <line x1="42" y1="270" x2="56" y2="266" />
        <line x1="46" y1="240" x2="60" y2="236" />
        <line x1="52" y1="210" x2="66" y2="206" />
        <line x1="60" y1="180" x2="72" y2="176" />
        <line x1="66" y1="150" x2="76" y2="146" />
      </g>
      {/* Palm 2 Trunk (curving more) */}
      <path d="M 20 300 Q 5 200 45 105 L 37 105 Q -2 200 10 300 Z" fill="#713F12" opacity="0.9" />

      {/* Palm Fronds (Lush Green Layers) */}
      <g transform="translate(73, 120)">
        {/* Fronds extending right across top */}
        <path d="M 0 0 Q 50 -40 120 -15 Q 60 -10 0 0 Z" fill="#15803D" />
        <path d="M 0 0 Q 70 -15 140 30 Q 75 15 0 0 Z" fill="#16A34A" />
        <path d="M 0 0 Q 50 15 100 65 Q 45 35 0 0 Z" fill="#22C55E" />
        {/* Fronds extending left and up */}
        <path d="M 0 0 Q -30 -50 -70 -40 Q -40 -20 0 0 Z" fill="#15803D" />
        <path d="M 0 0 Q -50 -10 -90 20 Q -45 5 0 0 Z" fill="#16A34A" />
        <path d="M 0 0 Q -10 -60 30 -70 Q 15 -35 0 0 Z" fill="#22C55E" />
        {/* Coconuts */}
        <circle cx="5" cy="5" r="5" fill="#451A03" />
        <circle cx="-3" cy="8" r="5" fill="#592507" />
        <circle cx="7" cy="11" r="4.5" fill="#3D1A04" />
      </g>

      <g transform="translate(41, 105)">
        <path d="M 0 0 Q 40 -35 90 -10 Q 45 -5 0 0 Z" fill="#166534" />
        <path d="M 0 0 Q -40 -35 -80 -15 Q -40 -10 0 0 Z" fill="#15803D" />
        <path d="M 0 0 Q -50 10 -85 45 Q -45 20 0 0 Z" fill="#16A34A" />
      </g>
    </g>
  );
}

/**
 * Scene 2: African Savannah & Acacia Sunset
 * Fiery crimson-orange-yellow sky, huge low setting sun, iconic flat-topped Acacia tree canopy,
 * mountain ridge, elephant silhouettes, flock of birds, grassy plains.
 */
function AfricanSavannahArtwork() {
  return (
    <g id="scene-african-savannah">
      <defs>
        <linearGradient id="sc2-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#831843" />
          <stop offset="35%" stopColor="#C2410C" />
          <stop offset="70%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect x="0" y="0" width="400" height="230" fill="url(#sc2-sky)" />

      {/* Giant Sunset Sun */}
      <circle cx="115" cy="155" r="50" fill="#FEF08A" />
      <circle cx="115" cy="155" r="65" fill="#FDE047" opacity="0.3" />

      {/* Distant Purple Mountains */}
      <path d="M 0 195 L 45 175 L 90 190 L 140 170 L 195 192 L 250 180 L 320 195 L 400 185 L 400 230 L 0 230 Z" fill="#701A75" opacity="0.75" />

      {/* Rolling Low Foothills */}
      <path d="M 0 210 Q 100 195 200 210 T 400 205 L 400 235 L 0 235 Z" fill="#4A044E" />

      {/* Flying Birds in V-Formation */}
      <g stroke="#4A044E" strokeWidth="1.8" fill="none" strokeLinecap="round">
        <path d="M 90 60 Q 94 54 98 60 Q 102 54 106 60" />
        <path d="M 115 50 Q 119 44 123 50 Q 127 44 131 50" />
        <path d="M 140 58 Q 144 52 148 58 Q 152 52 156 58" />
        <path d="M 165 70 Q 169 64 173 70 Q 177 64 181 70" />
        <path d="M 75 75 Q 79 69 83 75 Q 87 69 91 75" />
      </g>

      {/* Savannah Plains Ground */}
      <rect x="0" y="225" width="400" height="75" fill="#2E1065" />
      <polygon points="0,225 400,220 400,300 0,300" fill="#1C1917" />

      {/* Iconic Acacia Tree Spanning Center and Right */}
      <g fill="#1C1917">
        {/* Main Trunk & Branches */}
        <path d="M 285 240 Q 280 180 270 140 Q 260 115 245 95 L 252 95 Q 268 115 277 140 Q 288 180 295 240 Z" />
        <path d="M 273 145 Q 295 125 330 105 L 328 100 Q 290 120 270 142 Z" />
        <path d="M 268 130 Q 240 110 200 95 L 202 90 Q 242 105 270 125 Z" />
        <path d="M 290 135 Q 320 125 365 120 L 365 116 Q 318 120 286 132 Z" />
        <path d="M 260 110 Q 230 95 175 90 L 175 86 Q 232 90 262 106 Z" />

        {/* Flat Acacia Canopies */}
        {/* Top central canopy */}
        <ellipse cx="255" cy="85" rx="55" ry="12" />
        <ellipse cx="230" cy="82" rx="35" ry="9" />
        <ellipse cx="280" cy="84" rx="40" ry="10" />

        {/* Far Left Canopy */}
        <ellipse cx="190" cy="88" rx="42" ry="10" />
        <ellipse cx="165" cy="86" rx="28" ry="8" />

        {/* Far Right Canopies */}
        <ellipse cx="335" cy="98" rx="48" ry="11" />
        <ellipse cx="365" cy="115" rx="38" ry="9" />
        <ellipse cx="310" cy="102" rx="32" ry="8" />
      </g>

      {/* Silhouette of Elephants (Mother and Calf on Left) */}
      <g fill="#1C1917">
        {/* Mother Elephant */}
        <ellipse cx="70" cy="216" rx="18" ry="14" />
        {/* Head and Trunk */}
        <circle cx="54" cy="212" r="10" />
        <path d="M 48 214 Q 42 225 40 236 Q 44 236 46 226 Q 50 216 52 214 Z" />
        {/* Big Ear */}
        <path d="M 58 206 Q 64 212 58 220 Q 52 214 58 206 Z" />
        {/* Legs */}
        <rect x="56" y="224" width="5" height="18" rx="2" />
        <rect x="65" y="224" width="5" height="18" rx="2" />
        <rect x="74" y="224" width="5" height="18" rx="2" />
        <rect x="82" y="224" width="5" height="18" rx="2" />
        {/* Tail */}
        <line x1="88" y1="216" x2="91" y2="228" stroke="#1C1917" strokeWidth="1.5" />

        {/* Baby Calf Walking Behind */}
        <ellipse cx="106" cy="226" rx="10" ry="8" />
        <circle cx="98" cy="224" r="6" />
        <path d="M 94 225 Q 90 232 89 238 Q 92 238 93 233 Z" />
        <rect x="99" y="230" width="3.5" height="11" rx="1" />
        <rect x="105" y="230" width="3.5" height="11" rx="1" />
        <rect x="111" y="230" width="3.5" height="11" rx="1" />
      </g>

      {/* Clumps of Wild Savannah Grass in Foreground */}
      <g stroke="#1C1917" strokeWidth="2" strokeLinecap="round">
        <path d="M 15 245 Q 12 230 8 222 M 15 245 Q 16 228 18 218 M 15 245 Q 22 232 26 225" />
        <path d="M 145 250 Q 142 236 138 230 M 145 250 Q 146 234 148 224 M 145 250 Q 152 238 156 232" />
        <path d="M 370 248 Q 366 235 362 228 M 370 248 Q 372 232 374 220 M 370 248 Q 378 236 384 230" />
      </g>
    </g>
  );
}

/**
 * Scene 3: Colorful Marketplace
 * Festive bunting pennants across sunny sky, striped market umbrellas/awnings,
 * fruit stalls with crates of produce, cobblestone pavement.
 */
function MarketplaceArtwork() {
  return (
    <g id="scene-marketplace">
      <defs>
        <linearGradient id="sc3-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="70%" stopColor="#BAE6FD" />
          <stop offset="100%" stopColor="#FEF08A" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect x="0" y="0" width="400" height="140" fill="url(#sc3-sky)" />

      {/* Festive Triangular Bunting / Pennant Garlands */}
      <path d="M 0 35 Q 100 65 200 40 Q 300 65 400 35" fill="none" stroke="#475569" strokeWidth="1.5" />
      <polygon points="25,41 38,44 31,62" fill="#EF4444" />
      <polygon points="65,49 78,51 71,70" fill="#FACC15" />
      <polygon points="105,53 118,52 111,72" fill="#10B981" />
      <polygon points="145,50 158,47 151,68" fill="#3B82F6" />
      <polygon points="185,42 198,40 191,60" fill="#8B5CF6" />
      <polygon points="225,43 238,47 231,65" fill="#EC4899" />
      <polygon points="265,51 278,53 271,72" fill="#F97316" />
      <polygon points="305,53 318,50 311,70" fill="#06B6D4" />
      <polygon points="345,47 358,43 351,64" fill="#84CC16" />
      <polygon points="375,39 388,36 381,56" fill="#F43F5E" />

      {/* Background Village / Old Town Walls */}
      <rect x="0" y="90" width="400" height="70" fill="#CBD5E1" />
      <rect x="20" y="70" width="70" height="60" fill="#94A3B8" />
      <polygon points="15,70 55,45 95,70" fill="#BE185D" />
      <rect x="160" y="65" width="80" height="65" fill="#E2E8F0" />
      <polygon points="155,65 200,40 245,65" fill="#0284C7" />
      <rect x="310" y="75" width="75" height="55" fill="#94A3B8" />
      <polygon points="305,75 347,50 390,75" fill="#D97706" />

      {/* Stall 1 (Left): Red & White Striped Canopy */}
      <g transform="translate(10, 100)">
        {/* Support Posts */}
        <rect x="15" y="35" width="6" height="115" fill="#78350F" />
        <rect x="100" y="35" width="6" height="115" fill="#78350F" />
        {/* Canopy Slices */}
        <polygon points="5,35 25,0 45,35" fill="#DC2626" />
        <polygon points="45,35 25,0 65,0 65,35" fill="#FFFFFF" />
        <polygon points="65,35 65,0 85,0 85,35" fill="#DC2626" />
        <polygon points="85,35 85,0 105,0 105,35" fill="#FFFFFF" />
        <polygon points="105,35 105,0 120,35" fill="#DC2626" />
        {/* Wavy bottom trim */}
        <path d="M 5 35 Q 17 45 29 35 Q 41 45 53 35 Q 65 45 77 35 Q 89 45 101 35 Q 113 45 120 35" fill="#DC2626" />
        {/* Counter Table */}
        <rect x="8" y="90" width="108" height="60" fill="#B45309" rx="3" />
        <rect x="12" y="94" width="100" height="12" fill="#D97706" rx="2" />
        {/* Fruit Crates */}
        {/* Red Apples */}
        <rect x="16" y="108" width="42" height="22" fill="#78350F" />
        <circle cx="24" cy="114" r="5" fill="#EF4444" />
        <circle cx="34" cy="114" r="5" fill="#DC2626" />
        <circle cx="44" cy="114" r="5" fill="#B91C1C" />
        <circle cx="29" cy="120" r="5" fill="#EF4444" />
        <circle cx="39" cy="120" r="5" fill="#DC2626" />
        {/* Yellow Lemons */}
        <rect x="64" y="108" width="42" height="22" fill="#78350F" />
        <circle cx="72" cy="115" r="5" fill="#FACC15" />
        <circle cx="82" cy="115" r="5" fill="#EAB308" />
        <circle cx="92" cy="115" r="5" fill="#FDE047" />
        <circle cx="77" cy="121" r="5" fill="#FACC15" />
        <circle cx="87" cy="121" r="5" fill="#EAB308" />
      </g>

      {/* Stall 2 (Center): Emerald & Yellow Striped Umbrella */}
      <g transform="translate(145, 80)">
        {/* Central Mast */}
        <rect x="52" y="50" width="7" height="120" fill="#52525B" />
        {/* Domed Umbrella Cap */}
        <path d="M 0 50 Q 55 5 110 50 Z" fill="#059669" />
        {/* Yellow Stripes on Umbrella */}
        <path d="M 22 43 Q 55 5 44 40 Z" fill="#FBBF24" />
        <path d="M 66 40 Q 55 5 88 43 Z" fill="#FBBF24" />
        {/* Counter */}
        <rect x="10" y="110" width="90" height="55" fill="#92400E" rx="3" />
        {/* Oranges & Watermelons */}
        <rect x="16" y="120" width="36" height="24" fill="#78350F" />
        <circle cx="24" cy="128" r="5.5" fill="#F97316" />
        <circle cx="35" cy="128" r="5.5" fill="#EA580C" />
        <circle cx="44" cy="128" r="5.5" fill="#F97316" />
        {/* Watermelons */}
        <rect x="58" y="120" width="36" height="24" fill="#78350F" />
        <ellipse cx="68" cy="130" rx="7" ry="6" fill="#15803D" />
        <ellipse cx="84" cy="130" rx="7" ry="6" fill="#16A34A" />
      </g>

      {/* Stall 3 (Right): Blue & White Striped Canopy */}
      <g transform="translate(265, 100)">
        <rect x="15" y="35" width="6" height="115" fill="#78350F" />
        <rect x="105" y="35" width="6" height="115" fill="#78350F" />
        <polygon points="5,35 25,0 45,35" fill="#2563EB" />
        <polygon points="45,35 25,0 65,0 65,35" fill="#FFFFFF" />
        <polygon points="65,35 65,0 85,0 85,35" fill="#2563EB" />
        <polygon points="85,35 85,0 105,0 105,35" fill="#FFFFFF" />
        <polygon points="105,35 105,0 125,35" fill="#2563EB" />
        <path d="M 5 35 Q 17 45 29 35 Q 41 45 53 35 Q 65 45 77 35 Q 89 45 101 35 Q 113 45 125 35" fill="#2563EB" />
        {/* Counter */}
        <rect x="8" y="90" width="112" height="60" fill="#B45309" rx="3" />
        {/* Purple Grapes and Berries */}
        <rect x="18" y="108" width="44" height="22" fill="#78350F" />
        <circle cx="28" cy="114" r="4.5" fill="#7C3AED" />
        <circle cx="36" cy="114" r="4.5" fill="#6D28D9" />
        <circle cx="44" cy="114" r="4.5" fill="#5B21B6" />
        <circle cx="32" cy="120" r="4.5" fill="#7C3AED" />
        <circle cx="40" cy="120" r="4.5" fill="#6D28D9" />
        {/* Green Pears */}
        <rect x="68" y="108" width="44" height="22" fill="#78350F" />
        <circle cx="78" cy="115" r="5" fill="#84CC16" />
        <circle cx="88" cy="115" r="5" fill="#65A30D" />
        <circle cx="98" cy="115" r="5" fill="#84CC16" />
      </g>

      {/* Cobblestone Pavement */}
      <rect x="0" y="245" width="400" height="55" fill="#475569" />
      <g fill="#64748B" opacity="0.6">
        <ellipse cx="25" cy="256" rx="14" ry="5" />
        <ellipse cx="60" cy="254" rx="16" ry="6" />
        <ellipse cx="100" cy="257" rx="18" ry="5" />
        <ellipse cx="145" cy="255" rx="17" ry="6" />
        <ellipse cx="190" cy="258" rx="16" ry="5" />
        <ellipse cx="235" cy="255" rx="19" ry="6" />
        <ellipse cx="280" cy="257" rx="16" ry="5" />
        <ellipse cx="325" cy="254" rx="18" ry="6" />
        <ellipse cx="370" cy="256" rx="16" ry="5" />

        <ellipse cx="40" cy="272" rx="16" ry="6" />
        <ellipse cx="80" cy="270" rx="18" ry="5" />
        <ellipse cx="125" cy="273" rx="17" ry="6" />
        <ellipse cx="170" cy="271" rx="19" ry="5" />
        <ellipse cx="215" cy="274" rx="16" ry="6" />
        <ellipse cx="260" cy="272" rx="18" ry="5" />
        <ellipse cx="305" cy="275" rx="17" ry="6" />
        <ellipse cx="350" cy="272" rx="16" ry="5" />
        <ellipse cx="390" cy="274" rx="14" ry="6" />

        <ellipse cx="20" cy="288" rx="15" ry="5" />
        <ellipse cx="60" cy="290" rx="17" ry="6" />
        <ellipse cx="105" cy="287" rx="16" ry="5" />
        <ellipse cx="150" cy="290" rx="18" ry="6" />
        <ellipse cx="195" cy="288" rx="17" ry="5" />
        <ellipse cx="240" cy="291" rx="18" ry="6" />
        <ellipse cx="285" cy="289" rx="16" ry="5" />
        <ellipse cx="330" cy="291" rx="19" ry="6" />
        <ellipse cx="375" cy="288" rx="16" ry="5" />
      </g>
    </g>
  );
}

export const PUZZLE_SCENES: PuzzleScene[] = [
  {
    id: 'sunset-city',
    title: 'Sunset Skyline',
    theme: 'City skyline at twilight with suspension bridge',
    renderArtwork: () => <SunsetCityArtwork />,
  },
  {
    id: 'tropical-beach',
    title: 'Tropical Beach',
    theme: 'Sunny coastline with palms and ocean waves',
    renderArtwork: () => <TropicalBeachArtwork />,
  },
  {
    id: 'african-savannah',
    title: 'Savannah Twilight',
    theme: 'Acacia tree and elephants across glowing plains',
    renderArtwork: () => <AfricanSavannahArtwork />,
  },
  {
    id: 'vibrant-market',
    title: 'Village Market',
    theme: 'Festive canopies with colorful fruit stalls',
    renderArtwork: () => <MarketplaceArtwork />,
  },
];

/**
 * Deterministically pick a scene using the session seed
 */
export function getSceneBySeed(seed: string): PuzzleScene {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const index = Math.abs(hash) % PUZZLE_SCENES.length;
  return PUZZLE_SCENES[index];
}

