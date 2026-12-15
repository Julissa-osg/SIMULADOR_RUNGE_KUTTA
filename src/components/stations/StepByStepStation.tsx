import React, { useEffect, useState } from 'react';
import { OdeConfig, SimulationResult } from '../../core/odeSolvers';
import { SlopeZoomChart, SubStepStage, ZoomMethodMode } from '../charts/SlopeZoomChart';
import { StepResolutionPanel } from '../StepResolutionPanel';

interface StepByStepStationProps {
  config: OdeConfig;
  result: SimulationResult;
  selectedStepIndex: number;
  onSelectStep: (idx: number) => void;
}

type CodeLang = 'pseudo' | 'ts' | 'python';

interface CodeLine {
  text: string;
  stages: SubStepStage[];
}

const PSEUDOCODE_LINES: CodeLine[] = [
  { text: '1. Ingresar la función diferencial f(x, y)', stages: ['init'] },
  { text: '2. Establecer los valores iniciales x₀ e y₀', stages: ['init'] },
  { text: '3. Definir el tamaño del paso h y límite x_f', stages: ['init'] },
  { text: '4. Para n = 0, 1, ..., N - 1 hacer:', stages: ['init'] },
  { text: '     k₁ ← f(xₙ, yₙ)', stages: ['k1'] },
  { text: '     k₂ ← f(xₙ + h/2, yₙ + (h/2)·k₁)', stages: ['k2'] },
  { text: '     k₃ ← f(xₙ + h/2, yₙ + (h/2)·k₂)', stages: ['k3'] },
  { text: '     k₄ ← f(xₙ + h, yₙ + h·k₃)', stages: ['k4'] },
  { text: '5. Aplicar actualización: yₙ₊₁ ← yₙ + (h/6)·(k₁ + 2k₂ + 2k₃ + k₄)', stages: ['update', 'compare'] },
  { text: '6. Actualizar variable independiente: xₙ₊₁ ← xₙ + h', stages: ['update'] },
  { text: '7. Repetir hasta alcanzar x_f y mostrar resultados', stages: ['compare'] },
];

const TS_LINES: CodeLine[] = [
  { text: 'export function stepRK4(f: (x: number, y: number) => number, x: number, y: number, h: number) {', stages: ['init'] },
  { text: '  const k1 = f(x, y);', stages: ['k1'] },
  { text: '  const k2 = f(x + h / 2, y + (h / 2) * k1);', stages: ['k2'] },
  { text: '  const k3 = f(x + h / 2, y + (h / 2) * k2);', stages: ['k3'] },
  { text: '  const k4 = f(x + h, y + h * k3);', stages: ['k4'] },
  { text: '  const phi = (k1 + 2 * k2 + 2 * k3 + k4) / 6;', stages: ['update', 'compare'] },
  { text: '  const yNext = y + h * phi;', stages: ['update', 'compare'] },
  { text: '  return { k1, k2, k3, k4, phi, yNext };', stages: ['compare'] },
  { text: '}', stages: [] },
];

const PYTHON_LINES: CodeLine[] = [
  { text: 'def runge_kutta_4(f, x0, y0, h, xf):', stages: ['init'] },
  { text: '    x, y = x0, y0', stages: ['init'] },
  { text: '    while x < xf - 1e-10:', stages: ['init'] },
  { text: '        k1 = f(x, y)', stages: ['k1'] },
  { text: '        k2 = f(x + h / 2, y + (h / 2) * k1)', stages: ['k2'] },
  { text: '        k3 = f(x + h / 2, y + (h / 2) * k2)', stages: ['k3'] },
  { text: '        k4 = f(x + h, y + h * k3)', stages: ['k4'] },
  { text: '        y = y + (h / 6) * (k1 + 2*k2 + 2*k3 + k4)', stages: ['update', 'compare'] },
  { text: '        x = x + h', stages: ['update'] },
  { text: '    return x, y', stages: ['compare'] },
];

const STAGES: { id: SubStepStage; label: string }[] = [
  { id: 'init', label: '01 Datos' },
  { id: 'k1', label: '02 k₁' },
  { id: 'k2', label: '03 k₂' },
  { id: 'k3', label: '04 k₃' },
  { id: 'k4', label: '05 k₄' },
  { id: 'update', label: '06 yₙ₊₁' },
  { id: 'compare', label: '07 Euler vs RK2 vs RK4' },
];

export const StepByStepStation: React.FC<StepByStepStationProps> = ({
  config,
  result,
  selectedStepIndex,
  onSelectStep,
}) => {
  const [stage, setStage] = useState<SubStepStage>('compare');
  const [codeLang, setCodeLang] = useState<CodeLang>('pseudo');
  const [zoomMethod, setZoomMethod] = useState<ZoomMethodMode>('all');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const safeIdx = result.valid && result.steps.length > 0
    ? Math.min(Math.max(0, selectedStepIndex), result.steps.length - 1)
    : 0;

  useEffect(() => {
    if (!isPlaying || !result.valid || result.steps.length === 0) return;

    const timer = window.setInterval(() => {
      setStage((prevStage) => {
        const curStageIdx = STAGES.findIndex((s) => s.id === prevStage);
        if (curStageIdx < STAGES.length - 1) {
          return STAGES[curStageIdx + 1].id;
        }
        if (safeIdx < result.steps.length - 1) {
          onSelectStep(safeIdx + 1);
          return 'init';
        }
        setIsPlaying(false);
        return prevStage;
      });
    }, 900);

    return () => window.clearInterval(timer);
  }, [isPlaying, safeIdx, result.valid, result.steps.length, onSelectStep]);

  if (!result.valid || result.steps.length === 0) {
    return (
      <div className="alert-banner">
        No hay pasos válidos. Verifica la EDO en Simulador.
      </div>
    );
  }

  const step = result.steps[safeIdx];
  const iv = config.indepVar;
  const dv = config.depVar;

  const lines =
    codeLang === 'pseudo' ? PSEUDOCODE_LINES : codeLang === 'ts' ? TS_LINES : PYTHON_LINES;

  const rowNext = result.rows[safeIdx + 1];

  const isAtVeryEnd = safeIdx >= result.steps.length - 1 && stage === 'compare';
  const playLabel = isPlaying
    ? 'Pausar'
    : (safeIdx > 0 || stage !== 'init') && !isAtVeryEnd
      ? 'Reanudar'
      : 'Iniciar';

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (isAtVeryEnd) {
      onSelectStep(0);
      setStage('init');
    } else if (stage === 'compare' && safeIdx === 0) {
      setStage('init');
    }
    setIsPlaying(true);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Barra superior de selección de paso y sub-paso */}
      <div className="panel">
        <div className="panel-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleTogglePlay}
            >
              {playLabel}
            </button>
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setIsPlaying(false);
                onSelectStep(0);
                setStage('init');
              }}
            >
              Reiniciar
            </button>
            <button
              type="button"
              className="btn btn-sm"
              disabled={safeIdx === 0}
              onClick={() => {
                setIsPlaying(false);
                onSelectStep(safeIdx - 1);
              }}
            >
              ←
            </button>
            <select
              className="tech-select"
              style={{ width: 195 }}
              value={safeIdx}
              onChange={(e) => {
                setIsPlaying(false);
                onSelectStep(Number(e.target.value));
              }}
            >
              {result.steps.map((s) => (
                <option key={s.index} value={s.index}>
                  n={s.index}: {iv} ∈ [{s.x.toFixed(2)}, {s.xNext.toFixed(2)}]
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-sm"
              disabled={safeIdx >= result.steps.length - 1}
              onClick={() => {
                setIsPlaying(false);
                onSelectStep(safeIdx + 1);
              }}
            >
              →
            </button>
          </div>

          <div className="substep-bar" style={{ marginBottom: 0 }}>
            {STAGES.map((st) => (
              <button
                key={st.id}
                type="button"
                className={`btn btn-sm ${stage === st.id ? 'btn-active' : ''}`}
                onClick={() => {
                  setIsPlaying(false);
                  setStage(st.id);
                }}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="step-layout">
        {/* Columna izquierda: Zoom geométrico y sustitución matemática exacta */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="panel">
            <div className="panel-header" style={{ flexWrap: 'wrap', gap: 8 }}>
              <span className="panel-title">PENDIENTES PASO n={safeIdx} (h={step.hUsed})</span>
              <div className="btn-row">
                {(['euler', 'rk2', 'rk4', 'all'] as ZoomMethodMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`btn btn-sm ${zoomMethod === m ? 'btn-active' : ''}`}
                    onClick={() => setZoomMethod(m)}
                  >
                    {m === 'all' ? 'Todos' : m.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>
            <div className="panel-body">
              <div className="scope-screen">
                <SlopeZoomChart
                  step={step}
                  indepVar={iv}
                  depVar={dv}
                  stage={stage}
                  methodMode={zoomMethod}
                  exactSegment={result.denseReference.filter(
                    (p) => p.x >= step.x - 1e-9 && p.x <= step.xNext + 1e-9
                  )}
                  exactNext={rowNext.reference}
                />
              </div>
            </div>
          </div>

          <StepResolutionPanel
            config={config}
            step={step}
            rowNext={rowNext}
            hasClosedExact={result.hasClosedExact}
            defaultTab={zoomMethod === 'all' ? 'rk4' : zoomMethod}
          />
        </div>

        {/* Columna derecha: Algoritmo sincronizado + Registros en memoria */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">ALGORITMO SINCRONIZADO</span>
              <div className="btn-row" style={{ flexWrap: 'nowrap' }}>
                <button
                  type="button"
                  className={`btn btn-sm ${codeLang === 'pseudo' ? 'btn-active' : ''}`}
                  onClick={() => setCodeLang('pseudo')}
                >
                  Pseudocódigo
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${codeLang === 'ts' ? 'btn-active' : ''}`}
                  onClick={() => setCodeLang('ts')}
                >
                  TypeScript
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${codeLang === 'python' ? 'btn-active' : ''}`}
                  onClick={() => setCodeLang('python')}
                >
                  Python
                </button>
              </div>
            </div>
            <div className="panel-body" style={{ padding: 0 }}>
              <div className="code-viewer" style={{ border: 'none', padding: '10px 0' }}>
                {lines.map((line, i) => {
                  const isActive = line.stages.includes(stage);
                  return (
                    <div key={i} className={`code-line ${isActive ? 'active' : ''}`}>
                      <span className="code-ln">{i + 1}</span>
                      <span style={{ whiteSpace: 'pre' }}>{line.text}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">REGISTRO DE VARIABLES EN MEMORIA (PASO n={safeIdx})</span>
            </div>
            <div className="table-wrap" style={{ border: 'none' }}>
              <table className="tech-table">
                <thead>
                  <tr>
                    <th>Variable</th>
                    <th>Significado (Cuadro 1)</th>
                    <th>Valor en paso n={safeIdx}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{iv}ₙ</td>
                    <td style={{ textAlign: 'left', color: '#9aa6b5' }}>Variable independiente actual</td>
                    <td>{step.x.toFixed(6)}</td>
                  </tr>
                  <tr>
                    <td>{dv}ₙ</td>
                    <td style={{ textAlign: 'left', color: '#9aa6b5' }}>Aproximación actual (RK4)</td>
                    <td>{step.yRK4.toFixed(6)}</td>
                  </tr>
                  <tr>
                    <td>h</td>
                    <td style={{ textAlign: 'left', color: '#9aa6b5' }}>Tamaño del intervalo</td>
                    <td>{step.hUsed.toFixed(6)}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#ff6b6b' }}>k₁</td>
                    <td style={{ textAlign: 'left', color: '#9aa6b5' }}>Pendiente al inicio del intervalo</td>
                    <td style={{ color: '#ff6b6b' }}>{step.rk4.k1.toFixed(6)}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#f5b041' }}>k₂</td>
                    <td style={{ textAlign: 'left', color: '#9aa6b5' }}>1.ª pendiente en el punto medio</td>
                    <td style={{ color: '#f5b041' }}>{step.rk4.k2.toFixed(6)}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#60a5fa' }}>k₃</td>
                    <td style={{ textAlign: 'left', color: '#9aa6b5' }}>2.ª pendiente en el punto medio</td>
                    <td style={{ color: '#60a5fa' }}>{step.rk4.k3.toFixed(6)}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#c084fc' }}>k₄</td>
                    <td style={{ textAlign: 'left', color: '#9aa6b5' }}>Pendiente al final del intervalo</td>
                    <td style={{ color: '#c084fc' }}>{step.rk4.k4.toFixed(6)}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#38e8b0' }}>φ</td>
                    <td style={{ textAlign: 'left', color: '#9aa6b5' }}>Pendiente ponderada (k₁+2k₂+2k₃+k₄)/6</td>
                    <td style={{ color: '#38e8b0' }}>{step.rk4.phi.toFixed(6)}</td>
                  </tr>
                  <tr>
                    <td style={{ color: '#38e8b0', fontWeight: 600 }}>{dv}ₙ₊₁</td>
                    <td style={{ textAlign: 'left', color: '#9aa6b5' }}>Aproximación RK4 en {iv}={step.xNext.toFixed(3)}</td>
                    <td style={{ color: '#38e8b0', fontWeight: 600 }}>{step.rk4.yNext.toFixed(6)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
