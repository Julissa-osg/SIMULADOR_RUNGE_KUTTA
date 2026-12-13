import React, { useMemo } from 'react';
import { runSimulation } from '../../core/odeSolvers';
import { PROBLEM_PRESETS, ProblemPreset } from '../../core/presets';

interface RealProblemsStationProps {
  activePresetId: string;
  onLoadPreset: (preset: ProblemPreset, goToStepByStep?: boolean) => void;
}

export const RealProblemsStation: React.FC<RealProblemsStationProps> = ({
  activePresetId,
  onLoadPreset,
}) => {
  const precomputed = useMemo(() => {
    return PROBLEM_PRESETS.map((preset) => ({
      preset,
      sim: runSimulation(preset.config),
    }));
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">03 // APLICACIONES REALES EN INGENIERÍA Y CIENCIAS</span>
          <span className="mono" style={{ fontSize: 11, color: '#9aa6b5' }}>
            5 modelos dinámicos listos para cargar en el osciloscopio
          </span>
        </div>
        <div className="panel-body">
          <p style={{ margin: 0, color: '#9aa6b5', fontSize: 13.5 }}>
            Los problemas reales rara vez consisten en números estáticos: describen cómo cambia una cola de red, la temperatura de un procesador, el crecimiento de usuarios o el voltaje de un circuito. Selecciona cualquier caso para analizarlo con Euler, RK2 y RK4.
          </p>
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
                      h = {preset.config.h} | rango [{preset.config.x0}, {preset.config.xf}] | unidades:{' '}
                      {preset.unitsX} vs {preset.unitsY}
                    </div>
                  </div>

                  <p style={{ margin: '0 0 12px', fontSize: 12.5, color: '#cbd5e1' }}>
                    <strong>Relevancia práctica:</strong> {preset.realWorldWhy}
                  </p>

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
                    Cargar en Simulador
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
