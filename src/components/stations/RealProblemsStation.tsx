import React, { useMemo, useState } from 'react';
import { runSimulation } from '../../core/odeSolvers';
import { PROBLEM_PRESETS, ProblemPreset, SCIENTIFIC_ARTICLES } from '../../core/presets';
import { solveSirRK4 } from '../../core/sirSolver';
import { SirChart } from '../charts/SirChart';

interface RealProblemsStationProps {
  activePresetId: string;
  onLoadPreset: (preset: ProblemPreset, goToStepByStep?: boolean) => void;
}

export const RealProblemsStation: React.FC<RealProblemsStationProps> = ({
  activePresetId,
  onLoadPreset,
}) => {
  const [sirBeta, setSirBeta] = useState<number>(0.42);
  const [sirInitInf, setSirInitInf] = useState<number>(2500);

  const sirResult = useMemo(
    () =>
      solveSirRK4({
        population: 10135105,
        initialInfected: sirInitInf,
        initialRecovered: 0,
        betaPerCapita: sirBeta,
        gamma: 0.003861,
        weeks: 37,
        h: 1,
      }),
    [sirBeta, sirInitInf]
  );

  const precomputed = useMemo(() => {
    return PROBLEM_PRESETS.map((preset) => ({
      preset,
      sim: runSimulation(preset.config),
    }));
  }, []);

  const sirLast = sirResult.points[sirResult.points.length - 1];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Sección de Artículos Científicos (Diapositivas 17 y 18) */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">ARTÍCULOS DE LA EXPOSICIÓN (PARTE 4)</span>
          <span className="mono" style={{ fontSize: 11, color: '#38e8b0' }}>
            Aplicaciones reales con RK4
          </span>
        </div>
        <div className="panel-body">
          <div className="grid-2col" style={{ marginBottom: 14 }}>
            {SCIENTIFIC_ARTICLES.map((art) => (
              <div key={art.id} className="panel" style={{ background: '#0c1015' }}>
                <div className="panel-header">
                  <span className="panel-title" style={{ color: '#38e8b0' }}>
                    {art.tag}
                  </span>
                  <span className="mono" style={{ fontSize: 10.5, color: '#657282' }}>
                    {art.venue}
                  </span>
                </div>
                <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 14.5, color: '#e6edf3' }}>{art.title}</h3>
                  <div className="mono" style={{ fontSize: 11, color: '#9aa6b5' }}>
                    {art.authorsYear}
                  </div>
                  <div className="formula-box" style={{ marginBottom: 0 }}>
                    <div><strong>Modelo:</strong> {art.equation}</div>
                  </div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                    <strong>Problema:</strong> {art.problem}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#cbd5e1' }}>
                    <strong>Método:</strong> {art.methodUsed}
                  </div>
                  <div style={{ fontSize: 12.5, color: '#38e8b0' }}>
                    <strong>Resultado:</strong> {art.keyResult}
                  </div>
                  {art.id === 'liu-2003-ip' && (
                    <div className="btn-row" style={{ marginTop: 4 }}>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => onLoadPreset(PROBLEM_PRESETS[0], false)}
                      >
                        Simular Cola Router
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Mini-simulador interactivo del Artículo 2: Modelo SIR con RK4 */}
          <div className="panel" style={{ background: '#0c1015' }}>
            <div className="panel-header">
              <span className="panel-title">
                SIMULADOR SIR CON RK4 (ARTÍCULO 2 · N = 10,135,105 · γ = 0.003861 · 37 SEMANAS)
              </span>
              <span className="mono" style={{ fontSize: 11, color: '#ff6b6b' }}>
                Pico I(t): {Math.round(sirResult.peakInfected).toLocaleString('es-PE')} (sem {sirResult.peakWeek})
              </span>
            </div>
            <div className="panel-body">
              <div className="step-layout">
                <div className="scope-screen">
                  <SirChart points={sirResult.points} population={10135105} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="grid-2col">
                    <div className="field-group" style={{ marginBottom: 0 }}>
                      <label className="field-label">
                        <span>Tasa infección β</span>
                        <span className="mono">{sirBeta.toFixed(2)}</span>
                      </label>
                      <input
                        type="range"
                        min={0.1}
                        max={0.9}
                        step={0.02}
                        value={sirBeta}
                        onChange={(e) => setSirBeta(Number(e.target.value))}
                      />
                    </div>
                    <div className="field-group" style={{ marginBottom: 0 }}>
                      <label className="field-label">
                        <span>Infectados iniciales I₀</span>
                        <span className="mono">{sirInitInf}</span>
                      </label>
                      <input
                        type="range"
                        min={500}
                        max={50000}
                        step={500}
                        value={sirInitInf}
                        onChange={(e) => setSirInitInf(Number(e.target.value))}
                      />
                    </div>
                  </div>

                  {sirResult.firstStepSlopes && (
                    <div className="formula-box" style={{ marginBottom: 0 }}>
                      <div className="mono" style={{ fontSize: 11, color: '#38e8b0', marginBottom: 4 }}>
                        PENDIENTES VECTORIALES RK4 EN SEMANA 0→1 (dS, dI, dR):
                      </div>
                      <div style={{ fontSize: 11.5 }}>
                        k₁ = ({sirResult.firstStepSlopes.k1[0].toFixed(1)}, {sirResult.firstStepSlopes.k1[1].toFixed(1)}, {sirResult.firstStepSlopes.k1[2].toFixed(1)})
                      </div>
                      <div style={{ fontSize: 11.5 }}>
                        k₂ = ({sirResult.firstStepSlopes.k2[0].toFixed(1)}, {sirResult.firstStepSlopes.k2[1].toFixed(1)}, {sirResult.firstStepSlopes.k2[2].toFixed(1)})
                      </div>
                      <div style={{ fontSize: 11.5 }}>
                        k₃ = ({sirResult.firstStepSlopes.k3[0].toFixed(1)}, {sirResult.firstStepSlopes.k3[1].toFixed(1)}, {sirResult.firstStepSlopes.k3[2].toFixed(1)})
                      </div>
                      <div style={{ fontSize: 11.5 }}>
                        k₄ = ({sirResult.firstStepSlopes.k4[0].toFixed(1)}, {sirResult.firstStepSlopes.k4[1].toFixed(1)}, {sirResult.firstStepSlopes.k4[2].toFixed(1)})
                      </div>
                    </div>
                  )}

                  <div className="telemetry-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
                    <div className="telemetry-card" style={{ borderTopColor: '#60a5fa' }}>
                      <div className="telemetry-label">S(37)</div>
                      <div className="telemetry-value" style={{ fontSize: 15 }}>
                        {Math.round(sirLast.S).toLocaleString('es-PE')}
                      </div>
                    </div>
                    <div className="telemetry-card euler">
                      <div className="telemetry-label">I(37)</div>
                      <div className="telemetry-value" style={{ fontSize: 15, color: '#ff6b6b' }}>
                        {Math.round(sirLast.I).toLocaleString('es-PE')}
                      </div>
                    </div>
                    <div className="telemetry-card rk4">
                      <div className="telemetry-label">R(37)</div>
                      <div className="telemetry-value" style={{ fontSize: 15, color: '#38e8b0' }}>
                        {Math.round(sirLast.R).toLocaleString('es-PE')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Catálogo de 6 Casos de EDO (incluye Router, Pizarra y'=y, CPU, Logístico, RC y No Integrable) */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">CASOS DE EDO PARA SIMULAR PASO A PASO</span>
          <span className="mono" style={{ fontSize: 11, color: '#9aa6b5' }}>
            {PROBLEM_PRESETS.length} modelos cargables
          </span>
        </div>
      </div>

      <div className="problems-grid">
        {precomputed.map(({ preset, sim }) => {
          const isCurrent = preset.id === activePresetId;
          return (
            <article
              key={preset.id}
              className={`problem-card ${isCurrent ? 'active-preset' : ''}`}
            >
              <div>
                <div className="panel-header">
                  <span className="panel-title" style={{ color: isCurrent ? '#38e8b0' : '#9aa6b5' }}>
                    {preset.code}
                  </span>
                  <span className="mono" style={{ fontSize: 11, color: '#657282' }}>
                    {preset.domain}
                  </span>
                </div>
                <div className="panel-body">
                  <h3 style={{ margin: '0 0 8px', fontSize: 15.5, color: '#e6edf3' }}>
                    {preset.title}
                  </h3>
                  <p style={{ margin: '0 0 10px', fontSize: 13, color: '#9aa6b5' }}>
                    {preset.summary}
                  </p>

                  <div className="formula-box" style={{ marginBottom: 10 }}>
                    <div>
                      <strong>EDO:</strong> {preset.equationDisplay} |{' '}
                      {preset.config.depVar}({preset.config.x0}) = {preset.config.y0}
                    </div>
                    <div style={{ color: '#9aa6b5', fontSize: 11.5 }}>
                      {preset.exactDisplay}
                    </div>
                    <div style={{ color: '#657282', fontSize: 11.5 }}>
                      h = {preset.config.h} | [{preset.config.x0}, {preset.config.xf}]
                    </div>
                  </div>

                  {sim.valid && (
                    <div className="table-wrap" style={{ marginBottom: 12 }}>
                      <table className="tech-table">
                        <thead>
                          <tr>
                            <th>Método</th>
                            <th>Valor final</th>
                            <th>Error abs.</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td style={{ color: '#ff6b6b' }}>Euler</td>
                            <td>{sim.summary.euler.finalValue.toFixed(4)}</td>
                            <td>{sim.summary.euler.absError.toFixed(4)}</td>
                          </tr>
                          <tr>
                            <td style={{ color: '#f5b041' }}>RK2</td>
                            <td>{sim.summary.rk2.finalValue.toFixed(4)}</td>
                            <td>{sim.summary.rk2.absError.toFixed(4)}</td>
                          </tr>
                          <tr>
                            <td style={{ color: '#38e8b0' }}>RK4</td>
                            <td style={{ fontWeight: 600 }}>{sim.summary.rk4.finalValue.toFixed(4)}</td>
                            <td style={{ color: '#38e8b0' }}>{sim.summary.rk4.absError.toFixed(6)}</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>

              <div className="panel-body" style={{ paddingTop: 0 }}>
                <div className="btn-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onLoadPreset(preset, false)}
                  >
                    Simular en vivo
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => onLoadPreset(preset, true)}
                  >
                    Ver Paso a Paso
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
