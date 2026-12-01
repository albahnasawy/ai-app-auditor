import React, { useId } from "react";

interface VeriVibeLogoProps {
  size?: number;
  className?: string;
}

export function VeriVibeLogo({ size = 36, className }: VeriVibeLogoProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `vv-bg-${uid}`;
  const ceId = `vv-ce-${uid}`;
  const indId = `vv-ind-${uid}`;
  const beamId = `vv-beam-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="12" y1="8" x2="116" y2="120" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#060A16" />
        </linearGradient>
        <linearGradient id={ceId} x1="22" y1="26" x2="106" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="55%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id={indId} x1="30" y1="24" x2="96" y2="92" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
        <linearGradient id={beamId} x1="18" y1="64" x2="110" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#06B6D4" stopOpacity="0" />
          <stop offset="50%" stopColor="#34D399" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="6" y="6" width="116" height="116" rx="28" fill={`url(#${bgId})`} />
      <rect
        x="7"
        y="7"
        width="114"
        height="114"
        rx="27"
        stroke={`url(#${indId})`}
        strokeOpacity="0.38"
        strokeWidth="2"
      />
      <path
        d="M27 36L52 89C54 93 59 93 61 89L82 44"
        stroke={`url(#${indId})`}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.88"
      />
      <path
        d="M44 43L63 85C65 89 70 89 72 85L102 33"
        stroke={`url(#${ceId})`}
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <line
        x1="20"
        y1="64"
        x2="108"
        y2="64"
        stroke={`url(#${beamId})`}
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="102" cy="33" r="4.5" fill="#34D399" />
    </svg>
  );
}
