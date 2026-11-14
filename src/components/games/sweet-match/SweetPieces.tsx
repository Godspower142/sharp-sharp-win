import React from 'react';

export interface SweetPieceProps {
  type: string;
  isSparkling?: boolean;
  className?: string;
  sizePx?: number;
}

/**
 * Seven Original Glossy 3D Sweets
 * Each features:
 * - Distinct silhouette & vibrant color
 * - Specular 3D highlight & gloss gradient
 * - Thin rim & soft depth shadow
 * - Idle sparkle micro-animation
 */
export function SweetPiece({
  type,
  isSparkling = false,
  className = '',
  sizePx = 44,
}: SweetPieceProps) {
  const sizeStyle = { width: `${sizePx}px`, height: `${sizePx}px` };

  const renderSparkle = () => {
    if (!isSparkling) return null;
    return (
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center animate-ping">
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.9)]">
          <path
            d="M12 0 L14 9 L23 12 L14 15 L12 24 L10 15 L1 12 L10 9 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>
    );
  };

  switch (type) {
    case 'lollipop':
      // 1. Pink Swirl Lollipop on stick with gloss rim
      return (
        <div style={sizeStyle} className={`relative flex items-center justify-center select-none ${className}`}>
          <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <defs>
              <linearGradient id="sw-pop-grad" x1="10" y1="6" x2="32" y2="34" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FDA4AF" />
                <stop offset="0.45" stopColor="#F43F5E" />
                <stop offset="1" stopColor="#9F1239" />
              </linearGradient>
              <filter id="sw-pop-shadow" x="0" y="0" width="44" height="44" filterUnits="userSpaceOnUse">
                <feDropShadow dx="0" dy="2.5" stdDeviation="2" floodColor="#881337" floodOpacity="0.35" />
              </filter>
            </defs>
            {/* White stick */}
            <line x1="22" y1="30" x2="22" y2="42" stroke="#FFF1F2" strokeWidth="3.2" strokeLinecap="round" />
            {/* Main sphere with soft shadow */}
            <circle cx="22" cy="19" r="14" fill="url(#sw-pop-grad)" filter="url(#sw-pop-shadow)" stroke="#FFE4E6" strokeWidth="1" />
            {/* Spiral swirl highlight */}
            <path
              d="M22 19 A 3 3 0 0 1 25 19 A 6 6 0 0 1 19 19 A 9 9 0 0 1 28 19 A 12 12 0 0 1 16 19"
              fill="none"
              stroke="#FFF1F2"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.92"
            />
            {/* Specular gloss glint */}
            <ellipse cx="17" cy="13" rx="3.5" ry="2" fill="#FFFFFF" opacity="0.65" transform="rotate(-20 17 13)" />
          </svg>
          {renderSparkle()}
        </div>
      );

    case 'gummy_bear':
      // 2. Translucent Emerald Gummy Bear
      return (
        <div style={sizeStyle} className={`relative flex items-center justify-center select-none ${className}`}>
          <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <defs>
              <linearGradient id="sw-gum-grad" x1="12" y1="8" x2="32" y2="38" gradientUnits="userSpaceOnUse">
                <stop stopColor="#86EFAC" />
                <stop offset="0.4" stopColor="#22C55E" />
                <stop offset="1" stopColor="#14532D" />
              </linearGradient>
            </defs>
            {/* Ears */}
            <circle cx="13" cy="11" r="4.2" fill="#22C55E" stroke="#86EFAC" strokeWidth="0.8" />
            <circle cx="31" cy="11" r="4.2" fill="#22C55E" stroke="#86EFAC" strokeWidth="0.8" />
            {/* Head & Body */}
            <rect x="12" y="10" width="20" height="15" rx="7.5" fill="url(#sw-gum-grad)" stroke="#BBF7D0" strokeWidth="0.9" />
            <rect x="10" y="21" width="24" height="17" rx="8.5" fill="url(#sw-gum-grad)" stroke="#BBF7D0" strokeWidth="0.9" />
            {/* Belly highlight */}
            <ellipse cx="22" cy="28" rx="6.5" ry="5" fill="#4ADE80" opacity="0.6" />
            {/* Cheek & Forehead Glint */}
            <ellipse cx="17" cy="15" rx="2.5" ry="1.6" fill="#FFFFFF" opacity="0.75" />
            {/* Gentle cute eye dots */}
            <circle cx="17.5" cy="16.5" r="1.3" fill="#052E16" />
            <circle cx="26.5" cy="16.5" r="1.3" fill="#052E16" />
          </svg>
          {renderSparkle()}
        </div>
      );

    case 'jelly_bean':
      // 3. Warm Orange Glossy Jelly Bean
      return (
        <div style={sizeStyle} className={`relative flex items-center justify-center select-none ${className}`}>
          <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <defs>
              <linearGradient id="sw-bean-grad" x1="10" y1="10" x2="34" y2="34" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FDBA74" />
                <stop offset="0.4" stopColor="#F97316" />
                <stop offset="1" stopColor="#9A3412" />
              </linearGradient>
            </defs>
            {/* Bean shape with rim */}
            <path
              d="M14 12 C8 19 8 29 16 34 C24 39 34 36 36 26 C37 18 31 11 24 10 C19 9 17 10 14 12 Z"
              fill="url(#sw-bean-grad)"
              stroke="#FFEDD5"
              strokeWidth="1"
            />
            {/* Curved rim shine */}
            <path
              d="M16 14 C13 20 14 26 18 30"
              stroke="#FFF7ED"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.88"
            />
            {/* Top specular glint */}
            <ellipse cx="24" cy="13" rx="3.5" ry="1.6" fill="#FFFFFF" opacity="0.7" transform="rotate(-15 24 13)" />
          </svg>
          {renderSparkle()}
        </div>
      );

    case 'chocolate':
      // 4. Rich Brown Beveled Chocolate Praline Square
      return (
        <div style={sizeStyle} className={`relative flex items-center justify-center select-none ${className}`}>
          <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <defs>
              <linearGradient id="sw-choco-base" x1="8" y1="8" x2="36" y2="36" gradientUnits="userSpaceOnUse">
                <stop stopColor="#A16207" />
                <stop offset="0.5" stopColor="#78350F" />
                <stop offset="1" stopColor="#451A03" />
              </linearGradient>
              <linearGradient id="sw-choco-facet" x1="13" y1="13" x2="31" y2="31" gradientUnits="userSpaceOnUse">
                <stop stopColor="#B45309" />
                <stop offset="1" stopColor="#5B21B6" stopOpacity="0" />
              </linearGradient>
            </defs>
            {/* Outer square */}
            <rect x="7" y="7" width="30" height="30" rx="6.5" fill="url(#sw-choco-base)" stroke="#FDE68A" strokeWidth="0.8" />
            {/* Inner beveled pyramid */}
            <rect x="12" y="12" width="20" height="20" rx="4" fill="#92400E" stroke="#B45309" strokeWidth="0.8" />
            {/* Bevel highlights */}
            <polygon points="12,12 32,12 28,16 16,16" fill="#D97706" opacity="0.75" />
            <polygon points="12,12 12,32 16,28 16,16" fill="#F59E0B" opacity="0.45" />
            {/* Caramel gloss point */}
            <circle cx="22" cy="22" r="3" fill="#FBBF24" opacity="0.6" />
          </svg>
          {renderSparkle()}
        </div>
      );

    case 'wrapped_sweet':
      // 5. Sapphire Blue Wrapped Bonbon with twist ties
      return (
        <div style={sizeStyle} className={`relative flex items-center justify-center select-none ${className}`}>
          <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <defs>
              <linearGradient id="sw-sweet-core" x1="14" y1="12" x2="30" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#67E8F9" />
                <stop offset="0.4" stopColor="#0284C7" />
                <stop offset="1" stopColor="#0C4A6E" />
              </linearGradient>
            </defs>
            {/* Left pleated wrapper twist */}
            <polygon points="14,22 4,12 5,32" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.8" opacity="0.9" />
            {/* Right pleated wrapper twist */}
            <polygon points="30,22 40,12 39,32" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.8" opacity="0.9" />
            {/* Spherical center sweet */}
            <circle cx="22" cy="22" r="11" fill="url(#sw-sweet-core)" stroke="#E0F2FE" strokeWidth="1" />
            {/* Glossy ribbon stripes */}
            <path d="M17 13 Q22 22 17 31" stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
            <path d="M24 13 Q29 22 24 31" stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
            {/* Specular highlight */}
            <ellipse cx="20" cy="16" rx="2.8" ry="1.5" fill="#FFFFFF" opacity="0.8" />
          </svg>
          {renderSparkle()}
        </div>
      );

    case 'star_candy':
      // 6. Golden Yellow 5-Point Beveled Sugar Star
      return (
        <div style={sizeStyle} className={`relative flex items-center justify-center select-none ${className}`}>
          <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <defs>
              <linearGradient id="sw-star-grad" x1="22" y1="6" x2="22" y2="38" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FEF08A" />
                <stop offset="0.4" stopColor="#EAB308" />
                <stop offset="1" stopColor="#854D0E" />
              </linearGradient>
            </defs>
            {/* 5-point star with golden rim */}
            <polygon
              points="22,5 26.5,15.5 38,16.5 29,24 32,35 22,29 12,35 15,24 6,16.5 17.5,15.5"
              fill="url(#sw-star-grad)"
              stroke="#FEF9C3"
              strokeWidth="1.1"
            />
            {/* Beveled facet shine */}
            <polygon points="22,5 22,29 26.5,15.5" fill="#FEF08A" opacity="0.8" />
            <polygon points="22,5 22,29 17.5,15.5" fill="#CA8A04" opacity="0.4" />
            {/* Central golden gleam */}
            <circle cx="22" cy="21" r="3.8" fill="#FFFFFF" opacity="0.85" />
          </svg>
          {renderSparkle()}
        </div>
      );

    case 'heart_sweet':
    default:
      // 7. Ruby Red Glossy Sugar Gumdrop Heart
      return (
        <div style={sizeStyle} className={`relative flex items-center justify-center select-none ${className}`}>
          <svg viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <defs>
              <linearGradient id="sw-heart-grad" x1="12" y1="8" x2="32" y2="36" gradientUnits="userSpaceOnUse">
                <stop stopColor="#F472B6" />
                <stop offset="0.45" stopColor="#E11D48" />
                <stop offset="1" stopColor="#881337" />
              </linearGradient>
            </defs>
            {/* Heart silhouette */}
            <path
              d="M22 36 C22 36 8 27 8 17 C8 11.5 12.5 8 17 8 C19.8 8 21.6 9.5 22 10.5 C22.4 9.5 24.2 8 27 8 C31.5 8 36 11.5 36 17 C36 27 22 36 22 36 Z"
              fill="url(#sw-heart-grad)"
              stroke="#FCE7F3"
              strokeWidth="1.1"
            />
            {/* Glossy curved highlight along left cusp */}
            <path
              d="M12 16 C12 12.5 14.5 10.5 17 10.5"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.85"
            />
            <ellipse cx="28" cy="14" rx="2.5" ry="1.5" fill="#FFFFFF" opacity="0.5" />
          </svg>
          {renderSparkle()}
        </div>
      );
  }
}

/**
 * Color mapper for particle bursts per candy type
 */
export function getSweetColor(type: string): string {
  switch (type) {
    case 'lollipop':
      return '#F43F5E'; // Rose Pink
    case 'gummy_bear':
      return '#22C55E'; // Emerald Green
    case 'jelly_bean':
      return '#F97316'; // Vibrant Orange
    case 'chocolate':
      return '#92400E'; // Caramel Amber
    case 'wrapped_sweet':
      return '#0284C7'; // Sky Blue
    case 'star_candy':
      return '#EAB308'; // Golden Yellow
    case 'heart_sweet':
    default:
      return '#E11D48'; // Ruby Red
  }
}

