import React, { useId } from 'react';

interface AuraLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 rounded-xl',
  sm: 'w-9 h-9 rounded-2xl',
  md: 'w-11 h-11 rounded-2xl',
  lg: 'w-14 h-14 rounded-[1.125rem]',
  xl: 'w-20 h-20 rounded-3xl',
};

export const AuraLogo: React.FC<AuraLogoProps> = ({
  size = 'sm',
  animated = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `auraBg-${uid}`;
  const glowId = `auraGlow-${uid}`;
  const apexId = `apex-${uid}`;
  const pulseId = `pulse-${uid}`;
  const ringId = `ring-${uid}`;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none overflow-hidden shadow-lg shadow-emerald-500/20 ${SIZE_MAP[size]} ${className}`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        className="w-full h-full block"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#071112" />
            <stop offset="50%" stopColor="#0d1b20" />
            <stop offset="100%" stopColor="#05080a" />
          </linearGradient>

          <radialGradient id={glowId} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#06b6d4" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#05080a" stopOpacity="0" />
          </radialGradient>

          <linearGradient id={apexId} x1="15%" y1="90%" x2="85%" y2="10%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="50%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>

          <linearGradient id={pulseId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.3" />
            <stop offset="35%" stopColor="#ffffff" />
            <stop offset="70%" stopColor="#6ee7b7" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>

          <linearGradient id={ringId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#06b6d4" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#10b981" stopOpacity="0.9" />
          </linearGradient>
        </defs>

        <rect width="512" height="512" rx="124" fill={`url(#${bgId})`} />
        <rect
          x="10"
          y="10"
          width="492"
          height="492"
          rx="118"
          fill="none"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="6"
        />
        <circle cx="256" cy="244" r="220" fill={`url(#${glowId})`} />

        <g
          className={animated ? 'origin-center animate-[spin_22s_linear_infinite]' : ''}
          style={{ transformOrigin: '256px 256px' }}
        >
          <circle
            cx="256"
            cy="256"
            r="186"
            fill="none"
            stroke={`url(#${ringId})`}
            strokeWidth="6"
            strokeDasharray="160 36 72 36"
            strokeLinecap="round"
            opacity="0.85"
          />
          <circle cx="388" cy="124" r="9" fill="#22d3ee" opacity="0.95" />
        </g>

        <circle
          cx="256"
          cy="256"
          r="156"
          fill="none"
          stroke="rgba(255,255,255,0.12)"
          strokeWidth="2"
        />

        {/* Sculpted Apex "A" */}
        <path
          d="M138 368 L238 118 C245 100 267 100 274 118 L374 368 C378 378 370 388 359 388 L322 388 C312 388 304 382 300 372 L256 254 L212 372 C208 382 200 388 190 388 L153 388 C142 388 134 378 138 368 Z"
          fill={`url(#${apexId})`}
        />
        <path
          d="M256 112 L256 244 L212 372 L190 388 L153 388 Z"
          fill="#ffffff"
          opacity="0.16"
        />

        {/* Biometric Pulse Cutout */}
        <path
          d="M126 300 L204 300 L232 238 L258 332 L286 266 L306 300 L386 300"
          fill="none"
          stroke="#071112"
          strokeWidth="26"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M126 300 L204 300 L232 238 L258 332 L286 266 L306 300 L386 300"
          fill="none"
          stroke={`url(#${pulseId})`}
          strokeWidth="12"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="286" cy="266" r="11" fill="#ffffff" />
      </svg>
    </div>
  );
};
