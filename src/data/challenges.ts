import {
  buildSvdDemo,
  C1_FUNCTIONS,
  det3,
  dot3,
  EXTREMA_SURFACES,
  formatNum,
  INTEGRAL_SURFACES,
  type Mat3,
  quadraticFormStatus,
  rankMatrix,
  RIEMANN_FUNCTIONS,
  riemannSum,
  simpsonIntegral,
  solveLeastSquaresPlane,
  SURFACES,
  type Vec3,
  computeDoubleIntegral,
} from '../lib/mathEngine';
import {
  buildCustomC1Func,
  buildCustomSurface,
} from '../lib/formulaParser';
import type { ModuleId, ParamValues } from '../types/math';

export interface ChallengeCheckResult {
  passed: boolean;
  progressLabel: string;
  targetLabel: string;
  detail: string;
}

export interface ManipulativeChallenge {
  id: string;
  moduleId: ModuleId;
  title: string;
  instruction: string;
  hint: string;
  targetLabel: string;
  startingParams?: Partial<ParamValues>;
  clearCustomFormula?: boolean;
  check: (params: ParamValues, customFormula?: string) => ChallengeCheckResult;
}

export const CHALLENGES_BY_MODULE: Partial<Record<ModuleId, ManipulativeChallenge[]>> = {
  'la-systems': [
    {
      id: 'la-systems-singular',
      moduleId: 'la-systems',
      title: 'Tạo hệ vô số nghiệm',
      instruction:
        'Chuyển cấu hình hệ sao cho r(A) = r([A|b]) < 3 để 3 mặt phẳng cắt nhau theo một đường thẳng (hệ có vô số nghiệm).',
      hint: 'Chọn trạng thái nghiệm "Vô số (xₙ+xₚ)" trong mục Cấu hình hệ.',
      targetLabel: 'r(A) = r([A|b]) = 2',
      startingParams: { sysMode: 0, viewMode: 0 },
      check: (params) => {
        const mode = Math.round(params.sysMode ?? 0);
        const passed = mode === 1;
        return {
          passed,
          progressLabel:
            mode === 0
              ? 'r(A) = 3 / r([A|b]) = 3'
              : mode === 1
                ? 'r(A) = 2 / r([A|b]) = 2'
                : 'r(A) = 2 / r([A|b]) = 3',
          targetLabel: 'r(A) = r([A|b]) = 2',
          detail: passed
            ? 'Chuẩn xác! Nghiệm tổng quát có dạng x = xₙ + xₚ tạo thành một đường thẳng.'
            : 'Hệ hiện chưa có vô số nghiệm. Hãy quan sát điều kiện Cronecker–Capelli.',
        };
      },
    },
  ],

  'la-transform': [
    {
      id: 'la-transform-flatten',
      moduleId: 'la-transform',
      title: 'Ép phẳng không gian 3D (|A| = 0)',
      instruction:
        'Điều chỉnh các phần tử của ma trận A để định thức |A| tiến sát về 0 (|A| < 0.05), làm khối hộp 3D xẹp phẳng xuống thành mặt phẳng hoặc đường thẳng.',
      hint: 'Thử kéo cả hàng 2 (a₂₁, a₂₂, a₂₃) về 0, hoặc làm hai hàng tỉ lệ với nhau.',
      targetLabel: '||A|| < 0.05',
      startingParams: {
        t: 1,
        a11: 1.2,
        a12: 0.4,
        a13: 0,
        a21: 0,
        a22: 1.0,
        a23: 0.3,
        a31: 0,
        a32: 0,
        a33: 1.1,
      },
      check: (params) => {
        const A: Mat3 = [
          [params.a11 ?? 0, params.a12 ?? 0, params.a13 ?? 0],
          [params.a21 ?? 0, params.a22 ?? 0, params.a23 ?? 0],
          [params.a31 ?? 0, params.a32 ?? 0, params.a33 ?? 0],
        ];
        const d = det3(A);
        const r = rankMatrix(A);
        const passed = Math.abs(d) < 0.05 && (params.t ?? 1) > 0.25;
        return {
          passed,
          progressLabel: `|A| = ${formatNum(d, 2)} · r(A) = ${r}`,
          targetLabel: '∣|A|∣ < 0.05',
          detail: passed
            ? `Hoàn thành! Không gian đã suy biến xuống ${r} chiều (dim Ker T = ${3 - r}).`
            : Math.abs(d) < 0.05
              ? 'Ma trận đã suy biến! Kéo thanh tiến trình t > 0.25 để thấy khối hộp ép phẳng.'
              : 'Thử giảm một phần tử trên đường chéo chính hoặc làm một hàng phụ thuộc tuyến tính.',
        };
      },
    },
    {
      id: 'la-transform-flip',
      moduleId: 'la-transform',
      title: 'Đảo ngược định hướng không gian',
      instruction:
        'Kéo các hệ số của ma trận A để định thức âm mạnh (|A| ≤ −0.8), làm khối hộp bị lật ngược định hướng bàn tay phải.',
      hint: 'Đổi dấu a₁₁ từ dương sang âm (ví dụ a₁₁ = −1.2).',
      targetLabel: '|A| ≤ −0.80',
      startingParams: {
        t: 1,
        a11: 1.0,
        a12: 0,
        a13: 0,
        a21: 0,
        a22: 1.0,
        a23: 0,
        a31: 0,
        a32: 0,
        a33: 1.0,
      },
      check: (params) => {
        const A: Mat3 = [
          [params.a11 ?? 0, params.a12 ?? 0, params.a13 ?? 0],
          [params.a21 ?? 0, params.a22 ?? 0, params.a23 ?? 0],
          [params.a31 ?? 0, params.a32 ?? 0, params.a33 ?? 0],
        ];
        const d = det3(A);
        const passed = d <= -0.8;
        return {
          passed,
          progressLabel: `|A| = ${formatNum(d, 2)}`,
          targetLabel: '|A| ≤ −0.80',
          detail: passed
            ? 'Tuyệt vời! Khi |A| < 0, phép biến đổi tuyến tính đảo ngược định hướng của không gian 3D.'
            : 'Hãy làm một trục bị phản xạ qua gốc tọa độ (giá trị âm).',
        };
      },
    },
  ],

  'la-vectors': [
    {
      id: 'la-vectors-ortho',
      moduleId: 'la-vectors',
      title: 'Chỉnh hai véc tơ trực giao u ⊥ v',
      instruction:
        'Kéo tọa độ của u hoặc v sao cho hai véc tơ khác 0 và vuông góc với nhau (|uᵀv| < 0.1).',
      hint: 'Tính nhanh tích vô hướng uₓvₓ + uᵧvᵧ + u_z v_z = 0 (ví dụ chỉnh uᵧ, u_z hoặc vₓ, vᵧ).',
      targetLabel: '|uᵀv| < 0.10',
      startingParams: { ux: 2.0, uy: 1.0, uz: 0.5, vx: 0.5, vy: 1.2, vz: 2.0 },
      check: (params) => {
        const u: Vec3 = [params.ux ?? 0, params.uy ?? 0, params.uz ?? 0];
        const v: Vec3 = [params.vx ?? 0, params.vy ?? 0, params.vz ?? 0];
        const nu = Math.hypot(...u);
        const nv = Math.hypot(...v);
        const dot = dot3(u, v);
        const passed = nu > 0.3 && nv > 0.3 && Math.abs(dot) < 0.1;
        return {
          passed,
          progressLabel: `uᵀv = ${formatNum(dot, 2)}`,
          targetLabel: '|uᵀv| < 0.10',
          detail: passed
            ? 'Chính xác! Hai véc tơ đã tạo góc vuông 90° trong không gian.'
            : nu <= 0.3 || nv <= 0.3
              ? 'Hãy giữ độ dài cả hai véc tơ lớn hơn 0.3 nhé.'
              : 'Tiếp tục chỉnh tọa độ để tích vô hướng uᵀv tiến về 0.',
        };
      },
    },
  ],

  'la-orthogonal': [
    {
      id: 'la-orthogonal-finish',
      moduleId: 'la-orthogonal',
      title: 'Hoàn tất trực chuẩn hóa Q',
      instruction:
        'Bật chế độ chuẩn hóa độ dài 1 và kéo tiến trình Gram–Schmidt t ≥ 0.95 để thu được cơ sở trực chuẩn {w₁, w₂, w₃}.',
      hint: 'Đảm bảo các véc tơ gốc độc lập tuyến tính, bật ô "Chuẩn hóa về độ dài 1", rồi kéo t tới 1.',
      targetLabel: 't ≥ 0.95 & trực chuẩn',
      startingParams: { t: 0.1, normalize: 0 },
      check: (params) => {
        const t = params.t ?? 0;
        const normOn = (params.normalize ?? 0) > 0.5;
        const passed = t >= 0.95 && normOn;
        return {
          passed,
          progressLabel: `t = ${Math.round(t * 100)}% · Chuẩn hóa: ${normOn ? 'Bật' : 'Tắt'}`,
          targetLabel: 't ≥ 95% · Chuẩn hóa: Bật',
          detail: passed
            ? 'Hoàn hảo! Ba véc tơ bây giờ vuông góc đôi một và đều có độ dài bằng 1.'
            : !normOn
              ? 'Đừng quên bật tùy chọn chuẩn hóa wᵢ = uᵢ / ‖uᵢ‖.'
              : 'Kéo thanh tiến trình t lên gần 100% để hoàn thành phép trực giao hóa.',
        };
      },
    },
  ],

  'la-least-squares': [
    {
      id: 'la-least-squares-zero-err',
      moduleId: 'la-least-squares',
      title: 'Đưa véc tơ b nằm vào C(A)',
      instruction:
        'Ở chế độ "Chiếu lên C(A)", kéo tọa độ b = (b₁, b₂, b₃) sao cho sai số chiếu ‖e‖ = ‖b − p‖ < 0.15 (lúc này hệ Ax = b có nghiệm đúng).',
      hint: 'Mặt phẳng C(A) sinh bởi (1, 2, 0) và (0, −1, 3). Ví dụ tổng hai cột là (1, 1, 3).',
      targetLabel: '‖e‖ < 0.15',
      startingParams: { lsMode: 0, bx: -2.0, by: 0.0, bz: -2.0 },
      check: (params) => {
        const mode = Math.round(params.lsMode ?? 0);
        const a1: Vec3 = [1, 2, 0];
        const a2: Vec3 = [0, -1, 3];
        const b: Vec3 = [params.bx ?? 0, params.by ?? 0, params.bz ?? 0];
        const res = solveLeastSquaresPlane(a1, a2, b);
        const passed = mode === 0 && res.valid && res.errorNorm < 0.15;
        return {
          passed,
          progressLabel:
            mode === 0 ? `‖e‖ = ${formatNum(res.errorNorm, 2)}` : 'Hãy chuyển về "Chiếu lên C(A)"',
          targetLabel: '‖e‖ < 0.15',
          detail: passed
            ? 'Tuyệt vời! Vì b nằm sát trong C(A), nghiệm x̂ gần như là nghiệm chính xác của Ax = b.'
            : 'Hãy giảm khoảng cách vuông góc từ mũi tên đỏ b tới mặt phẳng xanh C(A).',
        };
      },
    },
  ],

  'la-eigen': [
    {
      id: 'la-eigen-saddle',
      moduleId: 'la-eigen',
      title: 'Kéo tham số để tạo mặt yên ngựa',
      instruction:
        'Chuyển sang chế độ "Dạng toàn phương xᵀAx" và kéo a₁₁, a₂₂, a₁₂ sao cho Δ₂ = a₁₁a₂₂ − a₁₂² < −0.2 (ma trận không xác định).',
      hint: 'Đặt a₁₁ dương và a₂₂ âm (ví dụ a₁₁ = 1.0, a₂₂ = −0.8), hoặc tăng mạnh |a₁₂|.',
      targetLabel: 'Δ₂ < −0.20 (Yên ngựa)',
      startingParams: { viewMode: 1, s11: 1.0, s22: 0.8, s12: 0.1 },
      check: (params) => {
        const viewMode = Math.round(params.viewMode ?? 0);
        const qf = quadraticFormStatus(params.s11 ?? 0, params.s12 ?? 0, params.s22 ?? 0);
        const passed = viewMode === 1 && qf.d2 < -0.2;
        return {
          passed,
          progressLabel:
            viewMode === 1 ? `Δ₂ = ${formatNum(qf.d2, 2)} (${qf.label})` : 'Chưa ở chế độ xᵀAx',
          targetLabel: 'Δ₂ < −0.20',
          detail: passed
            ? 'Chính xác! Hai trị riêng trái dấu nhau nên mặt cong tạo hình yên ngựa kinh điển.'
            : viewMode !== 1
              ? 'Hãy chuyển chế độ trực quan hóa sang "Dạng toàn phương xᵀAx".'
              : 'Thử kéo a₂₂ xuống âm hoặc tăng |a₁₂| để định thức con cấp 2 nhỏ hơn −0.2.',
        };
      },
    },
  ],

  'la-svd': [
    {
      id: 'la-svd-rank2',
      moduleId: 'la-svd',
      title: 'Nén ma trận xuống hạng r(A) = 2',
      instruction:
        'Điều chỉnh các giá trị suy biến σ₁, σ₂, σ₃ sao cho hạng ma trận đúng bằng r(A) = 2 (mặt cầu bị nén thành hình elip phẳng).',
      hint: 'Kéo σ₃ về 0 và giữ σ₁, σ₂ đều lớn hơn 0.1.',
      targetLabel: 'r(A) = 2 / 3',
      startingParams: { t: 3, s1: 2.0, s2: 1.2, s3: 0.6 },
      check: (params) => {
        const svd = buildSvdDemo(params);
        const passed = svd.rank === 2;
        return {
          passed,
          progressLabel: `r(A) = ${svd.rank} / 3`,
          targetLabel: 'r(A) = 2 / 3',
          detail: passed
            ? 'Xuất sắc! Đây chính là nguyên lý xấp xỉ hạng thấp (nén ảnh/dữ liệu) bằng SVD.'
            : svd.rank === 3
              ? 'Hiện vẫn đủ hạng 3. Hãy kéo một giá trị suy biến (ví dụ σ₃) về 0.'
              : 'Hạng đang quá thấp. Hãy tăng lên để giữ lại đúng 2 giá trị suy biến dương.',
        };
      },
    },
  ],

  'c1-derivative': [
    {
      id: 'c1-deriv-extremum',
      moduleId: 'c1-derivative',
      title: 'Tìm điểm dừng có tiếp tuyến nằm ngang',
      instruction:
        'Trượt điểm khảo sát x₀ trên đồ thị để đưa đạo hàm về sát 0 (|f′(x₀)| < 0.08).',
      hint: 'Với hàm mặc định f(x) = x³/3 − x, điểm dừng nằm tại x₀ = ±1.',
      targetLabel: "|f′(x₀)| < 0.08",
      startingParams: { funcIdx: 0, x0: 0.1, h: 0.6 },
      clearCustomFormula: true,
      check: (params, customFormula) => {
        const custom = customFormula ? buildCustomC1Func(customFormula, [-2.8, 2.8], 3.2).func : null;
        const fn = custom ?? C1_FUNCTIONS[Math.round(params.funcIdx ?? 0)] ?? C1_FUNCTIONS[0];
        const x0 = params.x0 ?? 0;
        const dy = fn.df(x0);
        const passed = Math.abs(dy) < 0.08;
        return {
          passed,
          progressLabel: `f′(${formatNum(x0, 2)}) = ${formatNum(dy, 3)}`,
          targetLabel: '|f′(x₀)| < 0.08',
          detail: passed
            ? 'Tuyệt vời! Tại đây đường tiếp tuyến gần như nằm ngang hoàn toàn.'
            : 'Di chuyển x₀ tới gần đỉnh hoặc đáy cục bộ của đường cong.',
        };
      },
    },
  ],

  'c1-riemann': [
    {
      id: 'c1-riemann-converge',
      moduleId: 'c1-riemann',
      title: 'Giảm sai số tích phân Riemann',
      instruction:
        'Tăng số phân đoạn n và chọn quy tắc lấy mẫu phù hợp sao cho sai số |Sₙ − I| < 0.02.',
      hint: 'Quy tắc "Điểm giữa" hội tụ rất nhanh ngay cả khi n không quá lớn.',
      targetLabel: '|Sₙ − I| < 0.02',
      startingParams: { funcIdx: 1, n: 4, method: 0, a: -2, b: 2 },
      check: (params, customFormula) => {
        const custom = customFormula ? buildCustomC1Func(customFormula, [-3.0, 3.0], 4.0).func : null;
        const fn = custom ?? RIEMANN_FUNCTIONS[Math.round(params.funcIdx ?? 1)] ?? RIEMANN_FUNCTIONS[1];
        const a = Math.min(params.a ?? -2, (params.b ?? 2) - 0.3);
        const b = Math.max(params.b ?? 2, a + 0.3);
        const n = Math.max(2, Math.round(params.n ?? 4));
        const mode = Math.round(params.method ?? 0);
        const approx = riemannSum(fn.f, a, b, n, mode);
        const exact = simpsonIntegral(fn.f, a, b, 160);
        const err = Math.abs(approx - exact);
        const passed = err < 0.02;
        return {
          passed,
          progressLabel: `|Sₙ − I| = ${formatNum(err, 4)} (n = ${n})`,
          targetLabel: '|Sₙ − I| < 0.0200',
          detail: passed
            ? 'Đạt yêu cầu! Tổng diện tích các thanh chữ nhật đã bám sát tích phân chính xác.'
            : 'Thử chuyển sang quy tắc "Điểm giữa" hoặc tăng số phân đoạn n.',
        };
      },
    },
  ],

  'c2-surface': [
    {
      id: 'c2-surface-saddle-cross',
      moduleId: 'c2-surface',
      title: 'Tìm đường mức chữ X trên yên ngựa',
      instruction:
        'Chọn mặt cong "Yên ngựa" và đưa cao độ mặt cắt về sát k = 0 (|k| ≤ 0.05) để hai nhánh hyperbol giao nhau thành hai đường thẳng chéo.',
      hint: 'Chọn hàm "Yên ngựa" (z = 0.28(x² − y²)) và kéo thanh "Cao độ mặt cắt k" về 0.',
      targetLabel: 'Yên ngựa · |k| ≤ 0.05',
      startingParams: { surfIdx: 2, levelK: 0.7, showSlice: 1 },
      clearCustomFormula: true,
      check: (params, customFormula) => {
        const surfIdx = Math.round(params.surfIdx ?? 0);
        const k = params.levelK ?? 0;
        const passed = !customFormula && surfIdx === 2 && Math.abs(k) <= 0.05;
        return {
          passed,
          progressLabel: customFormula
            ? 'Đang dùng công thức tùy chỉnh'
            : surfIdx !== 2
              ? 'Chưa chọn mặt Yên ngựa'
              : `k = ${formatNum(k, 2)}`,
          targetLabel: 'Yên ngựa · |k| ≤ 0.05',
          detail: passed
            ? 'Chuẩn rồi! Tại k = 0, phương trình x² − y² = 0 tách thành cặp đường thẳng y = ±x.'
            : 'Hãy chọn mặt "Yên ngựa" (mẫu mặc định) rồi kéo k về 0.',
        };
      },
    },
  ],

  'c2-gradient': [
    {
      id: 'c2-gradient-stationary',
      moduleId: 'c2-gradient',
      title: 'Đưa điểm (x, y) về nơi ||∇f|| < 0.1',
      instruction:
        'Kéo tọa độ x₀ và y₀ để di chuyển điểm đỏ về vị trí điểm dừng trên mặt cong sao cho độ lớn Gradient ||∇f|| < 0.1.',
      hint: 'Quan sát mũi tên đỏ ∇f dưới mặt đáy — hãy đi ngược hướng mũi tên nếu đang tìm đáy hoặc cùng chiều nếu leo lên đỉnh.',
      targetLabel: '||∇f|| < 0.10',
      startingParams: { surfIdx: 3, x0: 1.0, y0: 0.8 },
      check: (params, customFormula) => {
        const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
        const surf = custom ?? SURFACES[Math.round(params.surfIdx ?? 3)] ?? SURFACES[3];
        const x0 = params.x0 ?? 0;
        const y0 = params.y0 ?? 0;
        const fx = surf.fx(x0, y0);
        const fy = surf.fy(x0, y0);
        const gNorm = Math.hypot(fx, fy);
        const passed = gNorm < 0.1;
        return {
          passed,
          progressLabel: `||∇f|| = ${formatNum(gNorm, 3)}`,
          targetLabel: '||∇f|| < 0.100',
          detail: passed
            ? 'Xuất sắc! Tại đây độ dốc theo mọi hướng đều bằng 0 (điểm dừng ∇f = 0).'
            : 'Hãy kéo (x₀, y₀) sao cho mũi tên đỏ Gradient ngắn dần lại.',
        };
      },
    },
  ],

  'c2-double-integral': [
    {
      id: 'c2-double-integral-precision',
      moduleId: 'c2-double-integral',
      title: 'Làm mịn lưới tích phân bội hai',
      instruction:
        'Tăng mật độ lưới N × N cho đến khi sai số giữa tổng Riemann 3D và thể tích chính xác nhỏ hơn 0.05.',
      hint: 'Thử kéo N lên khoảng 14 – 20.',
      targetLabel: '|Vₙ − V| < 0.05',
      startingParams: { gridN: 5 },
      check: (params, customFormula) => {
        const custom = customFormula ? buildCustomSurface(customFormula, 3.0).surface : null;
        const surf = custom ?? INTEGRAL_SURFACES[Math.round(params.surfIdx ?? 0)] ?? INTEGRAL_SURFACES[0];
        const n = Math.max(4, Math.round(params.gridN ?? 5));
        const approx = computeDoubleIntegral(surf.f, 2.0, n);
        const exact = computeDoubleIntegral(surf.f, 2.0, 64);
        const err = Math.abs(approx - exact);
        const passed = err < 0.05;
        return {
          passed,
          progressLabel: `Sai số = ${formatNum(err, 3)} (${n}×${n})`,
          targetLabel: 'Sai số < 0.050',
          detail: passed
            ? 'Hoàn thành! Số cột đủ dày để thể tích gần như khớp hoàn toàn với tích phân kép.'
            : 'Tăng mật độ lưới N để thu nhỏ kích thước mỗi ô ΔA = Δx·Δy.',
        };
      },
    },
  ],

  'c2-extrema': [
    {
      id: 'c2-extrema-find-saddle',
      moduleId: 'c2-extrema',
      title: 'Xác định vùng yên ngựa (D < 0)',
      instruction:
        'Di chuyển con trỏ thăm dò (x₀, y₀) đến nơi có định thức Hessian âm rõ rệt (D < −0.5) trên mặt cong.',
      hint: 'Trên mặt "Đa cực trị", hai điểm yên ngựa nằm tại (1, −1) và (−1, 1).',
      targetLabel: 'D < −0.50',
      startingParams: { surfIdx: 0, x0: 1.0, y0: 1.0 },
      check: (params, customFormula) => {
        const custom = customFormula ? buildCustomSurface(customFormula, 2.8).surface : null;
        const surf = custom ?? EXTREMA_SURFACES[Math.round(params.surfIdx ?? 0)] ?? EXTREMA_SURFACES[0];
        const x0 = params.x0 ?? 0;
        const y0 = params.y0 ?? 0;
        const fxx = surf.fxx(x0, y0);
        const fyy = surf.fyy(x0, y0);
        const fxy = surf.fxy(x0, y0);
        const D = fxx * fyy - fxy * fxy;
        const passed = D < -0.5;
        return {
          passed,
          progressLabel: `D = ${formatNum(D, 2)}`,
          targetLabel: 'D < −0.50',
          detail: passed
            ? 'Đúng vị trí! Vì D < 0 nên độ cong theo hai hướng trái dấu (điểm yên ngựa).'
            : 'Đưa (x₀, y₀) tới vùng có hai nhánh uốn cong ngược chiều nhau.',
        };
      },
    },
  ],
};
