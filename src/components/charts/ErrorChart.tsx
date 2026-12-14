import React, { useMemo, useState } from 'react';
import { SimulationResult } from '../../core/odeSolvers';
import { computeNiceTicks, formatTick, padBounds } from './chartUtils';

interface ErrorChartProps {
  result: SimulationResult;
  indepVar: string;
  visibleStep?: number;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

const WIDTH = 880;
const HEIGHT = 430;
const PAD = { top: 34, right: 26, bottom: 44, left: 72 };

export const ErrorChart: React.FC<ErrorChartProps> = ({
  result,
  indepVar,
  visibleStep,
  svgRef,
}) => {
  const [logScale, setLogScale] = useState(true);

  const nonZeroRows = useMemo(() => result.rows.slice(1), [result.rows]);
  const visibleNonZero = useMemo(() => {
    if (visibleStep === undefined) return nonZeroRows;
    return nonZeroRows.slice(0, Math.max(0, visibleStep));
  }, [nonZeroRows, visibleStep]);

  const mapErr = (v: number) => {
    if (!Number.isFinite(v)) return NaN;
    if (!logScale) return v;
    return Math.log10(Math.max(1e-12, v));
  };

  // Bounds fijos sobre toda la simulación
  const bounds = useMemo(() => {
    const xs = nonZeroRows.map((r) => r.x);
    const ys: number[] = [];
    for (const r of nonZeroRows) {
      ys.push(mapErr(r.errEuler), mapErr(r.errRK2), mapErr(r.errRK4));
    }
    return padBounds(xs, ys, 0.12);
  }, [nonZeroRows, logScale]);

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  const toPxX = (x: number) =>
    PAD.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotW;
  const toPxY = (y: number) =>
    PAD.top + plotH - ((y - bounds.yMin) / (bounds.yMax - bounds.yMin)) * plotH;

  const xTicks = useMemo(() => computeNiceTicks(bounds.xMin, bounds.xMax, 8), [bounds]);
  const yTicks = useMemo(() => computeNiceTicks(bounds.yMin, bounds.yMax, 6), [bounds]);

  const buildPath = (selector: (r: (typeof visibleNonZero)[number]) => number) => {
    let d = '';
    for (const r of visibleNonZero) {
      const val = mapErr(selector(r));
      if (!Number.isFinite(val)) continue;
      const px = toPxX(r.x).toFixed(2);
      const py = toPxY(val).toFixed(2);
      d += d === '' ? `M ${px} ${py}` : ` L ${px} ${py}`;
    }
    return d;
  };

  const front = visibleNonZero[visibleNonZero.length - 1];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 12px', borderBottom: '1px solid #161d26', background: '#0a0e13' }}>
        <span className="mono" style={{ fontSize: 11, color: '#9aa6b5' }}>
          ERROR ABSOLUTO |{result.hasClosedExact ? 'EXACTA' : 'REF'} - APROX|
        </span>
        <div className="btn-row">
          <button
            type="button"
            className={`btn btn-sm ${logScale ? 'btn-active' : ''}`}
            onClick={() => setLogScale(true)}
          >
            Log10
          </button>
          <button
            type="button"
            className={`btn btn-sm ${!logScale ? 'btn-active' : ''}`}
            onClick={() => setLogScale(false)}
          >
            Lineal
          </button>
        </div>
      </div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        style={{ width: '100%', height: 'auto', display: 'block', background: '#080b0e' }}
      >
        {xTicks.map((t) => (
          <g key={`ex-${t}`}>
            <line x1={toPxX(t)} y1={PAD.top} x2={toPxX(t)} y2={PAD.top + plotH} stroke="#141a22" />
            <text x={toPxX(t)} y={PAD.top + plotH + 18} fill="#7c8a9b" fontSize="11" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
              {formatTick(t)}
            </text>
          </g>
        ))}
        {yTicks.map((t) => (
          <g key={`ey-${t}`}>
            <line x1={PAD.left} y1={toPxY(t)} x2={PAD.left + plotW} y2={toPxY(t)} stroke="#141a22" />
            <text x={PAD.left - 8} y={toPxY(t) + 4} fill="#7c8a9b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
              {logScale ? `10^${t.toFixed(1)}` : formatTick(t)}
            </text>
          </g>
        ))}

        <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} fill="none" stroke="#27313e" />

        {visibleNonZero.length > 0 && (
          <>
            <path d={buildPath((r) => r.errEuler)} fill="none" stroke="#ff6b6b" strokeWidth={2} />
            <path d={buildPath((r) => r.errRK2)} fill="none" stroke="#f5b041" strokeWidth={2} />
            <path d={buildPath((r) => r.errRK4)} fill="none" stroke="#38e8b0" strokeWidth={2.4} />
          </>
        )}

        {front && (
          <g>
            <circle cx={toPxX(front.x)} cy={toPxY(mapErr(front.errEuler))} r={4} fill="#ff6b6b" />
            <circle cx={toPxX(front.x)} cy={toPxY(mapErr(front.errRK2))} r={4} fill="#f5b041" />
            <circle cx={toPxX(front.x)} cy={toPxY(mapErr(front.errRK4))} r={4.5} fill="#38e8b0" />
          </g>
        )}

        <g transform={`translate(${PAD.left + 8}, 18)`} fontFamily="IBM Plex Mono, monospace" fontSize="10.5">
          <text x={0} y={0} fill="#ff6b6b">ERROR EULER</text>
          <text x={115} y={0} fill="#f5b041">ERROR RK2</text>
          <text x={215} y={0} fill="#38e8b0">ERROR RK4</text>
        </g>

        <text x={PAD.left + plotW / 2} y={HEIGHT - 8} fill="#9aa6b5" fontSize="11" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
          {indepVar} ({logScale ? 'log₁₀(Error)' : 'Error lineal'})
        </text>
      </svg>
    </div>
  );
};
