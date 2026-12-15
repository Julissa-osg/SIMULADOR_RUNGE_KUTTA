import { describe, expect, it } from 'vitest';
import { runConvergenceAnalysis, runSimpsonEquivalence } from '../convergence';
import { runSimulation } from '../odeSolvers';
import { PROBLEM_PRESETS } from '../presets';
import { solveSirRK4 } from '../sirSolver';

describe('odeSolvers — Validación contra Métodos_Numericos_Informe.pdf', () => {
  it('reproduce exactamente el Cuadro 3 y las pendientes k1..k4 del problema del router en t1 = 1', () => {
    const routerPreset = PROBLEM_PRESETS[0];
    const sim = runSimulation({
      ...routerPreset.config,
      xf: 1,
    });

    expect(sim.valid).toBe(true);
    expect(sim.steps).toHaveLength(1);

    const step0 = sim.steps[0];
    expect(step0.rk4.k1).toBeCloseTo(80, 6);
    expect(step0.rk4.k2).toBeCloseTo(64, 6);
    expect(step0.rk4.k3).toBeCloseTo(67.2, 6);
    expect(step0.rk4.k4).toBeCloseTo(53.12, 6);

    expect(sim.summary.euler.finalValue).toBeCloseTo(130.0, 6);
    expect(sim.summary.rk2.finalValue).toBeCloseTo(114.0, 6);
    expect(sim.summary.rk4.finalValue).toBeCloseTo(115.92, 6);
    expect(sim.summary.referenceFinal).toBeCloseTo(115.935991, 6);

    expect(sim.summary.euler.absError).toBeCloseTo(14.064009, 5);
    expect(sim.summary.rk2.absError).toBeCloseTo(1.935991, 5);
    expect(sim.summary.rk4.absError).toBeCloseTo(0.015991, 5);
  });

  it('resuelve correctamente todos los presets reales', () => {
    for (const preset of PROBLEM_PRESETS) {
      const sim = runSimulation(preset.config);
      expect(sim.valid).toBe(true);
      expect(sim.rows.length).toBeGreaterThan(1);
      expect(Number.isFinite(sim.summary.rk4.finalValue)).toBe(true);
    }
  });

  it('verifica el orden de convergencia empírico O(h), O(h^2), O(h^4)', () => {
    const routerPreset = PROBLEM_PRESETS[0];
    const conv = runConvergenceAnalysis(routerPreset.config);
    expect(conv.valid).toBe(true);
    expect(conv.orderEuler).toBeGreaterThan(0.85);
    expect(conv.orderEuler).toBeLessThan(1.2);
    expect(conv.orderRK2).toBeGreaterThan(1.85);
    expect(conv.orderRK2).toBeLessThan(2.2);
    expect(conv.orderRK4).toBeGreaterThan(3.7);
    expect(conv.orderRK4).toBeLessThan(4.3);
  });

  it('demuestra equivalencia exacta entre RK4 y Simpson 1/3 cuando f no depende de y', () => {
    const bridge = runSimpsonEquivalence('sin(x) + 0.5*x^2', 0, 3, 12);
    expect(bridge.valid).toBe(true);
    expect(bridge.difference).toBeLessThan(1e-12);
  });

  it('reproduce el ejemplo de pizarra y\'=y, y(0)=1, h=0.2 (k1=1, k2=1.1, k3=1.11, k4=1.222, y1=1.2214)', () => {
    const boardPreset = PROBLEM_PRESETS.find((p) => p.id === 'board-exp')!;
    const sim = runSimulation(boardPreset.config);
    expect(sim.valid).toBe(true);

    const step0 = sim.steps[0];
    expect(step0.rk4.k1).toBeCloseTo(1, 6);
    expect(step0.rk4.k2).toBeCloseTo(1.1, 6);
    expect(step0.rk4.k3).toBeCloseTo(1.11, 6);
    expect(step0.rk4.k4).toBeCloseTo(1.222, 6);
    expect(step0.rk4.yNext).toBeCloseTo(1.2214, 6);
  });

  it('conserva la población total S+I+R en el modelo SIR resuelto con RK4', () => {
    const N = 10135105;
    const sir = solveSirRK4({
      population: N,
      initialInfected: 2500,
      initialRecovered: 0,
      betaPerCapita: 0.42,
      gamma: 0.003861,
      weeks: 37,
      h: 1,
    });
    expect(sir.points).toHaveLength(38);
    const last = sir.points[sir.points.length - 1];
    expect(last.S + last.I + last.R).toBeCloseTo(N, 1);
  });
});
