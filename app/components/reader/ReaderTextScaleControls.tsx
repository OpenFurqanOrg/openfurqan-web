"use client";

import { usePreferences } from "../../contexts";
import { haptic } from "../../lib/haptics";

const SCALES = [
  { key: "arabic", label: "Arabic", min: 0.8 },
  { key: "translation", label: "Translation", min: 0.9 }
] as const;

export default function ReaderTextScaleControls({ arabicOnly = false }: { arabicOnly?: boolean }) {
  const { fontScale, setFontScale } = usePreferences();
  return (
    <div className="sliders-row">
      {SCALES.filter(({ key }) => !arabicOnly || key === "arabic").map(({ key, label, min }) => (
        <label className="quick-slider" key={key}>
          <span>{label}</span>
          <input
            type="range"
            min={min}
            max="1.4"
            step="0.05"
            value={fontScale[key]}
            aria-label={`${label} text size`}
            aria-valuetext={`${Math.round(fontScale[key] * 100)}%`}
            onChange={(e) => {
              haptic("tick");
              setFontScale((prev) => ({ ...prev, [key]: Number(e.target.value) }));
            }}
          />
        </label>
      ))}
    </div>
  );
}
