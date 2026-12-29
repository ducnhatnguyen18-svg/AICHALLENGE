import { LiveMetric, ModuleId, ParamValues } from '../types/math';
import {
  buildCustomC1Func,
  buildCustomRevolutionFunc,
  buildCustomSurface,
  buildCustomTaylorFunc,
} from './formulaParser';
import {
  binomialCdf,
  binomialPmf,
  computeBayesBinary,
  computeRv2dStats,
  fitOlsRegression,
  hypergeomPmf,
  normalCdf,
  normalInvCdf,
  RV1D_DISCRETE_PRESETS,
  rv1dDiscreteStats,
  RV2D_TABLES,
  studentTInvUpper,
  studentTPdf,
  normalPdf,
  XSTK_RAIN_DATA,
} from './probMath';

export type Vec3 = [number, number, number];
export type Mat3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number],
];

export function formatNum(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—';
  const rounded = Math.abs(value) < Math.pow(10, -digits - 1) ? 0 : value;
  return rounded.toFixed(digits);
}

export function det3(m: Mat3): number {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
}

export function trace3(m: Mat3): number {
  return m[0][0] + m[1][1] + m[2][2];
}

export function rankMatrix(rows: number[][], eps = 1e-6): number {
  const m = rows.map((r) => [...r]);
  const numRows = m.length;
  const numCols = m[0]?.length ?? 0;
  let r = 0;
  for (let col = 0; col < numCols && r < numRows; col++) {
    let pivot = r;
    for (let i = r + 1; i < numRows; i++) {
      if (Math.abs(m[i][col]) > Math.abs(m[pivot][col])) pivot = i;
    }
    if (Math.abs(m[pivot][col]) < eps) continue;
    [m[r], m[pivot]] = [m[pivot], m[r]];
    const div = m[r][col];
    for (let j = col; j < numCols; j++) m[r][j] /= div;
    for (let i = 0; i < numRows; i++) {
      if (i !== r && Math.abs(m[i][col]) > eps) {
        const factor = m[i][col];
        for (let j = col; j < numCols; j++) m[i][j] -= factor * m[r][j];
      }
    }
    r++;
  }
  return r;
}

export function solve3x3(A: Mat3, b: Vec3): Vec3 | null {
  const d = det3(A);
  if (Math.abs(d) < 1e-6) return null;
  const replaceCol = (col: number): Mat3 =>
    [0, 1, 2].map((r) =>
      [0, 1, 2].map((c) => (c === col ? b[r] : A[r][c])) as [number, number, number],
    ) as Mat3;
  return [det3(replaceCol(0)) / d, det3(replaceCol(1)) / d, det3(replaceCol(2)) / d];
}

/**
 * Jacobi eigenvalue decomposition for a real symmetric 3x3 matrix.
 * Returns eigenvalues sorted descending with orthonormal eigenvectors.
 */
export function symmetricEigen3(input: Mat3): { values: Vec3; vectors: [Vec3, Vec3, Vec3] } {
  const a: Mat3 = [
    [input[0][0], (input[0][1] + input[1][0]) * 0.5, (input[0][2] + input[2][0]) * 0.5],
    [(input[0][1] + input[1][0]) * 0.5, input[1][1], (input[1][2] + input[2][1]) * 0.5],
    [(input[0][2] + input[2][0]) * 0.5, (input[1][2] + input[2][1]) * 0.5, input[2][2]],
  ];
  const v: Mat3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];

  for (let iter = 0; iter < 40; iter++) {
    let p = 0;
    let q = 1;
    let maxVal = Math.abs(a[0][1]);
    if (Math.abs(a[0][2]) > maxVal) {
      p = 0;
      q = 2;
      maxVal = Math.abs(a[0][2]);
    }
    if (Math.abs(a[1][2]) > maxVal) {
      p = 1;
      q = 2;
      maxVal = Math.abs(a[1][2]);
    }
    if (maxVal < 1e-10) break;

    const app = a[p][p];
    const aqq = a[q][q];
    const apq = a[p][q];
    const phi = 0.5 * Math.atan2(2 * apq, aqq - app);
    const c = Math.cos(phi);
    const s = Math.sin(phi);

    for (let k = 0; k < 3; k++) {
      if (k !== p && k !== q) {
        const akp = a[k][p];
        const akq = a[k][q];
        a[k][p] = c * akp - s * akq;
        a[p][k] = a[k][p];
        a[k][q] = s * akp + c * akq;
        a[q][k] = a[k][q];
      }
    }

    a[p][p] = c * c * app - 2 * s * c * apq + s * s * aqq;
    a[q][q] = s * s * app + 2 * s * c * apq + c * c * aqq;
    a[p][q] = 0;
    a[q][p] = 0;

    for (let k = 0; k < 3; k++) {
      const vkp = v[k][p];
      const vkq = v[k][q];
      v[k][p] = c * vkp - s * vkq;
      v[k][q] = s * vkp + c * vkq;
    }
  }

  const pairs = [0, 1, 2]
    .map((idx) => ({
      val: a[idx][idx],
      vec: [v[0][idx], v[1][idx], v[2][idx]] as Vec3,
    }))
    .sort((x, y) => y.val - x.val);

  return {
    values: [pairs[0].val, pairs[1].val, pairs[2].val],
    vectors: [pairs[0].vec, pairs[1].vec, pairs[2].vec],
  };
}

export function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

export function norm3(a: Vec3): number {
  return Math.sqrt(dot3(a, a));
}

export function norm1Vec(a: Vec3): number {
  return Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]);
}

export function normInfVec(a: Vec3): number {
  return Math.max(Math.abs(a[0]), Math.abs(a[1]), Math.abs(a[2]));
}

export function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scale3(a: Vec3, s: number): Vec3 {
  return [a[0] * s, a[1] * s, a[2] * s];
}

export function add3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function mulMatVec3(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}

export function transpose3(m: Mat3): Mat3 {
  return [
    [m[0][0], m[1][0], m[2][0]],
    [m[0][1], m[1][1], m[2][1]],
    [m[0][2], m[1][2], m[2][2]],
  ];
}

export function matMul3(A: Mat3, B: Mat3): Mat3 {
  const res: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      res[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return res;
}

export function inv3(m: Mat3): Mat3 | null {
  const d = det3(m);
  if (Math.abs(d) < 1e-6) return null;
  const [[a, b, c], [d1, e, f], [g, h, i]] = m;
  return [
    [(e * i - f * h) / d, (c * h - b * i) / d, (b * f - c * e) / d],
    [(f * g - d1 * i) / d, (a * i - c * g) / d, (c * d1 - a * f) / d],
    [(d1 * h - e * g) / d, (b * g - a * h) / d, (a * e - b * d1) / d],
  ];
}

export function gramSchmidt3(
  v1: Vec3,
  v2: Vec3,
  v3: Vec3,
): {
  u: [Vec3, Vec3, Vec3];
  w: [Vec3, Vec3, Vec3];
  proj2on1: Vec3;
  proj3on1: Vec3;
  proj3on2: Vec3;
  independent: boolean;
} {
  const u1 = v1;
  const u1u1 = dot3(u1, u1);
  const proj2on1 = u1u1 > 1e-6 ? scale3(u1, dot3(u1, v2) / u1u1) : ([0, 0, 0] as Vec3);
  const u2 = sub3(v2, proj2on1);
  const u2u2 = dot3(u2, u2);
  const proj3on1 = u1u1 > 1e-6 ? scale3(u1, dot3(u1, v3) / u1u1) : ([0, 0, 0] as Vec3);
  const proj3on2 = u2u2 > 1e-6 ? scale3(u2, dot3(u2, v3) / u2u2) : ([0, 0, 0] as Vec3);
  const u3 = sub3(sub3(v3, proj3on1), proj3on2);

  const normalize = (x: Vec3): Vec3 => {
    const n = norm3(x);
    return n > 1e-5 ? scale3(x, 1 / n) : [0, 0, 0];
  };

  const independent = norm3(u1) > 1e-4 && norm3(u2) > 1e-4 && norm3(u3) > 1e-4;
  return {
    u: [u1, u2, u3],
    w: [normalize(u1), normalize(u2), normalize(u3)],
    proj2on1,
    proj3on1,
    proj3on2,
    independent,
  };
}

export interface LeastSquaresPlaneResult {
  xHat: [number, number];
  p: Vec3;
  e: Vec3;
  errorNorm: number;
  valid: boolean;
}

/**
 * Projection of b ∈ R^3 onto C(A) where A = [a1, a2] (3x2 matrix)
 * Normal equations: A^T A xHat = A^T b
 */
export function solveLeastSquaresPlane(a1: Vec3, a2: Vec3, b: Vec3): LeastSquaresPlaneResult {
  const g11 = dot3(a1, a1);
  const g12 = dot3(a1, a2);
  const g22 = dot3(a2, a2);
  const rhs1 = dot3(a1, b);
  const rhs2 = dot3(a2, b);
  const detG = g11 * g22 - g12 * g12;
  if (Math.abs(detG) < 1e-6) {
    return { xHat: [0, 0], p: [0, 0, 0], e: b, errorNorm: norm3(b), valid: false };
  }
  const c1 = (g22 * rhs1 - g12 * rhs2) / detG;
  const c2 = (-g12 * rhs1 + g11 * rhs2) / detG;
  const p = add3(scale3(a1, c1), scale3(a2, c2));
  const e = sub3(b, p);
  return { xHat: [c1, c2], p, e, errorNorm: norm3(e), valid: true };
}

export const LS_LINE_POINTS: [number, number][] = [
  [-1, -3],
  [0, 8],
  [2, 2],
];

export const LS_PARABOLA_POINTS: [number, number][] = [
  [-1, 1],
  [0, 4],
  [1, 1],
  [2, 8],
];

export function fitLineLS(pts: [number, number][]): { C: number; D: number; sse: number } {
  let s1 = 0;
  let st = 0;
  let stt = 0;
  let sb = 0;
  let stb = 0;
  for (const [t, b] of pts) {
    s1 += 1;
    st += t;
    stt += t * t;
    sb += b;
    stb += t * b;
  }
  const det = s1 * stt - st * st;
  if (Math.abs(det) < 1e-6) return { C: 0, D: 0, sse: 0 };
  const C = (stt * sb - st * stb) / det;
  const D = (-st * sb + s1 * stb) / det;
  let sse = 0;
  for (const [t, b] of pts) {
    const r = b - (C + D * t);
    sse += r * r;
  }
  return { C, D, sse };
}

export function fitParabolaLS(pts: [number, number][]): { C: number; D: number; E: number; sse: number } {
  const G: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  const rhs: Vec3 = [0, 0, 0];
  for (const [t, b] of pts) {
    const row: Vec3 = [1, t, t * t];
    for (let i = 0; i < 3; i++) {
      rhs[i] += row[i] * b;
      for (let j = 0; j < 3; j++) {
        G[i][j] += row[i] * row[j];
      }
    }
  }
  const sol = solve3x3(G, rhs) ?? [0, 0, 0];
  let sse = 0;
  for (const [t, b] of pts) {
    const r = b - (sol[0] + sol[1] * t + sol[2] * t * t);
    sse += r * r;
  }
  return { C: sol[0], D: sol[1], E: sol[2], sse };
}

export function rotZ(deg: number): Mat3 {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}

export function rotY(deg: number): Mat3 {
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [
    [c, 0, s],
    [0, 1, 0],
    [-s, 0, c],
  ];
}

export function buildSvdDemo(params: ParamValues): {
  U: Mat3;
  VT: Mat3;
  sigmas: Vec3;
  A: Mat3;
  rank: number;
  frob: number;
  specNorm: number;
} {
  const VT = matMul3(rotY((params.vAngle ?? 25) * 0.4), rotZ(params.vAngle ?? 25));
  const U = matMul3(rotZ(params.uAngle ?? -35), rotY((params.uAngle ?? -35) * 0.35));
  const s1 = Math.max(0, params.s1 ?? 2.0);
  const s2 = Math.max(0, params.s2 ?? 1.2);
  const s3 = Math.max(0, params.s3 ?? 0.5);
  const Sigma: Mat3 = [
    [s1, 0, 0],
    [0, s2, 0],
    [0, 0, s3],
  ];
  const A = matMul3(matMul3(U, Sigma), VT);
  const rank = (s1 > 0.03 ? 1 : 0) + (s2 > 0.03 ? 1 : 0) + (s3 > 0.03 ? 1 : 0);
  const frob = Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
  const specNorm = Math.max(s1, s2, s3);
  return { U, VT, sigmas: [s1, s2, s3], A, rank, frob, specNorm };
}

export function quadraticFormStatus(a: number, b: number, c: number): {
  label: string;
  tone: LiveMetric['tone'];
  d1: number;
  d2: number;
} {
  const d1 = a;
  const d2 = a * c - b * b;
  if (d1 > 0.02 && d2 > 0.02) return { label: 'Xác định dương', tone: 'positive', d1, d2 };
  if (d1 < -0.02 && d2 > 0.02) return { label: 'Xác định âm', tone: 'warning', d1, d2 };
  if (d2 < -0.02) return { label: 'Không xác định (Yên ngựa)', tone: 'accent', d1, d2 };
  if (d1 >= -0.02 && d2 >= -0.02 && (Math.abs(a) > 0.02 || Math.abs(c) > 0.02)) {
    return { label: 'Bán xác định dương', tone: 'neutral', d1, d2 };
  }
  return { label: 'Bán xác định âm / Suy biến', tone: 'neutral', d1, d2 };
}

export function getBasisConfig(mode: number, tilt: number): {
  F: Mat3;
  vE: Vec3;
  vF: Vec3 | null;
} {
  if (mode === 0) {
    // Classic TLU slide p.175/177 embedded in 3D (x, y with z = 1)
    const F: Mat3 = [
      [1 + tilt * 0.45, 0.7 * tilt, 0],
      [-0.45 * tilt, 1.15, 0],
      [0, 0, 1],
    ];
    const vE: Vec3 = [1.4, 0.9, 1.0];
    const Finv = inv3(F);
    return { F, vE, vF: Finv ? mulMatVec3(Finv, vE) : null };
  }
  const F: Mat3 = [
    [1.1, 0.55 * tilt, 0.25 * tilt],
    [0.3 * tilt, 1.0, 0.45 * tilt],
    [-0.15 * tilt, 0.2 * tilt, 1.05],
  ];
  const vE: Vec3 = [1.5, 1.1, 1.2];
  const Finv = inv3(F);
  return { F, vE, vF: Finv ? mulMatVec3(Finv, vE) : null };
}

// ---------- Single-Variable Calculus Functions ----------
export interface C1FuncDef {
  id: number;
  label: string;
  latex: string;
  f: (x: number) => number;
  df: (x: number) => number;
  domain: [number, number];
}

export const C1_FUNCTIONS: C1FuncDef[] = [
  {
    id: 0,
    label: 'x³ − 3x',
    latex: 'f(x) = \\frac{1}{3}x^3 - x',
    f: (x) => (x * x * x) / 3 - x,
    df: (x) => x * x - 1,
    domain: [-2.8, 2.8],
  },
  {
    id: 1,
    label: 'sin(x) + 0.5 cos(2x)',
    latex: 'f(x) = \\sin(x) + 0.5\\cos(2x)',
    f: (x) => Math.sin(x) + 0.5 * Math.cos(2 * x),
    df: (x) => Math.cos(x) - Math.sin(2 * x),
    domain: [-3.1, 3.1],
  },
  {
    id: 2,
    label: 'x² · e^(−0.3x²)',
    latex: 'f(x) = 2x^2 e^{-0.3x^2}',
    f: (x) => 2 * x * x * Math.exp(-0.3 * x * x),
    df: (x) => (4 * x - 1.2 * x * x * x) * Math.exp(-0.3 * x * x),
    domain: [-3.0, 3.0],
  },
  {
    id: 3,
    label: 'ln(x + 3.2)',
    latex: 'f(x) = 1.4\\ln(x + 3.2) - 0.8',
    f: (x) => 1.4 * Math.log(Math.max(0.1, x + 3.2)) - 0.8,
    df: (x) => 1.4 / Math.max(0.1, x + 3.2),
    domain: [-2.7, 3.0],
  },
];

export const RIEMANN_FUNCTIONS: C1FuncDef[] = [
  {
    id: 0,
    label: '1 + 0.35x²',
    latex: 'f(x) = 1 + 0.35x^2',
    f: (x) => 1 + 0.35 * x * x,
    df: (x) => 0.7 * x,
    domain: [-3, 3],
  },
  {
    id: 1,
    label: '1.6 + sin(1.3x)',
    latex: 'f(x) = 1.6 + \\sin(1.3x)',
    f: (x) => 1.6 + Math.sin(1.3 * x),
    df: (x) => 1.3 * Math.cos(1.3 * x),
    domain: [-3, 3],
  },
  {
    id: 2,
    label: '2.6 · e^(−0.25x²)',
    latex: 'f(x) = 2.6 e^{-0.25x^2}',
    f: (x) => 2.6 * Math.exp(-0.25 * x * x),
    df: (x) => -1.3 * x * Math.exp(-0.25 * x * x),
    domain: [-3, 3],
  },
];

export const REVOLUTION_FUNCTIONS: C1FuncDef[] = [
  {
    id: 0,
    label: 'Bình gốm (1.1 + 0.45 sin)',
    latex: 'r(x) = 1.1 + 0.45\\sin(1.4x)',
    f: (x) => Math.max(0.18, 1.1 + 0.45 * Math.sin(1.4 * x)),
    df: (x) => 0.63 * Math.cos(1.4 * x),
    domain: [-2.2, 2.2],
  },
  {
    id: 1,
    label: 'Paraboloid (√(x + 2.4))',
    latex: 'r(x) = 0.78\\sqrt{x + 2.4}',
    f: (x) => 0.78 * Math.sqrt(Math.max(0.02, x + 2.4)),
    df: (x) => 0.39 / Math.sqrt(Math.max(0.02, x + 2.4)),
    domain: [-2.2, 2.2],
  },
  {
    id: 2,
    label: 'Kèn Gabriel (1.5 / (x + 3))',
    latex: 'r(x) = \\frac{2.2}{x + 3.1}',
    f: (x) => 2.2 / Math.max(0.5, x + 3.1),
    df: (x) => -2.2 / Math.pow(Math.max(0.5, x + 3.1), 2),
    domain: [-2.2, 2.2],
  },
];

export interface TaylorFuncDef {
  id: number;
  label: string;
  latex: string;
  f: (x: number) => number;
  deriv: (k: number, x0: number) => number;
}

function numericalDeriv(fn: (x: number) => number, k: number, x0: number): number {
  if (k === 0) return fn(x0);
  if (k === 1) {
    const h = 1e-4;
    return (fn(x0 + h) - fn(x0 - h)) / (2 * h);
  }
  const h = 1e-2;
  // Use central difference recursion capped softly for stability
  const step = Math.min(0.18, h * Math.pow(2.2, k - 2));
  return (numericalDeriv(fn, k - 1, x0 + step) - numericalDeriv(fn, k - 1, x0 - step)) / (2 * step);
}

export const TAYLOR_FUNCTIONS: TaylorFuncDef[] = [
  {
    id: 0,
    label: 'sin(x)',
    latex: 'f(x) = \\sin(x)',
    f: (x) => Math.sin(x),
    deriv: (k, x0) => Math.sin(x0 + (k * Math.PI) / 2),
  },
  {
    id: 1,
    label: 'cos(x)',
    latex: 'f(x) = \\cos(x)',
    f: (x) => Math.cos(x),
    deriv: (k, x0) => Math.cos(x0 + (k * Math.PI) / 2),
  },
  {
    id: 2,
    label: 'e^(0.7x)',
    latex: 'f(x) = e^{0.7x}',
    f: (x) => Math.exp(0.7 * x),
    deriv: (k, x0) => Math.pow(0.7, k) * Math.exp(0.7 * x0),
  },
  {
    id: 3,
    label: '1 / (1 + 0.5x²)',
    latex: 'f(x) = \\frac{1}{1 + 0.5x^2}',
    f: (x) => 1 / (1 + 0.5 * x * x),
    deriv: (k, x0) => {
      if (Math.abs(x0) < 1e-6) {
        if (k % 2 === 1) return 0;
        const m = k / 2;
        let fact = 1;
        for (let i = 2; i <= k; i++) fact *= i;
        return Math.pow(-0.5, m) * fact;
      }
      return numericalDeriv((x) => 1 / (1 + 0.5 * x * x), k, x0);
    },
  },
];

export function evalTaylor(fn: TaylorFuncDef, x: number, x0: number, n: number): number {
  let sum = 0;
  let fact = 1;
  let pow = 1;
  const dx = x - x0;
  for (let k = 0; k <= n; k++) {
    if (k > 0) {
      fact *= k;
      pow *= dx;
    }
    sum += (fn.deriv(k, x0) / fact) * pow;
  }
  return sum;
}

export function simpsonIntegral(fn: (x: number) => number, a: number, b: number, steps = 120): number {
  const n = steps % 2 === 0 ? steps : steps + 1;
  const h = (b - a) / n;
  let sum = fn(a) + fn(b);
  for (let i = 1; i < n; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * fn(a + i * h);
  }
  return (sum * h) / 3;
}

export function riemannSum(
  fn: (x: number) => number,
  a: number,
  b: number,
  n: number,
  mode: number, // 0 left, 1 mid, 2 right
): number {
  const dx = (b - a) / n;
  let total = 0;
  for (let i = 0; i < n; i++) {
    const sample =
      mode === 0 ? a + i * dx : mode === 1 ? a + (i + 0.5) * dx : a + (i + 1) * dx;
    total += fn(sample) * dx;
  }
  return total;
}

// ---------- Multivariable Calculus Surfaces ----------
export interface SurfaceDef {
  id: number;
  label: string;
  latex: string;
  f: (x: number, y: number) => number;
  fx: (x: number, y: number) => number;
  fy: (x: number, y: number) => number;
  fxx: (x: number, y: number) => number;
  fyy: (x: number, y: number) => number;
  fxy: (x: number, y: number) => number;
  criticalPoints?: { x: number; y: number; kind: 'min' | 'max' | 'saddle' }[];
}

export const SURFACES: SurfaceDef[] = [
  {
    id: 0,
    label: 'Sóng tròn sin(r)',
    latex: 'f(x,y) = 1.4\\sin\\!\\left(1.5\\sqrt{x^2+y^2}\\right)',
    f: (x, y) => {
      const r = Math.sqrt(x * x + y * y);
      return 1.3 * Math.sin(1.45 * r) * Math.exp(-0.08 * r * r);
    },
    fx: (x, y) => {
      const h = 1e-4;
      const fn = (u: number, v: number) => {
        const r = Math.sqrt(u * u + v * v);
        return 1.3 * Math.sin(1.45 * r) * Math.exp(-0.08 * r * r);
      };
      return (fn(x + h, y) - fn(x - h, y)) / (2 * h);
    },
    fy: (x, y) => {
      const h = 1e-4;
      const fn = (u: number, v: number) => {
        const r = Math.sqrt(u * u + v * v);
        return 1.3 * Math.sin(1.45 * r) * Math.exp(-0.08 * r * r);
      };
      return (fn(x, y + h) - fn(x, y - h)) / (2 * h);
    },
    fxx: (x, y) => {
      const h = 1e-3;
      const fn = (u: number, v: number) => {
        const r = Math.sqrt(u * u + v * v);
        return 1.3 * Math.sin(1.45 * r) * Math.exp(-0.08 * r * r);
      };
      return (fn(x + h, y) - 2 * fn(x, y) + fn(x - h, y)) / (h * h);
    },
    fyy: (x, y) => {
      const h = 1e-3;
      const fn = (u: number, v: number) => {
        const r = Math.sqrt(u * u + v * v);
        return 1.3 * Math.sin(1.45 * r) * Math.exp(-0.08 * r * r);
      };
      return (fn(x, y + h) - 2 * fn(x, y) + fn(x, y - h)) / (h * h);
    },
    fxy: (x, y) => {
      const h = 1e-3;
      const fn = (u: number, v: number) => {
        const r = Math.sqrt(u * u + v * v);
        return 1.3 * Math.sin(1.45 * r) * Math.exp(-0.08 * r * r);
      };
      return (fn(x + h, y + h) - fn(x + h, y - h) - fn(x - h, y + h) + fn(x - h, y - h)) / (4 * h * h);
    },
  },
  {
    id: 1,
    label: 'Paraboloid Elliptic',
    latex: 'f(x,y) = 0.25(x^2 + y^2) - 0.6',
    f: (x, y) => 0.25 * (x * x + y * y) - 0.6,
    fx: (x) => 0.5 * x,
    fy: (_, y) => 0.5 * y,
    fxx: () => 0.5,
    fyy: () => 0.5,
    fxy: () => 0,
    criticalPoints: [{ x: 0, y: 0, kind: 'min' }],
  },
  {
    id: 2,
    label: 'Mặt yên ngựa (Hyperbolic)',
    latex: 'f(x,y) = 0.28(x^2 - y^2)',
    f: (x, y) => 0.28 * (x * x - y * y),
    fx: (x) => 0.56 * x,
    fy: (_, y) => -0.56 * y,
    fxx: () => 0.56,
    fyy: () => -0.56,
    fxy: () => 0,
    criticalPoints: [{ x: 0, y: 0, kind: 'saddle' }],
  },
  {
    id: 3,
    label: 'Đỉnh Gaussian',
    latex: 'f(x,y) = 2.0\\,e^{-0.32(x^2 + y^2)} - 0.3',
    f: (x, y) => 2.0 * Math.exp(-0.32 * (x * x + y * y)) - 0.3,
    fx: (x, y) => -1.28 * x * Math.exp(-0.32 * (x * x + y * y)),
    fy: (x, y) => -1.28 * y * Math.exp(-0.32 * (x * x + y * y)),
    fxx: (x, y) => (-1.28 + 0.8192 * x * x) * Math.exp(-0.32 * (x * x + y * y)),
    fyy: (x, y) => (-1.28 + 0.8192 * y * y) * Math.exp(-0.32 * (x * x + y * y)),
    fxy: (x, y) => 0.8192 * x * y * Math.exp(-0.32 * (x * x + y * y)),
    criticalPoints: [{ x: 0, y: 0, kind: 'max' }],
  },
];

export const EXTREMA_SURFACES: SurfaceDef[] = [
  {
    id: 0,
    label: 'Đa cực trị (x³ − 3x + y³ − 3y)',
    latex: 'f(x,y) = 0.22(x^3 - 3x + y^3 - 3y)',
    f: (x, y) => 0.22 * (x * x * x - 3 * x + y * y * y - 3 * y),
    fx: (x) => 0.22 * (3 * x * x - 3),
    fy: (_, y) => 0.22 * (3 * y * y - 3),
    fxx: (x) => 1.32 * x,
    fyy: (_, y) => 1.32 * y,
    fxy: () => 0,
    criticalPoints: [
      { x: 1, y: 1, kind: 'min' },
      { x: -1, y: -1, kind: 'max' },
      { x: 1, y: -1, kind: 'saddle' },
      { x: -1, y: 1, kind: 'saddle' },
    ],
  },
  {
    id: 1,
    label: 'Paraboloid cực tiểu',
    latex: 'f(x,y) = 0.3(x^2 + y^2) - 0.5',
    f: (x, y) => 0.3 * (x * x + y * y) - 0.5,
    fx: (x) => 0.6 * x,
    fy: (_, y) => 0.6 * y,
    fxx: () => 0.6,
    fyy: () => 0.6,
    fxy: () => 0,
    criticalPoints: [{ x: 0, y: 0, kind: 'min' }],
  },
  {
    id: 2,
    label: 'Mặt yên ngựa',
    latex: 'f(x,y) = 0.32(x^2 - y^2)',
    f: (x, y) => 0.32 * (x * x - y * y),
    fx: (x) => 0.64 * x,
    fy: (_, y) => -0.64 * y,
    fxx: () => 0.64,
    fyy: () => -0.64,
    fxy: () => 0,
    criticalPoints: [{ x: 0, y: 0, kind: 'saddle' }],
  },
  {
    id: 3,
    label: 'Vòm ngược cực đại',
    latex: 'f(x,y) = 1.6 - 0.28(x^2 + y^2)',
    f: (x, y) => 1.6 - 0.28 * (x * x + y * y),
    fx: (x) => -0.56 * x,
    fy: (_, y) => -0.56 * y,
    fxx: () => -0.56,
    fyy: () => -0.56,
    fxy: () => 0,
    criticalPoints: [{ x: 0, y: 0, kind: 'max' }],
  },
];

export const INTEGRAL_SURFACES: SurfaceDef[] = [
  {
    id: 0,
    label: 'Đỉnh Gaussian + 0.4',
    latex: 'f(x,y) = 0.4 + 2.0\\,e^{-0.28(x^2+y^2)}',
    f: (x, y) => 0.4 + 2.0 * Math.exp(-0.28 * (x * x + y * y)),
    fx: () => 0,
    fy: () => 0,
    fxx: () => 0,
    fyy: () => 0,
    fxy: () => 0,
  },
  {
    id: 1,
    label: '1.3 + 0.45 sin(x)cos(y)',
    latex: 'f(x,y) = 1.3 + 0.55\\sin(x)\\cos(y)',
    f: (x, y) => 1.3 + 0.55 * Math.sin(x) * Math.cos(y),
    fx: () => 0,
    fy: () => 0,
    fxx: () => 0,
    fyy: () => 0,
    fxy: () => 0,
  },
  {
    id: 2,
    label: '0.5 + 0.16(x² + y²)',
    latex: 'f(x,y) = 0.5 + 0.16(x^2 + y^2)',
    f: (x, y) => 0.5 + 0.16 * (x * x + y * y),
    fx: () => 0,
    fy: () => 0,
    fxx: () => 0,
    fyy: () => 0,
    fxy: () => 0,
  },
];

export function computeDoubleIntegral(
  fn: (x: number, y: number) => number,
  range: number,
  n: number,
): number {
  const step = (2 * range) / n;
  const dA = step * step;
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const x = -range + (i + 0.5) * step;
    for (let j = 0; j < n; j++) {
      const y = -range + (j + 0.5) * step;
      sum += fn(x, y) * dA;
    }
  }
  return sum;
}

export function getLiveMetrics(
  moduleId: ModuleId,
  params: ParamValues,
  customFormula?: string,
): {
  metrics: LiveMetric[];
  liveLatex: string;
} {
  switch (moduleId) {
    case 'la-transform': {
      const A: Mat3 = [
        [params.a11, params.a12, params.a13],
        [params.a21, params.a22, params.a23],
        [params.a31, params.a32, params.a33],
      ];
      const d = det3(A);
      const tr = trace3(A);
      const r = rankMatrix(A);
      const kerDim = 3 - r;
      const liveLatex = `A = \\begin{bmatrix} ${formatNum(A[0][0], 1)} & ${formatNum(A[0][1], 1)} & ${formatNum(A[0][2], 1)} \\\\ ${formatNum(A[1][0], 1)} & ${formatNum(A[1][1], 1)} & ${formatNum(A[1][2], 1)} \\\\ ${formatNum(A[2][0], 1)} & ${formatNum(A[2][1], 1)} & ${formatNum(A[2][2], 1)} \\end{bmatrix}, \\quad |A| = ${formatNum(d, 2)}`;
      return {
        metrics: [
          {
            label: 'Định thức |A|',
            value: formatNum(d, 2),
            tone: Math.abs(d) < 0.05 ? 'warning' : d < 0 ? 'accent' : 'positive',
          },
          { label: 'Vết Tr(A)', value: formatNum(tr, 2) },
          { label: 'dim Im / Ker', value: `${r} / ${kerDim}` },
        ],
        liveLatex,
      };
    }

    case 'la-vectors': {
      const u: Vec3 = [params.ux, params.uy, params.uz];
      const v: Vec3 = [params.vx, params.vy, params.vz];
      const c = cross3(u, v);
      const dot = dot3(u, v);
      const area = norm3(c);
      const nu = norm3(u);
      const n1 = norm1Vec(u);
      const ninf = normInfVec(u);
      const nv = norm3(v);
      const angle =
        nu > 1e-4 && nv > 1e-4
          ? (Math.acos(Math.max(-1, Math.min(1, dot / (nu * nv)))) * 180) / Math.PI
          : 0;
      return {
        metrics: [
          { label: 'Chuẩn ‖u‖₂ / ‖u‖₁', value: `${formatNum(nu, 2)} / ${formatNum(n1, 1)}` },
          { label: '‖u‖∞ / Góc θ', value: `${formatNum(ninf, 1)} / ${formatNum(angle, 0)}°` },
          { label: 'dim C(A) / ‖u×v‖', value: `${area > 0.08 ? 2 : 1} / ${formatNum(area, 2)}`, tone: 'positive' },
        ],
        liveLatex: `u^Tv = ${formatNum(dot, 2)}, \\quad u\\times v = (${formatNum(c[0], 1)},\\, ${formatNum(c[1], 1)},\\, ${formatNum(c[2], 1)})`,
      };
    }

    case 'la-orthogonal': {
      const v1: Vec3 = [params.v1x, params.v1y, params.v1z];
      const v2: Vec3 = [params.v2x, params.v2y, params.v2z];
      const v3: Vec3 = [params.v3x, params.v3y, params.v3z];
      const gs = gramSchmidt3(v1, v2, v3);
      const d12 = dot3(gs.w[0], gs.w[1]);
      const d13 = dot3(gs.w[0], gs.w[2]);
      const d23 = dot3(gs.w[1], gs.w[2]);
      const maxDot = Math.max(Math.abs(d12), Math.abs(d13), Math.abs(d23));
      const t = params.t ?? 1;
      return {
        metrics: [
          {
            label: 'Độc lập tuyến tính',
            value: gs.independent ? 'Có (Q³×³)' : 'Phụ thuộc',
            tone: gs.independent ? 'positive' : 'warning',
          },
          { label: 'Sai lệch wᵢᵀwⱼ', value: formatNum(maxDot, 4), tone: maxDot < 0.01 ? 'positive' : 'neutral' },
          { label: 'Tiến trình t', value: `${Math.round(t * 100)}%`, tone: 'accent' },
        ],
        liveLatex: `w_1 = \\frac{u_1}{\\|u_1\\|},\\; u_2 = v_2 - \\frac{u_1^Tv_2}{u_1^Tu_1}u_1`,
      };
    }

    case 'la-least-squares': {
      const mode = Math.round(params.lsMode ?? 0);
      if (mode === 0) {
        // Projection of b onto C(A) - default matches TLU slide p.117
        const a1: Vec3 = [1.0, 2.0, 0.0];
        const a2: Vec3 = [0.0, -1.0, 3.0];
        const b: Vec3 = [params.bx, params.by, params.bz];
        const res = solveLeastSquaresPlane(a1, a2, b);
        const orthoCheck = Math.max(Math.abs(dot3(a1, res.e)), Math.abs(dot3(a2, res.e)));
        return {
          metrics: [
            { label: 'Nghiệm x̂', value: `(${formatNum(res.xHat[0], 2)}, ${formatNum(res.xHat[1], 2)})`, tone: 'accent' },
            { label: 'Sai số ‖e‖ = ‖b−p‖', value: formatNum(res.errorNorm, 2), tone: 'warning' },
            { label: 'Kiểm tra Aᵀe', value: formatNum(orthoCheck, 3), tone: 'positive' },
          ],
          liveLatex: `p = A\\hat{x} = (${formatNum(res.p[0], 2)},\\; ${formatNum(res.p[1], 2)},\\; ${formatNum(res.p[2], 2)})`,
        };
      }
      if (mode === 1) {
        const line = fitLineLS(LS_LINE_POINTS);
        return {
          metrics: [
            { label: 'Hệ số C (tung độ gốc)', value: formatNum(line.C, 2), tone: 'accent' },
            { label: 'Hệ số D (độ dốc)', value: formatNum(line.D, 2), tone: 'positive' },
            { label: 'Tổng bình phương e²', value: formatNum(line.sse, 2), tone: 'warning' },
          ],
          liveLatex: `b = ${formatNum(line.C, 2)} ${line.D >= 0 ? '+' : '-'} ${formatNum(Math.abs(line.D), 2)}t`,
        };
      }
      const para = fitParabolaLS(LS_PARABOLA_POINTS);
      return {
        metrics: [
          { label: 'C / D', value: `${formatNum(para.C, 2)} / ${formatNum(para.D, 2)}`, tone: 'accent' },
          { label: 'E (bậc 2)', value: formatNum(para.E, 2), tone: 'positive' },
          { label: 'Tổng bình phương e²', value: formatNum(para.sse, 2), tone: 'warning' },
        ],
        liveLatex: `b = ${formatNum(para.C, 2)} ${para.D >= 0 ? '+' : '-'} ${formatNum(Math.abs(para.D), 2)}t ${para.E >= 0 ? '+' : '-'} ${formatNum(Math.abs(para.E), 2)}t^2`,
      };
    }

    case 'la-eigen': {
      const viewMode = Math.round(params.viewMode ?? 0);
      if (viewMode === 1) {
        const a = params.s11;
        const b = params.s12;
        const c = params.s22;
        const qf = quadraticFormStatus(a, b, c);
        return {
          metrics: [
            { label: 'Phân loại Sylvester', value: qf.label, tone: qf.tone },
            { label: 'Δ₁ = a₁₁', value: formatNum(qf.d1, 2) },
            { label: 'Δ₂ = det(A₂)', value: formatNum(qf.d2, 2) },
          ],
          liveLatex: `f(x,y) = ${formatNum(a, 1)}x^2 ${b >= 0 ? '+' : '-'} ${formatNum(Math.abs(2 * b), 1)}xy ${c >= 0 ? '+' : '-'} ${formatNum(Math.abs(c), 1)}y^2`,
        };
      }
      const A: Mat3 = [
        [params.s11, params.s12, 0],
        [params.s12, params.s22, params.s23],
        [0, params.s23, params.s33],
      ];
      const eig = symmetricEigen3(A);
      const prod = eig.values[0] * eig.values[1] * eig.values[2];
      const allPos = eig.values[0] > 0 && eig.values[1] > 0 && eig.values[2] > 0;
      return {
        metrics: [
          { label: 'λ₁ / λ₂ / λ₃', value: `${formatNum(eig.values[0], 1)} / ${formatNum(eig.values[1], 1)} / ${formatNum(eig.values[2], 1)}`, tone: 'accent' },
          { label: 'Tr(A) = ∑λᵢ', value: formatNum(trace3(A), 2) },
          { label: 'Xác định dương', value: allPos ? 'Có (λᵢ > 0)' : 'Không', tone: allPos ? 'positive' : 'warning' },
        ],
        liveLatex: `A = Q\\Lambda Q^T, \\quad \\det(A) = \\lambda_1\\lambda_2\\lambda_3 = ${formatNum(prod, 2)}`,
      };
    }

    case 'la-svd': {
      const svd = buildSvdDemo(params);
      const t = params.t ?? 3;
      const stageLabel =
        t < 1 ? 'Bước 1: Quay Vᵀ' : t < 2 ? 'Bước 2: Co giãn Σ' : 'Bước 3: Quay U';
      return {
        metrics: [
          { label: 'Giai đoạn', value: stageLabel, tone: 'accent' },
          { label: 'Hạng r(A)', value: `${svd.rank} / 3`, tone: svd.rank === 3 ? 'positive' : 'warning' },
          { label: '‖A‖₂ / ‖A‖_F', value: `${formatNum(svd.specNorm, 2)} / ${formatNum(svd.frob, 2)}` },
        ],
        liveLatex: `\\Sigma = \\operatorname{diag}(${formatNum(svd.sigmas[0], 1)},\\; ${formatNum(svd.sigmas[1], 1)},\\; ${formatNum(svd.sigmas[2], 1)})`,
      };
    }

    case 'la-basis': {
      const mode = Math.round(params.basisMode ?? 0);
      const tilt = params.tilt ?? 1;
      const { F, vE, vF } = getBasisConfig(mode, tilt);
      const cDet = det3(F);
      return {
        metrics: [
          { label: 'det(C)', value: formatNum(cDet, 2), tone: Math.abs(cDet) > 0.08 ? 'positive' : 'warning' },
          { label: '[v]_E (Chuẩn)', value: `(${formatNum(vE[0], 1)}, ${formatNum(vE[1], 1)}, ${formatNum(vE[2], 1)})` },
          {
            label: '[v]_F (Cơ sở F)',
            value: vF ? `(${formatNum(vF[0], 1)}, ${formatNum(vF[1], 1)}, ${formatNum(vF[2], 1)})` : '—',
            tone: 'accent',
          },
        ],
        liveLatex: `[v]_E = C[v]_F, \\quad C = [u_1\\;u_2\\;u_3]^{-1}[v_1\\;v_2\\;v_3]`,
      };
    }

    case 'la-systems': {
      const mode = Math.round(params.sysMode);
      const viewMode = Math.round(params.viewMode ?? 0);
      let A: Mat3;
      let b: Vec3;
      if (mode === 0) {
        A = [
          [1, 0.2, 0.1],
          [0.1, 1, -0.2],
          [-0.2, 0.1, 1],
        ];
        b = [params.d1, params.d2, params.d3];
      } else if (mode === 1) {
        // Infinite solutions (x = x_n + x_p)
        A = [
          [1, 0, 0.5],
          [0, 1, -0.5],
          [1, 1, 0],
        ];
        b = [params.d1, params.d2, params.d1 + params.d2];
      } else {
        // No solution (parallel planes)
        A = [
          [0.2, 0.2, 1],
          [1, -0.5, 0.3],
          [0.2, 0.2, 1],
        ];
        b = [params.d1, params.d2, params.d1 + 1.6];
      }
      const rA = rankMatrix(A);
      const aug = A.map((row, i) => [...row, b[i]]);
      const rAug = rankMatrix(aug);
      const sol = solve3x3(A, b);
      const status =
        rA < rAug ? 'Vô nghiệm' : rA < 3 ? 'Vô số (xₙ+xₚ)' : 'Duy nhất (Cramer)';
      return {
        metrics: [
          {
            label: 'Cronecker–Capelli',
            value: status,
            tone: rA < rAug ? 'warning' : rA < 3 ? 'accent' : 'positive',
          },
          { label: 'r(A) / r([A|b])', value: `${rA} / ${rAug}` },
          { label: 'Chế độ xem', value: viewMode === 0 ? 'Dạng hàng' : 'Dạng cột' },
        ],
        liveLatex: sol
          ? `x = (${formatNum(sol[0], 2)},\\; ${formatNum(sol[1], 2)},\\; ${formatNum(sol[2], 2)})^T`
          : rA < rAug
            ? 'r(A) < r([A\\mid b]) \\Rightarrow \\text{Vô nghiệm}'
            : 'x = x_n + x_p, \\quad r(A) = r([A\\mid b]) = 2',
      };
    }

    case 'c1-derivative': {
      const custom = customFormula ? buildCustomC1Func(customFormula, [-2.8, 2.8], 3.2).func : null;
      const fn = custom ?? C1_FUNCTIONS[Math.round(params.funcIdx)] ?? C1_FUNCTIONS[0];
      const x0 = params.x0;
      const h = params.h;
      const y0 = fn.f(x0);
      const dyExact = fn.df(x0);
      const secant = Math.abs(h) < 1e-4 ? dyExact : (fn.f(x0 + h) - y0) / h;
      return {
        metrics: [
          { label: "Đạo hàm f'(x₀)", value: formatNum(dyExact, 3), tone: 'positive' },
          { label: 'Hệ số góc cát tuyến', value: formatNum(secant, 3), tone: 'accent' },
          { label: 'Sai số |Δ|', value: formatNum(Math.abs(secant - dyExact), 4) },
        ],
        liveLatex: `y = ${formatNum(y0, 2)} ${dyExact >= 0 ? '+' : '-'} ${formatNum(Math.abs(dyExact), 2)}(x ${x0 >= 0 ? '-' : '+'} ${formatNum(Math.abs(x0), 2)})`,
      };
    }

    case 'c1-riemann': {
      const custom = customFormula ? buildCustomC1Func(customFormula, [-3.0, 3.0], 4.0).func : null;
      const fn = custom ?? RIEMANN_FUNCTIONS[Math.round(params.funcIdx)] ?? RIEMANN_FUNCTIONS[0];
      const a = Math.min(params.a, params.b - 0.3);
      const b = Math.max(params.b, a + 0.3);
      const n = Math.max(2, Math.round(params.n));
      const mode = Math.round(params.method);
      const approx = riemannSum(fn.f, a, b, n, mode);
      const exact = simpsonIntegral(fn.f, a, b, 160);
      return {
        metrics: [
          { label: 'Tổng Riemann Sₙ', value: formatNum(approx, 4), tone: 'accent' },
          { label: 'Tích phân chính xác', value: formatNum(exact, 4), tone: 'positive' },
          { label: 'Sai số |Sₙ − I|', value: formatNum(Math.abs(approx - exact), 4) },
        ],
        liveLatex: `\\int_{${formatNum(a, 1)}}^{${formatNum(b, 1)}} f(x)\\,dx \\approx ${formatNum(approx, 3)} \\quad (\\Delta x = ${formatNum((b - a) / n, 3)})`,
      };
    }

    case 'c1-revolution': {
      const custom = customFormula ? buildCustomRevolutionFunc(customFormula).func : null;
      const fn = custom ?? REVOLUTION_FUNCTIONS[Math.round(params.funcIdx)] ?? REVOLUTION_FUNCTIONS[0];
      const a = -2.0;
      const b = Math.max(-1.0, params.b);
      const vol = Math.PI * simpsonIntegral((x) => fn.f(x) * fn.f(x), a, b, 140);
      const sliceR = fn.f(Math.min(b, Math.max(a, params.sliceX)));
      return {
        metrics: [
          { label: 'Thể tích V', value: `${formatNum(vol, 2)} đv³`, tone: 'positive' },
          { label: 'Bán kính lát cắt r', value: formatNum(sliceR, 2) },
          { label: 'Diện tích πr²', value: `${formatNum(Math.PI * sliceR * sliceR, 2)} đv²`, tone: 'accent' },
        ],
        liveLatex: `V = \\pi \\int_{${formatNum(a, 1)}}^{${formatNum(b, 1)}} [r(x)]^2\\,dx \\approx ${formatNum(vol, 2)}`,
      };
    }

    case 'c1-taylor': {
      const custom = customFormula ? buildCustomTaylorFunc(customFormula).func : null;
      const fn = custom ?? TAYLOR_FUNCTIONS[Math.round(params.funcIdx)] ?? TAYLOR_FUNCTIONS[0];
      const n = Math.round(params.degree);
      const x0 = params.x0;
      const testX = x0 + 1.2;
      const exactVal = fn.f(testX);
      const tVal = evalTaylor(fn, testX, x0, n);
      return {
        metrics: [
          { label: 'Bậc đa thức n', value: `${n}`, tone: 'accent' },
          { label: `f(${formatNum(testX, 1)})`, value: formatNum(exactVal, 4) },
          { label: `Sai số tại x₀+1.2`, value: formatNum(Math.abs(exactVal - tVal), 4), tone: Math.abs(exactVal - tVal) < 0.05 ? 'positive' : 'warning' },
        ],
        liveLatex: `T_{${n}}(x) = \\sum_{k=0}^{${n}} \\frac{f^{(k)}(${formatNum(x0, 1)})}{k!}(x ${x0 >= 0 ? '-' : '+'} ${formatNum(Math.abs(x0), 1)})^k`,
      };
    }

    case 'c2-surface': {
      const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
      const surf = custom ?? SURFACES[Math.round(params.surfIdx)] ?? SURFACES[0];
      const k = params.levelK;
      return {
        metrics: [
          { label: 'Mặt cắt z = k', value: formatNum(k, 2), tone: 'accent' },
          { label: 'Giá trị tại (0, 0)', value: formatNum(surf.f(0, 0), 2) },
          { label: 'Miền hiển thị', value: '[-2.5, 2.5]²' },
        ],
        liveLatex: surf.latex,
      };
    }

    case 'c2-gradient': {
      const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
      const surf = custom ?? SURFACES[Math.round(params.surfIdx)] ?? SURFACES[0];
      const x0 = params.x0;
      const y0 = params.y0;
      const fx = surf.fx(x0, y0);
      const fy = surf.fy(x0, y0);
      const theta = (params.dirAngle * Math.PI) / 180;
      const du = fx * Math.cos(theta) + fy * Math.sin(theta);
      const gNorm = Math.sqrt(fx * fx + fy * fy);
      return {
        metrics: [
          { label: 'Độ lớn ||∇f||', value: formatNum(gNorm, 2), tone: 'positive' },
          { label: 'Đạo hàm hướng D_u f', value: formatNum(du, 2), tone: 'accent' },
          { label: 'Cao độ f(x₀, y₀)', value: formatNum(surf.f(x0, y0), 2) },
        ],
        liveLatex: `\\nabla f(${formatNum(x0, 1)}, ${formatNum(y0, 1)}) = (${formatNum(fx, 2)},\\; ${formatNum(fy, 2)})`,
      };
    }

    case 'c2-double-integral': {
      const custom = customFormula ? buildCustomSurface(customFormula, 3.0).surface : null;
      const surf = custom ?? INTEGRAL_SURFACES[Math.round(params.surfIdx)] ?? INTEGRAL_SURFACES[0];
      const n = Math.max(3, Math.round(params.gridN));
      const approx = computeDoubleIntegral(surf.f, 2.0, n);
      const exact = computeDoubleIntegral(surf.f, 2.0, 64);
      return {
        metrics: [
          { label: 'Tổng Riemann 3D', value: formatNum(approx, 2), tone: 'accent' },
          { label: 'Thể tích chính xác', value: formatNum(exact, 2), tone: 'positive' },
          { label: 'Số cột N×N', value: `${n * n} cột` },
        ],
        liveLatex: `\\iint_{[-2,2]^2} f(x,y)\\,dA \\approx ${formatNum(approx, 2)}`,
      };
    }

    case 'c2-extrema': {
      const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
      const surf = custom ?? EXTREMA_SURFACES[Math.round(params.surfIdx)] ?? EXTREMA_SURFACES[0];
      const x0 = params.x0;
      const y0 = params.y0;
      const fxx = surf.fxx(x0, y0);
      const fyy = surf.fyy(x0, y0);
      const fxy = surf.fxy(x0, y0);
      const D = fxx * fyy - fxy * fxy;
      let kind = 'Không kết luận';
      let tone: LiveMetric['tone'] = 'neutral';
      if (D > 0.02) {
        kind = fxx > 0 ? 'Lồi (Hướng cực tiểu)' : 'Lõm (Hướng cực đại)';
        tone = 'positive';
      } else if (D < -0.02) {
        kind = 'Yên ngựa (D < 0)';
        tone = 'warning';
      }
      return {
        metrics: [
          { label: 'Định thức Hessian D', value: formatNum(D, 2), tone },
          { label: 'fₓₓ', value: formatNum(fxx, 2) },
          { label: 'Phân loại', value: kind, tone },
        ],
        liveLatex: `H = \\begin{bmatrix} ${formatNum(fxx, 2)} & ${formatNum(fxy, 2)} \\\\ ${formatNum(fxy, 2)} & ${formatNum(fyy, 2)} \\end{bmatrix},\\quad D = ${formatNum(D, 2)}`,
      };
    }

    case 'prob-events': {
      const mode = Math.round(params.mode ?? 0);
      if (mode === 1) {
        const pA = params.pA ?? 0.67;
        const pB = params.pB ?? 0.8;
        const pAB = Math.min(pA, pB, params.pAB ?? 0.57);
        const pUnion = Math.min(1, Math.max(0, pA + pB - pAB));
        const pOnlyOne = Math.max(0, pA + pB - 2 * pAB);
        return {
          metrics: [
            { label: 'P(A ∪ B)', value: formatNum(pUnion, 4), tone: 'accent' },
            { label: 'Đúng 1 biến cố', value: formatNum(pOnlyOne, 4), tone: 'positive' },
            { label: 'P(Ā ∩ B̄)', value: formatNum(Math.max(0, 1 - pUnion), 4) },
          ],
          liveLatex: `P(A\\cup B)=${formatNum(pA, 2)}+${formatNum(pB, 2)}-${formatNum(pAB, 2)}=${formatNum(pUnion, 4)}`,
        };
      }
      const k = Math.round(params.sumLimit ?? 8);
      let fav = 0;
      for (let x = 1; x <= 6; x++) {
        for (let y = 1; y <= 6; y++) {
          if (x + y < k) fav++;
        }
      }
      const pTheory = fav / 36;
      const trials = Math.max(10, Math.round(params.trials ?? 120));
      let hit = 0;
      let s = (Math.round(params.seed ?? 1) * 1664525 + 1013904223) >>> 0;
      for (let i = 0; i < trials; i++) {
        s = (s * 1664525 + 1013904223) >>> 0;
        const d1 = (s % 6) + 1;
        s = (s * 1664525 + 1013904223) >>> 0;
        const d2 = (s % 6) + 1;
        if (d1 + d2 < k) hit++;
      }
      return {
        metrics: [
          { label: '|A| / |Ω|', value: `${fav} / 36`, tone: 'accent' },
          { label: 'Lý thuyết P(A)', value: formatNum(pTheory, 4), tone: 'positive' },
          { label: `Tần suất (${trials})`, value: formatNum(hit / trials, 4) },
        ],
        liveLatex: `P(X+Y<${k})=\\frac{${fav}}{36}\\approx ${formatNum(pTheory, 4)}`,
      };
    }

    case 'prob-bayes': {
      const mode = Math.round(params.mode ?? 0);
      if (mode === 1) {
        const b1 = params.b1 ?? 0.3;
        const b2 = Math.min(0.95 - b1, params.b2 ?? 0.45);
        const b3 = Math.max(0, 1 - b1 - b2);
        const d1 = params.d1 ?? 0.02;
        const d2 = params.d2 ?? 0.03;
        const d3 = params.d3 ?? 0.02;
        const pA = b1 * d1 + b2 * d2 + b3 * d3;
        const post2 = pA > 0 ? (b2 * d2) / pA : 0;
        const post3 = pA > 0 ? (b3 * d3) / pA : 0;
        return {
          metrics: [
            { label: 'P(Phế phẩm A)', value: formatNum(pA, 4), tone: 'warning' },
            { label: 'P(B₂ | A)', value: `${formatNum(post2 * 100, 1)}%`, tone: 'accent' },
            { label: 'P(B₃ | A)', value: `${formatNum(post3 * 100, 1)}%`, tone: 'positive' },
          ],
          liveLatex: `P(B_3\\mid A)=\\frac{${formatNum(b3, 2)}\\cdot${formatNum(d3, 2)}}{${formatNum(pA, 4)}}=${formatNum(post3, 4)}`,
        };
      }
      const res = computeBayesBinary(
        params.prevalence ?? 0.01,
        params.sensitivity ?? 0.99,
        params.specificity ?? 0.95,
      );
      return {
        metrics: [
          { label: 'Hậu nghiệm P(B|+)', value: `${formatNum(res.ppv * 100, 1)}%`, tone: 'accent' },
          { label: 'TP / FP (1.000)', value: `${Math.round(res.tp * 1000)} / ${Math.round(res.fp * 1000)}`, tone: 'warning' },
          { label: 'P(Dương tính)', value: `${formatNum(res.pPos * 100, 2)}%` },
        ],
        liveLatex: `P(B\\mid +)=\\frac{${formatNum(res.tp, 4)}}{${formatNum(res.pPos, 4)}}=${formatNum(res.ppv, 4)}`,
      };
    }

    case 'prob-rv1d': {
      const mode = Math.round(params.mode ?? 0);
      const a = params.aScale ?? 1;
      const b = params.bShift ?? 0;
      if (mode === 1) {
        const lo = Math.max(100, Math.min(params.cutA ?? 120, params.cutB ?? 250));
        const hi = Math.max(lo + 1, Math.max(params.cutA ?? 120, params.cutB ?? 250));
        const prob = 10000 * (1 / (lo * lo) - 1 / (hi * hi));
        return {
          metrics: [
            { label: 'E(X) tuổi thọ', value: '200.0 giờ', tone: 'accent' },
            { label: `P(${lo}≤X≤${hi})`, value: `${formatNum(prob * 100, 2)}%`, tone: 'positive' },
            { label: 'E(aX+b)', value: formatNum(a * 200 + b, 1) },
          ],
          liveLatex: `P(${lo}\\le X\\le ${hi})=\\int_{${lo}}^{${hi}}\\frac{20000}{x^3}\\,dx=${formatNum(prob, 4)}`,
        };
      }
      const preset = RV1D_DISCRETE_PRESETS[Math.round(params.presetIdx ?? 0)] ?? RV1D_DISCRETE_PRESETS[0];
      const st = rv1dDiscreteStats(preset.xs, preset.ps);
      return {
        metrics: [
          { label: 'Kỳ vọng E(X)', value: formatNum(st.mean, 4), tone: 'accent' },
          { label: 'Phương sai D(X)', value: formatNum(st.variance, 4), tone: 'positive' },
          { label: 'D(aX+b) = a²D(X)', value: formatNum(a * a * st.variance, 4), tone: 'warning' },
        ],
        liveLatex: `E(X)=${formatNum(st.mean, 4)},\\quad D(${formatNum(a, 1)}X+${formatNum(b, 1)})=${formatNum(a * a * st.variance, 4)}`,
      };
    }

    case 'prob-rv2d': {
      const mode = Math.round(params.mode ?? 0);
      if (mode === 1) {
        const rho = Math.max(-0.95, Math.min(0.95, params.rho ?? 0.65));
        const y0 = params.sliceY ?? 0.8;
        const condMean = rho * y0;
        const condSd = Math.sqrt(Math.max(0.01, 1 - rho * rho));
        return {
          metrics: [
            { label: 'Tương quan ρ', value: formatNum(rho, 2), tone: 'accent' },
            { label: `E(X | Y=${formatNum(y0, 1)})`, value: formatNum(condMean, 3), tone: 'positive' },
            { label: 'σ(X | Y=y₀)', value: formatNum(condSd, 3) },
          ],
          liveLatex: `X\\mid(Y=${formatNum(y0, 1)}) \\sim N(${formatNum(condMean, 2)},\\; ${formatNum(condSd * condSd, 2)})`,
        };
      }
      const tbl = RV2D_TABLES[Math.round(params.tableIdx ?? 1)] ?? RV2D_TABLES[1];
      const st = computeRv2dStats(tbl);
      return {
        metrics: [
          { label: 'Cov(X, Y)', value: formatNum(st.cov, 4), tone: 'accent' },
          { label: 'Hệ số ρ', value: formatNum(st.rho, 4), tone: st.rho < 0 ? 'warning' : 'positive' },
          { label: 'E(X) / E(Y)', value: `${formatNum(st.ex, 2)} / ${formatNum(st.ey, 2)}` },
        ],
        liveLatex: `\\sigma_{XY}=${formatNum(st.cov, 4)},\\qquad \\rho_{XY}=${formatNum(st.rho, 4)}`,
      };
    }

    case 'prob-distributions': {
      const mode = Math.round(params.mode ?? 0);
      if (mode === 1) {
        const mu = params.mu ?? 800;
        const sigma = Math.max(0.5, params.sigma ?? 40);
        const aCut = Math.min(params.aCut ?? 778, params.bCut ?? 834);
        const bCut = Math.max(params.aCut ?? 778, params.bCut ?? 834);
        const pArea = normalCdf(bCut, mu, sigma) - normalCdf(aCut, mu, sigma);
        return {
          metrics: [
            { label: `P(${formatNum(aCut, 0)}≤X≤${formatNum(bCut, 0)})`, value: `${formatNum(pArea * 100, 2)}%`, tone: 'accent' },
            { label: 'z₁ / z₂', value: `${formatNum((aCut - mu) / sigma, 2)} / ${formatNum((bCut - mu) / sigma, 2)}` },
            { label: 'μ / σ', value: `${formatNum(mu, 0)} / ${formatNum(sigma, 1)}`, tone: 'positive' },
          ],
          liveLatex: `P(${formatNum(aCut, 0)}\\le X\\le ${formatNum(bCut, 0)})=${formatNum(pArea, 4)}`,
        };
      }
      const n = Math.max(1, Math.round(params.n ?? 15));
      const p = Math.max(0.05, Math.min(0.95, params.p ?? 0.4));
      const Npop = Math.max(n + 2, Math.round(params.Npop ?? 20));
      const Kpop = Math.min(Npop, Math.max(1, Math.round(params.Kpop ?? Math.round(Npop * p))));
      const muBin = n * p;
      const varBin = n * p * (1 - p);
      const pAtMost = binomialCdf(Math.round(n * 0.5), n, p);
      const pPeakHyp = hypergeomPmf(Math.round((n * Kpop) / Npop), Npop, Kpop, n);
      return {
        metrics: [
          { label: 'E(X) = np', value: formatNum(muBin, 2), tone: 'accent' },
          { label: 'D(X) = npq', value: formatNum(varBin, 2), tone: 'positive' },
          { label: `P(X≤${Math.round(n * 0.5)})`, value: formatNum(pAtMost, 4) },
        ],
        liveLatex: `B(${n}, ${formatNum(p, 2)}):\\; \\mu=${formatNum(muBin, 2)},\\; \\sigma^2=${formatNum(varBin, 2)},\\; h_{\\max}=${formatNum(pPeakHyp, 3)}`,
      };
    }

    case 'prob-sampling': {
      const mode = Math.round(params.mode ?? 0);
      const n = Math.max(2, Math.round(params.n ?? 30));
      const df = Math.max(1, Math.round(params.df ?? 8));
      const peakGap = Math.abs(studentTPdf(0, df) - normalPdf(0));
      const tCrit = studentTInvUpper(0.025, df);
      if (mode === 0) {
        const popType = Math.round(params.popType ?? 1);
        const popSigma = popType === 0 ? 1 / Math.sqrt(12) : 1;
        const se = popSigma / Math.sqrt(n);
        return {
          metrics: [
            { label: 'Sai số chuẩn SE', value: formatNum(se, 3), tone: 'accent' },
            { label: 'Đạt chuẩn CLT', value: n >= 30 ? 'Đạt (n ≥ 30)' : 'Cỡ mẫu nhỏ', tone: n >= 30 ? 'positive' : 'warning' },
            { label: 'Cỡ mẫu n', value: `${n}` },
          ],
          liveLatex: `SE(\\bar{X}) = \\frac{\\sigma}{\\sqrt{${n}}} = ${formatNum(se, 3)}`,
        };
      }
      return {
        metrics: [
          { label: 'Bậc tự do ν', value: `${df}`, tone: 'accent' },
          { label: '|t_ν(0) − Z(0)|', value: formatNum(peakGap, 4), tone: peakGap < 0.01 ? 'positive' : 'warning' },
          { label: 't_{0.025; ν}', value: formatNum(tCrit, 3) },
        ],
        liveLatex: `t_{0.025;\\,${df}}=${formatNum(tCrit, 3)}\\quad (z_{0.025}=1.960)`,
      };
    }

    case 'prob-estimation': {
      const mode = Math.round(params.mode ?? 0);
      const conf = params.confLevel ?? 95;
      const alpha = 1 - conf / 100;
      const n = Math.max(4, Math.round(params.n ?? 35));
      const z = normalInvCdf(1 - alpha / 2);
      const tCrit = studentTInvUpper(alpha / 2, Math.max(1, n - 1));
      let center = 2.5;
      let margin = z * (0.3 / Math.sqrt(n));
      let unit = 'μ';
      if (mode === 1) {
        center = 10.0;
        margin = tCrit * (0.2828 / Math.sqrt(n));
        unit = 'μ';
      } else if (mode === 2) {
        center = 0.68;
        margin = z * Math.sqrt((0.68 * 0.32) / n);
        unit = 'p';
      } else if (mode === 3) {
        center = -3.0;
        margin = z * Math.sqrt(36 / n + 64 / Math.max(10, Math.round(n * 1.5)));
        unit = 'μ₁−μ₂';
      }
      return {
        metrics: [
          { label: `Khoảng ${conf}%`, value: `(${formatNum(center - margin, 3)}; ${formatNum(center + margin, 3)})`, tone: 'accent' },
          { label: 'Sai số biên ε', value: formatNum(margin, 4), tone: 'positive' },
          { label: 'Hệ số tới hạn', value: formatNum(mode === 1 ? tCrit : z, 3) },
        ],
        liveLatex: `${unit} \\in (${formatNum(center - margin, 3)};\\; ${formatNum(center + margin, 3)}),\\quad \\varepsilon=${formatNum(margin, 4)}`,
      };
    }

    case 'prob-hypothesis': {
      const sided = Math.round(params.sided ?? 1);
      const alpha = Math.max(0.005, Math.min(0.2, params.alpha ?? 0.04));
      const n = Math.max(10, Math.round(params.n ?? 100));
      const testType = Math.round(params.testType ?? 1);
      const zCrit = sided === 0 ? normalInvCdf(1 - alpha / 2) : normalInvCdf(1 - alpha);
      const effect = Math.max(0.05, params.effect ?? 0.2);
      const ncp = effect * Math.sqrt(n);
      const beta =
        sided === 0
          ? normalCdf(zCrit - ncp) - normalCdf(-zCrit - ncp)
          : normalCdf(zCrit - ncp);
      const power = Math.max(0, Math.min(1, 1 - beta));
      const zObs =
        testType === 1
          ? (0.7 - 0.6) / Math.sqrt((0.6 * 0.4) / n)
          : testType === 0
            ? (7.8 - 8.0) / (0.5 / Math.sqrt(n))
            : (42 - 46) / (11.9 / Math.sqrt(n));
      const pVal =
        sided === 0
          ? 2 * (1 - normalCdf(Math.abs(zObs)))
          : sided > 0
            ? 1 - normalCdf(zObs)
            : normalCdf(zObs);
      return {
        metrics: [
          { label: 'Thống kê z_obs', value: formatNum(zObs, 3), tone: 'accent' },
          { label: 'p-value', value: formatNum(pVal, 4), tone: pVal < alpha ? 'positive' : 'warning' },
          { label: 'Lực kiểm định 1−β', value: `${formatNum(power * 100, 1)}%`, tone: 'positive' },
        ],
        liveLatex: `z_{\\text{obs}}=${formatNum(zObs, 3)},\\quad p=${formatNum(pVal, 4)},\\quad 1-\\beta=${formatNum(power * 100, 1)}\\%`,
      };
    }

    case 'prob-regression': {
      const showOutlier = (params.showOutlier ?? 0) > 0.5;
      const pts = showOutlier
        ? [...XSTK_RAIN_DATA, { x: 7.8, y: 148 }]
        : XSTK_RAIN_DATA;
      const fit = fitOlsRegression(pts);
      const x0 = params.x0 ?? 4.8;
      const conf = params.confLevel ?? 98;
      const alpha = 1 - conf / 100;
      const tCrit = studentTInvUpper(alpha / 2, Math.max(1, fit.n - 2));
      const yHat0 = fit.a + fit.b * x0;
      const leverage = 1 / fit.n + ((x0 - fit.xBar) ** 2) / fit.sxx;
      const ciHalf = tCrit * fit.s * Math.sqrt(leverage);
      const piHalf = tCrit * fit.s * Math.sqrt(1 + leverage);
      return {
        metrics: [
          { label: 'R² giải thích', value: `${formatNum(fit.r2 * 100, 1)}%`, tone: showOutlier ? 'warning' : 'positive' },
          { label: `ŷ(${formatNum(x0, 1)})`, value: formatNum(yHat0, 2), tone: 'accent' },
          { label: `PI vs CI (${conf}%)`, value: `±${formatNum(piHalf, 2)} / ±${formatNum(ciHalf, 2)}` },
        ],
        liveLatex: `\\hat{y}=${formatNum(fit.a, 2)}${fit.b >= 0 ? '+' : ''}${formatNum(fit.b, 2)}x,\\quad R^2=${formatNum(fit.r2, 3)}`,
      };
    }
  }
}
