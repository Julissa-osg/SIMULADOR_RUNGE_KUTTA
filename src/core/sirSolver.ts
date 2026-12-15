export interface SirParams {
  population: number;
  initialInfected: number;
  initialRecovered: number;
  betaPerCapita: number; // tasa de transmisión efectiva (beta / N en forma normalizada o beta directo)
  gamma: number;
  weeks: number;
  h: number;
}

export interface SirPoint {
  t: number;
  S: number;
  I: number;
  R: number;
}

export interface SirStepSlopes {
  k1: [number, number, number];
  k2: [number, number, number];
  k3: [number, number, number];
  k4: [number, number, number];
}

export interface SirResult {
  points: SirPoint[];
  firstStepSlopes: SirStepSlopes | null;
  peakInfected: number;
  peakWeek: number;
}

/**
 * Resuelve el modelo SIR clásico:
 * dS/dt = -(beta/N)*S*I
 * dI/dt = (beta/N)*S*I - gamma*I
 * dR/dt = gamma*I
 */
export function solveSirRK4(params: SirParams): SirResult {
  const { population, initialInfected, initialRecovered, betaPerCapita, gamma, weeks, h } = params;
  const N = Math.max(1, population);
  const I0 = Math.min(N, Math.max(0, initialInfected));
  const R0 = Math.min(N - I0, Math.max(0, initialRecovered));
  const S0 = N - I0 - R0;

  const deriv = (S: number, I: number): [number, number, number] => {
    const infFlow = (betaPerCapita / N) * S * I;
    const recFlow = gamma * I;
    return [-infFlow, infFlow - recFlow, recFlow];
  };

  const points: SirPoint[] = [{ t: 0, S: S0, I: I0, R: R0 }];
  let S = S0;
  let I = I0;
  let R = R0;
  let t = 0;
  let firstStepSlopes: SirStepSlopes | null = null;
  let peakInfected = I0;
  let peakWeek = 0;

  const totalSteps = Math.max(1, Math.round(weeks / h));
  for (let step = 0; step < totalSteps; step++) {
    const k1 = deriv(S, I);
    const k2 = deriv(S + (h / 2) * k1[0], I + (h / 2) * k1[1]);
    const k3 = deriv(S + (h / 2) * k2[0], I + (h / 2) * k2[1]);
    const k4 = deriv(S + h * k3[0], I + h * k3[1]);

    if (step === 0) {
      firstStepSlopes = { k1, k2, k3, k4 };
    }

    S = Math.max(0, S + (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]));
    I = Math.max(0, I + (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]));
    R = Math.max(0, R + (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]));
    t = Number((t + h).toFixed(6));

    points.push({ t, S, I, R });
    if (I > peakInfected) {
      peakInfected = I;
      peakWeek = t;
    }
  }

  return { points, firstStepSlopes, peakInfected, peakWeek };
}
