import React, { useState } from 'react';

export interface BarDatum {
  label: string;
  value: number;
  sublabel?: string;
}

export const StudyHoursBarChart: React.FC<{
  data: BarDatum[];
  targetValue?: number;
  unit?: string;
  height?: number;
  barColor?: string;
}> = ({ data, targetValue, unit = 'h', height = 180, barColor = '#EAB308' }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    targetValue || 0,
    ...data.map((d) => d.value),
    1
  );
  const chartW = Math.max(320, data.length * 26);
  const padL = 32;
  const padR = 12;
  const padT = 16;
  const padB = 26;
  const innerW = chartW - padL - padR;
  const innerH = height - padT - padB;
  const barGap = data.length > 20 ? 3 : 6;
  const barW = Math.max(6, innerW / Math.max(1, data.length) - barGap);

  const targetY =
    targetValue !== undefined
      ? padT + innerH - (targetValue / maxVal) * innerH
      : null;

  return (
    <div className="relative w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${chartW} ${height}`}
        className="w-full min-w-[300px] h-auto select-none"
        role="img"
        aria-label="Study hours chart"
      >
        {[0, 0.5, 1].map((frac) => {
          const y = padT + innerH * (1 - frac);
          const lbl = (maxVal * frac).toFixed(frac === 0 ? 0 : 1);
          return (
            <g key={frac}>
              <line
                x1={padL}
                x2={chartW - padR}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono tabular-nums"
              >
                {lbl}
                {unit}
              </text>
            </g>
          );
        })}

        {targetY !== null && (
          <line
            x1={padL}
            x2={chartW - padR}
            y1={targetY}
            y2={targetY}
            stroke="#0F172A"
            className="dark:stroke-slate-300"
            strokeDasharray="4 4"
            strokeWidth="1.25"
            opacity="0.65"
          />
        )}

        {data.map((d, i) => {
          const slotW = innerW / Math.max(1, data.length);
          const x = padL + i * slotW + (slotW - barW) / 2;
          const h = Math.max(0, (d.value / maxVal) * innerH);
          const y = padT + innerH - h;
          const isHovered = hoverIdx === i;

          return (
            <g
              key={`${d.label}-${i}`}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={padT}
                width={barW}
                height={innerH}
                fill="transparent"
              />
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(h, d.value > 0 ? 2 : 0)}
                rx={Math.min(3, barW / 2)}
                fill={barColor}
                opacity={hoverIdx === null || isHovered ? 1 : 0.45}
              />
              {(data.length <= 16 || i % 2 === 0 || i === data.length - 1) && (
                <text
                  x={x + barW / 2}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono tabular-nums"
                >
                  {d.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div className="mt-1 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
          {data[hoverIdx].sublabel || data[hoverIdx].label}:{' '}
          <span className="font-semibold text-slate-900 dark:text-white">
            {data[hoverIdx].value.toFixed(1)} {unit}
          </span>
        </div>
      )}
    </div>
  );
};

export interface LineDatum {
  label: string;
  value: number | null; // null = no data that day
  caption?: string;
}

export const TrendLineChart: React.FC<{
  data: LineDatum[];
  minY?: number;
  maxY?: number;
  yLabels?: Array<{ val: number; text: string }>;
  height?: number;
  strokeColor?: string;
  unit?: string;
}> = ({
  data,
  minY = 1,
  maxY = 8,
  yLabels,
  height = 180,
  strokeColor = '#0D9488',
  unit = '',
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const chartW = Math.max(320, data.length * 24);
  const padL = 56;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const innerW = chartW - padL - padR;
  const innerH = height - padT - padB;
  const span = Math.max(1, maxY - minY);

  const points: Array<{ x: number; y: number; idx: number; d: LineDatum }> = [];
  data.forEach((d, i) => {
    if (d.value === null) return;
    const x =
      padL +
      (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const clamped = Math.min(maxY, Math.max(minY, d.value));
    const y = padT + innerH - ((clamped - minY) / span) * innerH;
    points.push({ x, y, idx: i, d });
  });

  const pathD = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const gridItems =
    yLabels ||
    [minY, minY + span / 2, maxY].map((val) => ({
      val,
      text: `${Math.round(val)}${unit}`,
    }));

  return (
    <div className="relative w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${chartW} ${height}`}
        className="w-full min-w-[300px] h-auto select-none"
        role="img"
        aria-label="Trend line chart"
      >
        {gridItems.map((g) => {
          const y = padT + innerH - ((g.val - minY) / span) * innerH;
          return (
            <g key={g.text}>
              <line
                x1={padL}
                x2={chartW - padR}
                y1={y}
                y2={y}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={y + 3}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 text-[9px] font-sans"
              >
                {g.text}
              </text>
            </g>
          );
        })}

        {points.length > 1 && (
          <path
            d={pathD}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {data.map((d, i) => {
          const x =
            padL +
            (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
          return (
            <g key={`lbl-${i}`}>
              {(data.length <= 16 || i % 2 === 0 || i === data.length - 1) && (
                <text
                  x={x}
                  y={height - 8}
                  textAnchor="middle"
                  className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono tabular-nums"
                >
                  {d.label}
                </text>
              )}
            </g>
          );
        })}

        {points.map((pt) => (
          <g
            key={pt.idx}
            onMouseEnter={() => setHoverIdx(pt.idx)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={pt.x} cy={pt.y} r={10} fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoverIdx === pt.idx ? 5 : 3.5}
              fill={strokeColor}
              className="stroke-white dark:stroke-[#111827]"
              strokeWidth="1.5"
            />
          </g>
        ))}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && data[hoverIdx].value !== null && (
        <div className="mt-1 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
          {data[hoverIdx].label}:{' '}
          <span className="font-semibold text-slate-900 dark:text-white">
            {data[hoverIdx].caption || `${data[hoverIdx].value}${unit}`}
          </span>
        </div>
      )}
    </div>
  );
};
