import React, { useState } from 'react';
import { IterationRow, OdeConfig, StepDetail } from '../core/odeSolvers';
import { fmtNum, fmtSignedTerm } from '../core/stepFormatter';

export type MethodTab = 'rk4' | 'rk2' | 'euler' | 'compare';

interface StepResolutionPanelProps {
  config: OdeConfig;
  step: StepDetail;
  rowNext: IterationRow;
  hasClosedExact: boolean;
  defaultTab?: MethodTab;
}

export const StepResolutionPanel: React.FC<StepResolutionPanelProps> = ({
  config,
  step,
  rowNext,
  hasClosedExact,
  defaultTab = 'rk4',
}) => {
  const [tab, setTab] = useState<MethodTab>(defaultTab);

  const iv = config.indepVar;
  const dv = config.depVar;
  const h = step.hUsed;
  const halfH = h / 2;
  const idx = step.index;

  const { rk4, rk2, euler } = step;
  const delta1 = halfH * rk4.k1;
  const delta2 = halfH * rk4.k2;
  const delta3 = h * rk4.k3;
  const weightedSum = rk4.k1 + 2 * rk4.k2 + 2 * rk4.k3 + rk4.k4;

  const maxErr = Math.max(rowNext.errEuler, rowNext.errRK2, rowNext.errRK4, 1e-8);
  const logBarWidth = (err: number) => {
    const val = Math.max(err, 1e-9);
    const pct = ((Math.log10(val) + 9) / (Math.log10(maxErr) + 9)) * 100;
    return Math.max(3, Math.min(100, pct));
  };

  return (
    <div className="panel">
      <div className="panel-header" style={{ flexWrap: 'wrap', gap: 8 }}>
        <span className="panel-title">
          RESOLUCIÓN PASO n={idx} ({iv} = {fmtNum(step.x)} → {fmtNum(step.xNext)})
        </span>
        <div className="btn-row">
          <button
            type="button"
            className={`btn btn-sm ${tab === 'rk4' ? 'btn-active' : ''}`}
            onClick={() => setTab('rk4')}
          >
            RK4 (k₁..k₄)
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'rk2' ? 'btn-active' : ''}`}
            onClick={() => setTab('rk2')}
          >
            RK2
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'euler' ? 'btn-active' : ''}`}
            onClick={() => setTab('euler')}
          >
            Euler
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tab === 'compare' ? 'btn-active' : ''}`}
            onClick={() => setTab('compare')}
          >
            4 Métodos + Error
          </button>
        </div>
      </div>

      <div className="panel-body">
        <div className="formula-box" style={{ marginBottom: 10 }}>
          <div>
            <strong>Ecuación diferencial:</strong> {dv}&apos; = f({iv}, {dv}) ={' '}
            <span style={{ color: '#38e8b0' }}>{config.equationExpr}</span>
          </div>
          <div style={{ color: '#9aa6b5' }}>
            Paso {idx}: {iv}_{idx} = {fmtNum(step.x)}, h = {fmtNum(h)} (h/2 = {fmtNum(halfH)}) |{' '}
            Euler: {dv}_{idx}={fmtNum(step.yEuler)} · RK2: {dv}_{idx}={fmtNum(step.yRK2)} · RK4: {dv}_{idx}={fmtNum(step.yRK4)}
          </div>
        </div>

        {tab === 'rk4' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="formula-box k1" style={{ marginBottom: 0 }}>
              <div><strong>1. Cálculo de k₁ (pendiente al inicio del intervalo):</strong></div>
              <div style={{ color: '#9aa6b5' }}>k₁ = f({iv}ₙ, {dv}ₙ)</div>
              <div>
                k₁ = f({fmtNum(step.x)}, {fmtNum(step.yRK4)}) ={' '}
                <strong style={{ color: '#ff6b6b' }}>{fmtNum(rk4.k1)}</strong>
              </div>
            </div>

            <div className="formula-box k2" style={{ marginBottom: 0 }}>
              <div><strong>2. Cálculo de k₂ (primera pendiente en el punto medio):</strong></div>
              <div style={{ color: '#9aa6b5' }}>
                k₂ = f({iv}ₙ + h/2, {dv}ₙ + (h/2)·k₁)
              </div>
              <div>
                k₂ = f({fmtNum(step.x)} + {fmtNum(halfH)}, {fmtNum(step.yRK4)} + ({fmtNum(halfH)})({fmtNum(rk4.k1)})) = f({fmtNum(rk4.xMid)}, {fmtNum(step.yRK4)} + {fmtSignedTerm(delta1)}) = f({fmtNum(rk4.xMid)}, {fmtNum(rk4.yMid1)})
              </div>
              <div>
                Evaluando f({fmtNum(rk4.xMid)}, {fmtNum(rk4.yMid1)}):{' '}
                <strong style={{ color: '#f5b041' }}>k₂ = {fmtNum(rk4.k2)}</strong>
              </div>
            </div>

            <div className="formula-box k3" style={{ marginBottom: 0 }}>
              <div><strong>3. Cálculo de k₃ (segunda pendiente corregida en el punto medio):</strong></div>
              <div style={{ color: '#9aa6b5' }}>
                k₃ = f({iv}ₙ + h/2, {dv}ₙ + (h/2)·k₂)
              </div>
              <div>
                k₃ = f({fmtNum(step.x)} + {fmtNum(halfH)}, {fmtNum(step.yRK4)} + ({fmtNum(halfH)})({fmtNum(rk4.k2)})) = f({fmtNum(rk4.xMid)}, {fmtNum(step.yRK4)} + {fmtSignedTerm(delta2)}) = f({fmtNum(rk4.xMid)}, {fmtNum(rk4.yMid2)})
              </div>
              <div>
                Evaluando f({fmtNum(rk4.xMid)}, {fmtNum(rk4.yMid2)}):{' '}
                <strong style={{ color: '#60a5fa' }}>k₃ = {fmtNum(rk4.k3)}</strong>
              </div>
            </div>

            <div className="formula-box k4" style={{ marginBottom: 0 }}>
              <div><strong>4. Cálculo de k₄ (pendiente al final del intervalo):</strong></div>
              <div style={{ color: '#9aa6b5' }}>
                k₄ = f({iv}ₙ + h, {dv}ₙ + h·k₃)
              </div>
              <div>
                k₄ = f({fmtNum(step.x)} + {fmtNum(h)}, {fmtNum(step.yRK4)} + ({fmtNum(h)})({fmtNum(rk4.k3)})) = f({fmtNum(rk4.xEnd)}, {fmtNum(step.yRK4)} + {fmtSignedTerm(delta3)}) = f({fmtNum(rk4.xEnd)}, {fmtNum(rk4.yEnd)})
              </div>
              <div>
                Evaluando f({fmtNum(rk4.xEnd)}, {fmtNum(rk4.yEnd)}):{' '}
                <strong style={{ color: '#c084fc' }}>k₄ = {fmtNum(rk4.k4)}</strong>
              </div>
            </div>

            <div className="formula-box final" style={{ marginBottom: 0 }}>
              <div><strong>5. Promedio ponderado para {dv}_{idx + 1} ≈ {dv}({fmtNum(step.xNext)}):</strong></div>
              <div style={{ color: '#9aa6b5' }}>
                {dv}ₙ₊₁ = {dv}ₙ + (h/6)·(k₁ + 2k₂ + 2k₃ + k₄)
              </div>
              <div>
                {dv}_{idx + 1} = {fmtNum(step.yRK4)} + ({fmtNum(h)}/6)·({fmtNum(rk4.k1)} + 2({fmtNum(rk4.k2)}) + 2({fmtNum(rk4.k3)}) + {fmtNum(rk4.k4)})
              </div>
              <div>
                {dv}_{idx + 1} = {fmtNum(step.yRK4)} + ({fmtNum(h)}/6)·({fmtNum(weightedSum)}) ={' '}
                <strong style={{ color: '#38e8b0', fontSize: 14 }}>
                  {fmtNum(rk4.yNext)}
                </strong>
              </div>
            </div>
          </div>
        )}

        {tab === 'rk2' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="formula-box k1" style={{ marginBottom: 0 }}>
              <div><strong>1. Primera pendiente (inicio del intervalo):</strong></div>
              <div>
                k₁ = f({fmtNum(step.x)}, {fmtNum(step.yRK2)}) ={' '}
                <strong style={{ color: '#ff6b6b' }}>{fmtNum(rk2.k1)}</strong>
              </div>
            </div>
            <div className="formula-box k2" style={{ marginBottom: 0 }}>
              <div><strong>2. Segunda pendiente (punto medio):</strong></div>
              <div style={{ color: '#9aa6b5' }}>k₂ = f({iv}ₙ + h/2, {dv}ₙ + (h/2)·k₁)</div>
              <div>
                k₂ = f({fmtNum(rk2.xMid)}, {fmtNum(step.yRK2)} + ({fmtNum(halfH)})({fmtNum(rk2.k1)})) = f({fmtNum(rk2.xMid)}, {fmtNum(rk2.yMid)}) ={' '}
                <strong style={{ color: '#f5b041' }}>{fmtNum(rk2.k2)}</strong>
              </div>
            </div>
            <div className="formula-box final" style={{ marginBottom: 0, borderLeftColor: '#f5b041' }}>
              <div><strong>3. Actualización RK2:</strong></div>
              <div style={{ color: '#9aa6b5' }}>{dv}ₙ₊₁ = {dv}ₙ + h·k₂</div>
              <div>
                {dv}_{idx + 1} = {fmtNum(step.yRK2)} + ({fmtNum(h)})({fmtNum(rk2.k2)}) ={' '}
                <strong style={{ color: '#f5b041', fontSize: 14 }}>{fmtNum(rk2.yNext)}</strong>
              </div>
            </div>
          </div>
        )}

        {tab === 'euler' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="formula-box k1" style={{ marginBottom: 0 }}>
              <div><strong>1. Pendiente en el punto actual:</strong></div>
              <div style={{ color: '#9aa6b5' }}>k₁ = f({iv}ₙ, {dv}ₙ)</div>
              <div>
                k₁ = f({fmtNum(step.x)}, {fmtNum(step.yEuler)}) ={' '}
                <strong style={{ color: '#ff6b6b' }}>{fmtNum(euler.k1)}</strong>
              </div>
            </div>
            <div className="formula-box final" style={{ marginBottom: 0, borderLeftColor: '#ff6b6b' }}>
              <div><strong>2. Actualización Euler (tangente recta):</strong></div>
              <div style={{ color: '#9aa6b5' }}>{dv}ₙ₊₁ = {dv}ₙ + h·k₁</div>
              <div>
                {dv}_{idx + 1} = {fmtNum(step.yEuler)} + ({fmtNum(h)})({fmtNum(euler.k1)}) ={' '}
                <strong style={{ color: '#ff6b6b', fontSize: 14 }}>{fmtNum(euler.yNext)}</strong>
              </div>
            </div>
          </div>
        )}

        {tab === 'compare' && (
          <div className="table-wrap">
            <table className="tech-table">
              <thead>
                <tr>
                  <th>Método</th>
                  <th>Pendientes</th>
                  <th>{dv}({fmtNum(step.xNext)})</th>
                  <th>Error abs.</th>
                  <th style={{ width: '32%', textAlign: 'left' }}>Error (escala log)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style={{ color: '#ff6b6b' }}>Euler</td>
                  <td>1 · O(h)</td>
                  <td style={{ color: '#ff6b6b' }}>{rowNext.euler.toFixed(6)}</td>
                  <td>{rowNext.errEuler.toFixed(6)}</td>
                  <td>
                    <div style={{ background: '#171e28', height: 10, borderRadius: 2 }}>
                      <div
                        style={{
                          width: `${logBarWidth(rowNext.errEuler)}%`,
                          height: '100%',
                          background: '#ff6b6b',
                          borderRadius: 2,
                        }}
                      />
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style={{ color: '#f5b041' }}>RK2 (Punto Medio)</td>
                  <td>2 · O(h²)</td>
                  <td style={{ color: '#f5b041' }}>{rowNext.rk2.toFixed(6)}</td>
                  <td>{rowNext.errRK2.toFixed(6)}</td>
                  <td>
                    <div style={{ background: '#171e28', height: 10, borderRadius: 2 }}>
                      <div
                        style={{
                          width: `${logBarWidth(rowNext.errRK2)}%`,
                          height: '100%',
                          background: '#f5b041',
                          borderRadius: 2,
                        }}
                      />
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style={{ color: '#38e8b0', fontWeight: 600 }}>RK4</td>
                  <td>4 · O(h⁴)</td>
                  <td style={{ color: '#38e8b0', fontWeight: 600 }}>{rowNext.rk4.toFixed(6)}</td>
                  <td style={{ color: '#38e8b0' }}>{rowNext.errRK4.toFixed(6)}</td>
                  <td>
                    <div style={{ background: '#171e28', height: 10, borderRadius: 2 }}>
                      <div
                        style={{
                          width: `${logBarWidth(rowNext.errRK4)}%`,
                          height: '100%',
                          background: '#38e8b0',
                          borderRadius: 2,
                        }}
                      />
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style={{ color: '#f1f5f9' }}>
                    {hasClosedExact ? 'Exacta' : 'Ref. RK4 fina'}
                  </td>
                  <td>—</td>
                  <td style={{ color: '#f1f5f9', fontWeight: 600 }}>{rowNext.reference.toFixed(6)}</td>
                  <td>0.000000</td>
                  <td style={{ textAlign: 'left', color: '#657282' }}>Referencia</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
