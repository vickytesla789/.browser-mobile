import React from 'react';

export const DotBrandIcon: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="dotMobGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="55%" stopColor="#6366f1" />
        <stop offset="100%" stopColor="#10b981" />
      </linearGradient>
    </defs>
    <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#dotMobGrad)" />
    <circle cx="32" cy="32" r="14" fill="#0b0f17" fillOpacity="0.88" />
    <circle cx="32" cy="32" r="6" fill="#ffffff" />
  </svg>
);
