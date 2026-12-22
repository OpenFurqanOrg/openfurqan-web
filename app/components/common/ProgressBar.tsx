"use client";

import { memo } from "react";

type ProgressBarProps = {
  current: number;
  total: number;
  label?: string;
};

function ProgressBar({ current, total, label }: ProgressBarProps) {
  const percentage = total > 0 ? Math.max(0, Math.min(100, Math.round((current / total) * 100))) : 0;

  return (
    <div className="progress-container">
      {label ? <span className="progress-label">{label}</span> : null}
      <div
        className="progress-bar"
        role="progressbar"
        aria-label={label || "Progress"}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percentage}
      >
        <div className="progress-fill" style={{ transform: `scaleX(${percentage / 100})` }} />
      </div>
      <span className="progress-text">{percentage}%</span>
    </div>
  );
}

export default memo(ProgressBar);
