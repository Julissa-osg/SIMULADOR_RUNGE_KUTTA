import React from 'react';
import { SirPoint } from '../../core/sirSolver';
import { computeNiceTicks, formatTick } from './chartUtils';

interface SirChartProps {
  points: SirPoint[];
  population: number;
}

const WIDTH = 620;
const HEIGHT = 260;
const PAD = { top: 24, right: 20, bottom: 34, left: 66 };

export const SirChart: React.FC<SirChartProps> = ({ points, population }) => {
  if (points.length === 0) return null;

  const maxT = points[points.length - 1].t;
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  const toPxX = (t: number) => PAD.left + (t / Math.max(1, maxT)) * plotW;
  const toPxY = (val: number) => PAD.top + plotH - (val / Math.max(1, population)) * plotH;

  const xTicks = computeNiceTicks(0, maxT, 6);
  const yTicks = computeNiceTicks(0, population, 5);

  const buildPath = (sel: (p: SirPoint) => number) =>
    points
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toPxX(p.t).toFixed(2)} ${toPxY(sel(p)).toFixed(2)}`)
      .join(' ');

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      style={{ width: '100%', height: 'auto', display: 'block', background: '#080b0e' }}
    >
      {xTicks.map((t) => (
        <g key={`sx-${t}`}>
          <line x1={toPxX(t)} y1={PAD.top} x2={toPxX(t)} y2={PAD.top + plotH} stroke="#141a22" />
          <text x={toPxX(t)} y={PAD.top + plotH + 15} fill="#7c8a9b" fontSize="10" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
            {formatTick(t)}
          </text>
        </g>
      ))}
      {yTicks.map((v) => (
        <g key={`sy-${v}`}>
          <line x1={PAD.left} y1={toPxY(v)} x2={PAD.left + plotW} y2={toPxY(v)} stroke="#141a22" />
          <text x={PAD.left - 8} y={toPxY(v) + 4} fill="#7c8a9b" fontSize="10" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
            {(v / 1e6).toFixed(1)}M
          </text>
        </g>
      ))}

      <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} fill="none" stroke="#27313e" />

      <path d={buildPath((p) => p.S)} fill="none" stroke="#60a5fa" strokeWidth={2} />
      <path d={buildPath((p) => p.I)} fill="none" stroke="#ff6b6b" strokeWidth={2.4} />
      <path d={buildPath((p) => p.R)} fill="none" stroke="#38e8b0" strokeWidth={2} />

      <g transform={`translate(${PAD.left + 8}, 15)`} fontFamily="IBM Plex Mono, monospace" fontSize="10.5">
        <text x={0} y={0} fill="#60a5fa">S(t) Susceptibles</text>
        <text x={150} y={0} fill="#ff6b6b">I(t) Infectados</text>
        <text x={285} y={0} fill="#38e8b0">R(t) Recuperados</text>
      </g>

      <text x={PAD.left + plotW / 2} y={HEIGHT - 6} fill="#9aa6b5" fontSize="10" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
        Semanas epidemiológicas (t)
      </text>
    </svg>
  );
};
