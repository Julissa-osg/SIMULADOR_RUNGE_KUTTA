export function fmtNum(value: number, maxDecimals = 6): string {
  if (!Number.isFinite(value)) return 'NaN';
  const rounded = Number(value.toFixed(maxDecimals));
  if (Object.is(rounded, -0)) return '0';
  return rounded.toString();
}

export function fmtSignedTerm(value: number, maxDecimals = 6): string {
  const s = fmtNum(Math.abs(value), maxDecimals);
  return value < 0 ? `(${'-' + s})` : s;
}
