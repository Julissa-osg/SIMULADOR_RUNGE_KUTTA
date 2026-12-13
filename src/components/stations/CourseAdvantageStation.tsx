import React, { useMemo, useState } from 'react';
import { runSimpsonEquivalence } from '../../core/convergence';
import { COURSE_TOPICS } from '../../core/presets';

export const CourseAdvantageStation: React.FC = () => {
  const [selectedIdx, setSelectedIdx] = useState<number>(6); // Inicia destacando Tema 7 (Integración)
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
      {/* Bloque A: Matriz interactiva de los 8 temas de la pizarra */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">04 // VENTAJA DE RUNGE-KUTTA FRENTE A LOS 8 TEMAS DEL CURSO</span>
          <span className="mono" style={{ fontSize: 11, color: '#9aa6b5' }}>
            Basado en el sílabo de pizarra (Temas 01–08)
          </span>
        </div>
        <div className="panel-body">
          <div className="course-layout">
            <div>
              {COURSE_TOPICS.map((topic, idx) => (
                <button
                  key={topic.number}
                  type="button"
                  className={`topic-item ${selectedIdx === idx ? 'active' : ''}`}
                  onClick={() => setSelectedIdx(idx)}
                >
                  <div>
                    <div className="mono" style={{ fontSize: 11, color: topic.number === '08' ? '#38e8b0' : '#657282' }}>
                      TEMA {topic.number} · Ex {topic.dateEx} / Ev {topic.dateEv}
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#e6edf3' }}>
                      {topic.name}
                    </div>
                  </div>
                  <span className="mono" style={{ fontSize: 11, color: '#9aa6b5' }}>
                    {selectedIdx === idx ? 'ACTIVO' : 'VER'}
                  </span>
                </button>
              ))}
            </div>

            <div className="panel" style={{ background: '#0c1015' }}>
              <div className="panel-header">
                <span className="panel-title">
                  CONTRASTE TÉCNICO // TEMA {selectedTopic.number}: {selectedTopic.name}
                </span>
                <span className="mono" style={{ fontSize: 11, color: '#657282' }}>
                  Ex: {selectedTopic.dateEx} · Ev: {selectedTopic.dateEv}
                </span>
              </div>
              <div className="panel-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="formula-box" style={{ borderLeftColor: '#9aa6b5', marginBottom: 0 }}>
                  <div className="mono" style={{ fontSize: 11, color: '#9aa6b5' }}>QUÉ PROBLEMA RESUELVE</div>
                  <div>{selectedTopic.solvesWhat}</div>
                </div>
                <div className="formula-box" style={{ borderLeftColor: '#f5b041', marginBottom: 0 }}>
                  <div className="mono" style={{ fontSize: 11, color: '#f5b041' }}>REQUISITO / ENTRADA</div>
                  <div>{selectedTopic.requiresWhat}</div>
                </div>
                <div className="formula-box" style={{ borderLeftColor: '#ff6b6b', marginBottom: 0 }}>
                  <div className="mono" style={{ fontSize: 11, color: '#ff6b6b' }}>POR QUÉ NO BASTA EN SISTEMAS DINÁMICOS</div>
                  <div>{selectedTopic.limitationForDynamicSystems}</div>
                </div>
                <div className="formula-box" style={{ borderLeftColor: '#38e8b0', marginBottom: 0 }}>
                  <div className="mono" style={{ fontSize: 11, color: '#38e8b0' }}>VENTAJA DECISIVA DE RUNGE-KUTTA (TEMA 08)</div>
                  <div>{selectedTopic.rkAdvantage}</div>
                </div>
                <div className="formula-box" style={{ borderLeftColor: '#60a5fa', marginBottom: 0 }}>
                  <div className="mono" style={{ fontSize: 11, color: '#60a5fa' }}>CÓMO SE COMPLEMENTAN EN INGENIERÍA</div>
                  <div>{selectedTopic.synergyWithRK}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bloque B: Demostración en vivo del puente Integración Numérica (Tema 7) -> RK4 (Tema 8) */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">LABORATORIO EN VIVO // PUENTE TEMA 07 (SIMPSON 1/3) → TEMA 08 (RK4)</span>
          <span className="mono" style={{ fontSize: 11, color: '#38e8b0' }}>
            Cuando dy/dx = g(x) no depende de y
          </span>
        </div>
        <div className="panel-body">
          <p style={{ margin: '0 0 12px', color: '#9aa6b5', fontSize: 13 }}>
            La integración numérica (Tema 7) solo resuelve <span className="mono">y&apos; = g(x)</span>. En ese caso particular, las pendientes intermedias de RK4 (<span className="mono">k₂ = k₃</span>) se reducen exactamente a la fórmula de <strong>Simpson 1/3</strong> con pesos <span className="mono">(1, 4, 1)/6</span>. Cuando aparece <span className="mono">y</span> en el lado derecho, Simpson ya no aplica y RK4 toma el relevo.
          </p>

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
                <div className="telemetry-label">Simpson 1/3 Compuesto (Tema 07)</div>
                <div className="telemetry-value">{bridgeResult.simpsonValue.toFixed(10)}</div>
                <div className="telemetry-sub">h = {bridgeResult.h.toFixed(4)}</div>
              </div>
              <div className="telemetry-card rk4">
                <div className="telemetry-label">RK4 sobre y&apos; = g(x) (Tema 08)</div>
                <div className="telemetry-value" style={{ color: '#38e8b0' }}>
                  {bridgeResult.rk4Value.toFixed(10)}
                </div>
                <div className="telemetry-sub">Misma precisión sin fórmula cerrada</div>
              </div>
              <div className="telemetry-card rk2">
                <div className="telemetry-label">Diferencia |Simpson - RK4|</div>
                <div className="telemetry-value" style={{ color: '#f5b041' }}>
                  {bridgeResult.difference.toExponential(2)}
                </div>
                <div className="telemetry-sub">Identidad matemática exacta</div>
              </div>
            </div>
          ) : (
            <div className="alert-banner">{bridgeResult.error}</div>
          )}
        </div>
      </div>

      {/* Bloque C: Conclusiones técnicas (Sección 7 del informe) */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">CONCLUSIONES DE INGENIERÍA (SECCIÓN 7 DEL INFORME)</span>
        </div>
        <div className="panel-body">
          <div className="grid-2col">
            <div className="formula-box" style={{ marginBottom: 0 }}>
              <strong>1. Equilibrio precisión / costo computacional:</strong> Con solo 4 evaluaciones de f(x, y) por paso, RK4 alcanza error global O(h⁴). En el problema del router (h = 1, t = 1), reduce el error absoluto de 14.064009 (Euler) a 0.015991 (879× más preciso).
            </div>
            <div className="formula-box" style={{ marginBottom: 0, borderLeftColor: '#60a5fa' }}>
              <strong>2. Cero derivadas analíticas de orden superior:</strong> A diferencia de las series de Taylor o Newton-Raphson, Runge-Kutta no requiere derivar simbólicamente f(x, y), lo que facilita su programación genérica en simuladores.
            </div>
            <div className="formula-box" style={{ marginBottom: 0, borderLeftColor: '#f5b041' }}>
              <strong>3. Control del paso h y estabilidad:</strong> Como advierte la Sección 3.5 del informe, RK4 no es incondicionalmente estable; elegir un paso h demasiado grande puede generar oscilaciones o divergencia.
            </div>
            <div className="formula-box" style={{ marginBottom: 0, borderLeftColor: '#c084fc' }}>
              <strong>4. Cierre integrador del curso:</strong> Mientras los temas 1–7 resuelven problemas estáticos (tablas, matrices, raíces o áreas), Runge-Kutta modela la evolución continua en el tiempo de sistemas reales de redes, hardware y software.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
