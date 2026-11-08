import React from 'react';

interface WheelIconProps {
  index: number;
  size?: number;
  className?: string;
}

/**
 * Hand-built SVG icon set for the 8 Spin & Win slices.
 * Rules:
 * - Solid flat fills
 * - 3px dark-purple rounded outline (#3B0764)
 * - One small highlight
 * - No gradients, no transparency, no sparkles/glitter, no emoji
 * - Recognizable at 32px to 44px
 */
export function WheelSliceIcon({ index, size = 36, className = '' }: WheelIconProps) {
  const strokeColor = '#3B0764';
  const strokeW = 3;

  switch (index) {
    case 0: // Lucky Star (5-point star)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Lucky Star"
        >
          {/* 5-point star body */}
          <path
            d="M 20 4 L 24.5 14 L 35.5 15.5 L 27.5 23 L 29.5 34 L 20 28.5 L 10.5 34 L 12.5 23 L 4.5 15.5 L 15.5 14 Z"
            fill="#FACC15"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Top highlight */}
          <path
            d="M 19 8 L 20 5 L 21 8"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 1: // Booster (Energy Bolt / Flame)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Booster"
        >
          {/* Energy booster bolt shape */}
          <path
            d="M 21 4 L 11 20 L 19 20 L 15 36 L 29 18 L 21 18 Z"
            fill="#FB923C"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Upper facet highlight */}
          <path
            d="M 19 8 L 14 18"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 2: // Lightning (Sharp Zig-zag Bolt)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Lightning"
        >
          {/* Lightning bolt body */}
          <polygon
            points="23,3 10,21 19,21 14,37 30,17 21,17"
            fill="#38BDF8"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Highlight stroke */}
          <line
            x1="21"
            y1="6"
            x2="13"
            y2="19"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 3: // Gem (Faceted Diamond)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Gem"
        >
          {/* Diamond crown and pavilion */}
          <path
            d="M 12 11 L 28 11 L 35 19 L 20 35 L 5 19 Z"
            fill="#A855F7"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Top table facet */}
          <polygon
            points="12,11 28,11 25,19 15,19"
            fill="#C084FC"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Center pavilion facet */}
          <polygon
            points="15,19 25,19 20,35"
            fill="#9333EA"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Highlight dot */}
          <circle cx="16" cy="14" r="1.5" fill="#FFFFFF" />
        </svg>
      );

    case 4: // Clover (Four-leaf clover: four rounded lobes and a stem)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Clover"
        >
          {/* Curved stem */}
          <path
            d="M 20 22 Q 21 32 16 36"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinecap="round"
            fill="none"
          />
          {/* 4 distinct rounded lobes */}
          {/* Top lobe */}
          <circle cx="20" cy="12" r="6.5" fill="#22C55E" stroke={strokeColor} strokeWidth={strokeW} />
          {/* Bottom lobe */}
          <circle cx="20" cy="23" r="6.5" fill="#22C55E" stroke={strokeColor} strokeWidth={strokeW} />
          {/* Left lobe */}
          <circle cx="14.5" cy="17.5" r="6.5" fill="#22C55E" stroke={strokeColor} strokeWidth={strokeW} />
          {/* Right lobe */}
          <circle cx="25.5" cy="17.5" r="6.5" fill="#22C55E" stroke={strokeColor} strokeWidth={strokeW} />
          {/* Center hub to unify lobes */}
          <circle cx="20" cy="17.5" r="4.5" fill="#22C55E" />
          {/* Leaf highlight */}
          <path
            d="M 18 9 Q 20 8 22 9"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 5: // Crown (Three peaks with a band)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Crown"
        >
          {/* Three peaks crown body */}
          <path
            d="M 7 28 L 7 13 L 13 18 L 20 8 L 27 18 L 33 13 L 33 28 Z"
            fill="#FACC15"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Bottom decorative band */}
          <rect
            x="6"
            y="26"
            width="28"
            height="5"
            rx="2.5"
            fill="#F43F5E"
            stroke={strokeColor}
            strokeWidth="2.5"
          />
          {/* Center peak highlight */}
          <circle cx="20" cy="11" r="1.5" fill="#FFFFFF" />
        </svg>
      );

    case 6: // Bullseye (Target: three rings)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Bullseye"
        >
          {/* Outer ring: Red */}
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="#EF4444"
            stroke={strokeColor}
            strokeWidth={strokeW}
          />
          {/* Middle ring: White */}
          <circle
            cx="20"
            cy="20"
            r="11"
            fill="#FFFFFF"
            stroke={strokeColor}
            strokeWidth="2.5"
          />
          {/* Center bullseye: Yellow / Red */}
          <circle
            cx="20"
            cy="20"
            r="6"
            fill="#FACC15"
            stroke={strokeColor}
            strokeWidth="2"
          />
          {/* Crescent highlight */}
          <path
            d="M 12 11 A 13 13 0 0 1 27 11"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 7: // Rocket
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={className}
          aria-label="Rocket"
        >
          {/* Side booster fins */}
          <path
            d="M 10 26 L 14 21 L 14 28 Z"
            fill="#F43F5E"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          <path
            d="M 30 26 L 26 21 L 26 28 Z"
            fill="#F43F5E"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinejoin="round"
          />
          {/* Main rocket body */}
          <path
            d="M 20 4 C 15 10 13 20 14 30 L 26 30 C 27 20 25 10 20 4 Z"
            fill="#A3E635"
            stroke={strokeColor}
            strokeWidth={strokeW}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Round porthole / window */}
          <circle
            cx="20"
            cy="16"
            r="3.5"
            fill="#38BDF8"
            stroke={strokeColor}
            strokeWidth="2"
          />
          {/* Nosecone highlight */}
          <path
            d="M 19 8 C 18 10 17 14 17 16"
            stroke="#FFFFFF"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    default:
      return null;
  }
}

