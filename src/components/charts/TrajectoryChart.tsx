import React, { useMemo, useState } from 'react';
import { SimulationResult } from '../../core/odeSolvers';
import { computeNiceTicks, formatTick, padBounds } from './chartUtils';

export interface ChannelVisibility {
  exact: boolean;
  rk4: boolean;
  rk2: boolean;
  euler: boolean;
  slopeField: boolean;
}

interface TrajectoryChartProps {
  result: SimulationResult;
  indepVar: string;
  depVar: string;
  channels: ChannelVisibility;
  selectedStepIndex: number;
  onSelectStep: (stepIndex: number) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

const WIDTH = 880;
const HEIGHT = 430;
const PAD = { top: 28, right: 26, bottom: 44, left: 64 };

export const TrajectoryChart: React.FC<TrajectoryChartProps> = ({
  result,
  indepVar,
  depVar,
  channels,
  selectedStepIndex,
  onSelectStep,
  svgRef,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const bounds = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];

    for (const p of result.denseReference) {
      if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
        xs.push(p.x);
        ys.push(p.y);
      }
    }
    for (const r of result.rows) {
      xs.push(r.x);
      if (channels.rk4 && Number.isFinite(r.rk4) && Math.abs(r.rk4) < 1e6) ys.push(r.rk4);
      if (channels.rk2 && Number.isFinite(r.rk2) && Math.abs(r.rk2) < 1e6) ys.push(r.rk2);
      if (channels.euler && Number.isFinite(r.euler) && Math.abs(r.euler) < 1e6) ys.push(r.euler);
    }
    return padBounds(xs, ys, 0.1);
  }, [result, channels]);

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  const toPxX = (x: number) =>
    PAD.left + ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotW;
  const toPxY = (y: number) =>
    PAD.top + plotH - ((y - bounds.yMin) / (bounds.yMax - bounds.yMin)) * plotH;

  const xTicks = useMemo(() => computeNiceTicks(bounds.xMin, bounds.xMax, 8), [bounds]);
  const yTicks = useMemo(() => computeNiceTicks(bounds.yMin, bounds.yMax, 6), [bounds]);

  const slopeSegments = useMemo(() => {
    if (!channels.slopeField) return [];
    const cols = 16;
    const rows = 10;
    const segs: { x1: number; y1: number; x2: number; y2: number }[] = [];
    const dxWorld = bounds.xMax - bounds.xMin;
    const dyWorld = bounds.yMax - bounds.yMin;
    const lenPx = 14;

    for (let i = 0; i <= cols; i++) {
      for (let j = 0; j <= rows; j++) {
        const x = bounds.xMin + (dxWorld * i) / cols;
        const y = bounds.yMin + (dyWorld * j) / rows;
        const slope = result.evaluateF(x, y);
        if (!Number.isFinite(slope)) continue;
        // Convertir pendiente del mundo real a ángulo en pantalla
        const slopePx = (-slope * plotH) / dyWorld / (plotW / dxWorld);
        const angle = Math.atan(slopePx);
        const cx = toPxX(x);
        const cy = toPxY(y);
        const dx = Math.cos(angle) * (lenPx / 2);
        const dy = Math.sin(angle) * (lenPx / 2);
        segs.push({ x1: cx - dx, y1: cy - dy, x2: cx + dx, y2: cy + dy });
      }
    }
    return segs;
  }, [channels.slopeField, bounds, result, plotW, plotH]);

  const makePath = (pts: { x: number; y: number }[]) => {
    let d = '';
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!Number.isFinite(p.y)) continue;
      const px = toPxX(p.x).toFixed(2);
      const py = Math.max(PAD.top - 10, Math.min(PAD.top + plotH + 10, toPxY(p.y))).toFixed(2);
      d += d === '' ? `M ${px} ${py}` : ` L ${px} ${py}`;
    }
    return d;
  };

  const exactPath = makePath(result.denseReference);
  const eulerPath = makePath(result.rows.map((r) => ({ x: r.x, y: r.euler })));
  const rk2Path = makePath(result.rows.map((r) => ({ x: r.x, y: r.rk2 })));
  const rk4Path = makePath(result.rows.map((r) => ({ x: r.x, y: r.rk4 })));

  const activeRow =
    hoverIdx !== null
      ? result.rows[hoverIdx]
      : result.rows[Math.min(selectedStepIndex + 1, result.rows.length - 1)] ?? result.rows[0];

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!result.rows.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const svgX = ((e.clientX - rect.left) / rect.width) * WIDTH;
    const xVal = bounds.xMin + ((svgX - PAD.left) / plotW) * (bounds.xMax - bounds.xMin);

    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < result.rows.length; i++) {
      const d = Math.abs(result.rows[i].x - xVal);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);
  };

  const showMarkers = result.rows.length <= 45;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      style={{ width: '100%', height: 'auto', display: 'block', background: '#080b0e' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoverIdx(null)}
    >
      {/* Grilla milimetrada */}
      {xTicks.map((t) => {
        const px = toPxX(t);
        return (
          <g key={`x-${t}`}>
            <line x1={px} y1={PAD.top} x2={px} y2={PAD.top + plotH} stroke="#141a22" strokeWidth={1} />
            <text
              x={px}
              y={PAD.top + plotH + 18}
              fill="#7c8a9b"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="middle"
            >
              {formatTick(t)}
            </text>
          </g>
        );
      })}
      {yTicks.map((t) => {
        const py = toPxY(t);
        return (
          <g key={`y-${t}`}>
            <line x1={PAD.left} y1={py} x2={PAD.left + plotW} y2={py} stroke="#141a22" strokeWidth={1} />
            <text
              x={PAD.left - 8}
              y={py + 4}
              fill="#7c8a9b"
              fontSize="11"
              fontFamily="IBM Plex Mono, monospace"
              textAnchor="end"
            >
              {formatTick(t)}
            </text>
          </g>
        );
      })}

      {/* Marco del área de trazado */}
      <rect
        x={PAD.left}
        y={PAD.top}
        width={plotW}
        height={plotH}
        fill="none"
        stroke="#27313e"
        strokeWidth={1}
      />

      {/* Campo de pendientes opcional */}
      {channels.slopeField && (
        <g stroke="#293545" strokeWidth={1}>
          {slopeSegments.map((s, idx) => (
            <line key={idx} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} />
          ))}
        </g>
      )}

      {/* Trazos de canales */}
      {channels.exact && (
        <path
          d={exactPath}
          fill="none"
          stroke="#f1f5f9"
          strokeWidth={1.6}
          strokeDasharray={result.hasClosedExact ? '5 4' : '2 3'}
          opacity={0.9}
        />
      )}
      {channels.euler && (
        <path d={eulerPath} fill="none" stroke="#ff6b6b" strokeWidth={2} opacity={0.95} />
      )}
      {channels.rk2 && (
        <path d={rk2Path} fill="none" stroke="#f5b041" strokeWidth={2} opacity={0.95} />
      )}
      {channels.rk4 && (
        <path d={rk4Path} fill="none" stroke="#38e8b0" strokeWidth={2.4} />
      )}

      {/* Nodos clicables */}
      {showMarkers &&
        result.rows.map((r, i) => {
          const px = toPxX(r.x);
          const isSelectedStepEnd = i === selectedStepIndex + 1;
          return (
            <g
              key={r.n}
              style={{ cursor: i > 0 ? 'pointer' : 'default' }}
              onClick={() => {
                if (i > 0) onSelectStep(i - 1);
              }}
            >
              {isSelectedStepEnd && (
                <line
                  x1={px}
                  y1={PAD.top}
                  x2={px}
                  y2={PAD.top + plotH}
                  stroke="#38e8b0"
                  strokeWidth={1}
                  strokeDasharray="2 2"
                  opacity={0.45}
                />
              )}
              {channels.euler && Number.isFinite(r.euler) && (
                <circle cx={px} cy={toPxY(r.euler)} r={3.2} fill="#ff6b6b" />
              )}
              {channels.rk2 && Number.isFinite(r.rk2) && (
                <circle cx={px} cy={toPxY(r.rk2)} r={3.2} fill="#f5b041" />
              )}
              {channels.rk4 && Number.isFinite(r.rk4) && (
                <circle
                  cx={px}
                  cy={toPxY(r.rk4)}
                  r={isSelectedStepEnd ? 5 : 3.6}
                  fill="#38e8b0"
                  stroke="#080b0e"
                  strokeWidth={1}
                />
              )}
            </g>
          );
        })}

      {/* Crosshair al pasar el puntero */}
      {hoverIdx !== null && activeRow && (
        <line
          x1={toPxX(activeRow.x)}
          y1={PAD.top}
          x2={toPxX(activeRow.x)}
          y2={PAD.top + plotH}
          stroke="#4b5a6e"
          strokeWidth={1}
        />
      )}

      {/* Etiquetas de ejes */}
      <text
        x={PAD.left + plotW / 2}
        y={HEIGHT - 8}
        fill="#9aa6b5"
        fontSize="11"
        fontFamily="IBM Plex Mono, monospace"
        textAnchor="middle"
      >
        Variable independiente ({indepVar})
      </text>
      <text
        x={16}
        y={PAD.top + plotH / 2}
        fill="#9aa6b5"
        fontSize="11"
        fontFamily="IBM Plex Mono, monospace"
        textAnchor="middle"
        transform={`rotate(-90 16 ${PAD.top + plotH / 2})`}
      >
        {depVar}({indepVar})
      </text>

      {/* Leyenda integrada en el canvas SVG (aparece en PNG exportado) */}
      <g transform={`translate(${PAD.left + 8}, 16)`} fontFamily="IBM Plex Mono, monospace" fontSize="10.5">
        <text x={0} y={0} fill="#9aa6b5">
          {result.hasClosedExact ? 'EXACTA (---)' : 'REF RK4 FINO (···)'}
        </text>
        <text x={155} y={0} fill="#38e8b0">
          RK4 (O(h⁴))
        </text>
        <text x={255} y={0} fill="#f5b041">
          RK2 PUNTO MEDIO
        </text>
        <text x={385} y={0} fill="#ff6b6b">
          EULER (O(h))
        </text>
      </g>

      {/* HUD de lectura en esquina superior derecha */}
      {activeRow && (
        <g transform={`translate(${WIDTH - 246}, ${PAD.top + 8})`} fontFamily="IBM Plex Mono, monospace" fontSize="10.5">
          <rect x={0} y={0} width={212} height={74} fill="#0c1016" stroke="#26303d" rx={2} opacity={0.93} />
          <text x={10} y={16} fill="#9aa6b5">
            n={activeRow.n} | {indepVar}={activeRow.x.toFixed(3)}
          </text>
          <text x={10} y={32} fill="#f1f5f9">
            {result.hasClosedExact ? 'EXA' : 'REF'}: {activeRow.reference.toFixed(6)}
          </text>
          <text x={10} y={47} fill="#38e8b0">
            RK4: {activeRow.rk4.toFixed(6)}
          </text>
          <text x={10} y={62} fill="#f5b041">
            RK2: {activeRow.rk2.toFixed(4)} | EUL: {activeRow.euler.toFixed(4)}
          </text>
        </g>
      )}
    </svg>
  );
};
