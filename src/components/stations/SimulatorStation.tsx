import React, { useEffect, useMemo, useRef, useState } from 'react';
import { runConvergenceAnalysis } from '../../core/convergence';
import { exportSvgToPng, exportTableToCsv } from '../../core/exportUtils';
import { OdeConfig, SimulationResult, runSimulation } from '../../core/odeSolvers';
import { PROBLEM_PRESETS, ProblemPreset } from '../../core/presets';
import { ConvergenceChart } from '../charts/ConvergenceChart';
import { ErrorChart } from '../charts/ErrorChart';
import { ChannelVisibility, TrajectoryChart } from '../charts/TrajectoryChart';
import { StepResolutionPanel } from '../StepResolutionPanel';

type ScopeTab = 'trajectories' | 'error' | 'convergence';
type PlaybackSpeed = 0.5 | 1 | 2 | 4;

const SPEED_MS: Record<PlaybackSpeed, number> = {
  0.5: 1100,
  1: 600,
  2: 280,
  4: 110,
};

interface SimulatorStationProps {
  config: OdeConfig;
  result: SimulationResult;
  presets: ProblemPreset[];
  selectedStepIndex: number;
  autoPlayNonce: number;
  onApplyConfig: (next: OdeConfig, triggerAutoPlay?: boolean) => void;
  onSelectPreset: (preset: ProblemPreset, xfOverride?: number) => void;
  onSaveCustomPreset: (preset: ProblemPreset) => void;
  onSelectStep: (stepIndex: number) => void;
  onGoToStepByStep: (stepIndex: number) => void;
}

export const SimulatorStation: React.FC<SimulatorStationProps> = ({
  config,
  result,
  presets,
  selectedStepIndex,
  autoPlayNonce,
  onApplyConfig,
  onSelectPreset,
  onSaveCustomPreset,
  onSelectStep,
  onGoToStepByStep,
}) => {
  const [scopeTab, setScopeTab] = useState<ScopeTab>('trajectories');
  const [draft, setDraft] = useState<OdeConfig>(config);
  const [customTitle, setCustomTitle] = useState<string>('');
  const [channels, setChannels] = useState<ChannelVisibility>({
    exact: true,
    rk4: true,
    rk2: true,
    euler: true,
    slopeField: true,
  });

  const maxStep = result.valid ? Math.max(0, result.rows.length - 1) : 0;
  const [visibleStep, setVisibleStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);
  const [routerLambda, setRouterLambda] = useState<number>(100);
  const [routerMu, setRouterMu] = useState<number>(0.4);

  const trajectorySvgRef = useRef<SVGSVGElement | null>(null);
  const errorSvgRef = useRef<SVGSVGElement | null>(null);
  const convergenceSvgRef = useRef<SVGSVGElement | null>(null);

  // Sincroniza el borrador cuando cambia el problema desde presets o Estación 03
  useEffect(() => {
    setDraft(config);
  }, [config]);

  // Reinicia y arranca reproducción paso a paso cuando se carga o envía un problema nuevo
  useEffect(() => {
    if (!result.valid || maxStep === 0) {
      setVisibleStep(0);
      setIsPlaying(false);
      return;
    }
    setVisibleStep(0);
    setIsPlaying(true);
    if (scopeTab === 'convergence') {
      setScopeTab('trajectories');
    }
  }, [autoPlayNonce]);

  // Asegura que visibleStep nunca exceda maxStep si cambia h en vivo
  useEffect(() => {
    setVisibleStep((prev) => Math.min(prev, maxStep));
  }, [maxStep]);

  // Avance automático por intervalo
  useEffect(() => {
    if (!isPlaying || !result.valid || maxStep === 0) return;

    const timer = window.setInterval(() => {
      setVisibleStep((prev) => {
        if (prev >= maxStep) {
          setIsPlaying(false);
          return maxStep;
        }
        const next = prev + 1;
        if (next >= maxStep) {
          setIsPlaying(false);
        }
        return next;
      });
    }, SPEED_MS[speed]);

    return () => window.clearInterval(timer);
  }, [isPlaying, speed, maxStep, result.valid]);

  const convergence = useMemo(() => {
    if (scopeTab !== 'convergence' || !result.valid) return null;
    return runConvergenceAnalysis(config);
  }, [scopeTab, config, result.valid]);

  const activePreset = presets.find((p) => p.id === config.id);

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

  const handleSubmitProblem = (e: React.FormEvent) => {
    e.preventDefault();
    onApplyConfig({ ...draft, id: draft.id || 'custom' }, true);
  };

  const handleNewExercise = () => {
    setCustomTitle('');
    setDraft({
      id: 'custom',
      indepVar: 'x',
      depVar: 'y',
      equationExpr: '',
      exactExpr: '',
      x0: 0,
      y0: 1,
      h: 0.2,
      xf: 1,
    });
  };

  const handleSaveExercise = () => {
    const testSim = runSimulation({ ...draft, id: 'custom-check' });
    if (!testSim.valid) {
      onApplyConfig({ ...draft, id: 'custom' }, false);
      return;
    }
    const newId = `custom-${Date.now()}`;
    const title = customTitle.trim() || `Ejercicio: d${draft.depVar}/d${draft.indepVar} = ${draft.equationExpr}`;
    const savedConfig: OdeConfig = { ...draft, id: newId };
    onSaveCustomPreset({
      id: newId,
      code: 'PERSONALIZADO',
      title,
      domain: 'Ejercicio Agregado',
      summary: `Problema personalizado d${draft.depVar}/d${draft.indepVar} = ${draft.equationExpr} con ${draft.depVar}(${draft.x0}) = ${draft.y0}.`,
      realWorldWhy: 'Ejercicio agregado manualmente por el usuario.',
      equationDisplay: `d${draft.depVar}/d${draft.indepVar} = ${draft.equationExpr}`,
      exactDisplay: draft.exactExpr.trim() ? `${draft.depVar}(${draft.indepVar}) = ${draft.exactExpr}` : 'Referencia numérica RK4 fina',
      unitsX: draft.indepVar,
      unitsY: draft.depVar,
      config: savedConfig,
    });
    setCustomTitle('');
  };

  const handlePlayPauseResume = () => {
    if (!result.valid || maxStep === 0) return;
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }
    if (visibleStep >= maxStep) {
      setVisibleStep(0);
    }
    setIsPlaying(true);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setVisibleStep(0);
  };

  const handleStepDelta = (delta: number) => {
    setIsPlaying(false);
    setVisibleStep((prev) => Math.min(maxStep, Math.max(0, prev + delta)));
  };

  const handleShowAll = () => {
    setIsPlaying(false);
    setVisibleStep(maxStep);
  };

  const hasInstability =
    result.valid &&
    (result.summary.euler.unstable || result.summary.rk2.unstable || result.summary.rk4.unstable);

  const clampedVisible = Math.min(visibleStep, maxStep);
  const currentRow = result.valid ? result.rows[clampedVisible] : undefined;
  const activeCalculatedStep =
    result.valid && clampedVisible > 0 ? result.steps[clampedVisible - 1] : undefined;
  const visibleRows = result.valid ? result.rows.slice(0, clampedVisible + 1) : [];

  const mainPlayLabel = isPlaying
    ? 'Pausar'
    : clampedVisible > 0 && clampedVisible < maxStep
      ? 'Reanudar'
      : 'Iniciar';

  return (
    <div className="sim-grid">
      {/* Panel izquierdo de parámetros */}
      <aside className="panel">
        <div className="panel-header">
          <span className="panel-title">PARÁMETROS</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleNewExercise}
          >
            + Nuevo ejercicio
          </button>
        </div>
        <div className="panel-body">
          <div className="field-group">
            <label className="field-label">
              <span>Caso</span>
            </label>
            <select
              className="tech-select"
              value={activePreset ? activePreset.id : 'custom'}
              onChange={(e) => {
                const found = presets.find((p) => p.id === e.target.value);
                if (found) onSelectPreset(found);
              }}
            >
              {presets.map((p) => (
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
              onClick={() => {
                setRouterLambda(100);
                setRouterMu(0.4);
                onSelectPreset(PROBLEM_PRESETS[0], 1);
              }}
            >
              Informe (t₁=1)
            </button>
            <button
              type="button"
              className={`btn btn-sm ${
                config.id === 'router-queue' && config.xf === 10 ? 'btn-active' : ''
              }`}
              onClick={() => {
                setRouterLambda(100);
                setRouterMu(0.4);
                onSelectPreset(PROBLEM_PRESETS[0], 10);
              }}
            >
              Router [0, 10]
            </button>
            <button
              type="button"
              className={`btn btn-sm ${config.id === 'board-exp' ? 'btn-active' : ''}`}
              onClick={() => onSelectPreset(PROBLEM_PRESETS[1])}
            >
              Pizarra (y&apos;=y)
            </button>
          </div>

          {config.id === 'router-queue' && (
            <div className="formula-box" style={{ marginBottom: 12 }}>
              <div className="mono" style={{ fontSize: 10.5, color: '#38e8b0', marginBottom: 6 }}>
                PARÁMETROS ROUTER (λ − μ·Q)
              </div>
              <div className="grid-2col">
                <div className="field-group" style={{ marginBottom: 4 }}>
                  <label className="field-label">
                    <span>λ llegada</span>
                    <span>{routerLambda}</span>
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={200}
                    step={5}
                    value={routerLambda}
                    onChange={(e) => {
                      const lam = Number(e.target.value);
                      setRouterLambda(lam);
                      const eq = lam / routerMu;
                      onApplyConfig(
                        {
                          ...config,
                          equationExpr: `${lam} - ${routerMu}*Q`,
                          exactExpr: `${eq} + (${config.y0} - ${eq})*exp(-${routerMu}*t)`,
                        },
                        false
                      );
                    }}
                  />
                </div>
                <div className="field-group" style={{ marginBottom: 4 }}>
                  <label className="field-label">
                    <span>μ salida</span>
                    <span>{routerMu}</span>
                  </label>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={routerMu}
                    onChange={(e) => {
                      const mu = Number(e.target.value);
                      setRouterMu(mu);
                      const eq = routerLambda / mu;
                      onApplyConfig(
                        {
                          ...config,
                          equationExpr: `${routerLambda} - ${mu}*Q`,
                          exactExpr: `${eq} + (${config.y0} - ${eq})*exp(-${mu}*t)`,
                        },
                        false
                      );
                    }}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                <span className="mono" style={{ fontSize: 10.5, color: '#9aa6b5', marginRight: 4 }}>
                  N pasos:
                </span>
                {[1, 2, 4, 5, 10, 20].map((nDiv) => {
                  const targetH = Number(((config.xf - config.x0) / nDiv).toFixed(4));
                  return (
                    <button
                      key={nDiv}
                      type="button"
                      className={`btn btn-sm ${Math.abs(config.h - targetH) < 1e-4 ? 'btn-active' : ''}`}
                      onClick={() => onApplyConfig({ ...config, h: targetH }, false)}
                    >
                      {nDiv}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmitProblem}>
            <div className="field-group">
              <label className="field-label">
                <span>Variables</span>
                <span className="btn-row" style={{ gap: 4 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${draft.indepVar === 'x' && draft.depVar === 'y' ? 'btn-active' : ''}`}
                    onClick={() => setDraft({ ...draft, id: 'custom', indepVar: 'x', depVar: 'y' })}
                  >
                    x, y
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${draft.indepVar === 't' && draft.depVar === 'y' ? 'btn-active' : ''}`}
                    onClick={() => setDraft({ ...draft, id: 'custom', indepVar: 't', depVar: 'y' })}
                  >
                    t, y
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${draft.indepVar === 't' && draft.depVar === 'Q' ? 'btn-active' : ''}`}
                    onClick={() => setDraft({ ...draft, id: 'custom', indepVar: 't', depVar: 'Q' })}
                  >
                    t, Q
                  </button>
                </span>
              </label>
            </div>

            {draft.id === 'custom' && (
              <div className="field-group">
                <label className="field-label">
                  <span>Nombre (si lo guardas)</span>
                </label>
                <input
                  type="text"
                  className="tech-input"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Ej: Ejercicio de clase #1"
                />
              </div>
            )}

            <div className="field-group">
              <label className="field-label">
                <span>d{draft.depVar}/d{draft.indepVar} = f({draft.indepVar}, {draft.depVar})</span>
              </label>
              <input
                type="text"
                className={`tech-input ${!result.valid && result.error?.startsWith('Ecuación') ? 'error' : ''}`}
                value={draft.equationExpr}
                onChange={(e) =>
                  setDraft({ ...draft, id: 'custom', equationExpr: e.target.value })
                }
                placeholder="Ej: 100 - 0.4*Q"
              />
            </div>

            <div className="field-group">
              <label className="field-label">
                <span>Exacta (opcional)</span>
              </label>
              <input
                type="text"
                className={`tech-input ${!result.valid && result.error?.startsWith('Solución') ? 'error' : ''}`}
                value={draft.exactExpr}
                onChange={(e) =>
                  setDraft({ ...draft, id: 'custom', exactExpr: e.target.value })
                }
                placeholder="Vacío = ref. numérica"
              />
            </div>

            <div className="grid-2col">
              <div className="field-group">
                <label className="field-label">
                  <span>{draft.indepVar}₀</span>
                </label>
                <input
                  type="number"
                  step="any"
                  className="tech-input"
                  value={draft.x0}
                  onChange={(e) =>
                    setDraft({ ...draft, x0: Number(e.target.value) })
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label">
                  <span>{draft.depVar}₀</span>
                </label>
                <input
                  type="number"
                  step="any"
                  className="tech-input"
                  value={draft.y0}
                  onChange={(e) =>
                    setDraft({ ...draft, y0: Number(e.target.value) })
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
                  value={draft.h}
                  onChange={(e) =>
                    setDraft({ ...draft, h: Number(e.target.value) })
                  }
                />
              </div>
              <div className="field-group">
                <label className="field-label">
                  <span>{draft.indepVar}_final</span>
                </label>
                <input
                  type="number"
                  step="any"
                  className="tech-input"
                  value={draft.xf}
                  onChange={(e) =>
                    setDraft({ ...draft, xf: Number(e.target.value) })
                  }
                />
              </div>
            </div>

            <div className="btn-row" style={{ marginBottom: 12 }}>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ flex: 1, padding: '8px 10px' }}
              >
                Simular Problema
              </button>
              <button
                type="button"
                className="btn"
                style={{ padding: '8px 10px' }}
                onClick={handleSaveExercise}
                title="Guardar este ejercicio en la pestaña Casos"
              >
                Guardar
              </button>
            </div>
          </form>

          <div className="field-group">
            <label className="field-label">
              <span>Ajuste rápido h</span>
              <span className="mono">{config.h.toFixed(2)}</span>
            </label>
            <input
              type="range"
              min={0.05}
              max={Math.max(1, Number(((config.xf - config.x0) / 2).toFixed(2)))}
              step={0.05}
              value={Math.min(Math.max(0.05, config.h), Math.max(1, (config.xf - config.x0) / 2))}
              onChange={(e) => {
                const nextH = Number(e.target.value);
                onApplyConfig({ ...config, h: nextH }, false);
              }}
            />
          </div>

          <div className="field-group">
            <label className="field-label">
              <span>Canales</span>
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
              <span>Campo de pendientes</span>
              <span>{channels.slopeField ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="btn-row" style={{ paddingTop: 6, borderTop: '1px solid #232a34' }}>
            <button
              type="button"
              className="btn"
              disabled={!result.valid}
              onClick={() => exportTableToCsv(result, config)}
            >
              CSV
            </button>
            <button
              type="button"
              className="btn"
              disabled={!result.valid}
              onClick={handleExportPng}
            >
              PNG
            </button>
          </div>
        </div>
      </aside>

      {/* Panel derecho: Osciloscopio + Reproducción + Telemetría + Tabla */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {!result.valid && (
          <div className="alert-banner">ERROR // {result.error}</div>
        )}

        {hasInstability && (
          <div className="alert-banner">
            INESTABILIDAD // Paso h = {config.h} provoca divergencia numérica.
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
                02 Error
              </button>
              <button
                type="button"
                className={`btn btn-sm ${scopeTab === 'convergence' ? 'btn-active' : ''}`}
                onClick={() => setScopeTab('convergence')}
              >
                03 Convergencia
              </button>
            </div>
            <span className="mono" style={{ fontSize: 11, color: '#7c8a9b' }}>
              {result.valid ? `N=${result.summary.totalSteps} | h=${config.h}` : 'Entrada inválida'}
            </span>
          </div>

          {/* Barra de Reproducción en vivo */}
          {result.valid && scopeTab !== 'convergence' && (
            <div className="playback-bar">
              <div className="playback-controls">
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  onClick={handlePlayPauseResume}
                  disabled={maxStep === 0}
                >
                  {mainPlayLabel}
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleReset}
                  disabled={clampedVisible === 0 && !isPlaying}
                >
                  Reiniciar
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleStepDelta(-1)}
                  disabled={clampedVisible <= 0}
                >
                  -1
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleStepDelta(1)}
                  disabled={clampedVisible >= maxStep}
                >
                  +1
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={handleShowAll}
                  disabled={clampedVisible >= maxStep}
                >
                  Todo
                </button>
              </div>

              <div className="playback-scrubber">
                <input
                  type="range"
                  min={0}
                  max={maxStep}
                  step={1}
                  value={clampedVisible}
                  onChange={(e) => {
                    setIsPlaying(false);
                    setVisibleStep(Number(e.target.value));
                  }}
                />
                <span className="mono" style={{ fontSize: 11, color: '#38e8b0', minWidth: 82, textAlign: 'right' }}>
                  Paso {clampedVisible}/{maxStep}
                </span>
              </div>

              <div className="playback-controls">
                {([0.5, 1, 2, 4] as PlaybackSpeed[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    className={`btn btn-sm ${speed === sp ? 'btn-active' : ''}`}
                    onClick={() => setSpeed(sp)}
                  >
                    {sp}×
                  </button>
                ))}
              </div>
            </div>
          )}

          {result.valid && scopeTab === 'trajectories' && (
            <TrajectoryChart
              result={result}
              indepVar={config.indepVar}
              depVar={config.depVar}
              channels={channels}
              visibleStep={clampedVisible}
              selectedStepIndex={selectedStepIndex}
              onSelectStep={(idx) => onSelectStep(idx)}
              svgRef={trajectorySvgRef}
            />
          )}

          {result.valid && scopeTab === 'error' && (
            <ErrorChart
              result={result}
              indepVar={config.indepVar}
              visibleStep={clampedVisible}
              svgRef={errorSvgRef}
            />
          )}

          {result.valid && scopeTab === 'convergence' && convergence && convergence.valid && (
            <div>
              <ConvergenceChart convergence={convergence} svgRef={convergenceSvgRef} />
              <div style={{ padding: '8px 12px', borderTop: '1px solid #1c2430', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }} className="mono">
                <span style={{ fontSize: 11, color: '#9aa6b5' }}>
                  Orden empírico: Euler={convergence.orderEuler?.toFixed(2) ?? '—'} · RK2={convergence.orderRK2?.toFixed(2) ?? '—'} · RK4={convergence.orderRK4?.toFixed(2) ?? '—'}
                </span>
              </div>
            </div>
          )}

          {/* Franja compacta del cálculo en vivo */}
          {result.valid && scopeTab !== 'convergence' && (
            <div className="live-step-strip">
              {activeCalculatedStep ? (
                <>
                  <span>
                    <strong style={{ color: '#e6edf3' }}>
                      Paso {activeCalculatedStep.index}→{activeCalculatedStep.index + 1}
                    </strong>{' '}
                    | <span style={{ color: '#ff6b6b' }}>k₁={activeCalculatedStep.rk4.k1.toFixed(3)}</span>{' '}
                    | <span style={{ color: '#f5b041' }}>k₂={activeCalculatedStep.rk4.k2.toFixed(3)}</span>{' '}
                    | <span style={{ color: '#60a5fa' }}>k₃={activeCalculatedStep.rk4.k3.toFixed(3)}</span>{' '}
                    | <span style={{ color: '#c084fc' }}>k₄={activeCalculatedStep.rk4.k4.toFixed(3)}</span>{' '}
                    → <span style={{ color: '#38e8b0', fontWeight: 600 }}>RK4={activeCalculatedStep.rk4.yNext.toFixed(4)}</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => onGoToStepByStep(activeCalculatedStep.index)}
                  >
                    Detalle →
                  </button>
                </>
              ) : (
                <span>
                  n=0 | {config.indepVar}₀={config.x0}, {config.depVar}₀={config.y0} — Listo para simular paso a paso
                </span>
              )}
            </div>
          )}
        </div>

        {/* Tarjetas de telemetría en el paso actual */}
        {result.valid && currentRow && (
          <div className="telemetry-grid">
            <div className="telemetry-card exact">
              <div className="telemetry-label">
                {result.hasClosedExact ? 'Exacta' : 'Ref'} ({config.indepVar}={currentRow.x.toFixed(2)})
              </div>
              <div className="telemetry-value">{currentRow.reference.toFixed(6)}</div>
              <div className="telemetry-sub">Paso {currentRow.n}/{maxStep}</div>
            </div>
            <div className="telemetry-card rk4">
              <div className="telemetry-label">RK4</div>
              <div className="telemetry-value" style={{ color: '#38e8b0' }}>
                {currentRow.rk4.toFixed(6)}
              </div>
              <div className="telemetry-sub">Err: {currentRow.errRK4.toFixed(6)}</div>
            </div>
            <div className="telemetry-card rk2">
              <div className="telemetry-label">RK2 (Punto Medio)</div>
              <div className="telemetry-value" style={{ color: '#f5b041' }}>
                {currentRow.rk2.toFixed(6)}
              </div>
              <div className="telemetry-sub">Err: {currentRow.errRK2.toFixed(6)}</div>
            </div>
            <div className="telemetry-card euler">
              <div className="telemetry-label">Euler</div>
              <div className="telemetry-value" style={{ color: '#ff6b6b' }}>
                {currentRow.euler.toFixed(6)}
              </div>
              <div className="telemetry-sub">Err: {currentRow.errEuler.toFixed(6)}</div>
            </div>
          </div>
        )}

        {/* Resolución algebraica estilo pizarra sincronizada con el paso activo */}
        {result.valid && result.steps.length > 0 && (
          <StepResolutionPanel
            config={config}
            step={activeCalculatedStep ?? result.steps[0]}
            rowNext={
              activeCalculatedStep
                ? result.rows[activeCalculatedStep.index + 1]
                : result.rows[1]
            }
            hasClosedExact={result.hasClosedExact}
            defaultTab="rk4"
          />
        )}

        {/* Tabla progresiva de pasos */}
        {result.valid && (
          <div className="panel">
            <div className="panel-header">
              <span className="panel-title">TABLA DE PASOS ({visibleRows.length}/{result.rows.length})</span>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={() => onGoToStepByStep(Math.max(0, clampedVisible - 1))}
              >
                Ver Paso a Paso →
              </button>
            </div>
            <div className="table-wrap" style={{ maxHeight: 280 }}>
              <table className="tech-table">
                <thead>
                  <tr>
                    <th>n</th>
                    <th>{config.indepVar}ₙ</th>
                    <th style={{ color: '#ff6b6b' }}>Euler</th>
                    <th style={{ color: '#f5b041' }}>RK2</th>
                    <th style={{ color: '#38e8b0' }}>RK4</th>
                    <th>{result.hasClosedExact ? 'Exacta' : 'Ref'}</th>
                    <th>|Err Euler|</th>
                    <th>|Err RK2|</th>
                    <th>|Err RK4|</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.map((r) => {
                    const isFront = r.n === clampedVisible;
                    return (
                      <tr
                        key={r.n}
                        className={isFront ? 'selected-row' : ''}
                        onClick={() => {
                          if (r.n > 0) onSelectStep(r.n - 1);
                        }}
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
