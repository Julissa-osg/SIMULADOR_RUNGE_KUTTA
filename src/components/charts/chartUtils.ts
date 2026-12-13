export interface DomainBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

export function computeNiceTicks(min: number, max: number, targetCount = 6): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || min === max) {
    return [min];
  }
  const span = max - min;
  const roughStep = span / Math.max(2, targetCount);
  const mag = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const norm = roughStep / mag;
  let niceNorm = 1;
  if (norm >= 5) niceNorm = 5;
  else if (norm >= 2) niceNorm = 2;
  else niceNorm = 1;
  const step = niceNorm * mag;

  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-6; v += step) {
    ticks.push(Number(v.toFixed(10)));
  }
  return ticks;
}

export function formatTick(v: number): string {
  if (Math.abs(v) < 1e-10) return '0';
  if (Math.abs(v) >= 10000 || Math.abs(v) < 0.001) return v.toExponential(1);
  if (Number.isInteger(v)) return String(v);
  return Number(v.toFixed(3)).toString();
}

export function padBounds(
  xs: number[],
  ys: number[],
  padFraction = 0.08
): DomainBounds {
  const validXs = xs.filter(Number.isFinite);
  const validYs = ys.filter(Number.isFinite);

  const xMin = validXs.length ? Math.min(...validXs) : 0;
  const xMax = validXs.length ? Math.max(...validXs) : 1;
  let yMin = validYs.length ? Math.min(...validYs) : 0;
  let yMax = validYs.length ? Math.max(...validYs) : 1;

  if (Math.abs(yMax - yMin) < 1e-9) {
    yMin -= 1;
    yMax += 1;
  }
  const yPad = (yMax - yMin) * padFraction;
  return {
    xMin,
    xMax: xMax === xMin ? xMin + 1 : xMax,
    yMin: yMin - yPad,
    yMax: yMax + yPad,
  };
}
