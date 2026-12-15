import React, { useMemo, useState } from 'react';
import { runSimpsonEquivalence } from '../../core/convergence';
import { COURSE_TOPICS } from '../../core/presets';
import { CoursePerformanceChart } from '../charts/CoursePerformanceChart';

export const CourseAdvantageStation: React.FC = () => {
  const [selectedIdx, setSelectedIdx] = useState<number>(7); // Destaca Tema 08 (Runge-Kutta)
  const [bridgeExpr, setBridgeExpr] = useState('sin(x) + 0.5*x^2');
  const [bridgeA, setBridgeA] = useState(0);
  const [bridgeB, setBridgeB] = useState(3);
  const [bridgeSteps, setBridgeSteps] = useState(12);

  const selectedTopic = COURSE_TOPICS[selectedIdx];

  const bridgeResult = useMemo(
    () => runSimpsonEquivalence(bridgeExpr, bridgeA, bridgeB, bridgeSteps),
    [bridgeExpr, bridgeA, bridgeB, bridgeSteps]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Bloque A: Gráfica de rendimiento frente a los 8 temas del curso */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">RENDIMIENTO FRENTE A LOS 8 TEMAS DEL CURSO</span>
          <span className="mono" style={{ fontSize: 11, color: '#38e8b0' }}>
            Clic en una barra para comparar
          </span>
        </div>
        <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <CoursePerformanceChart
            topics={COURSE_TOPICS}
            selectedIndex={selectedIdx}
            onSelectIndex={setSelectedIdx}
          />

          <div className="formula-box" style={{ marginBottom: 0 }}>
            <div>
              <strong>Tema {selectedTopic.number} — {selectedTopic.name}:</strong>{' '}
              <span style={{ color: '#9aa6b5' }}>{selectedTopic.solvesWhat}</span>
            </div>
            <div style={{ marginTop: 4, color: '#38e8b0' }}>
              <strong>Ventaja RK4:</strong> {selectedTopic.shortContrast}
            </div>
          </div>
        </div>
      </div>

      {/* Bloque B: Demostración en vivo del puente Integración Numérica (Tema 7) -> RK4 (Tema 8) */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">PUENTE TEMA 07 (SIMPSON 1/3) → TEMA 08 (RK4)</span>
          <span className="mono" style={{ fontSize: 11, color: '#38e8b0' }}>
            Cuando dy/dx = g(x) no depende de y
          </span>
        </div>
        <div className="panel-body">
          <div className="grid-4col" style={{ marginBottom: 12 }}>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label"><span>g(x)</span></label>
              <input
                type="text"
                className="tech-input"
                value={bridgeExpr}
                onChange={(e) => setBridgeExpr(e.target.value)}
              />
            </div>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label"><span>Límite a</span></label>
              <input
                type="number"
                className="tech-input"
                value={bridgeA}
                onChange={(e) => setBridgeA(Number(e.target.value))}
              />
            </div>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label"><span>Límite b</span></label>
              <input
                type="number"
                className="tech-input"
                value={bridgeB}
                onChange={(e) => setBridgeB(Number(e.target.value))}
              />
            </div>
            <div className="field-group" style={{ marginBottom: 0 }}>
              <label className="field-label"><span>Pasos N</span></label>
              <input
                type="number"
                min={1}
                max={200}
                className="tech-input"
                value={bridgeSteps}
                onChange={(e) => setBridgeSteps(Math.max(1, Number(e.target.value)))}
              />
            </div>
          </div>

          {bridgeResult.valid ? (
            <div className="telemetry-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginTop: 0 }}>
              <div className="telemetry-card exact">
                <div className="telemetry-label">Simpson 1/3 (Tema 07)</div>
                <div className="telemetry-value">{bridgeResult.simpsonValue.toFixed(10)}</div>
                <div className="telemetry-sub">h = {bridgeResult.h.toFixed(4)}</div>
              </div>
              <div className="telemetry-card rk4">
                <div className="telemetry-label">RK4 sobre y&apos; = g(x)</div>
                <div className="telemetry-value" style={{ color: '#38e8b0' }}>
                  {bridgeResult.rk4Value.toFixed(10)}
                </div>
                <div className="telemetry-sub">Mismo resultado</div>
              </div>
              <div className="telemetry-card rk2">
                <div className="telemetry-label">|Simpson − RK4|</div>
                <div className="telemetry-value" style={{ color: '#f5b041' }}>
                  {bridgeResult.difference.toExponential(2)}
                </div>
                <div className="telemetry-sub">Identidad exacta</div>
              </div>
            </div>
          ) : (
            <div className="alert-banner">{bridgeResult.error}</div>
          )}
        </div>
      </div>
    </div>
  );
};
