import { parseMathExpression } from './expressionParser';

export interface OdeConfig {
  id: string;
  indepVar: string;
  depVar: string;
  equationExpr: string;
  exactExpr: string;
  x0: number;
  y0: number;
  h: number;
  xf: number;
}

export interface RK2Breakdown {
  k1: number;
  xMid: number;
  yMid: number;
  k2: number;
  yNext: number;
}

export interface RK4Breakdown {
  k1: number;
  xMid: number;
  yMid1: number;
  k2: number;
  yMid2: number;
  k3: number;
  xEnd: number;
  yEnd: number;
  k4: number;
  phi: number;
  yNext: number;
}

export interface EulerBreakdown {
  k1: number;
  yNext: number;
}

export interface StepDetail {
  index: number;
  x: number;
  hUsed: number;
  xNext: number;
  yEuler: number;
  yRK2: number;
  yRK4: number;
  euler: EulerBreakdown;
  rk2: RK2Breakdown;
  rk4: RK4Breakdown;
}

export interface IterationRow {
  n: number;
  x: number;
  euler: number;
  rk2: number;
  rk4: number;
  reference: number;
  errEuler: number;
  errRK2: number;
  errRK4: number;
  relErrEulerPct: number | null;
  relErrRK2Pct: number | null;
  relErrRK4Pct: number | null;
}

export interface MethodSummary {
  finalValue: number;
  absError: number;
  relErrorPct: number | null;
  maxAbsError: number;
  evaluations: number;
  unstable: boolean;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface SimulationResult {
  valid: boolean;
  error?: string;
  hasClosedExact: boolean;
  referenceLabel: string;
  rows: IterationRow[];
  steps: StepDetail[];
  denseReference: Point2D[];
  summary: {
    referenceFinal: number;
    euler: MethodSummary;
    rk2: MethodSummary;
    rk4: MethodSummary;
    totalSteps: number;
  };
  evaluateF: (x: number, y: number) => number;
}

const MAX_STEPS = 2500;
const DIVERGENCE_THRESHOLD = 1e9;

export function buildVarMap(
  indepVar: string,
  depVar: string,
  x: number,
  y: number
): Record<string, number> {
  return {
    x,
    y,
    [indepVar]: x,
    [depVar]: y,
  };
}

export function stepEuler(
  f: (x: number, y: number) => number,
  x: number,
  y: number,
  h: number
): EulerBreakdown {
  const k1 = f(x, y);
  const yNext = y + h * k1;
  return { k1, yNext };
}

export function stepRK2Midpoint(
  f: (x: number, y: number) => number,
  x: number,
  y: number,
  h: number
): RK2Breakdown {
  const k1 = f(x, y);
  const xMid = x + h / 2;
  const yMid = y + (h / 2) * k1;
  const k2 = f(xMid, yMid);
  const yNext = y + h * k2;
  return { k1, xMid, yMid, k2, yNext };
}

export function stepRK4(
  f: (x: number, y: number) => number,
  x: number,
  y: number,
  h: number
): RK4Breakdown {
  const k1 = f(x, y);
  const xMid = x + h / 2;
  const yMid1 = y + (h / 2) * k1;
  const k2 = f(xMid, yMid1);
  const yMid2 = y + (h / 2) * k2;
  const k3 = f(xMid, yMid2);
  const xEnd = x + h;
  const yEnd = y + h * k3;
  const k4 = f(xEnd, yEnd);
  const phi = (k1 + 2 * k2 + 2 * k3 + k4) / 6;
  const yNext = y + h * phi;
  return { k1, xMid, yMid1, k2, yMid2, k3, xEnd, yEnd, k4, phi, yNext };
}

function computeFineRK4AtPoints(
  f: (x: number, y: number) => number,
  x0: number,
  y0: number,
  targets: number[]
): number[] {
  const results: number[] = [];
  let curX = x0;
  let curY = y0;

  for (const targetX of targets) {
    if (Math.abs(targetX - curX) < 1e-12) {
      results.push(curY);
      continue;
    }
    const span = targetX - curX;
    const subSteps = Math.max(20, Math.min(250, Math.ceil(Math.abs(span) / 0.01)));
    const subH = span / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const next = stepRK4(f, curX, curY, subH);
      curX = curX + subH;
      curY = next.yNext;
    }
    curX = targetX;
    results.push(curY);
  }
  return results;
}

export function runSimulation(config: OdeConfig): SimulationResult {
  const allowedOdeVars = Array.from(new Set(['x', 'y', config.indepVar, config.depVar]));
  const parsedF = parseMathExpression(config.equationExpr, allowedOdeVars);

  const emptyResult = (error: string): SimulationResult => ({
    valid: false,
    error,
    hasClosedExact: false,
    referenceLabel: 'Sin referencia',
    rows: [],
    steps: [],
    denseReference: [],
    summary: {
      referenceFinal: NaN,
      euler: { finalValue: NaN, absError: NaN, relErrorPct: null, maxAbsError: NaN, evaluations: 0, unstable: false },
      rk2: { finalValue: NaN, absError: NaN, relErrorPct: null, maxAbsError: NaN, evaluations: 0, unstable: false },
      rk4: { finalValue: NaN, absError: NaN, relErrorPct: null, maxAbsError: NaN, evaluations: 0, unstable: false },
      totalSteps: 0,
    },
    evaluateF: () => NaN,
  });

  if (!parsedF.ok) {
    return emptyResult(`Ecuación diferencial: ${parsedF.error}`);
  }

  if (!Number.isFinite(config.x0) || !Number.isFinite(config.y0) || !Number.isFinite(config.h) || !Number.isFinite(config.xf)) {
    return emptyResult('Todos los parámetros numéricos (x₀, y₀, h, x_f) deben ser números válidos.');
  }

  if (config.h <= 0) {
    return emptyResult('El tamaño de paso h debe ser estrictamente mayor que 0.');
  }

  if (config.xf <= config.x0) {
    return emptyResult('El límite final debe ser mayor que el valor inicial.');
  }

  const estimatedSteps = Math.ceil((config.xf - config.x0) / config.h);
  if (estimatedSteps > MAX_STEPS) {
    return emptyResult(
      `El número de pasos (${estimatedSteps}) supera el máximo permitido (${MAX_STEPS}). Aumenta h o reduce el intervalo.`
    );
  }

  const hasClosedExact = config.exactExpr.trim().length > 0;
  let exactFn: ((x: number) => number) | null = null;

  if (hasClosedExact) {
    const allowedExactVars = Array.from(new Set(['x', config.indepVar]));
    const parsedExact = parseMathExpression(config.exactExpr, allowedExactVars);
    if (!parsedExact.ok) {
      return emptyResult(`Solución exacta: ${parsedExact.error}`);
    }
    exactFn = (x: number) => parsedExact.fn({ x, [config.indepVar]: x });
  }

  const f = (x: number, y: number) => parsedF.fn(buildVarMap(config.indepVar, config.depVar, x, y));

  // Verificar evaluación inicial
  const testF0 = f(config.x0, config.y0);
  if (!Number.isFinite(testF0)) {
    return emptyResult('La función f(x₀, y₀) produce un valor indefinido (NaN o infinito) en la condición inicial.');
  }

  const xGrid: number[] = [config.x0];
  const eulerVals: number[] = [config.y0];
  const rk2Vals: number[] = [config.y0];
  const rk4Vals: number[] = [config.y0];
  const steps: StepDetail[] = [];

  let curX = config.x0;
  let yEuler = config.y0;
  let yRK2 = config.y0;
  let yRK4 = config.y0;
  let idx = 0;

  while (curX < config.xf - 1e-10 && idx < MAX_STEPS) {
    const remaining = config.xf - curX;
    const hUsed = remaining < config.h - 1e-10 ? remaining : config.h;
    const xNext = remaining < config.h - 1e-10 ? config.xf : Number((curX + hUsed).toFixed(12));

    const eStep = stepEuler(f, curX, yEuler, hUsed);
    const r2Step = stepRK2Midpoint(f, curX, yRK2, hUsed);
    const r4Step = stepRK4(f, curX, yRK4, hUsed);

    steps.push({
      index: idx,
      x: curX,
      hUsed,
      xNext,
      yEuler,
      yRK2,
      yRK4,
      euler: eStep,
      rk2: r2Step,
      rk4: r4Step,
    });

    yEuler = eStep.yNext;
    yRK2 = r2Step.yNext;
    yRK4 = r4Step.yNext;
    curX = xNext;

    xGrid.push(curX);
    eulerVals.push(yEuler);
    rk2Vals.push(yRK2);
    rk4Vals.push(yRK4);
    idx++;
  }

  const refGrid = exactFn
    ? xGrid.map((x) => exactFn!(x))
    : computeFineRK4AtPoints(f, config.x0, config.y0, xGrid);

  const rows: IterationRow[] = xGrid.map((x, n) => {
    const ref = refGrid[n];
    const eVal = eulerVals[n];
    const r2Val = rk2Vals[n];
    const r4Val = rk4Vals[n];

    const errEuler = Math.abs(ref - eVal);
    const errRK2 = Math.abs(ref - r2Val);
    const errRK4 = Math.abs(ref - r4Val);

    const denom = Math.abs(ref);
    const rel = (err: number) => (denom > 1e-12 && Number.isFinite(err) ? (err / denom) * 100 : null);

    return {
      n,
      x,
      euler: eVal,
      rk2: r2Val,
      rk4: r4Val,
      reference: ref,
      errEuler,
      errRK2,
      errRK4,
      relErrEulerPct: rel(errEuler),
      relErrRK2Pct: rel(errRK2),
      relErrRK4Pct: rel(errRK4),
    };
  });

  // Curva densa de referencia (320 puntos) para dibujar curva suave
  const denseCount = 320;
  const denseXs = Array.from({ length: denseCount + 1 }, (_, i) =>
    config.x0 + ((config.xf - config.x0) * i) / denseCount
  );
  const denseYs = exactFn
    ? denseXs.map((x) => exactFn!(x))
    : computeFineRK4AtPoints(f, config.x0, config.y0, denseXs);
  const denseReference: Point2D[] = denseXs.map((x, i) => ({ x, y: denseYs[i] }));

  const last = rows[rows.length - 1];
  const isUnstable = (vals: number[]) =>
    vals.some((v) => !Number.isFinite(v) || Math.abs(v) > DIVERGENCE_THRESHOLD);

  const maxErr = (arr: number[]) =>
    arr.reduce((acc, val) => (Number.isFinite(val) && val > acc ? val : acc), 0);

  return {
    valid: true,
    hasClosedExact,
    referenceLabel: hasClosedExact ? 'Solución Exacta Analítica' : 'Referencia RK4 (h fino)',
    rows,
    steps,
    denseReference,
    summary: {
      referenceFinal: last.reference,
      totalSteps: steps.length,
      euler: {
        finalValue: last.euler,
        absError: last.errEuler,
        relErrorPct: last.relErrEulerPct,
        maxAbsError: maxErr(rows.map((r) => r.errEuler)),
        evaluations: steps.length * 1,
        unstable: isUnstable(eulerVals),
      },
      rk2: {
        finalValue: last.rk2,
        absError: last.errRK2,
        relErrorPct: last.relErrRK2Pct,
        maxAbsError: maxErr(rows.map((r) => r.errRK2)),
        evaluations: steps.length * 2,
        unstable: isUnstable(rk2Vals),
      },
      rk4: {
        finalValue: last.rk4,
        absError: last.errRK4,
        relErrorPct: last.relErrRK4Pct,
        maxAbsError: maxErr(rows.map((r) => r.errRK4)),
        evaluations: steps.length * 4,
        unstable: isUnstable(rk4Vals),
      },
    },
    evaluateF: f,
  };
}
