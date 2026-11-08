import React from 'react';
import { CardSymbol } from '@engines/card-flip/types';

export function CardIcon({ symbol, className = 'w-9 h-9' }: { symbol: CardSymbol; className?: string }) {
  switch (symbol) {
    case 'crown':
      return (
        <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M6 30 L10 12 L18 20 L20 8 L22 20 L30 12 L34 30 Z"
            fill="url(#card-crown-gold)"
            stroke="#B45309"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="5" y="30" width="30" height="4.5" rx="2" fill="#EAB308" stroke="#B45309" strokeWidth="1" />
          <circle cx="10" cy="11" r="2.5" fill="#FEF08A" stroke="#B45309" strokeWidth="0.8" />
          <circle cx="20" cy="7" r="3" fill="#FEF08A" stroke="#B45309" strokeWidth="0.8" />
          <circle cx="30" cy="11" r="2.5" fill="#FEF08A" stroke="#B45309" strokeWidth="0.8" />
          <defs>
            <linearGradient id="card-crown-gold" x1="6" y1="8" x2="34" y2="34" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FDE047" />
              <stop offset="0.6" stopColor="#FACC15" />
              <stop offset="1" stopColor="#CA8A04" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'trophy':
      return (
        <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M12 8 H28 V19 C28 23.5 24.5 27 20 27 C15.5 27 12 23.5 12 19 V8 Z"
            fill="url(#card-trophy-gold)"
            stroke="#CA8A04"
            strokeWidth="1.5"
          />
          <path d="M12 11 H7 C5.5 11 4.5 12.5 4.5 14 C4.5 17 7 19.5 12 19.5" stroke="#EAB308" strokeWidth="2" strokeLinecap="round" />
          <path d="M28 11 H33 C34.5 11 35.5 12.5 35.5 14 C35.5 17 33 19.5 28 19.5" stroke="#EAB308" strokeWidth="2" strokeLinecap="round" />
          <path d="M20 27 V33" stroke="#CA8A04" strokeWidth="2.5" />
          <rect x="13" y="33" width="14" height="4" rx="2" fill="#EAB308" stroke="#CA8A04" strokeWidth="1" />
          <path d="M20 13 L21 16 L24 16 L21.5 18 L22.5 21 L20 19 L17.5 21 L18.5 18 L16 16 L19 16 Z" fill="#FFFFFF" />
          <defs>
            <linearGradient id="card-trophy-gold" x1="12" y1="8" x2="28" y2="27" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.5" stopColor="#FACC15" />
              <stop offset="1" stopColor="#CA8A04" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'gamepad':
      return (
        <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="5" y="11" width="30" height="18" rx="8" fill="url(#card-pad-grad)" stroke="#6D28D9" strokeWidth="1.5" />
          {/* D-Pad */}
          <rect x="11.5" y="16.5" width="3" height="7" rx="1" fill="#FFFFFF" />
          <rect x="9.5" y="18.5" width="7" height="3" rx="1" fill="#FFFFFF" />
          {/* 4 Buttons */}
          <circle cx="26" cy="17" r="1.5" fill="#FDE047" />
          <circle cx="29" cy="20" r="1.5" fill="#FDE047" />
          <circle cx="23" cy="20" r="1.5" fill="#FDE047" />
          <circle cx="26" cy="23" r="1.5" fill="#FDE047" />
          <defs>
            <linearGradient id="card-pad-grad" x1="5" y1="11" x2="35" y2="29" gradientUnits="userSpaceOnUse">
              <stop stopColor="#9333EA" />
              <stop offset="1" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'gem':
      return (
        <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 10 L28 10 L35 17 L20 33 L5 17 Z" fill="url(#card-gem-cyan)" stroke="#0284C7" strokeWidth="1.5" />
          <path d="M5 17 H35" stroke="#BAE6FD" strokeWidth="1.2" />
          <path d="M12 10 L16 17 L20 33 L24 17 L28 10" stroke="#BAE6FD" strokeWidth="1.2" />
          <defs>
            <linearGradient id="card-gem-cyan" x1="5" y1="10" x2="35" y2="33" gradientUnits="userSpaceOnUse">
              <stop stopColor="#38BDF8" />
              <stop offset="1" stopColor="#0284C7" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'star':
      return (
        <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M20 4 L24.5 14 L35.5 15.5 L27.5 23 L29.5 34 L20 28.5 L10.5 34 L12.5 23 L4.5 15.5 L15.5 14 Z"
            fill="url(#card-star-gold)"
            stroke="#CA8A04"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="18" r="3" fill="#FFFFFF" opacity="0.6" />
          <defs>
            <linearGradient id="card-star-gold" x1="4" y1="4" x2="36" y2="34" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FEF08A" />
              <stop offset="0.5" stopColor="#FACC15" />
              <stop offset="1" stopColor="#EAB308" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'shield':
      return (
        <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M20 5 L33 10 V20 C33 28 27.5 34 20 36 C12.5 34 7 28 7 20 V10 L20 5 Z"
            fill="url(#card-shield-gold)"
            stroke="#CA8A04"
            strokeWidth="1.5"
          />
          {/* Checkmark */}
          <path d="M14 20 L18 24 L26 15" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <defs>
            <linearGradient id="card-shield-gold" x1="7" y1="5" x2="33" y2="36" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FBBF24" />
              <stop offset="1" stopColor="#D97706" />
            </linearGradient>
          </defs>
        </svg>
      );

    case 'rocket':
      return (
        <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M20 5 C24 9 27 15 27 23 L23 27 L17 27 L13 23 C13 15 16 9 20 5 Z"
            fill="#FFFFFF"
            stroke="#DC2626"
            strokeWidth="1.5"
          />
          {/* Nosecone */}
          <path d="M20 5 C22 8 24 11 25 14 H15 C16 11 18 8 20 5 Z" fill="#EF4444" />
          {/* Porthole */}
          <circle cx="20" cy="18" r="3" fill="#38BDF8" stroke="#0284C7" strokeWidth="1" />
          {/* Fins */}
          <path d="M14 22 L7 28 L14 27 Z" fill="#DC2626" />
          <path d="M26 22 L33 28 L26 27 Z" fill="#DC2626" />
          {/* Exhaust Flame */}
          <path d="M17 28 L20 35 L23 28 Z" fill="#FACC15" />
        </svg>
      );

    case 'gift':
      return (
        <svg className={className} viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="7" y="17" width="26" height="17" rx="3" fill="url(#card-gift-purp)" stroke="#7C3AED" strokeWidth="1.5" />
          <rect x="5" y="11" width="30" height="6" rx="2" fill="#A855F7" stroke="#7C3AED" strokeWidth="1.2" />
          <rect x="18" y="11" width="4" height="23" fill="#FACC15" />
          {/* Ribbon Bow */}
          <path d="M20 11 C17 6 11 7 13 10 C15 12 19 11 20 11 Z" fill="#FACC15" />
          <path d="M20 11 C23 6 29 7 27 10 C25 12 21 11 20 11 Z" fill="#FACC15" />
          <defs>
            <linearGradient id="card-gift-purp" x1="7" y1="17" x2="33" y2="34" gradientUnits="userSpaceOnUse">
              <stop stopColor="#9333EA" />
              <stop offset="1" stopColor="#6D28D9" />
            </linearGradient>
          </defs>
        </svg>
      );
  }
}

