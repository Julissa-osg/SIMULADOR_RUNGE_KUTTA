import React, { useState } from 'react';
import { CourseTopicComparison, CourseTopicScores } from '../../core/presets';

type ChartView = 'topics' | 'methods';
type MetricKey = keyof CourseTopicScores;

interface CoursePerformanceChartProps {
  topics: CourseTopicComparison[];
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
}

const METRICS: { key: MetricKey; label: string }[] = [
  { key: 'overall', label: 'Rendimiento EDO' },
  { key: 'precision', label: 'Precisión / Orden' },
  { key: 'dynamic', label: 'Dinámica dy/dx=f(x,y)' },
  { key: 'autonomy', label: 'Sin derivadas/datos' },
];

const WIDTH = 880;
const HEIGHT_TOPICS = 336;
const HEIGHT_METHODS = 260;

const ROUTER_METHODS = [
  {
    name: 'Euler (Orden 1)',
    evals: 1,
    value: '130.000000',
    error: 14.064009,
    precisionScore: 18,
    color: '#ff6b6b',
    note: '1 eval/paso · Error 14.064009',
  },
  {
    name: 'RK2 Punto Medio (Orden 2)',
    evals: 2,
    value: '114.000000',
    error: 1.935991,
    precisionScore: 52,
    color: '#f5b041',
    note: '2 evals/paso · Error 1.935991 (7.3× menor)',
  },
  {
    name: 'RK4 Clásico (Orden 4)',
    evals: 4,
    value: '115.920000',
    error: 0.015991,
    precisionScore: 96,
    color: '#38e8b0',
    note: '4 evals/paso · Error 0.015991 (879× menor que Euler)',
  },
];

export const CoursePerformanceChart: React.FC<CoursePerformanceChartProps> = ({
  topics,
  selectedIndex,
  onSelectIndex,
}) => {
  const [view, setView] = useState<ChartView>('topics');
  const [metric, setMetric] = useState<MetricKey>('overall');

  const padLeft = 188;
  const padRight = 64;
  const padTop = 26;
  const plotW = WIDTH - padLeft - padRight;

  return (
    <div className="scope-screen">
      <div className="scope-toolbar">
        <div className="scope-tabs">
          <button
            type="button"
            className={`btn btn-sm ${view === 'topics' ? 'btn-active' : ''}`}
            onClick={() => setView('topics')}
          >
            01 Rendimiento 8 Temas
          </button>
          <button
            type="button"
            className={`btn btn-sm ${view === 'methods' ? 'btn-active' : ''}`}
            onClick={() => setView('methods')}
          >
            02 Eficiencia Euler vs RK2 vs RK4
          </button>
        </div>

        {view === 'topics' ? (
          <div className="btn-row">
            {METRICS.map((m) => (
              <button
                key={m.key}
                type="button"
                className={`btn btn-sm ${metric === m.key ? 'btn-active' : ''}`}
                onClick={() => setMetric(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="mono" style={{ fontSize: 11, color: '#38e8b0' }}>
            Router (h = 1, t = 1, Exacto = 115.935991)
          </span>
        )}
      </div>

      {view === 'topics' ? (
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT_TOPICS}`}
          style={{ width: '100%', height: 'auto', display: 'block', background: '#080b0e' }}
        >
          {/* Grilla vertical 0%..100% */}
          {[0, 25, 50, 75, 100].map((pct) => {
            const px = padLeft + (pct / 100) * plotW;
            return (
              <g key={pct}>
                <line
                  x1={px}
                  y1={padTop}
                  x2={px}
                  y2={HEIGHT_TOPICS - 26}
                  stroke="#141a22"
                  strokeWidth={1}
                />
                <text
                  x={px}
                  y={HEIGHT_TOPICS - 9}
                  fill="#7c8a9b"
                  fontSize="10.5"
                  fontFamily="IBM Plex Mono, monospace"
                  textAnchor="middle"
                >
                  {pct}%
                </text>
              </g>
            );
          })}

          {topics.map((topic, idx) => {
            const score = topic.scores[metric];
            const y = padTop + idx * 35;
            const barW = Math.max(4, (score / 100) * plotW);
            const isRK = topic.number === '08';
            const isSelected = idx === selectedIndex;

            const barColor = isRK
              ? '#38e8b0'
              : topic.number === '07'
                ? '#60a5fa'
                : isSelected
                  ? '#f5b041'
                  : '#3a4a5e';

            return (
              <g
                key={topic.number}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelectIndex(idx)}
              >
                {isSelected && (
                  <rect
                    x={6}
                    y={y - 3}
                    width={WIDTH - 12}
                    height={30}
                    fill="rgba(255, 255, 255, 0.035)"
                    stroke={isRK ? '#38e8b0' : '#f5b041'}
                    strokeWidth={1}
                    rx={2}
                  />
                )}

                <text
                  x={padLeft - 10}
                  y={y + 16}
                  fill={isRK ? '#38e8b0' : isSelected ? '#e6edf3' : '#9aa6b5'}
                  fontSize="11.5"
                  fontWeight={isRK || isSelected ? 600 : 400}
                  fontFamily="IBM Plex Mono, monospace"
                  textAnchor="end"
                >
                  {topic.shortName}
                </text>

                <rect
                  x={padLeft}
                  y={y + 3}
                  width={plotW}
                  height={18}
                  fill="#0e141b"
                  stroke="#1c2430"
                  strokeWidth={1}
                  rx={2}
                />

                <rect
                  x={padLeft}
                  y={y + 3}
                  width={barW}
                  height={18}
                  fill={barColor}
                  opacity={isRK || isSelected ? 0.95 : 0.78}
                  rx={2}
                />

                <text
                  x={padLeft + barW + 8}
                  y={y + 16}
                  fill={isRK ? '#38e8b0' : '#e6edf3'}
                  fontSize="11"
                  fontWeight={600}
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {score}%
                </text>
              </g>
            );
          })}
        </svg>
      ) : (
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT_METHODS}`}
          style={{ width: '100%', height: 'auto', display: 'block', background: '#080b0e' }}
        >
          {[0, 25, 50, 75, 100].map((pct) => {
            const px = padLeft + (pct / 100) * plotW;
            return (
              <g key={`m-${pct}`}>
                <line
                  x1={px}
                  y1={padTop}
                  x2={px}
                  y2={HEIGHT_METHODS - 34}
                  stroke="#141a22"
                  strokeWidth={1}
                />
                <text
                  x={px}
                  y={HEIGHT_METHODS - 14}
                  fill="#7c8a9b"
                  fontSize="10.5"
                  fontFamily="IBM Plex Mono, monospace"
                  textAnchor="middle"
                >
                  {pct}%
                </text>
              </g>
            );
          })}

          <text
            x={padLeft}
            y={17}
            fill="#9aa6b5"
            fontSize="10.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            ÍNDICE DE PRECISIÓN RELATIVA (-log₁₀ del error absoluto en el router)
          </text>

          {ROUTER_METHODS.map((m, idx) => {
            const y = 36 + idx * 64;
            const barW = (m.precisionScore / 100) * plotW;
            return (
              <g key={m.name}>
                <text
                  x={padLeft - 10}
                  y={y + 18}
                  fill={m.color}
                  fontSize="11.5"
                  fontWeight={600}
                  fontFamily="IBM Plex Mono, monospace"
                  textAnchor="end"
                >
                  {m.name}
                </text>
                <rect
                  x={padLeft}
                  y={y + 4}
                  width={plotW}
                  height={22}
                  fill="#0e141b"
                  stroke="#1c2430"
                  rx={2}
                />
                <rect
                  x={padLeft}
                  y={y + 4}
                  width={barW}
                  height={22}
                  fill={m.color}
                  opacity={0.9}
                  rx={2}
                />
                <text
                  x={padLeft + 10}
                  y={y + 42}
                  fill="#9aa6b5"
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  Q₁ = {m.value} · {m.note}
                </text>
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
};
