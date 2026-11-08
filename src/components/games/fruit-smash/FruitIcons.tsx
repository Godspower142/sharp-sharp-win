import React from 'react';
import { FruitType } from '@engines/fruit-smash/types';

interface FruitIconProps {
  type: FruitType;
  className?: string;
  isSquashed?: boolean;
}

export function FruitIcon({ type, className = 'w-full h-full', isSquashed }: FruitIconProps) {
  const squashStyle = isSquashed ? { transform: 'scale(1.15, 0.85)' } : undefined;

  switch (type) {
    case 'watermelon':
      return (
        <svg
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          style={squashStyle}
        >
          <defs>
            <radialGradient id="wm-pulp" cx="22" cy="22" r="16" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="65%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#9F1239" />
            </radialGradient>
            <linearGradient id="wm-rind" x1="6" y1="18" x2="38" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#22C55E" />
              <stop offset="100%" stopColor="#14532D" />
            </linearGradient>
            <filter id="wm-shadow" x="0" y="10" width="44" height="34" filterUnits="userSpaceOnUse">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#881337" floodOpacity="0.35" />
            </filter>
          </defs>

          <g filter="url(#wm-shadow)">
            {/* Outer Dark Green Striped Rind */}
            <path
              d="M5 18 C5 31 13 40 22 40 C31 40 39 31 39 18 Z"
              fill="url(#wm-rind)"
            />
            {/* Inner Light Mint Stripe */}
            <path
              d="M7 18 C7 29.5 14 37.5 22 37.5 C30 37.5 37 29.5 37 18 Z"
              fill="#BBF7D0"
            />
            {/* Red Juicy Pulp */}
            <path
              d="M9 18 C9 27.5 15 34.5 22 34.5 C29 34.5 35 27.5 35 18 Z"
              fill="url(#wm-pulp)"
            />
          </g>

          {/* Seeds */}
          <path d="M16 23 C16 21.8 17 21 17 21 C17 21 18 21.8 18 23 C18 24.2 17 25 17 25 C17 25 16 24.2 16 23 Z" fill="#18181B" />
          <path d="M21 27 C21 25.8 22 25 22 25 C22 25 23 25.8 23 27 C23 28.2 22 29 22 29 C22 29 21 28.2 21 27 Z" fill="#18181B" />
          <path d="M26 23 C26 21.8 27 21 27 21 C27 21 28 21.8 28 23 C28 24.2 27 25 27 25 C27 25 26 24.2 26 23 Z" fill="#18181B" />

          {/* Specular 3D Gloss Sheen */}
          <ellipse cx="22" cy="19.5" rx="10" ry="2" fill="rgba(255, 255, 255, 0.45)" />
          <path
            d="M12 20 C14 28 20 31 22 31"
            stroke="rgba(255, 255, 255, 0.25)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'orange':
      return (
        <svg
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          style={squashStyle}
        >
          <defs>
            <radialGradient id="org-sphere" cx="17" cy="18" r="17" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FED7AA" />
              <stop offset="30%" stopColor="#FB923C" />
              <stop offset="75%" stopColor="#EA580C" />
              <stop offset="100%" stopColor="#9A3412" />
            </radialGradient>
            <filter id="org-shadow" x="2" y="4" width="40" height="38" filterUnits="userSpaceOnUse">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#7C2D12" floodOpacity="0.4" />
            </filter>
          </defs>

          {/* Woody Stem & Green Leaf */}
          <line x1="22" y1="6" x2="22" y2="11" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d="M22 9 C27 5 33 6 33 9 C33 13 28 12 22 9 Z"
            fill="#22C55E"
            stroke="#15803D"
            strokeWidth="0.8"
          />

          {/* Orange 3D Sphere Body */}
          <circle
            cx="22"
            cy="24"
            r="16"
            fill="url(#org-sphere)"
            filter="url(#org-shadow)"
          />

          {/* Specular Spherical Gloss Highlight */}
          <ellipse
            cx="17"
            cy="18"
            rx="5.5"
            ry="3.5"
            transform="rotate(-25 17 18)"
            fill="rgba(255, 255, 255, 0.65)"
          />

          {/* Soft Dimple Texture */}
          <circle cx="27" cy="27" r="0.8" fill="#7C2D12" opacity="0.3" />
          <circle cx="24" cy="31" r="0.8" fill="#7C2D12" opacity="0.3" />
          <circle cx="16" cy="29" r="0.8" fill="#7C2D12" opacity="0.3" />
        </svg>
      );

    case 'strawberry':
      return (
        <svg
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          style={squashStyle}
        >
          <defs>
            <radialGradient id="straw-body" cx="17" cy="18" r="18" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="35%" stopColor="#F43F5E" />
              <stop offset="75%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#881337" />
            </radialGradient>
            <filter id="straw-shadow" x="2" y="4" width="40" height="38" filterUnits="userSpaceOnUse">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#4C0519" floodOpacity="0.4" />
            </filter>
          </defs>

          {/* Berry Heart-Conical Body */}
          <path
            d="M22 39 C14 33 8 24 10 16 C11.5 10 20 11 22 13.5 C24 11 32.5 10 34 16 C36 24 30 33 22 39 Z"
            fill="url(#straw-body)"
            filter="url(#straw-shadow)"
          />

          {/* Stem & Calyx Leaves Crown */}
          <line x1="22" y1="5" x2="22" y2="11" stroke="#15803D" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M14 13 C16 8 20 11 22 13 C24 11 28 8 30 13 C27 15 25 15.5 22 15 C19 15.5 17 15 14 13 Z"
            fill="#16A34A"
            stroke="#14532D"
            strokeWidth="0.8"
          />

          {/* Golden Seed Pips with Depth */}
          <circle cx="16" cy="19" r="1.1" fill="#FEF08A" stroke="#713F12" strokeWidth="0.4" />
          <circle cx="23" cy="18" r="1.1" fill="#FEF08A" stroke="#713F12" strokeWidth="0.4" />
          <circle cx="28" cy="20" r="1.1" fill="#FEF08A" stroke="#713F12" strokeWidth="0.4" />
          <circle cx="19" cy="24" r="1.1" fill="#FEF08A" stroke="#713F12" strokeWidth="0.4" />
          <circle cx="25" cy="25" r="1.1" fill="#FEF08A" stroke="#713F12" strokeWidth="0.4" />
          <circle cx="16" cy="29" r="1" fill="#FEF08A" stroke="#713F12" strokeWidth="0.4" />
          <circle cx="22" cy="31" r="1" fill="#FEF08A" stroke="#713F12" strokeWidth="0.4" />
          <circle cx="27" cy="29" r="1" fill="#FEF08A" stroke="#713F12" strokeWidth="0.4" />

          {/* Specular Highlight */}
          <ellipse
            cx="16"
            cy="15"
            rx="4"
            ry="2"
            transform="rotate(-20 16 15)"
            fill="rgba(255, 255, 255, 0.6)"
          />
        </svg>
      );

    case 'banana':
      return (
        <svg
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          style={squashStyle}
        >
          <defs>
            <linearGradient id="ban-grad" x1="10" y1="34" x2="36" y2="10" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#CA8A04" />
              <stop offset="35%" stopColor="#FACC15" />
              <stop offset="70%" stopColor="#FEF08A" />
              <stop offset="100%" stopColor="#EAB308" />
            </linearGradient>
            <filter id="ban-shadow" x="2" y="6" width="38" height="34" filterUnits="userSpaceOnUse">
              <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#713F12" floodOpacity="0.35" />
            </filter>
          </defs>

          {/* Curved Sickle Crescent Silhouette */}
          <path
            d="M8 32 C15 39 30 36 36 17 C37 13 35 10 33 10 C30.5 10 30 13 28 18 C23 27 14 29 8 32 Z"
            fill="url(#ban-grad)"
            filter="url(#ban-shadow)"
            stroke="#CA8A04"
            strokeWidth="0.6"
          />

          {/* Longitudinal Ridge Highlight along outer curve */}
          <path
            d="M12 32 C17 34 26 31 31 20"
            stroke="rgba(255, 255, 255, 0.75)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {/* Brown Stem Base Tip & Crown Tip */}
          <rect x="33.5" y="8" width="3" height="3.5" rx="1" fill="#713F12" />
          <circle cx="7.8" cy="32.2" r="1.4" fill="#713F12" />
        </svg>
      );

    case 'grape':
      return (
        <svg
          viewBox="0 0 44 44"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          style={squashStyle}
        >
          <defs>
            <radialGradient id="grape-berry" cx="30%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#E9D5FF" />
              <stop offset="35%" stopColor="#A855F7" />
              <stop offset="75%" stopColor="#7E22CE" />
              <stop offset="100%" stopColor="#3B0764" />
            </radialGradient>
            <filter id="grape-shadow" x="4" y="4" width="36" height="38" filterUnits="userSpaceOnUse">
              <feDropShadow dx="0" dy="2.2" stdDeviation="2" floodColor="#3B0764" floodOpacity="0.4" />
            </filter>
          </defs>

          {/* Woody T-Stalk & Green Vine Curl */}
          <line x1="22" y1="5" x2="22" y2="12" stroke="#713F12" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M22 8 Q28 6 27 10"
            stroke="#22C55E"
            strokeWidth="1.4"
            fill="none"
            strokeLinecap="round"
          />

          {/* Clustered Grape Berries in Pyramid Silhouette */}
          <g filter="url(#grape-shadow)">
            {/* Top row */}
            <circle cx="16" cy="16" r="5.5" fill="url(#grape-berry)" />
            <circle cx="28" cy="16" r="5.5" fill="url(#grape-berry)" />

            {/* Middle row */}
            <circle cx="14" cy="24" r="5.5" fill="url(#grape-berry)" />
            <circle cx="22" cy="21" r="6" fill="url(#grape-berry)" />
            <circle cx="30" cy="24" r="5.5" fill="url(#grape-berry)" />

            {/* Lower row */}
            <circle cx="18" cy="30" r="5" fill="url(#grape-berry)" />
            <circle cx="26" cy="30" r="5" fill="url(#grape-berry)" />

            {/* Bottom tip berry */}
            <circle cx="22" cy="36" r="4.2" fill="url(#grape-berry)" />
          </g>

          {/* Specular Spherical Sheen Highlights on Key Berries */}
          <ellipse cx="20.5" cy="19.5" rx="2" ry="1.2" transform="rotate(-30 20.5 19.5)" fill="rgba(255, 255, 255, 0.7)" />
          <ellipse cx="14.5" cy="14.5" rx="1.6" ry="1" transform="rotate(-30 14.5 14.5)" fill="rgba(255, 255, 255, 0.65)" />
          <ellipse cx="26.5" cy="14.5" rx="1.6" ry="1" transform="rotate(-30 26.5 14.5)" fill="rgba(255, 255, 255, 0.65)" />
        </svg>
      );

    default:
      return null;
  }
}
