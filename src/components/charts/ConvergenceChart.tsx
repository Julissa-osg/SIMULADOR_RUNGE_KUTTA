import React, { useMemo } from 'react';
import { ConvergenceResult } from '../../core/convergence';
import { computeNiceTicks, padBounds } from './chartUtils';

interface ConvergenceChartProps {
  convergence: ConvergenceResult;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

const WIDTH = 880;
const HEIGHT = 390;
const PAD = { top: 32, right: 26, bottom: 44, left: 72 };

export const ConvergenceChart: React.FC<ConvergenceChartProps> = ({
  convergence,
  svgRef,
}) => {
  const mapped = useMemo(() => {
    return convergence.points.map((p) => ({
      h: p.h,
      lx: Math.log10(p.h),
      le: Math.log10(Math.max(1e-13, p.errEuler)),
      lr2: Math.log10(Math.max(1e-13, p.errRK2)),
      lr4: Math.log10(Math.max(1e-13, p.errRK4)),
    }));
  }, [convergence]);

  const bounds = useMemo(() => {
    const xs = mapped.map((m) => m.lx);
    const ys = mapped.flatMap((m) => [m.le, m.lr2, m.lr4]);
    return padBounds(xs, ys, 0.14);
  }, [mapped]);

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  const toPxX = (x: number) =>
    PAD.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotW;
  const toPxY = (y: number) =>
    PAD.top + plotH - ((y - bounds.yMin) / (bounds.yMax - bounds.yMin)) * plotH;

  const xTicks = computeNiceTicks(bounds.xMin, bounds.xMax, 5);
  const yTicks = computeNiceTicks(bounds.yMin, bounds.yMax, 6);

  const pathFor = (sel: (m: (typeof mapped)[number]) => number) =>
    mapped.map((m, i) => `${i === 0 ? 'M' : 'L'} ${toPxX(m.lx).toFixed(2)} ${toPxY(sel(m)).toFixed(2)}`).join(' ');

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      style={{ width: '100%', height: 'auto', display: 'block', background: '#080b0e' }}
    >
      {xTicks.map((t) => (
        <g key={`cx-${t}`}>
          <line x1={toPxX(t)} y1={PAD.top} x2={toPxX(t)} y2={PAD.top + plotH} stroke="#141a22" />
          <text x={toPxX(t)} y={PAD.top + plotH + 18} fill="#7c8a9b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
            h=10^{t.toFixed(2)}
          </text>
        </g>
      ))}
      {yTicks.map((t) => (
        <g key={`cy-${t}`}>
          <line x1={PAD.left} y1={toPxY(t)} x2={PAD.left + plotW} y2={toPxY(t)} stroke="#141a22" />
          <text x={PAD.left - 8} y={toPxY(t) + 4} fill="#7c8a9b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
            10^{t.toFixed(1)}
          </text>
        </g>
      ))}

      <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} fill="none" stroke="#27313e" />

      <path d={pathFor((m) => m.le)} fill="none" stroke="#ff6b6b" strokeWidth={2.2} />
      <path d={pathFor((m) => m.lr2)} fill="none" stroke="#f5b041" strokeWidth={2.2} />
      <path d={pathFor((m) => m.lr4)} fill="none" stroke="#38e8b0" strokeWidth={2.4} />

      {mapped.map((m, i) => (
        <g key={i}>
          <circle cx={toPxX(m.lx)} cy={toPxY(m.le)} r={3.5} fill="#ff6b6b" />
          <circle cx={toPxX(m.lx)} cy={toPxY(m.lr2)} r={3.5} fill="#f5b041" />
          <circle cx={toPxX(m.lx)} cy={toPxY(m.lr4)} r={3.8} fill="#38e8b0" />
        </g>
      ))}

      <g transform={`translate(${PAD.left + 8}, 18)`} fontFamily="IBM Plex Mono, monospace" fontSize="10.5">
        <text x={0} y={0} fill="#ff6b6b">
          EULER p≈{convergence.orderEuler ? convergence.orderEuler.toFixed(2) : '—'} (teórico 1)
        </text>
        <text x={225} y={0} fill="#f5b041">
          RK2 p≈{convergence.orderRK2 ? convergence.orderRK2.toFixed(2) : '—'} (teórico 2)
        </text>
        <text x={440} y={0} fill="#38e8b0">
          RK4 p≈{convergence.orderRK4 ? convergence.orderRK4.toFixed(2) : '—'} (teórico 4)
        </text>
      </g>

      <text x={PAD.left + plotW / 2} y={HEIGHT - 8} fill="#9aa6b5" fontSize="11" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
        Análisis Log-Log de Convergencia: log₁₀(h) vs log₁₀(Error global en x_f)
      </text>
    </svg>
  );
};
