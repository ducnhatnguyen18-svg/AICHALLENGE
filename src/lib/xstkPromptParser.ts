import type { ModuleId, ParamValues } from '../types/math';
import {
  computeBayesBinary,
  fitOlsRegression,
  normalCdf,
  normalInvCdf,
  XSTK_RAIN_DATA,
} from './probMath';

export interface XstkQuickParseResult {
  moduleId: ModuleId;
  moduleCode: string;
  title: string;
  params: Partial<ParamValues>;
  steps: string[];
  finalAnswer: string;
}

/**
 * Deterministic client-side parser for Vietnamese/math Probability & Statistics queries
 * so Omnibox (Ctrl+K) and quick prompts jump immediately to modules 4.1–4.9 with parameters set.
 */
export function parseXstkPrompt(raw: string): XstkQuickParseResult | null {
  const text = raw.trim();
  if (!text) return null;
  const lower = text.toLowerCase();

  // 1) Normal distribution: X ~ N(170, 8^2) / N(800, 40) + P(a < X < b)
  const normMatch = text.match(/N\s*\(\s*(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)\s*(\^2|²)?\s*\)/i);
  if (normMatch || (lower.includes('phân phối chuẩn') && /\d/.test(text))) {
    const mu = normMatch ? Number(normMatch[1]) : 800;
    const rawS = normMatch ? Number(normMatch[2]) : 40;
    const sigma = normMatch && normMatch[3] ? rawS : rawS > 15 && !normMatch?.[3] ? rawS : rawS;
    const rangeMatch = text.match(/P\s*\(\s*(-?\d+(?:\.\d+)?)\s*[<>≤≥]\s*[XZ]\s*[<>≤≥]\s*(-?\d+(?:\.\d+)?)\s*\)/i);
    const a = rangeMatch ? Number(rangeMatch[1]) : mu - 1.2 * sigma;
    const b = rangeMatch ? Number(rangeMatch[2]) : mu + 1.2 * sigma;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const z1 = (lo - mu) / Math.max(1e-6, sigma);
    const z2 = (hi - mu) / Math.max(1e-6, sigma);
    const prob = normalCdf(hi, mu, sigma) - normalCdf(lo, mu, sigma);
    return {
      moduleId: 'prob-distributions',
      moduleCode: '4.5',
      title: `Phân phối chuẩn N(${mu}, ${sigma}²)`,
      params: {
        mode: 1,
        mu,
        sigma: Math.max(1, sigma),
        aCut: Math.round(lo * 10) / 10,
        bCut: Math.round(hi * 10) / 10,
      },
      steps: [
        `Chuẩn hóa Z = (X − μ) / σ với μ = ${mu}, σ = ${sigma}.`,
        `z₁ = (${lo} − ${mu}) / ${sigma} = ${z1.toFixed(3)},  z₂ = (${hi} − ${mu}) / ${sigma} = ${z2.toFixed(3)}.`,
        `P(${lo} < X < ${hi}) = Φ(${z2.toFixed(2)}) − Φ(${z1.toFixed(2)}) = ${prob.toFixed(4)}.`,
      ],
      finalAnswer: `P(${lo} < X < ${hi}) ≈ ${(prob * 100).toFixed(2)}% (${prob.toFixed(4)})`,
    };
  }

  // 2) Bayes / disease screening: "bệnh 0.5%, test nhạy 99%" or "bayes"
  if (lower.includes('bayes') || lower.includes('bệnh') || lower.includes('xét nghiệm') || lower.includes('dương tính')) {
    const pctNums = [...text.matchAll(/(\d+(?:[.,]\d+)?)\s*%/g)].map((m) => Number(m[1].replace(',', '.')));
    const baseRate = pctNums[0] ? Math.max(0.1, Math.min(50, pctNums[0])) / 100 : 0.01;
    const sens = pctNums[1] ? Math.max(50, Math.min(99.9, pctNums[1])) / 100 : 0.99;
    const spec = pctNums[2] ? Math.max(50, Math.min(99.9, pctNums[2])) / 100 : 0.95;
    const b = computeBayesBinary(baseRate, sens, spec);
    return {
      moduleId: 'prob-bayes',
      moduleCode: '4.2',
      title: 'Quy tắc Bayes · Xét nghiệm',
      params: {
        mode: 0,
        prevalence: Number(baseRate.toFixed(4)),
        sensitivity: Number(sens.toFixed(3)),
        specificity: Number(spec.toFixed(3)),
      },
      steps: [
        `Đặt D: mắc bệnh (P(D) = ${(baseRate * 100).toFixed(2)}%), +: dương tính.`,
        `TP = P(D)·P(+|D) = ${(b.tp * 1000).toFixed(2)}/1000;  FP = P(D̄)·P(+|D̄) = ${(b.fp * 1000).toFixed(2)}/1000.`,
        `P(D|+) = TP / (TP + FP) = ${(b.ppv * 100).toFixed(2)}%.`,
      ],
      finalAnswer: `Xác suất mắc bệnh thật khi dương tính: P(D|+) ≈ ${(b.ppv * 100).toFixed(2)}%`,
    };
  }

  // 3) Hypothesis test for proportion: "n=100, x=70, kiểm định p > 0.6"
  if (lower.includes('kiểm định') || lower.includes('giả thuyết') || lower.includes('h0') || lower.includes('h1')) {
    const nM = text.match(/n\s*=\s*(\d+)/i);
    const xM = text.match(/x\s*=\s*(\d+)/i);
    const p0M = text.match(/p\s*[>≠<]\s*(0?\.\d+)/i);
    const alphaM = text.match(/(?:alpha|α)\s*=\s*(0?\.\d+)/i);
    const n = nM ? Math.max(20, Math.min(500, Number(nM[1]))) : 100;
    const x = xM ? Math.max(0, Math.min(n, Number(xM[1]))) : 70;
    const p0 = p0M ? Math.max(0.05, Math.min(0.95, Number(p0M[1]))) : 0.6;
    const alpha = alphaM ? Math.max(0.005, Math.min(0.2, Number(alphaM[1]))) : 0.04;
    const pHat = x / n;
    const zObs = (pHat - p0) / Math.sqrt((p0 * (1 - p0)) / n);
    const tail = text.includes('>') ? 1 : text.includes('<') ? 2 : 0;
    const zCrit = tail === 0 ? normalInvCdf(1 - alpha / 2) : normalInvCdf(1 - alpha);
    const reject =
      tail === 1 ? zObs >= zCrit : tail === 2 ? zObs <= -zCrit : Math.abs(zObs) >= zCrit;
    return {
      moduleId: 'prob-hypothesis',
      moduleCode: '4.8',
      title: `Kiểm định tỷ lệ (n=${n}, x=${x}, p₀=${p0})`,
      params: {
        testType: 1,
        sided: tail === 2 ? -1 : tail,
        n,
        alpha,
        effect: Number(Math.max(0.05, Math.min(0.6, Math.abs(pHat - p0))).toFixed(2)),
      },
      steps: [
        `H₀: p = ${p0}, đối thuyết ${tail === 1 ? `H₁: p > ${p0}` : tail === 2 ? `H₁: p < ${p0}` : `H₁: p ≠ ${p0}`} với α = ${alpha}.`,
        `Tỷ lệ mẫu p̂ = ${x}/${n} = ${pHat.toFixed(3)} → z = (p̂ − p₀) / √(p₀q₀/n) = ${zObs.toFixed(3)}.`,
        `Giá trị tới hạn z_th = ${zCrit.toFixed(3)} → ${reject ? 'z ∈ miền bác bỏ ⇒ Bác bỏ H₀' : 'z ∉ miền bác bỏ ⇒ Chưa đủ cơ sở bác bỏ H₀'}.`,
      ],
      finalAnswer: reject ? `Bác bỏ H₀ (z = ${zObs.toFixed(2)})` : `Chấp nhận H₀ (z = ${zObs.toFixed(2)})`,
    };
  }

  // 4) Regression / correlation
  if (lower.includes('hồi quy') || lower.includes('tương quan') || lower.includes('dự báo') || lower.includes('sse')) {
    const ols = fitOlsRegression(XSTK_RAIN_DATA, 4.8, 0.98);
    return {
      moduleId: 'prob-regression',
      moduleCode: '4.9',
      title: 'Hồi quy tuyến tính & Dự báo',
      params: { mode: 0, x0: 4.8, confLevel: 98, showOutlier: 0 },
      steps: [
        `Dùng bộ số liệu thực nghiệm Bài 13–14 (n = 9, x̄ = 5.0, ȳ = ${ols.yBar.toFixed(2)}).`,
        `b = S_xy / S_xx = ${ols.b.toFixed(3)},  a = ȳ − bx̄ = ${ols.a.toFixed(3)}.`,
        `Hệ số xác định R² = ${ols.r2.toFixed(3)}; dự báo tại x₀ = 4.8: ŷ₀ = ${ols.yHatAtX0.toFixed(2)}.`,
      ],
      finalAnswer: `ŷ = ${ols.a.toFixed(2)} ${ols.b >= 0 ? '+' : '−'} ${Math.abs(ols.b).toFixed(2)}x (R² = ${(ols.r2 * 100).toFixed(1)}%)`,
    };
  }

  // 5) Confidence interval / estimation
  if (lower.includes('ước lượng') || lower.includes('khoảng tin cậy') || lower.includes('tin cậy')) {
    return {
      moduleId: 'prob-estimation',
      moduleCode: '4.7',
      title: 'Khoảng tin cậy & Ước lượng',
      params: { mode: 2, n: 500, confLevel: 95 },
      steps: [
        'Mở mô phỏng 50 khoảng tin cậy 3D xung quanh tham số thực.',
        'So sánh khoảng xanh (chứa tham số) và đỏ (trượt) khi đổi độ tin cậy 90% / 95% / 99%.',
      ],
      finalAnswer: 'Tỷ lệ chứa tham số tiệm cận đúng độ tin cậy 1 − α',
    };
  }

  return null;
}
