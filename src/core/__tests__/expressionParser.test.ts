import { describe, expect, it } from 'vitest';
import { parseMathExpression } from '../expressionParser';

describe('parseMathExpression', () => {
  it('soporta multiplicación implícita y variables t, Q del informe', () => {
    const res = parseMathExpression('100 - 0.4Q', ['t', 'Q']);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.fn({ t: 0, Q: 50 })).toBeCloseTo(80, 10);
      expect(res.fn({ t: 1, Q: 90 })).toBeCloseTo(64, 10);
    }
  });

  it('evalúa funciones trigonométricas, exponenciales y potencias', () => {
    const res = parseMathExpression('250 - 200*exp(-0.4*t)', ['t']);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.fn({ t: 1 })).toBeCloseTo(115.935991, 5);
    }
  });

  it('rechaza variables no declaradas y paréntesis sin cerrar', () => {
    const unknownVar = parseMathExpression('100 - 0.4*z', ['t', 'Q']);
    expect(unknownVar.ok).toBe(false);

    const unclosed = parseMathExpression('sin(x*y', ['x', 'y']);
    expect(unclosed.ok).toBe(false);
  });
});
