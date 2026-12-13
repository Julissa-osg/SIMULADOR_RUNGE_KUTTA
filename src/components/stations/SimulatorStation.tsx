import React, { useMemo, useRef, useState } from 'react';
import { runConvergenceAnalysis } from '../../core/convergence';
import { exportSvgToPng, exportTableToCsv } from '../../core/exportUtils';
import { OdeConfig, SimulationResult } from '../../core/odeSolvers';
import { PROBLEM_PRESETS, ProblemPreset } from '../../core/presets';
import { ConvergenceChart } from '../charts/ConvergenceChart';
import { ErrorChart } from '../charts/ErrorChart';
import { ChannelVisibility, TrajectoryChart } from '../charts/TrajectoryChart';

type ScopeTab = 'trajectories' | 'error' | 'convergence';

interface SimulatorStationProps {
  config: OdeConfig;
  result: SimulationResult;
  selectedStepIndex: number;
  onChangeConfig: (next: OdeConfig) => void;
  onSelectPreset: (preset: ProblemPreset, xfOverride?: number) => void;
  onSelectStep: (stepIndex: number) => void;
  onGoToStepByStep: (stepIndex: number) => void;
}

export const SimulatorStation: React.FC<SimulatorStationProps> = ({
  config,
  result,
  selectedStepIndex,
  onChangeConfig,
  onSelectPreset,
  onSelectStep,
  onGoToStepByStep,
}) => {
  const [scopeTab, setScopeTab] = useState<ScopeTab>('trajectories');
  const [channels, setChannels] = useState<ChannelVisibility>({
    exact: true,
    rk4: true,
    rk2: true,
    euler: true,
    slopeField: true,
  });

  const trajectorySvgRef = useRef<SVGSVGElement | null>(null);
  const errorSvgRef = useRef<SVGSVGElement | null>(null);
  const convergenceSvgRef = useRef<SVGSVGElement | null>(null);

  const convergence = useMemo(() => {
    if (scopeTab !== 'convergence' || !result.valid) return null;
    return runConvergenceAnalysis(config);
  }, [scopeTab, config, result.valid]);

  const activePreset = PROBLEM_PRESETS.find((p) => p.id === config.id);

  const toggleChannel = (key: keyof ChannelVisibility) => {
    setChannels((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleExportPng = () => {
    const ref =
      scopeTab === 'trajectories'
        ? trajectorySvgRef.current
        : scopeTab === 'error'
          ? errorSvgRef.current
          : convergenceSvgRef.current;
    exportSvgToPng(ref, `grafica-${scopeTab}-${config.id}.png`);
  };

  const hasInstability =
    result.valid &&
    (result.summary.euler.unstable || result.summary.rk2.unstable || result.summary.rk4.unstable);

  return (
    <div className="sim-grid">
      {/* Panel izquierdo de control */}
      <aside className="panel">
        <div className="panel-header">
          <span className="panel-title">01 // CONFIGURACIÓN DEL PVI</span>
          <span className="mono" style={{ fontSize: 11, color: '#657282' }}>
            {config.indepVar}, {config.depVar}
          </span>
        </div>
        <div className="panel-body">
          <div className="field-group">
            <label className="field-label">
              <span>Problema / Preset</span>
              <span className="field-hint">5 casos reales</span>
            </label>
            <select
              className="tech-select"
              value={activePreset ? activePreset.id : 'custom'}
              onChange={(e) => {
                const found = PROBLEM_PRESETS.find((p) => p.id === e.target.value);
                if (found) onSelectPreset(found);
              }}
            >
              {PROBLEM_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code.split('//')[0].trim()} — {p.title}
                </option>
              ))}
              {!activePreset && <option value="custom">Ecuación personalizada</option>}
            </select>
          </div>

          <div className="btn-row" style={{ marginBottom: 12 }}>
            <button
              type="button"
              className={`btn btn-sm ${
                config.id === 'router-queue' && config.xf === 1 ? 'btn-active' : ''
              }`}
              onClick={() => onSelectPreset(PROBLEM_PRESETS[0], 1)}
            >
              Modo Informe (t₁ = 1)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                config.id === 'router-queue' && config.xf === 10 ? 'btn-active' : ''
              }`}
              onClick={() => onSelectPreset(PROBLEM_PRESETS[0], 10)}
            >
              Router t ∈ [0, 10]
            </button>
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>d{config.depVar}/d{config.indepVar} = f({config.indepVar}, {config.depVar})</span>
              <span className="field-hint">sin, cos, exp, ^</span>
            </label>
            <input
              type="text"
              className={`tech-input ${!result.valid && result.error?.startsWith('Ecuación') ? 'error' : ''}`}
              value={config.equationExpr}
              onChange={(e) =>
                onChangeConfig({ ...config, id: 'custom', equationExpr: e.target.value })
              }
              placeholder="Ej: 100 - 0.4*Q"
            />
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Solución Exacta (Opcional)</span>
              <span className="field-hint">vacío = ref RK4 fina</span>
            </label>
            <input
              type="text"
              className={`tech-input ${!result.valid && result.error?.startsWith('Solución') ? 'error' : ''}`}
              value={config.exactExpr}
              onChange={(e) =>
                onChangeConfig({ ...config, id: 'custom', exactExpr: e.target.value })
              }
              placeholder="Ej: 250 - 200*exp(-0.4*t)"
            />
          </div>

          <div className="grid-2col">
            <div className="field-group">
              <label className="field-label">
                <span>{config.indepVar}₀ inicial</span>
              </label>
              <input
                type="number"
                step="any"
                className="tech-input"
                value={config.x0}
                onChange={(e) =>
                  onChangeConfig({ ...config, x0: Number(e.target.value) })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">
                <span>{config.depVar}₀ inicial</span>
              </label>
              <input
                type="number"
                step="any"
                className="tech-input"
                value={config.y0}
                onChange={(e) =>
                  onChangeConfig({ ...config, y0: Number(e.target.value) })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">
                <span>Paso h</span>
              </label>
              <input
                type="number"
                step="any"
                min="0.001"
                className="tech-input"
                value={config.h}
                onChange={(e) =>
                  onChangeConfig({ ...config, h: Number(e.target.value) })
                }
              />
            </div>
            <div className="field-group">
              <label className="field-label">
                <span>{config.indepVar}_final</span>
              </label>
              <input
                type="number"
                step="any"
                className="tech-input"
                value={config.xf}
                onChange={(e) =>
                  onChangeConfig({ ...config, xf: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Ajuste fino de h (sensibilidad)</span>
              <span className="mono">{config.h.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0.05}
              max={Math.max(1, Number(((config.xf - config.x0) / 2).toFixed(2)))}
              step={0.05}
              value={Math.min(Math.max(0.05, config.h), Math.max(1, (config.xf - config.x0) / 2))}
              onChange={(e) =>
                onChangeConfig({ ...config, h: Number(e.target.value) })
              }
            />
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Canales del Osciloscopio</span>
            </label>
            <div className="channel-list">
              <button
                type="button"
                className={`channel-toggle ${channels.exact ? 'on' : ''}`}
                onClick={() => toggleChannel('exact')}
              >
                <span>
                  <span className="channel-bar" style={{ background: '#f1f5f9' }} />
                  {result.hasClosedExact ? 'Exacta' : 'Ref'}
                </span>
                <span>{channels.exact ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                className={`channel-toggle ${channels.rk4 ? 'on' : ''}`}
                onClick={() => toggleChannel('rk4')}
              >
                <span>
                  <span className="channel-bar" style={{ background: '#38e8b0' }} />
                  RK4
                </span>
                <span>{channels.rk4 ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                className={`channel-toggle ${channels.rk2 ? 'on' : ''}`}
                onClick={() => toggleChannel('rk2')}
              >
                <span>
                  <span className="channel-bar" style={{ background: '#f5b041' }} />
                  RK2
                </span>
                <span>{channels.rk2 ? 'ON' : 'OFF'}</span>
              </button>
              <button
                type="button"
                className={`channel-toggle ${channels.euler ? 'on' : ''}`}
                onClick={() => toggleChannel('euler')}
              >
                <span>
                  <span className="channel-bar" style={{ background: '#ff6b6b' }} />
                  Euler
                </span>
                <span>{channels.euler ? 'ON' : 'OFF'}</span>
              </button>
            </div>
            <button
              type="button"
              className={`channel-toggle ${channels.slopeField ? 'on' : ''}`}
              style={{ marginTop: 6 }}
              onClick={() => toggleChannel('slopeField')}
            >
              <span>Campo de pendientes f({config.indepVar}, {config.depVar})</span>
              <span>{channels.slopeField ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="btn-row" style={{ paddingTop: 6, borderTop: '1px solid #232a34' }}>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!result.valid}
              onClick={() => exportTableToCsv(result, config)}
            >
              Exportar CSV
            </button>
            <button
              type="button"
              className="btn"
              disabled={!result.valid}
              onClick={handleExportPng}
            >
              Exportar PNG
            </button>
          </div>
        </div>
      </aside>

      {/* Panel derecho: Osciloscopio + Telemetría + Tabla */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {!result.valid && (
          <div className="alert-banner">ERROR DE ENTRADA // {result.error}</div>
        )}

        {result.valid && !result.hasClosedExact && (
          <div className="info-banner">
            NOTA METODOLÓGICA // Esta EDO no tiene solución analítica cerrada ingresada. La línea punteada usa una referencia RK4 de paso fino (h/40).
          </div>
        )}

        {hasInstability && (
          <div className="alert-banner">
            ADVERTENCIA DE ESTABILIDAD (SEC. 3.5) // El tamaño de paso h = {config.h} provoca divergencia o inestabilidad numérica en al menos un método.
          </div>
        )}

        <div className="scope-screen">
          <div className="scope-toolbar">
            <div className="scope-tabs">
              <button
                type="button"
                className={`btn btn-sm ${scopeTab === 'trajectories' ? 'btn-active' : ''}`}
                onClick={() => setScopeTab('trajectories')}
              >
                01 Trayectorias
              </button>
              <button
                type="button"
                className={`btn btn-sm ${scopeTab === 'error' ? 'btn-active' : ''}`}
                onClick={() => setScopeTab('error')}
              >
                02 Error por Paso
              </button>
              <button
                type="button"
                className={`btn btn-sm ${scopeTab === 'convergence' ? 'btn-active' : ''}`}
                onClick={() => setScopeTab('convergence')}
              >
                03 Convergencia O(hᵖ)
              </button>
            </div>
            <span className="mono" style={{ fontSize: 11, color: '#7c8a9b' }}>
              {result.valid
                ? `N = ${result.summary.totalSteps} pasos | h = ${config.h} | clic en nodo para inspeccionar`
                : 'Esperando expresión válida'}
            </span>
          </div>

          {result.valid && scopeTab === 'trajectories' && (
            <TrajectoryChart
              result={result}
              indepVar={config.indepVar}
              depVar={config.depVar}
              channels={channels}
              selectedStepIndex={selectedStepIndex}
              onSelectStep={(idx) => onSelectStep(idx)}
              svgRef={trajectorySvgRef}
            />
          )}

          {result.valid && scopeTab === 'error' && (
            <ErrorChart
              result={result}
              indepVar={config.indepVar}
              svgRef={errorSvgRef}
            />
          )}

          {result.valid && scopeTab === 'convergence' && convergence && convergence.valid && (
            <div>
              <ConvergenceChart convergence={convergence} svgRef={convergenceSvgRef} />
              <div style={{ padding: '8px 12px', borderTop: '1px solid #1c2430', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }} className="mono">
                <span style={{ fontSize: 11, color: '#9aa6b5' }}>
                  Pendiente empírica Log-Log: Euler={convergence.orderEuler?.toFixed(2) ?? '—'} · RK2={convergence.orderRK2?.toFixed(2) ?? '—'} · RK4={convergence.orderRK4?.toFixed(2) ?? '—'}
                </span>
                <span style={{ fontSize: 11, color: '#38e8b0' }}>
                  Reducir h a la mitad divide el error de RK4 por ≈ 16 (2⁴)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Tarjetas de telemetría final (Cuadro 3 en vivo) */}
        {result.valid && (
          <div className="telemetry-grid">
            <div className="telemetry-card exact">
              <div className="telemetry-label">
                {result.hasClosedExact ? 'Exacta en ' : 'Ref. RK4 fina en '}
                {config.indepVar}={config.xf}
              </div>
              <div className="telemetry-value">{result.summary.referenceFinal.toFixed(6)}</div>
              <div className="telemetry-sub">{result.referenceLabel}</div>
            </div>
            <div className="telemetry-card rk4">
              <div className="telemetry-label">RK4 (Orden 4)</div>
              <div className="telemetry-value" style={{ color: '#38e8b0' }}>
                {result.summary.rk4.finalValue.toFixed(6)}
              </div>
              <div className="telemetry-sub">
                Err: {result.summary.rk4.absError.toFixed(6)} ({result.summary.rk4.evaluations} evals)
              </div>
            </div>
            <div className="telemetry-card rk2">
              <div className="telemetry-label">RK2 (Punto Medio)</div>
              <div className="telemetry-value" style={{ color: '#f5b041' }}>
                {result.summary.rk2.finalValue.toFixed(6)}
              </div>
              <div className="telemetry-sub">
                Err: {result.summary.rk2.absError.toFixed(6)} ({result.summary.rk2.evaluations} evals)
              </div>
            </div>
            <div className="telemetry-card euler">
              <div className="telemetry-label">Euler (Orden 1)</div>
              <div className="telemetry-value" style={{ color: '#ff6b6b' }}>
                {result.summary.euler.finalValue.toFixed(6)}
              </div>
              <div className="telemetry-sub">
                Err: {result.summary.euler.absError.toFixed(6)} ({result.summary.euler.evaluations} evals)
              </div>
            </div>
          </div>
        )}

        {/* Tabla completa de iteraciones */}
        {result.valid && (
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">TABLA COMPARATIVA DE ITERACIONES (CUADRO 3)</span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => onGoToStepByStep(selectedStepIndex)}
              >
                Inspeccionar paso n={selectedStepIndex} →
              </button>
            </div>
            <div className="table-wrap" style={{ maxHeight: 300 }}>
              <table className="tech-table">
                <thead>
                  <tr>
                    <th>n</th>
                    <th>{config.indepVar}ₙ</th>
                    <th style={{ color: '#ff6b6b' }}>Euler</th>
                    <th style={{ color: '#f5b041' }}>RK2</th>
                    <th style={{ color: '#38e8b0' }}>RK4</th>
                    <th>{result.hasClosedExact ? 'Exacta' : 'Ref Fina'}</th>
                    <th>|Err Euler|</th>
                    <th>|Err RK2|</th>
                    <th>|Err RK4|</th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((r) => {
                    const stepToInspect = Math.max(0, r.n - 1);
                    const isSelected = r.n > 0 && stepToInspect === selectedStepIndex;
                    return (
                      <tr
                        key={r.n}
                        className={isSelected ? 'selected-row' : ''}
                        onClick={() => {
                          if (r.n > 0) onSelectStep(stepToInspect);
                        }}
                        title={r.n > 0 ? 'Clic para seleccionar este paso' : 'Condición inicial'}
                      >
                        <td>{r.n}</td>
                        <td>{r.x.toFixed(4)}</td>
                        <td style={{ color: '#ff6b6b' }}>{r.euler.toFixed(6)}</td>
                        <td style={{ color: '#f5b041' }}>{r.rk2.toFixed(6)}</td>
                        <td style={{ color: '#38e8b0', fontWeight: 600 }}>{r.rk4.toFixed(6)}</td>
                        <td>{r.reference.toFixed(6)}</td>
                        <td>{r.errEuler.toFixed(6)}</td>
                        <td>{r.errRK2.toFixed(6)}</td>
                        <td style={{ color: '#38e8b0' }}>{r.errRK4.toFixed(6)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
