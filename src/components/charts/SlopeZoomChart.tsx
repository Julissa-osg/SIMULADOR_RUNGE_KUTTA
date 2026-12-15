import React from 'react';
import { Point2D, StepDetail } from '../../core/odeSolvers';
import { computeNiceTicks, formatTick, padBounds } from './chartUtils';

export type SubStepStage = 'init' | 'k1' | 'k2' | 'k3' | 'k4' | 'update' | 'compare';
export type ZoomMethodMode = 'rk4' | 'rk2' | 'euler' | 'all';

interface SlopeZoomChartProps {
  step: StepDetail;
  indepVar: string;
  depVar: string;
  stage: SubStepStage;
  methodMode?: ZoomMethodMode;
  exactSegment?: Point2D[];
  exactNext?: number;
}

const WIDTH = 620;
const HEIGHT = 360;
const PAD = { top: 26, right: 28, bottom: 40, left: 60 };

export const SlopeZoomChart: React.FC<SlopeZoomChartProps> = ({
  step,
  indepVar,
  depVar,
  stage,
  methodMode = 'all',
  exactSegment,
  exactNext,
}) => {
  const { rk4, rk2, euler, x, hUsed, xNext } = step;

  const yStart =
    methodMode === 'euler'
      ? step.yEuler
      : methodMode === 'rk2'
        ? step.yRK2
        : step.yRK4;

  const ysToFit = [yStart];
  if (methodMode === 'rk4' || methodMode === 'all') {
    ysToFit.push(rk4.yMid1, rk4.yMid2, rk4.yEnd, rk4.yNext);
  }
  if (methodMode === 'rk2' || methodMode === 'all') {
    ysToFit.push(rk2.yMid, rk2.yNext);
  }
  if (methodMode === 'euler' || methodMode === 'all') {
    ysToFit.push(euler.yNext);
  }
  if (exactNext !== undefined && Number.isFinite(exactNext)) {
    ysToFit.push(exactNext);
  }
  if (exactSegment) {
    for (const p of exactSegment) {
      if (Number.isFinite(p.y)) ysToFit.push(p.y);
    }
  }

  const bounds = padBounds([x, rk4.xMid, xNext], ysToFit, 0.2);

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
  const s1 = slopeSegment(x, yStart, methodMode === 'euler' ? euler.k1 : methodMode === 'rk2' ? rk2.k1 : rk4.k1, spanSeg);
  const s2 = slopeSegment(rk4.xMid, rk4.yMid1, rk4.k2, spanSeg);
  const s3 = slopeSegment(rk4.xMid, rk4.yMid2, rk4.k3, spanSeg);
  const s4 = slopeSegment(rk4.xEnd, rk4.yEnd, rk4.k4, spanSeg);

  const showExactCurve = exactSegment && exactSegment.length > 1;
  const exactPath = showExactCurve
    ? exactSegment
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toPxX(p.x).toFixed(2)} ${toPxY(p.y).toFixed(2)}`)
        .join(' ')
    : '';

  const showRK4 = methodMode === 'rk4' || methodMode === 'all';
  const showRK2 = methodMode === 'rk2' || methodMode === 'all';
  const showEuler = methodMode === 'euler' || methodMode === 'all';

  const showK1 = stage !== 'init';
  const showK2 = stage === 'k2' || stage === 'k3' || stage === 'k4' || stage === 'update' || stage === 'compare';
  const showK3 = stage === 'k3' || stage === 'k4' || stage === 'update' || stage === 'compare';
  const showK4 = stage === 'k4' || stage === 'update' || stage === 'compare';
  const showFinal = stage === 'update' || stage === 'compare';

  const targetYForError =
    methodMode === 'euler'
      ? euler.yNext
      : methodMode === 'rk2'
        ? rk2.yNext
        : rk4.yNext;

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

      <line x1={toPxX(rk4.xMid)} y1={PAD.top} x2={toPxX(rk4.xMid)} y2={PAD.top + plotH} stroke="#1f2833" strokeDasharray="3 3" />
      <line x1={toPxX(xNext)} y1={PAD.top} x2={toPxX(xNext)} y2={PAD.top + plotH} stroke="#1f2833" strokeDasharray="3 3" />

      {/* Curva exacta / referencia local */}
      {showExactCurve && (
        <path d={exactPath} fill="none" stroke="#f1f5f9" strokeWidth={1.8} strokeDasharray="4 3" opacity={0.75} />
      )}

      {/* Punto inicial */}
      <circle cx={toPxX(x)} cy={toPxY(yStart)} r={5} fill="#f1f5f9" />
      <text x={toPxX(x) + 8} y={toPxY(yStart) - 6} fill="#f1f5f9" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
        ({formatTick(x)}, {yStart.toFixed(2)})
      </text>

      {/* Modo Euler solo */}
      {methodMode === 'euler' && showK1 && (
        <g>
          <line x1={toPxX(x)} y1={toPxY(step.yEuler)} x2={toPxX(xNext)} y2={toPxY(euler.yNext)} stroke="#ff6b6b" strokeWidth={2.8} />
          <text x={s1.x2 + 6} y={s1.y2 + 12} fill="#ff6b6b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            k₁={euler.k1.toFixed(2)}
          </text>
          {showFinal && (
            <>
              <circle cx={toPxX(xNext)} cy={toPxY(euler.yNext)} r={5.5} fill="#ff6b6b" stroke="#080b0e" strokeWidth={1.2} />
              <text x={toPxX(xNext) - 10} y={toPxY(euler.yNext) - 10} fill="#ff6b6b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
                Euler={euler.yNext.toFixed(3)}
              </text>
            </>
          )}
        </g>
      )}

      {/* Modo RK2 solo */}
      {methodMode === 'rk2' && showK1 && (
        <g>
          <line x1={toPxX(x)} y1={toPxY(step.yRK2)} x2={toPxX(rk2.xMid)} y2={toPxY(rk2.yMid)} stroke="#ff6b6b" strokeWidth={1.6} strokeDasharray="3 3" />
          <text x={s1.x2 + 6} y={s1.y2 + 12} fill="#ff6b6b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
            k₁={rk2.k1.toFixed(2)}
          </text>
          {showK2 && (
            <>
              <circle cx={toPxX(rk2.xMid)} cy={toPxY(rk2.yMid)} r={4.2} fill="#f5b041" />
              <line x1={s2.x1} y1={s2.y1} x2={s2.x2} y2={s2.y2} stroke="#f5b041" strokeWidth={2.5} />
              <text x={toPxX(rk2.xMid) + 6} y={toPxY(rk2.yMid) - 8} fill="#f5b041" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
                k₂={rk2.k2.toFixed(3)}
              </text>
            </>
          )}
          {showFinal && (
            <>
              <line x1={toPxX(x)} y1={toPxY(step.yRK2)} x2={toPxX(xNext)} y2={toPxY(rk2.yNext)} stroke="#f5b041" strokeWidth={2.8} />
              <circle cx={toPxX(xNext)} cy={toPxY(rk2.yNext)} r={5.5} fill="#f5b041" stroke="#080b0e" strokeWidth={1.2} />
              <text x={toPxX(xNext) - 10} y={toPxY(rk2.yNext) + 14} fill="#f5b041" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
                RK2={rk2.yNext.toFixed(3)}
              </text>
            </>
          )}
        </g>
      )}

      {/* RK4 (y modo Todos) */}
      {showRK4 && (
        <>
          {showK1 && (
            <g opacity={stage === 'k1' ? 1 : 0.72}>
              <line x1={s1.x1} y1={s1.y1} x2={s1.x2} y2={s1.y2} stroke="#ff6b6b" strokeWidth={stage === 'k1' ? 3 : 2} />
              <text x={s1.x2 + 6} y={s1.y2 + 12} fill="#ff6b6b" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
                k₁={rk4.k1.toFixed(2)}
              </text>
            </g>
          )}
          {showK2 && (
            <g opacity={stage === 'k2' ? 1 : 0.75}>
              <line x1={toPxX(x)} y1={toPxY(step.yRK4)} x2={toPxX(rk4.xMid)} y2={toPxY(rk4.yMid1)} stroke="#f5b041" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={toPxX(rk4.xMid)} cy={toPxY(rk4.yMid1)} r={4} fill="#f5b041" />
              <line x1={s2.x1} y1={s2.y1} x2={s2.x2} y2={s2.y2} stroke="#f5b041" strokeWidth={stage === 'k2' ? 3 : 2} />
              <text x={toPxX(rk4.xMid) + 6} y={toPxY(rk4.yMid1) - 8} fill="#f5b041" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
                k₂={rk4.k2.toFixed(3)}
              </text>
            </g>
          )}
          {showK3 && (
            <g opacity={stage === 'k3' ? 1 : 0.78}>
              <line x1={toPxX(x)} y1={toPxY(step.yRK4)} x2={toPxX(rk4.xMid)} y2={toPxY(rk4.yMid2)} stroke="#60a5fa" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={toPxX(rk4.xMid)} cy={toPxY(rk4.yMid2)} r={4} fill="#60a5fa" />
              <line x1={s3.x1} y1={s3.y1} x2={s3.x2} y2={s3.y2} stroke="#60a5fa" strokeWidth={stage === 'k3' ? 3 : 2} />
              <text x={toPxX(rk4.xMid) + 6} y={toPxY(rk4.yMid2) + 14} fill="#60a5fa" fontSize="10.5" fontFamily="IBM Plex Mono, monospace">
                k₃={rk4.k3.toFixed(3)}
              </text>
            </g>
          )}
          {showK4 && (
            <g opacity={stage === 'k4' ? 1 : 0.8}>
              <line x1={toPxX(x)} y1={toPxY(step.yRK4)} x2={toPxX(rk4.xEnd)} y2={toPxY(rk4.yEnd)} stroke="#c084fc" strokeWidth={1} strokeDasharray="3 3" />
              <circle cx={toPxX(rk4.xEnd)} cy={toPxY(rk4.yEnd)} r={4} fill="#c084fc" />
              <line x1={s4.x1} y1={s4.y1} x2={s4.x2} y2={s4.y2} stroke="#c084fc" strokeWidth={stage === 'k4' ? 3 : 2} />
              <text x={toPxX(rk4.xEnd) - 10} y={toPxY(rk4.yEnd) - 12} fill="#c084fc" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
                k₄={rk4.k4.toFixed(2)}
              </text>
            </g>
          )}
          {showFinal && (
            <g>
              <line x1={toPxX(x)} y1={toPxY(step.yRK4)} x2={toPxX(xNext)} y2={toPxY(rk4.yNext)} stroke="#38e8b0" strokeWidth={2.8} />
              <circle cx={toPxX(xNext)} cy={toPxY(rk4.yNext)} r={5.5} fill="#38e8b0" stroke="#080b0e" strokeWidth={1.2} />
              <text x={toPxX(xNext) - 12} y={toPxY(rk4.yNext) + 4} fill="#38e8b0" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
                RK4={rk4.yNext.toFixed(3)}
              </text>

              {methodMode === 'all' && stage === 'compare' && (
                <>
                  {showEuler && (
                    <>
                      <circle cx={toPxX(xNext)} cy={toPxY(euler.yNext)} r={4} fill="#ff6b6b" />
                      <text x={toPxX(xNext) - 10} y={toPxY(euler.yNext) - 8} fill="#ff6b6b" fontSize="10" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
                        EUL={euler.yNext.toFixed(2)}
                      </text>
                    </>
                  )}
                  {showRK2 && (
                    <>
                      <circle cx={toPxX(xNext)} cy={toPxY(rk2.yNext)} r={4} fill="#f5b041" />
                      <text x={toPxX(xNext) - 10} y={toPxY(rk2.yNext) + 14} fill="#f5b041" fontSize="10" fontFamily="IBM Plex Mono, monospace" textAnchor="end">
                        RK2={rk2.yNext.toFixed(2)}
                      </text>
                    </>
                  )}
                </>
              )}
            </g>
          )}
        </>
      )}

      {/* Segmento vertical de error respecto a la exacta */}
      {showFinal && exactNext !== undefined && Number.isFinite(exactNext) && (
        <g>
          <circle cx={toPxX(xNext)} cy={toPxY(exactNext)} r={4} fill="#f1f5f9" />
          <line
            x1={toPxX(xNext) + 8}
            y1={toPxY(exactNext)}
            x2={toPxX(xNext) + 8}
            y2={toPxY(targetYForError)}
            stroke="#ff6b6b"
            strokeWidth={2.5}
          />
        </g>
      )}

      <text x={PAD.left + plotW / 2} y={HEIGHT - 8} fill="#9aa6b5" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" textAnchor="middle">
        [{indepVar}_{step.index}={formatTick(x)}, {indepVar}_{step.index + 1}={formatTick(xNext)}] — {depVar}
      </text>
    </svg>
  );
};
