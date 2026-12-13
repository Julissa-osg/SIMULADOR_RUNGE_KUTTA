import { describe, expect, it } from 'vitest';
import { runConvergenceAnalysis, runSimpsonEquivalence } from '../convergence';
import { runSimulation } from '../odeSolvers';
import { PROBLEM_PRESETS } from '../presets';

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
});
