import { useEffect, useState } from 'react';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
}

export function Slider({ label, value, min, max, step = 1, suffix = '', onChange }: Props) {
  const [draft, setDraft] = useState(String(round(value)));
  useEffect(() => setDraft(String(round(value))), [value]);

  const fill = ((value - min) / (max - min)) * 100;

  return (
    <label className="slider">
      <span className="slider__label">{label}</span>
      <div className="slider__row">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          style={{ ['--fill' as string]: `${fill}%` }}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <span className="slider__value">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => commit()}
            onKeyDown={(e) => e.key === 'Enter' && commit()}
          />
          {suffix}
        </span>
      </div>
    </label>
  );

  function commit() {
    const n = Number(draft);
    if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
    else setDraft(String(round(value)));
  }
}

function round(n: number) {
  return Math.round(n * 100) / 100;
}
