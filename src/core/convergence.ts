import { parseMathExpression } from './expressionParser';
import { OdeConfig, buildVarMap, stepEuler, stepRK2Midpoint, stepRK4 } from './odeSolvers';

export interface ConvergencePoint {
  h: number;
  steps: number;
  errEuler: number;
  errRK2: number;
  errRK4: number;
}

export interface ConvergenceResult {
  valid: boolean;
  error?: string;
  points: ConvergencePoint[];
  orderEuler: number | null;
  orderRK2: number | null;
  orderRK4: number | null;
}

function estimateSlopeLogLog(hs: number[], errs: number[]): number | null {
  const pairs: { lx: number; ly: number }[] = [];
  for (let i = 0; i < hs.length; i++) {
    if (hs[i] > 0 && errs[i] > 1e-14 && Number.isFinite(errs[i])) {
      pairs.push({ lx: Math.log10(hs[i]), ly: Math.log10(errs[i]) });
    }
  }
  if (pairs.length < 2) return null;
  const n = pairs.length;
  const meanX = pairs.reduce((s, p) => s + p.lx, 0) / n;
  const meanY = pairs.reduce((s, p) => s + p.ly, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of pairs) {
    num += (p.lx - meanX) * (p.ly - meanY);
    den += (p.lx - meanX) * (p.lx - meanX);
  }
  return den > 1e-12 ? num / den : null;
}

export function runConvergenceAnalysis(config: OdeConfig): ConvergenceResult {
  const allowedOdeVars = Array.from(new Set(['x', 'y', config.indepVar, config.depVar]));
  const parsedF = parseMathExpression(config.equationExpr, allowedOdeVars);
  if (!parsedF.ok) {
    return { valid: false, error: parsedF.error, points: [], orderEuler: null, orderRK2: null, orderRK4: null };
  }

  const f = (x: number, y: number) => parsedF.fn(buildVarMap(config.indepVar, config.depVar, x, y));

  let exactFn: ((x: number) => number) | null = null;
  if (config.exactExpr.trim()) {
    const parsedExact = parseMathExpression(config.exactExpr, Array.from(new Set(['x', config.indepVar])));
    if (parsedExact.ok) {
      exactFn = (x: number) => parsedExact.fn({ x, [config.indepVar]: x });
    }
  }

  const span = config.xf - config.x0;
  if (span <= 0 || config.h <= 0) {
    return { valid: false, error: 'Intervalo o paso inválido.', points: [], orderEuler: null, orderRK2: null, orderRK4: null };
  }

  // Referencia de alta precisión si no hay solución cerrada
  let refFinal = 0;
  if (exactFn) {
    refFinal = exactFn(config.xf);
  } else {
    const refSteps = 2000;
    const refH = span / refSteps;
    let rx = config.x0;
    let ry = config.y0;
    for (let i = 0; i < refSteps; i++) {
      ry = stepRK4(f, rx, ry, refH).yNext;
      rx += refH;
    }
    refFinal = ry;
  }

  const divisors = [1, 2, 4, 8, 16];
  const points: ConvergencePoint[] = [];

  for (const div of divisors) {
    const hTest = config.h / div;
    const stepsFloat = span / hTest;
    const stepsCount = Math.max(1, Math.round(stepsFloat));
    if (stepsCount > 4000) continue;

    const actualH = span / stepsCount;
    let x = config.x0;
    let ye = config.y0;
    let yr2 = config.y0;
    let yr4 = config.y0;

    for (let s = 0; s < stepsCount; s++) {
      ye = stepEuler(f, x, ye, actualH).yNext;
      yr2 = stepRK2Midpoint(f, x, yr2, actualH).yNext;
      yr4 = stepRK4(f, x, yr4, actualH).yNext;
      x += actualH;
    }

    points.push({
      h: actualH,
      steps: stepsCount,
      errEuler: Math.abs(refFinal - ye),
      errRK2: Math.abs(refFinal - yr2),
      errRK4: Math.abs(refFinal - yr4),
    });
  }

  const hs = points.map((p) => p.h);
  return {
    valid: true,
    points,
    orderEuler: estimateSlopeLogLog(hs, points.map((p) => p.errEuler)),
    orderRK2: estimateSlopeLogLog(hs, points.map((p) => p.errRK2)),
    orderRK4: estimateSlopeLogLog(hs, points.map((p) => p.errRK4)),
  };
}

export interface SimpsonBridgeResult {
  valid: boolean;
  error?: string;
  simpsonValue: number;
  rk4Value: number;
  difference: number;
  h: number;
}

/**
 * Demuestra que cuando dy/dx = g(x) no depende de y,
 * un paso de RK4 con paso h equivale exactamente a Simpson 1/3 compuesto sobre [a, b].
 */
export function runSimpsonEquivalence(
  expr: string,
  a: number,
  b: number,
  steps: number
): SimpsonBridgeResult {
  const parsed = parseMathExpression(expr, ['x', 't']);
  if (!parsed.ok) {
    return { valid: false, error: parsed.error, simpsonValue: NaN, rk4Value: NaN, difference: NaN, h: NaN };
  }
  if (b <= a || steps < 1) {
    return { valid: false, error: 'Rango o número de pasos inválido.', simpsonValue: NaN, rk4Value: NaN, difference: NaN, h: NaN };
  }

  const g = (x: number) => parsed.fn({ x, t: x });
  const h = (b - a) / steps;

  // RK4 sobre y' = g(x), y(a) = 0
  let y = 0;
  let x = a;
  for (let i = 0; i < steps; i++) {
    y = stepRK4((xx) => g(xx), x, y, h).yNext;
    x += h;
  }

  // Simpson 1/3 compuesto con subpaso h/2 (2*steps subintervalos)
  let simpson = 0;
  for (let i = 0; i < steps; i++) {
    const x0 = a + i * h;
    const xm = x0 + h / 2;
    const x1 = x0 + h;
    simpson += (h / 6) * (g(x0) + 4 * g(xm) + g(x1));
  }

  return {
    valid: true,
    simpsonValue: simpson,
    rk4Value: y,
    difference: Math.abs(simpson - y),
    h,
  };
}
