import React from 'react';
import { ShapeType } from '@engines/puzzle-fit/types';

export function ShapeIcon({
  shape,
  color,
  size = 28,
  outlineOnly = false,
}: {
  shape: ShapeType;
  color: string;
  size?: number;
  outlineOnly?: boolean;
}) {
  const strokeColor = outlineOnly ? 'currentColor' : 'white';
  const fillColor = outlineOnly ? 'transparent' : color;
  const strokeWidth = outlineOnly ? 2 : 1.5;

  const renderPath = () => {
    switch (shape) {
      case 'circle':
        return <circle cx="16" cy="16" r="12" />;
      case 'square':
        return <rect x="5" y="5" width="22" height="22" rx="4" />;
      case 'triangle':
        return <polygon points="16,4 28,26 4,26" />;
      case 'diamond':
        return <polygon points="16,3 29,16 16,29 3,16" />;
      case 'star':
        return (
          <polygon points="16,2 20,11 30,12 22,19 24,29 16,23 8,29 10,19 2,12 12,11" />
        );
      case 'hexagon':
        return <polygon points="16,3 27,9 27,23 16,29 5,23 5,9" />;
      case 'pentagon':
        return <polygon points="16,3 28,12 24,27 8,27 4,12" />;
      case 'heart':
        return (
          <path d="M16 28 C6 20 2 14 2 9 A7 7 0 0 1 16 7 A7 7 0 0 1 30 9 C30 14 26 20 16 28 Z" />
        );
      case 'cross':
        return (
          <path d="M12 4 H20 V12 H28 V20 H20 V28 H12 V20 H4 V12 H12 Z" />
        );
      case 'clover':
        return (
          <path d="M16 11 A5 5 0 0 0 11 16 A5 5 0 0 0 16 21 A5 5 0 0 0 21 16 A5 5 0 0 0 16 11 M16 4 A5 5 0 0 0 16 14 A5 5 0 0 0 16 4 M16 18 A5 5 0 0 0 16 28 A5 5 0 0 0 16 18" />
        );
      case 'crescent':
        return (
          <path d="M12 4 A12 12 0 1 0 28 20 A10 10 0 0 1 12 4 Z" />
        );
      case 'shield':
        return (
          <path d="M6 5 L26 5 L26 15 C26 22 16 28 16 28 C16 28 6 22 6 15 Z" />
        );
      default:
        return <circle cx="16" cy="16" r="10" />;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill={fillColor}
      stroke={strokeColor}
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
      strokeLinecap="round"
      className="drop-shadow-sm transition-all"
    >
      {renderPath()}
    </svg>
  );
}

