import type { ModuleId, ParamValues } from '../types/math';
import type { CameraPreset } from '../types/sceneActions';

export interface CounterexampleRemediation {
  moduleId: ModuleId;
  params: ParamValues;
  customFormula?: string;
  camera?: CameraPreset;
  playAnimation?: boolean;
  ghostId?: string;
  label: string;
}

/**
 * Targeted 3D counterexamples used when correcting common misconceptions in Live Poll
 * and powering one-tap AI↔3D demo launchers.
 */
export const MODULE_REMEDIATIONS: Record<ModuleId, CounterexampleRemediation> = {
  'la-systems': {
    moduleId: 'la-systems',
    params: { sysMode: 1, viewMode: 0, d1: 0.4, d2: -0.2, d3: 0.2 },
    camera: 'default',
    label: 'Phản ví dụ: Hệ vô số nghiệm (xₙ + xₚ)',
  },
  'la-transform': {
    moduleId: 'la-transform',
    params: {
      a11: 1,
      a12: 0.8,
      a13: 0,
      a21: 0,
      a22: 0,
      a23: 0,
      a31: 0.2,
      a32: 0.6,
      a33: 1,
      t: 0,
    },
    camera: 'default',
    playAnimation: true,
    ghostId: 'det-zero-rotate',
    label: 'Phản ví dụ: Ép phẳng |A| = 0',
  },
  'la-vectors': {
    moduleId: 'la-vectors',
    params: { ux: 2.0, uy: 0, uz: 0, vx: 0, vy: 1.8, vz: 0, c1: 0.8, c2: 0.6, showCross: 1, showProj: 1 },
    camera: 'default',
    label: 'Phản ví dụ: Hai véc tơ trực giao u ⊥ v',
  },
  'la-orthogonal': {
    moduleId: 'la-orthogonal',
    params: { t: 0, normalize: 1 },
    camera: 'default',
    playAnimation: true,
    label: 'Hoạt ảnh Gram–Schmidt & chuẩn hóa Q',
  },
  'la-least-squares': {
    moduleId: 'la-least-squares',
    params: { lsMode: 0, bx: 2.2, by: -1.4, bz: 1.6 },
    camera: 'default',
    ghostId: 'non-ortho-proj',
    label: 'Phản ví dụ: Sai số chiếu e ⊥ C(A)',
  },
  'la-eigen': {
    moduleId: 'la-eigen',
    params: { viewMode: 1, s11: 1.0, s22: -0.8, s12: 0.1, t: 1 },
    camera: 'default',
    label: 'Phản ví dụ: Mặt yên ngựa (Δ₂ < 0)',
  },
  'la-svd': {
    moduleId: 'la-svd',
    params: { t: 3, s1: 2.0, s2: 1.3, s3: 0 },
    camera: 'default',
    label: 'Phản ví dụ: Hạng thấp σ₃ = 0',
  },
  'la-basis': {
    moduleId: 'la-basis',
    params: { basisMode: 0, tilt: 1.0 },
    camera: 'default',
    label: 'Chuyển hệ cơ sở lệch trục',
  },
  'c1-derivative': {
    moduleId: 'c1-derivative',
    params: { funcIdx: 0, x0: 1.0, h: 0.04, showDerivCurve: 1 },
    camera: 'front',
    ghostId: 'secant-vs-tangent',
    label: 'Phản ví dụ: Tiếp tuyến ngang tại f′(1) = 0',
  },
  'c1-riemann': {
    moduleId: 'c1-riemann',
    params: { funcIdx: 0, n: 6, method: 0, a: -2, b: 2 },
    camera: 'front',
    label: 'Phản ví dụ: Chia thô lấy mẫu Trái (n = 6)',
  },
  'c1-revolution': {
    moduleId: 'c1-revolution',
    params: { funcIdx: 0, sweepAngle: 20, b: 1.8 },
    camera: 'default',
    playAnimation: true,
    label: 'Quay vật thể tròn xoay 360°',
  },
  'c1-taylor': {
    moduleId: 'c1-taylor',
    params: { funcIdx: 0, degree: 5, x0: 0, showError: 1 },
    camera: 'front',
    ghostId: 'taylor-global-trap',
    label: 'Đa thức Taylor bậc 5 & sai số',
  },
  'c2-surface': {
    moduleId: 'c2-surface',
    params: { surfIdx: 2, levelK: 0, showSlice: 1 },
    customFormula: '0.3*(x^2 - y^2)',
    camera: 'default',
    playAnimation: true,
    label: 'Phản ví dụ: Yên ngựa cắt tại k = 0',
  },
  'c2-gradient': {
    moduleId: 'c2-gradient',
    params: { surfIdx: 3, x0: 1.0, y0: 0.8 },
    camera: 'default',
    ghostId: 'grad-tangent-trap',
    label: 'Vectơ Gradient vuông góc đường mức',
  },
  'c2-double-integral': {
    moduleId: 'c2-double-integral',
    params: { surfIdx: 0, gridN: 14, surfaceOpacity: 0.45 },
    camera: 'default',
    label: 'Lưới mịn Riemann 3D (14×14)',
  },
  'c2-extrema': {
    moduleId: 'c2-extrema',
    params: { surfIdx: 0, x0: 1.0, y0: -1.0 },
    camera: 'default',
    ghostId: 'saddle-is-min',
    label: 'Phản ví dụ: Điểm yên ngựa (D < 0)',
  },
  'prob-events': {
    moduleId: 'prob-events',
    params: { mode: 1, pA: 0.67, pB: 0.8, pAB: 0.57, trials: 200 },
    camera: 'default',
    ghostId: 'events-double-count',
    label: 'Phản ví dụ: Vùng giao đếm 2 lần',
  },
  'prob-bayes': {
    moduleId: 'prob-bayes',
    params: { mode: 0, prevalence: 0.01, sensitivity: 0.99, specificity: 0.95 },
    camera: 'default',
    ghostId: 'bayes-base-rate',
    label: 'Phản ví dụ: Bệnh hiếm 1% & FP lớn',
  },
  'prob-rv1d': {
    moduleId: 'prob-rv1d',
    params: { mode: 0, presetIdx: 1, aScale: 2, bShift: 2 },
    camera: 'default',
    ghostId: 'rv1d-var-linear',
    label: 'Phản ví dụ: D(aX+b) = a²D(X)',
  },
  'prob-rv2d': {
    moduleId: 'prob-rv2d',
    params: { mode: 1, rho: 0, sliceY: 0.5 },
    camera: 'default',
    ghostId: 'rv2d-uncorr-indep',
    label: 'Phản ví dụ: ρ = 0 nhưng Y = X²',
  },
  'prob-distributions': {
    moduleId: 'prob-distributions',
    params: { mode: 0, n: 5, p: 0.5, Npop: 20, Kpop: 10, nHyper: 5, showHyper: 1 },
    camera: 'default',
    ghostId: 'dist-bin-vs-hyper',
    label: 'So sánh Nhị thức vs Siêu bội (N nhỏ)',
  },
  'prob-sampling': {
    moduleId: 'prob-sampling',
    params: { mode: 0, popType: 1, n: 36 },
    camera: 'default',
    ghostId: 'samp-se-vs-sigma',
    label: 'Phản ví dụ: SE = σ/√n (không phải σ)',
  },
  'prob-estimation': {
    moduleId: 'prob-estimation',
    params: { mode: 0, confLevel: 95, n: 35, seed: 2 },
    camera: 'default',
    ghostId: 'est-fixed-mu',
    label: 'Phản ví dụ: μ cố định, khoảng ngẫu nhiên',
  },
  'prob-hypothesis': {
    moduleId: 'prob-hypothesis',
    params: { testType: 1, sided: 1, alpha: 0.01, n: 100, effect: 0.2 },
    camera: 'default',
    ghostId: 'hyp-alpha-beta-tradeoff',
    label: 'Phản ví dụ: Giảm α làm β tăng',
  },
  'prob-regression': {
    moduleId: 'prob-regression',
    params: { mode: 2, showOutlier: 0, x0: 4.8, confLevel: 98 },
    camera: 'default',
    ghostId: 'reg-ci-vs-pi',
    label: 'Phản ví dụ: Dải PI rộng hơn CI',
  },
};

export interface QuickDemoPreset {
  id: string;
  label: string;
  shortDesc: string;
  remediation: CounterexampleRemediation;
  aiPrompt: string;
}

export const QUICK_AI_DEMOS: QuickDemoPreset[] = [
  {
    id: 'demo-det-zero',
    label: 'Ép phẳng ma trận |A| = 0',
    shortDesc: 'Bài 1.2 · Hoạt ảnh t: 0 → 1',
    remediation: MODULE_REMEDIATIONS['la-transform'],
    aiPrompt:
      'Mình vừa mở mô phỏng 1.2 với ma trận suy biến |A| = 0. Hãy giải thích ngắn gọn 3 câu vì sao khối hộp 3D bị ép phẳng và liên hệ tới hạng r(A).',
  },
  {
    id: 'demo-saddle',
    label: 'Khám phá mặt yên ngựa',
    shortDesc: 'Bài 3.1 · z = 0.3(x² − y²)',
    remediation: MODULE_REMEDIATIONS['c2-surface'],
    aiPrompt:
      'Mình vừa vẽ mặt yên ngựa z = 0.3(x^2 - y^2) ở bài 3.1 với mặt cắt k = 0. Hãy giải thích ngắn gọn 3 câu hình dạng đường mức chữ X và tại sao gốc tọa độ không phải cực trị.',
  },
];

export const GHOST_QUICK_DEMO: QuickDemoPreset = {
  id: 'demo-ghost-det',
  label: 'Xem thử Bóng Ma: Sai vs Đúng 3D',
  shortDesc: 'Bài 1.2 · det(2A) = 2·det(A) vs 8·det(A)',
  remediation: {
    moduleId: 'la-transform',
    params: {
      t: 1,
      a11: 1.0,
      a12: 0.25,
      a13: 0,
      a21: 0,
      a22: 0.9,
      a23: 0.15,
      a31: 0,
      a32: 0,
      a33: 1.0,
    },
    camera: 'default',
    playAnimation: false,
    ghostId: 'det-linear-trap',
    label: 'Đối chiếu Bóng Ma: det(2A)',
  },
  aiPrompt:
    'Mình đang bật lớp Bóng Ma ở bài 1.2 để so sánh hiểu lầm det(2A) = 2·det(A) với thực tế 2³·det(A) = 8·det(A). Hãy giải thích thật ngắn gọn 2–3 câu vì sao khối xanh lớn gấp 4 lần bóng ma đỏ.',
};
