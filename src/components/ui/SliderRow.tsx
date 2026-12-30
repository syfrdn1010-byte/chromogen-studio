import React from 'react';

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  suffix?: string;
  onChange: (val: number) => void;
  onCommit?: (val: number) => void;
  formatValue?: (val: number) => string;
}

export const SliderRow: React.FC<SliderRowProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue = 0,
  suffix = '',
  onChange,
  onCommit,
  formatValue,
}) => {
  const display = formatValue ? formatValue(value) : `${value}${suffix}`;
  const isModified = Math.abs(value - defaultValue) > 0.001;

  return (
    <div className="group py-1">
      <div className="flex items-center justify-between mb-1">
        <span
          className={`text-[11.5px] tracking-tight cursor-pointer transition-colors ${
            isModified ? 'text-zinc-100 font-medium' : 'text-zinc-400 group-hover:text-zinc-200'
          }`}
          title="Double-click to reset"
          onDoubleClick={() => {
            onChange(defaultValue);
            onCommit?.(defaultValue);
          }}
        >
          {label}
        </span>
        <span
          className="text-[11px] tabular-nums text-zinc-400 group-hover:text-zinc-200 cursor-pointer"
          onDoubleClick={() => {
            onChange(defaultValue);
            onCommit?.(defaultValue);
          }}
        >
          {display}
        </span>
      </div>
      <input
        type="range"
        className="cg-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        onMouseUp={(e) => onCommit?.(parseFloat((e.target as HTMLInputElement).value))}
        onTouchEnd={(e) => onCommit?.(parseFloat((e.target as HTMLInputElement).value))}
      />
    </div>
  );
};
