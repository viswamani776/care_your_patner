import React from 'react';

interface WaterRingProps {
  percent: number;
}

export const WaterRing: React.FC<WaterRingProps> = ({ percent }) => {
  const clamped = Math.min(100, Math.max(0, percent));
  const radius = 56;
  const stroke = 10;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="ring-wrapper">
      <svg width="136" height="136" viewBox="0 0 136 136">
        <circle
          cx="68"
          cy="68"
          r={radius}
          fill="none"
          stroke="#e5ece8"
          strokeWidth={stroke}
        />
        <circle
          cx="68"
          cy="68"
          r={radius}
          fill="none"
          stroke="#59b0ef"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 68 68)"
          style={{ transition: 'stroke-dashoffset 0.35s ease' }}
        />
      </svg>
      <div className="ring-center-text">
        <div className="ring-percent">{Math.round(clamped)}%</div>
        <div className="ring-label">Completed</div>
      </div>
    </div>
  );
};

interface BottleGraphicProps {
  remainingMl: number;
  capacityMl: number;
}

export const BottleGraphic: React.FC<BottleGraphicProps> = ({
  remainingMl,
  capacityMl,
}) => {
  const ratio = capacityMl > 0 ? Math.min(1, Math.max(0, remainingMl / capacityMl)) : 0;
  const fillHeight = Math.round(58 * ratio);
  const fillY = 88 - fillHeight;

  return (
    <svg width="58" height="98" viewBox="0 0 58 98" aria-label="Water Bottle">
      {/* Cap */}
      <rect x="20" y="4" width="18" height="9" rx="3" fill="#126349" />
      {/* Neck */}
      <rect x="22" y="13" width="14" height="7" rx="2" fill="#d9ece3" />
      {/* Body outline */}
      <rect
        x="10"
        y="20"
        width="38"
        height="72"
        rx="12"
        fill="#f2f7f5"
        stroke="#c6d7ce"
        strokeWidth="2"
      />
      {/* Water fill */}
      <clipPath id="bottle-clip">
        <rect x="12" y="22" width="34" height="68" rx="10" />
      </clipPath>
      <rect
        x="12"
        y={fillY}
        width="34"
        height={fillHeight + 4}
        fill="#59b0ef"
        opacity="0.88"
        clipPath="url(#bottle-clip)"
        style={{ transition: 'all 0.3s ease' }}
      />
      {/* Measurement ticks */}
      <line x1="16" y1="38" x2="23" y2="38" stroke="#9db2a7" strokeWidth="1.5" />
      <line x1="16" y1="54" x2="23" y2="54" stroke="#9db2a7" strokeWidth="1.5" />
      <line x1="16" y1="70" x2="23" y2="70" stroke="#9db2a7" strokeWidth="1.5" />
    </svg>
  );
};

