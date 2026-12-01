import React from "react";

interface ReadinessGaugeProps {
  value: number;
  label: string;
}

export function ReadinessGauge({ value, label }: ReadinessGaugeProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    clamped >= 80
      ? "var(--vv-pass)"
      : clamped >= 50
        ? "var(--vv-medium)"
        : "var(--vv-critical)";

  return (
    <div className="vv-gauge" role="img" aria-label={`${label}: ${clamped}%`}>
      <svg viewBox="0 0 132 132" className="vv-gauge-svg">
        <circle cx="66" cy="66" r={radius} className="vv-gauge-track" />
        <circle
          cx="66"
          cy="66"
          r={radius}
          className="vv-gauge-progress"
          style={{
            stroke: strokeColor,
            strokeDasharray: circumference,
            strokeDashoffset: offset,
          }}
        />
      </svg>
      <div className="vv-gauge-center">
        <span className="vv-gauge-value">{clamped}%</span>
        <span className="vv-gauge-label">{label}</span>
      </div>
    </div>
  );
}
