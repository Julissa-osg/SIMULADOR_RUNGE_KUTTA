import React from 'react';
import { StepDetail } from '../../core/odeSolvers';
import { computeNiceTicks, formatTick, padBounds } from './chartUtils';

export type SubStepStage = 'init' | 'k1' | 'k2' | 'k3' | 'k4' | 'update' | 'compare';

interface SlopeZoomChartProps {
  step: StepDetail;
  indepVar: string;
  depVar: string;
  stage: SubStepStage;
}

const WIDTH = 620;
const HEIGHT = 360;
const PAD = { top: 26, right: 24, bottom: 40, left: 60 };

export const SlopeZoomChart: React.FC<SlopeZoomChartProps> = ({
  step,
  indepVar,
  depVar,
  stage,
}) => {
  const yStart = step.yRK4;
  const { rk4, rk2, euler, x, hUsed, xNext } = step;

  const bounds = padBounds(
    [x, rk4.xMid, xNext],
    [yStart, rk4.yMid1, rk4.yMid2, rk4.yEnd, rk4.yNext, rk2.yNext, euler.yNext],
    0.18
  );

  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  const toPxX = (vx: number) =>
    PAD.left + ((vx - bounds.xMin) / (bounds.xMax - bounds.xMin)) * plotW;
  const toPxY = (vy: number) =>
    PAD.top + plotH - ((vy - bounds.yMin) / (bounds.yMax - bounds.yMin)) * plotH;

  const xTicks = computeNiceTicks(bounds.xMin, bounds.xMax, 5);
  const yTicks = computeNiceTicks(bounds.yMin, bounds.yMax, 5);

  const slopeSegment = (cx: number, cy: number, slope: number, spanX: number) => {
    const x1 = cx - spanX * 0.45;
    const y1 = cy - slope * spanX * 0.45;
    const x2 = cx + spanX * 0.45;
    const y2 = cy + slope * spanX * 0.45;
    return { x1: toPxX(x1), y1: toPxY(y1), x2: toPxX(x2), y2: toPxY(y2) };
  };

  const spanSeg = hUsed * 0.36;
  const s1 = slopeSegment(x, yStart, rk4.k1, spanSeg);
  const s2 = slopeSegment(rk4.xMid, rk4.yMid1, rk4.k2, spanSeg);
  const s3 = slopeSegment(rk4.xMid, rk4.yMid2, rk4.k3, spanSeg);
  const s4 = slopeSegment(rk4.xEnd, rk4.yEnd, rk4.k4, spanSeg);

  const showK1 = stage !== 'init';
  const showK2 = stage === 'k2' || stage === 'k3' || stage === 'k4' || stage === 'update' || stage === 'compare';
  const showK3 = stage === 'k3' || stage === 'k4' || stage === 'update' || stage === 'compare';
  const showK4 = stage === 'k4' || stage === 'update' || stage === 'compare';
  const showFinal = stage === 'update' || stage === 'compare';

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      style={{ width: '100%', height: 'auto', display: 'block', background: '#080b0e' }}
    >
      {xTicks.map((t) => {
        const px = toPxX(t);
        return (
          <g key={`zx-${t}`}>
            <line x1={px} y1={PAD.top} x2={px} y2={PAD.top + plotH} stroke="#141a22" strokeWidth={1} />
            <text x={px} y={PAD.top + plotH + 16} fill="#7c8a9b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
              {formatTick(t)}
            </text>
          </g>
        );
      })}
      {yTicks.map((t) => {
        const py = toPxY(t);
        return (
          <g key={`zy-${t}`}>
            <line x1={PAD.left} y1={py} x2={PAD.left + plotW} y2={py} stroke="#141a22" strokeWidth={1} />
            <text x={PAD.left - 8} y={py + 4} fill="#7c8a9b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
              {formatTick(t)}
            </text>
          </g>
        );
      })}

      <rect x={PAD.left} y={PAD.top} width={plotW} height={plotH} fill="none" stroke="#27313e" strokeWidth={1} />

      {/* Líneas guía verticales en x_n, x_n + h/2, x_{n+1} */}
      <line x1={toPxX(rk4.xMid)} y1={PAD.top} x2={toPxX(rk4.xMid)} y2={PAD.top + plotH} stroke="#1f2833" strokeDasharray="3 3" />
      <line x1={toPxX(xNext)} y1={PAD.top} x2={toPxX(xNext)} y2={PAD.top + plotH} stroke="#1f2833" strokeDasharray="3 3" />

      {/* Punto inicial */}
      <circle cx={toPxX(x)} cy={toPxY(yStart)} r={5} fill="#f1f5f9" />
      <text x={toPxX(x) + 8} y={toPxY(yStart) - 6} fill="#f1f5f9" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
        ({formatTick(x)}, {yStart.toFixed(2)})
      </text>

      {/* k1 */}
      {showK1 && (
        <g opacity={stage === 'k1' ? 1 : 0.72}>
          <line x1={s1.x1} y1={s1.y1} x2={s1.x2} y2={s1.y2} stroke="#ff6b6b" strokeWidth={stage === 'k1' ? 3 : 2} />
          <text x={s1.x2 + 6} y={s1.y2 + 12} fill="#ff6b6b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            k₁={rk4.k1.toFixed(2)}
          </text>
        </g>
      )}

      {/* k2 */}
      {showK2 && (
        <g opacity={stage === 'k2' ? 1 : 0.75}>
          <line x1={toPxX(x)} y1={toPxY(yStart)} x2={toPxX(rk4.xMid)} y2={toPxY(rk4.yMid1)} stroke="#f5b041" strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={toPxX(rk4.xMid)} cy={toPxY(rk4.yMid1)} r={4} fill="#f5b041" />
          <line x1={s2.x1} y1={s2.y1} x2={s2.x2} y2={s2.y2} stroke="#f5b041" strokeWidth={stage === 'k2' ? 3 : 2} />
          <text x={toPxX(rk4.xMid) + 6} y={toPxY(rk4.yMid1) - 8} fill="#f5b041" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            k₂={rk4.k2.toFixed(3)}
          </text>
        </g>
      )}

      {/* k3 */}
      {showK3 && (
        <g opacity={stage === 'k3' ? 1 : 0.78}>
          <line x1={toPxX(x)} y1={toPxY(yStart)} x2={toPxX(rk4.xMid)} y2={toPxY(rk4.yMid2)} stroke="#60a5fa" strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={toPxX(rk4.xMid)} cy={toPxY(rk4.yMid2)} r={4} fill="#60a5fa" />
          <line x1={s3.x1} y1={s3.y1} x2={s3.x2} y2={s3.y2} stroke="#60a5fa" strokeWidth={stage === 'k3' ? 3 : 2} />
          <text x={toPxX(rk4.xMid) + 6} y={toPxY(rk4.yMid2) + 14} fill="#60a5fa" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            k₃={rk4.k3.toFixed(3)}
          </text>
        </g>
      )}

      {/* k4 */}
      {showK4 && (
        <g opacity={stage === 'k4' ? 1 : 0.8}>
          <line x1={toPxX(x)} y1={toPxY(yStart)} x2={toPxX(rk4.xEnd)} y2={toPxY(rk4.yEnd)} stroke="#c084fc" strokeWidth={1} strokeDasharray="3 3" />
          <circle cx={toPxX(rk4.xEnd)} cy={toPxY(rk4.yEnd)} r={4} fill="#c084fc" />
          <line x1={s4.x1} y1={s4.y1} x2={s4.x2} y2={s4.y2} stroke="#c084fc" strokeWidth={stage === 'k4' ? 3 : 2} />
          <text x={toPxX(rk4.xEnd) - 10} y={toPxY(rk4.yEnd) - 12} fill="#c084fc" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
            k₄={rk4.k4.toFixed(2)}
          </text>
        </g>
      )}

      {/* Actualización final RK4 + Comparativa Euler/RK2 */}
      {showFinal && (
        <g>
          <line
            x1={toPxX(x)}
            y1={toPxY(yStart)}
            x2={toPxX(xNext)}
            y2={toPxY(rk4.yNext)}
            stroke="#38e8b0"
            strokeWidth={2.8}
          />
          <circle cx={toPxX(xNext)} cy={toPxY(rk4.yNext)} r={5.5} fill="#38e8b0" stroke="#080b0e" strokeWidth={1.2} />
          <text x={toPxX(xNext) - 12} y={toPxY(rk4.yNext) + 4} fill="#38e8b0" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
            RK4={rk4.yNext.toFixed(3)}
          </text>

          {stage === 'compare' && (
            <>
              <circle cx={toPxX(xNext)} cy={toPxY(euler.yNext)} r={4} fill="#ff6b6b" />
              <text x={toPxX(xNext) - 10} y={toPxY(euler.yNext) - 8} fill="#ff6b6b" fontSize="10" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
                EUL={euler.yNext.toFixed(2)}
              </text>
              <circle cx={toPxX(xNext)} cy={toPxY(rk2.yNext)} r={4} fill="#f5b041" />
              <text x={toPxX(xNext) - 10} y={toPxY(rk2.yNext) + 14} fill="#f5b041" fontSize="10" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
                RK2={rk2.yNext.toFixed(2)}
              </text>
            </>
          )}
        </g>
      )}

      <text x={PAD.left + plotW / 2} y={HEIGHT - 8} fill="#9aa6b5" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
        Zoom geométrico en [{indepVar}_{step.index} = {formatTick(x)}, {indepVar}_{step.index + 1} = {formatTick(xNext)}] — {depVar}
      </text>
    </svg>
  );
};
