// Accurate numerical probability, statistics, and regression helpers for XSTK modules 4.1–4.9.

export function seededRand(seed: number): () => number {
  let s = (Math.floor(seed) >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lanczos approximation for ln(Gamma(z))
export function logGamma(z: number): number {
  const p = [
    676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012,
    9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zz = z - 1;
  let x = 0.99999999999980993;
  for (let i = 0; i < p.length; i++) {
    x += p[i] / (zz + i + 1);
  }
  const t = zz + p.length - 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zz + 0.5) * Math.log(t) - t + Math.log(x);
}

export function logComb(n: number, k: number): number {
  if (k < 0 || k > n) return -Infinity;
  if (k === 0 || k === n) return 0;
  return logGamma(n + 1) - logGamma(k + 1) - logGamma(n - k + 1);
}

export function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  return Math.round(Math.exp(logComb(n, k)));
}

// Standard Normal PDF, CDF, and Inverse CDF
export function normalPdf(x: number, mu = 0, sigma = 1): number {
  const s = Math.max(1e-6, sigma);
  const z = (x - mu) / s;
  return Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
}

function erfApprox(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return sign * y;
}

export function normalCdf(x: number, mu = 0, sigma = 1): number {
  const s = Math.max(1e-6, sigma);
  return 0.5 * (1 + erfApprox((x - mu) / (s * Math.SQRT2)));
}

// Acklam's rational approximation for standard normal quantile Phi^-1(p)
export function normalInvCdf(pRaw: number): number {
  const p = Math.max(1e-9, Math.min(1 - 1e-9, pRaw));
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
    3.754408661907416,
  ];
  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

// Regularized incomplete beta function I_x(a, b) via Lentz continued fraction
function betaCf(x: number, a: number, b: number): number {
  const maxIter = 120;
  const eps = 1e-11;
  const fpMin = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpMin) d = fpMin;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= maxIter; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < eps) break;
  }
  return h;
}

export function regIncBeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betaCf(x, a, b)) / a;
  }
  return 1 - (bt * betaCf(1 - x, b, a)) / b;
}

// Student-t distribution
export function studentTPdf(t: number, df: number): number {
  const v = Math.max(1, df);
  const coeff = Math.exp(logGamma((v + 1) / 2) - logGamma(v / 2)) / Math.sqrt(v * Math.PI);
  return coeff * Math.pow(1 + (t * t) / v, -(v + 1) / 2);
}

export function studentTCdf(t: number, df: number): number {
  const v = Math.max(1, df);
  const x = v / (v + t * t);
  const ib = regIncBeta(x, v / 2, 0.5);
  return t >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
}

export function studentTInvUpper(alphaRaw: number, df: number): number {
  const alpha = Math.max(1e-6, Math.min(0.4999, alphaRaw));
  const targetCdf = 1 - alpha;
  let lo = 0;
  let hi = Math.max(6, normalInvCdf(targetCdf) * 3 + 4);
  while (studentTCdf(hi, df) < targetCdf && hi < 500) hi *= 2;
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) * 0.5;
    if (studentTCdf(mid, df) < targetCdf) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

// Lower regularized incomplete gamma P(s, x) for Chi-square
function regIncGammaP(s: number, x: number): number {
  if (x <= 0) return 0;
  if (x < s + 1) {
    let ap = s;
    let sum = 1 / s;
    let del = sum;
    for (let n = 1; n <= 160; n++) {
      ap += 1;
      del *= x / ap;
      sum += del;
      if (Math.abs(del) < Math.abs(sum) * 1e-11) break;
    }
    return sum * Math.exp(-x + s * Math.log(x) - logGamma(s));
  }
  // Continued fraction for upper Q(s, x), return 1 - Q
  const fpMin = 1e-30;
  let b = x + 1 - s;
  let c = 1 / fpMin;
  let d = 1 / Math.max(fpMin, Math.abs(b));
  if (b < 0) d = -d;
  let h = d;
  for (let i = 1; i <= 160; i++) {
    const an = -i * (i - s);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = b + an / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-11) break;
  }
  const q = Math.exp(-x + s * Math.log(x) - logGamma(s)) * h;
  return Math.max(0, Math.min(1, 1 - q));
}

export function chiSqPdf(x: number, df: number): number {
  const k = Math.max(1, df);
  if (x <= 0) return k === 1 ? 10 : k === 2 ? 0.5 : 0;
  return Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.log(2) - logGamma(k / 2));
}

export function chiSqCdf(x: number, df: number): number {
  if (x <= 0) return 0;
  return regIncGammaP(Math.max(1, df) / 2, x / 2);
}

export function chiSqInvUpper(alphaRaw: number, df: number): number {
  const alpha = Math.max(1e-6, Math.min(0.999, alphaRaw));
  const target = 1 - alpha;
  let lo = 0;
  let hi = Math.max(12, df + 6 * Math.sqrt(2 * df));
  while (chiSqCdf(hi, df) < target && hi < 5000) hi *= 2;
  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) * 0.5;
    if (chiSqCdf(mid, df) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

// Discrete distributions
export function binomialPmf(k: number, n: number, p: number): number {
  if (k < 0 || k > n) return 0;
  const pp = Math.max(1e-9, Math.min(1 - 1e-9, p));
  return Math.exp(logComb(n, k) + k * Math.log(pp) + (n - k) * Math.log(1 - pp));
}

export function binomialCdf(kMax: number, n: number, p: number): number {
  let s = 0;
  for (let k = 0; k <= Math.min(n, Math.floor(kMax)); k++) s += binomialPmf(k, n, p);
  return Math.min(1, s);
}

export function hypergeomPmf(k: number, N: number, K: number, n: number): number {
  const minK = Math.max(0, n - (N - K));
  const maxK = Math.min(K, n);
  if (k < minK || k > maxK) return 0;
  return Math.exp(logComb(K, k) + logComb(N - K, n - k) - logComb(N, n));
}

// Bayes helpers
export function computeBayesBinary(baseRate: number, sensitivity: number, specificity: number) {
  const pD = Math.max(0.001, Math.min(0.999, baseRate));
  const sens = Math.max(0.01, Math.min(0.999, sensitivity));
  const spec = Math.max(0.01, Math.min(0.999, specificity));
  const tp = pD * sens;
  const fn = pD * (1 - sens);
  const fp = (1 - pD) * (1 - spec);
  const tn = (1 - pD) * spec;
  const pPos = tp + fp;
  const ppv = pPos > 0 ? tp / pPos : 0;
  return { tp, fn, fp, tn, pPos, ppv };
}

export const BAYES_PRESETS = {
  machines: {
    name: '3 máy sản xuất (Bài 2)',
    priors: [0.3, 0.45, 0.25],
    conds: [0.02, 0.03, 0.02],
    labels: ['B₁ (30%)', 'B₂ (45%)', 'B₃ (25%)'],
  },
};

// 1D Random Variable presets from Bài 3 & 4
export interface Discrete1DPreset {
  name: string;
  xs: number[];
  ps: number[];
}

export const RV1D_DISCRETE_PRESETS: Discrete1DPreset[] = [
  { name: 'VD 1 (4.1) {0,1,2,3}', xs: [0, 1, 2, 3], ps: [1 / 35, 12 / 35, 18 / 35, 4 / 35] },
  { name: 'VD 1 (4.2) {0,1,2,3}', xs: [0, 1, 2, 3], ps: [0.2, 0.4, 0.3, 0.1] },
  { name: 'VD 2 (3.2) {-1,0,2,4}', xs: [-1, 0, 2, 4], ps: [0.2, 0.1, 0.4, 0.3] },
];

export function rv1dDiscreteStats(xs: number[], ps: number[]) {
  const sumP = ps.reduce((a, b) => a + b, 0) || 1;
  const pNorm = ps.map((p) => p / sumP);
  const mean = xs.reduce((acc, x, i) => acc + x * pNorm[i], 0);
  const ex2 = xs.reduce((acc, x, i) => acc + x * x * pNorm[i], 0);
  const variance = Math.max(0, ex2 - mean * mean);
  return { mean, variance, std: Math.sqrt(variance), ex2, ps: pNorm };
}

// 2D Random Variable tables from Bài 5 & 6
export interface Rv2dTable {
  name: string;
  xs: number[];
  ys: number[];
  // matrix[ix][iy]
  probs: number[][];
}

export const RV2D_TABLES: Rv2dTable[] = [
  {
    // Bài 5, VD 1: 2 ruột bút bi từ 3 xanh lơ (X), 2 đỏ (Y), 3 xanh lá; C(8,2)=28
    name: 'VD rút 2 ruột bút (Bài 5)',
    xs: [0, 1, 2],
    ys: [0, 1, 2],
    probs: [
      [3 / 28, 6 / 28, 1 / 28],
      [9 / 28, 6 / 28, 0],
      [3 / 28, 0, 0],
    ],
  },
  {
    // Bài 6, VD 1
    name: 'VD bảng (X,Y) (Bài 6)',
    xs: [0, 1, 2],
    ys: [0, 1, 2],
    probs: [
      [0.1, 0.2, 0.2],
      [0.05, 0.1, 0.1],
      [0.05, 0.2, 0],
    ],
  },
];

export function computeRv2dStats(table: Rv2dTable) {
  const { xs, ys, probs } = table;
  const gx = xs.map((_, i) => ys.reduce((s, _, j) => s + probs[i][j], 0));
  const hy = ys.map((_, j) => xs.reduce((s, _, i) => s + probs[i][j], 0));
  const ex = xs.reduce((s, x, i) => s + x * gx[i], 0);
  const ey = ys.reduce((s, y, j) => s + y * hy[j], 0);
  const vx = Math.max(0, xs.reduce((s, x, i) => s + x * x * gx[i], 0) - ex * ex);
  const vy = Math.max(0, ys.reduce((s, y, j) => s + y * y * hy[j], 0) - ey * ey);
  let exy = 0;
  for (let i = 0; i < xs.length; i++) {
    for (let j = 0; j < ys.length; j++) {
      exy += xs[i] * ys[j] * probs[i][j];
    }
  }
  const cov = exy - ex * ey;
  const sx = Math.sqrt(vx);
  const sy = Math.sqrt(vy);
  const rho = sx * sy > 1e-9 ? cov / (sx * sy) : 0;
  return { gx, hy, ex, ey, vx, vy, sx, sy, exy, cov, rho };
}

export function bivariateNormalPdf(x: number, y: number, rho: number): number {
  const r = Math.max(-0.98, Math.min(0.98, rho));
  const k = 1 - r * r;
  const expo = -(x * x - 2 * r * x * y + y * y) / (2 * k);
  return Math.exp(expo) / (2 * Math.PI * Math.sqrt(k));
}

// Bài 13 & 14 real dataset: Rainfall x (0.01 cm) vs Air pollution y (mcg/cum)
export const XSTK_RAIN_DATA: Array<{ x: number; y: number }> = [
  { x: 4.3, y: 126 },
  { x: 4.5, y: 121 },
  { x: 5.9, y: 116 },
  { x: 5.6, y: 118 },
  { x: 6.1, y: 114 },
  { x: 5.2, y: 118 },
  { x: 3.8, y: 132 },
  { x: 2.1, y: 141 },
  { x: 7.5, y: 108 },
];

export interface OlsResult {
  n: number;
  xBar: number;
  yBar: number;
  sxx: number;
  syy: number;
  sxy: number;
  sumX2: number;
  a: number;
  b: number;
  sse: number;
  s2: number;
  s: number;
  r: number;
  r2: number;
  tCrit: number;
  betaCi: [number, number];
  alphaCi: [number, number];
  yHatAtX0: number;
  ciMeanAtX0: [number, number];
  piAtX0: [number, number];
  ciHalfWidth: (x: number) => number;
  piHalfWidth: (x: number) => number;
}

export function fitOlsRegression(
  points: Array<{ x: number; y: number }>,
  x0 = 4.8,
  confLevel = 0.98,
): OlsResult {
  const n = Math.max(3, points.length);
  const xBar = points.reduce((s, p) => s + p.x, 0) / n;
  const yBar = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  let sumX2 = 0;
  for (const p of points) {
    const dx = p.x - xBar;
    const dy = p.y - yBar;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
    sumX2 += p.x * p.x;
  }
  const safeSxx = Math.max(1e-9, sxx);
  const b = sxy / safeSxx;
  const a = yBar - b * xBar;
  const sse = Math.max(0, syy - b * sxy);
  const df = Math.max(1, n - 2);
  const s2 = sse / df;
  const s = Math.sqrt(s2);
  const r2 = syy > 1e-9 ? Math.max(0, Math.min(1, 1 - sse / syy)) : 1;
  const r = Math.sign(sxy) * Math.sqrt(r2);
  const alpha = Math.max(0.002, Math.min(0.4, 1 - confLevel));
  const tCrit = studentTInvUpper(alpha / 2, df);

  const betaMargin = (tCrit * s) / Math.sqrt(safeSxx);
  const alphaMargin = (tCrit * s * Math.sqrt(sumX2)) / Math.sqrt(n * safeSxx);
  const ciHalfWidth = (x: number) =>
    tCrit * s * Math.sqrt(1 / n + ((x - xBar) * (x - xBar)) / safeSxx);
  const piHalfWidth = (x: number) =>
    tCrit * s * Math.sqrt(1 + 1 / n + ((x - xBar) * (x - xBar)) / safeSxx);
  const yHatAtX0 = a + b * x0;
  const cw = ciHalfWidth(x0);
  const pw = piHalfWidth(x0);

  return {
    n,
    xBar,
    yBar,
    sxx: safeSxx,
    syy,
    sxy,
    sumX2,
    a,
    b,
    sse,
    s2,
    s,
    r,
    r2,
    tCrit,
    betaCi: [b - betaMargin, b + betaMargin],
    alphaCi: [a - alphaMargin, a + alphaMargin],
    yHatAtX0,
    ciMeanAtX0: [yHatAtX0 - cw, yHatAtX0 + cw],
    piAtX0: [yHatAtX0 - pw, yHatAtX0 + pw],
    ciHalfWidth,
    piHalfWidth,
  };
}
