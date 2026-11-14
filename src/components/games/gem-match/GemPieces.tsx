'use client';

import React from 'react';

export const GEM_PIECE_TYPES = [
  'ruby', // Marquise cut
  'sapphire', // Pear cut
  'emerald', // Emerald cut
  'amethyst', // Trillion cut
  'topaz', // Round brilliant cut
  'diamond', // Princess cut
  'heart_gem', // Heart cut
] as const;

export type GemPieceType = (typeof GEM_PIECE_TYPES)[number];

export function getGemColor(type: string): string {
  switch (type) {
    case 'ruby':
      return '#E11D48'; // Rose red
    case 'sapphire':
      return '#2563EB'; // Royal blue
    case 'emerald':
      return '#10B981'; // Emerald green
    case 'amethyst':
      return '#9333EA'; // Purple
    case 'topaz':
      return '#F59E0B'; // Amber gold
    case 'diamond':
      return '#06B6D4'; // Cyan diamond
    case 'heart_gem':
      return '#EC4899'; // Pink
    default:
      return '#38BDF8';
  }
}

interface GemPieceProps {
  type: string;
  sizePx?: number;
  isSparkling?: boolean;
}

export function GemPiece({ type, sizePx = 44, isSparkling = false }: GemPieceProps) {
  // Normalize piece type string
  const pieceType = type.toLowerCase();

  return (
    <div
      style={{ width: `${sizePx}px`, height: `${sizePx}px` }}
      className="relative flex items-center justify-center select-none"
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-full h-full transition-transform duration-200 filter drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] ${
          isSparkling ? 'scale-110 drop-shadow-[0_0_12px_rgba(255,255,255,0.9)]' : ''
        }`}
      >
        <defs>
          {/* Specular Highlight Filter */}
          <linearGradient id="specular-glare" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          {/* 1. Ruby - Marquise Cut Gradients */}
          <linearGradient id="ruby-deep" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="45%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#881337" />
          </linearGradient>

          {/* 2. Sapphire - Pear Cut Gradients */}
          <linearGradient id="sapphire-deep" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="50%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>

          {/* 3. Emerald - Emerald Cut Gradients */}
          <linearGradient id="emerald-deep" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="45%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#064E3B" />
          </linearGradient>

          {/* 4. Amethyst - Trillion Cut Gradients */}
          <linearGradient id="amethyst-deep" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E9D5FF" />
            <stop offset="45%" stopColor="#9333EA" />
            <stop offset="100%" stopColor="#4C1D95" />
          </linearGradient>

          {/* 5. Topaz - Round Brilliant Gradients */}
          <linearGradient id="topaz-deep" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>

          {/* 6. Diamond - Princess Cut Gradients */}
          <linearGradient id="diamond-deep" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#CFFAFE" />
            <stop offset="45%" stopColor="#06B6D4" />
            <stop offset="100%" stopColor="#164E63" />
          </linearGradient>

          {/* 7. Heart Gem Gradients */}
          <linearGradient id="heart-deep" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FBCFE8" />
            <stop offset="45%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#831843" />
          </linearGradient>
        </defs>

        {/* ── 1. RUBY: Marquise Cut (Sharp pointy oval with faceted crown) ── */}
        {(pieceType === 'ruby' || pieceType === 'marquise') && (
          <g>
            {/* Outer Marquise Contour */}
            <path
              d="M32 4 C48 18 56 26 56 32 C56 38 48 46 32 60 C16 46 8 38 8 32 C8 26 16 18 32 4 Z"
              fill="url(#ruby-deep)"
              stroke="#FFF1F2"
              strokeWidth="0.8"
              strokeOpacity="0.7"
            />
            {/* Facet Crown Left & Right */}
            <path d="M32 4 C40 16 46 24 46 32 L32 32 Z" fill="#F43F5E" fillOpacity="0.8" />
            <path d="M32 4 C24 16 18 24 18 32 L32 32 Z" fill="#BE123C" fillOpacity="0.8" />
            <path d="M46 32 C46 40 40 48 32 60 L32 32 Z" fill="#9F1239" fillOpacity="0.85" />
            <path d="M18 32 C18 40 24 48 32 60 L32 32 Z" fill="#E11D48" fillOpacity="0.85" />
            {/* Center Table Facet */}
            <polygon points="32,16 40,32 32,48 24,32" fill="#FB7185" fillOpacity="0.9" />
            {/* Specular Highlight Glare */}
            <path d="M32 16 L36 28 L28 28 Z" fill="#FFFFFF" fillOpacity="0.65" />
            <line x1="32" y1="4" x2="32" y2="60" stroke="#FFE4E6" strokeWidth="0.6" strokeOpacity="0.5" />
          </g>
        )}

        {/* ── 2. SAPPHIRE: Pear Cut (Teardrop with radiating brilliant facets) ── */}
        {(pieceType === 'sapphire' || pieceType === 'pear') && (
          <g>
            {/* Outer Pear Silhouette */}
            <path
              d="M32 4 C38 16 54 30 54 42 C54 53 44 60 32 60 C20 60 10 53 10 42 C10 30 26 16 32 4 Z"
              fill="url(#sapphire-deep)"
              stroke="#EFF6FF"
              strokeWidth="0.8"
              strokeOpacity="0.7"
            />
            {/* Lower Brilliant Arcs */}
            <path d="M32 4 L44 32 C48 38 48 46 44 52 L32 42 Z" fill="#3B82F6" fillOpacity="0.7" />
            <path d="M32 4 L20 32 C16 38 16 46 20 52 L32 42 Z" fill="#1D4ED8" fillOpacity="0.75" />
            <path d="M20 52 C26 58 38 58 44 52 L32 42 Z" fill="#1E40AF" fillOpacity="0.85" />
            {/* Inner Pear Table */}
            <path
              d="M32 16 C36 24 44 34 44 42 C44 48 38 52 32 52 C26 52 20 48 20 42 C20 34 28 24 32 16 Z"
              fill="#60A5FA"
              fillOpacity="0.8"
            />
            {/* Upper Table Specular Reflection */}
            <path d="M32 16 L37 28 L27 28 Z" fill="#FFFFFF" fillOpacity="0.7" />
            <circle cx="28" cy="38" r="3" fill="#FFFFFF" fillOpacity="0.45" />
          </g>
        )}

        {/* ── 3. EMERALD: Emerald Cut (Rectangular beveled octagonal step cut) ── */}
        {(pieceType === 'emerald' || pieceType === 'emerald_cut') && (
          <g>
            {/* Outer Octagonal Beveled Rectangle */}
            <polygon
              points="18,6 46,6 56,16 56,48 46,58 18,58 8,48 8,16"
              fill="url(#emerald-deep)"
              stroke="#ECFDF5"
              strokeWidth="0.8"
              strokeOpacity="0.7"
            />
            {/* Middle Step Facet */}
            <polygon
              points="22,12 42,12 50,20 50,44 42,52 22,52 14,44 14,20"
              fill="#059669"
              fillOpacity="0.7"
            />
            {/* Center Table */}
            <polygon
              points="26,18 38,18 44,24 44,40 38,46 26,46 20,40 20,24"
              fill="#34D399"
              fillOpacity="0.85"
            />
            {/* Diagonal Corner Creases */}
            <line x1="18" y1="6" x2="26" y2="18" stroke="#A7F3D0" strokeWidth="0.8" strokeOpacity="0.8" />
            <line x1="46" y1="6" x2="38" y2="18" stroke="#A7F3D0" strokeWidth="0.8" strokeOpacity="0.8" />
            <line x1="56" y1="48" x2="44" y2="40" stroke="#064E3B" strokeWidth="0.8" strokeOpacity="0.8" />
            <line x1="8" y1="48" x2="20" y2="40" stroke="#064E3B" strokeWidth="0.8" strokeOpacity="0.8" />
            {/* Specular Glint Bar across upper bevel */}
            <polygon points="26,18 38,18 36,22 28,22" fill="#FFFFFF" fillOpacity="0.75" />
          </g>
        )}

        {/* ── 4. AMETHYST: Trillion Cut (Curved triangular brilliant) ── */}
        {(pieceType === 'amethyst' || pieceType === 'trillion') && (
          <g>
            {/* Outer Curved Triangle */}
            <path
              d="M32 6 C42 16 54 36 58 50 C46 54 18 54 6 50 C10 36 22 16 32 6 Z"
              fill="url(#amethyst-deep)"
              stroke="#FAF5FF"
              strokeWidth="0.8"
              strokeOpacity="0.7"
            />
            {/* Triangular Corner Facets */}
            <path d="M32 6 L44 32 L32 30 Z" fill="#A855F7" fillOpacity="0.8" />
            <path d="M32 6 L20 32 L32 30 Z" fill="#7E22CE" fillOpacity="0.8" />
            <path d="M58 50 L44 32 L32 44 Z" fill="#6B21A8" fillOpacity="0.9" />
            <path d="M6 50 L20 32 L32 44 Z" fill="#9333EA" fillOpacity="0.8" />
            {/* Inverted Inner Table */}
            <polygon points="32,22 44,38 20,38" fill="#C084FC" fillOpacity="0.85" />
            {/* Specular Triangle Highlight */}
            <polygon points="32,22 38,30 26,30" fill="#FFFFFF" fillOpacity="0.65" />
          </g>
        )}

        {/* ── 5. TOPAZ: Round Brilliant Cut (Radial multi-facet crown) ── */}
        {(pieceType === 'topaz' || pieceType === 'round_brilliant') && (
          <g>
            {/* Outer Girdle */}
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="url(#topaz-deep)"
              stroke="#FEFCE8"
              strokeWidth="0.8"
              strokeOpacity="0.7"
            />
            {/* 8 Crown Star Facets */}
            <polygon points="32,6 38,18 26,18" fill="#FBBF24" fillOpacity="0.7" />
            <polygon points="58,32 46,38 46,26" fill="#D97706" fillOpacity="0.8" />
            <polygon points="32,58 26,46 38,46" fill="#B45309" fillOpacity="0.9" />
            <polygon points="6,32 18,26 18,38" fill="#F59E0B" fillOpacity="0.75" />
            {/* Corner Facets */}
            <polygon points="50,14 46,26 38,18" fill="#FDE047" fillOpacity="0.8" />
            <polygon points="50,50 38,46 46,38" fill="#92400E" fillOpacity="0.85" />
            <polygon points="14,50 18,38 26,46" fill="#B45309" fillOpacity="0.85" />
            <polygon points="14,14 26,18 18,26" fill="#FBBF24" fillOpacity="0.75" />
            {/* Center Octagonal Table */}
            <polygon points="26,18 38,18 46,26 46,38 38,46 26,46 18,38 18,26" fill="#FDE68A" fillOpacity="0.9" />
            {/* Specular Glare */}
            <circle cx="26" cy="24" r="5" fill="#FFFFFF" fillOpacity="0.65" />
          </g>
        )}

        {/* ── 6. DIAMOND: Princess Cut (Square with inverted pavilion facets) ── */}
        {(pieceType === 'diamond' || pieceType === 'princess') && (
          <g>
            {/* Outer Square with Beveled Corners */}
            <polygon
              points="10,6 54,6 58,10 58,54 54,58 10,58 6,54 6,10"
              fill="url(#diamond-deep)"
              stroke="#F0FDFA"
              strokeWidth="0.8"
              strokeOpacity="0.8"
            />
            {/* 4 Corner Cross Triangles */}
            <polygon points="32,32 10,6 54,6" fill="#38BDF8" fillOpacity="0.75" />
            <polygon points="32,32 54,6 58,54" fill="#0284C7" fillOpacity="0.85" />
            <polygon points="32,32 58,54 10,58" fill="#0369A1" fillOpacity="0.9" />
            <polygon points="32,32 10,58 6,10" fill="#0EA5E9" fillOpacity="0.8" />
            {/* Inner Diamond Table */}
            <polygon points="32,16 48,32 32,48 16,32" fill="#BAE6FD" fillOpacity="0.85" />
            {/* Specular Corner Glint */}
            <polygon points="32,16 38,22 26,22" fill="#FFFFFF" fillOpacity="0.8" />
            <line x1="6" y1="10" x2="58" y2="54" stroke="#E0F2FE" strokeWidth="0.6" strokeOpacity="0.6" />
            <line x1="54" y1="6" x2="10" y2="58" stroke="#E0F2FE" strokeWidth="0.6" strokeOpacity="0.6" />
          </g>
        )}

        {/* ── 7. HEART GEM: Heart Cut (Romantic faceted heart) ── */}
        {(pieceType === 'heart_gem' || pieceType === 'heart') && (
          <g>
            {/* Outer Heart Contour */}
            <path
              d="M32 20 C24 8 10 10 10 24 C10 38 24 48 32 58 C40 48 54 38 54 24 C54 10 40 8 32 20 Z"
              fill="url(#heart-deep)"
              stroke="#FDF2F8"
              strokeWidth="0.8"
              strokeOpacity="0.75"
            />
            {/* Left & Right Lobes Facets */}
            <path d="M32 20 C28 14 18 14 16 22 C14 30 24 38 32 38 Z" fill="#F472B6" fillOpacity="0.8" />
            <path d="M32 20 C36 14 46 14 48 22 C50 30 40 38 32 38 Z" fill="#DB2777" fillOpacity="0.85" />
            <path d="M16 34 C20 44 28 50 32 58 L32 38 Z" fill="#BE185D" fillOpacity="0.9" />
            <path d="M48 34 C44 44 36 50 32 58 L32 38 Z" fill="#9D174D" fillOpacity="0.9" />
            {/* Center Heart Table */}
            <path
              d="M32 24 C28 18 20 18 20 26 C20 32 26 38 32 44 C38 38 44 32 44 26 C44 18 36 18 32 24 Z"
              fill="#FBCFE8"
              fillOpacity="0.85"
            />
            {/* Specular Gleam on left lobe */}
            <ellipse cx="24" cy="20" rx="3.5" ry="2" transform="rotate(-30 24 20)" fill="#FFFFFF" fillOpacity="0.75" />
          </g>
        )}

        {/* ── Common Slow Glint / Sparkling Star Flare ── */}
        <g
          className={`transition-opacity duration-500 pointer-events-none ${
            isSparkling ? 'opacity-100 scale-125' : 'opacity-40 animate-pulse'
          }`}
          style={{ transformOrigin: '22px 20px' }}
        >
          {/* 4-point Diamond Star Glint */}
          <path
            d="M22 14 L23.5 19 L28.5 20 L23.5 21 L22 26 L20.5 21 L15.5 20 L20.5 19 Z"
            fill="#FFFFFF"
            filter="drop-shadow(0 0 3px rgba(255,255,255,0.9))"
          />
        </g>
      </svg>
    </div>
  );
}
