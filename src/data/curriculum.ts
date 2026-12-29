import { ModuleDef, ModuleId, SubjectDef, SubjectId } from '../types/math';
import { XSTK_MODULES, XSTK_SUBJECT } from './xstkCurriculum';

export const SUBJECTS: SubjectDef[] = [
  {
    id: 'linear-algebra',
    indexLabel: '01',
    title: 'Đại số tuyến tính',
    shortTitle: 'Đại số tuyến tính',
    englishTitle: 'Linear Algebra',
    description:
      'Bám sát 14 bài giảng Khoa CNTT – ĐH Thủy lợi: hệ phương trình tuyến tính, ma trận & định thức, 4 không gian con, Gram–Schmidt, bình phương tối thiểu, giá trị riêng, SVD và giả nghịch đảo.',
    accentHex: '#1D4ED8',
    accentSoftBg: 'bg-blue-50',
    accentTextClass: 'text-[#1D4ED8]',
    accentBorderClass: 'border-blue-200',
    imageUrl: '/src/assets/images/subject_linear_algebra_1797752534342.jpg',
    imageAlt: 'Mô hình 3D khối hộp biến đổi tuyến tính và ba vectơ cơ sở',
    topicsSummary: '8 chuyên đề · Theo 14 bài giảng ĐH Thủy lợi',
  },
  {
    id: 'calculus-1',
    indexLabel: '02',
    title: 'Giải tích hàm một biến',
    shortTitle: 'Giải tích 1',
    englishTitle: 'Single-Variable Calculus',
    description:
      'Trực quan hóa tiếp tuyến, độ dốc đạo hàm, tổng Riemann, vật thể tròn xoay và sự hội tụ của chuỗi Taylor.',
    accentHex: '#0F766E',
    accentSoftBg: 'bg-teal-50',
    accentTextClass: 'text-[#0F766E]',
    accentBorderClass: 'border-teal-200',
    imageUrl: '/src/assets/images/subject_calculus_one_1797752533696.jpg',
    imageAlt: 'Mô hình 3D vật thể tròn xoay gốm xanh cắt lớp thể hiện tích phân đĩa',
    topicsSummary: '4 chuyên đề · Đạo hàm, Tích phân & Taylor',
  },
  {
    id: 'calculus-2',
    indexLabel: '03',
    title: 'Giải tích hàm nhiều biến',
    shortTitle: 'Giải tích 2',
    englishTitle: 'Multivariable Calculus',
    description:
      'Quan sát mặt cong không gian, đường mức, vectơ Gradient, mặt phẳng tiếp xúc, tích phân bội hai và cực trị Hessian.',
    accentHex: '#B45309',
    accentSoftBg: 'bg-amber-50',
    accentTextClass: 'text-[#B45309]',
    accentBorderClass: 'border-amber-200',
    imageUrl: '/src/assets/images/subject_calculus_multi_1797752536071.jpg',
    imageAlt: 'Mô hình 3D mặt sóng Gaussian với đường mức địa hình và mặt phẳng tiếp xúc',
    topicsSummary: '4 chuyên đề · Mặt cong, Gradient & Bội hai',
  },
  XSTK_SUBJECT,
];

export const MODULES: ModuleDef[] = [
  // ===================== 01. ĐẠI SỐ TUYẾN TÍNH (14 BÀI – ĐH THỦY LỢI) =====================
  {
    id: 'la-systems',
    subjectId: 'linear-algebra',
    code: '1.1',
    title: 'Hệ phương trình tuyến tính & Khử Gauss',
    shortTitle: 'Hệ PTTT & Gauss',
    summary: 'Đối chiếu dạng hàng (3 mặt phẳng), dạng cột (x₁v₁+x₂v₂+x₃v₃=b), tiêu chuẩn Cronecker–Capelli và nghiệm đầy đủ x = xₙ + xₚ (Bài 1, 4 & 6).',
    mainFormulaLatex: 'Ax = b \\iff r(A) = r([A \\mid b]), \\qquad x = x_n + x_p',
    formulaCaption: 'Mỗi phương trình là một mặt phẳng (dạng hàng) hoặc là tổ hợp tuyến tính các cột của A (dạng cột).',
    estimatedMinutes: 8,
    hasAnimation: false,
    defaultParams: {
      sysMode: 0,
      viewMode: 0,
      d1: 0.4,
      d2: -0.2,
      d3: 0.3,
    },
    controls: [
      {
        kind: 'choice',
        key: 'viewMode',
        label: 'Dạng biểu diễn hệ',
        options: [
          { value: 0, label: 'Dạng hàng (Mặt phẳng)' },
          { value: 1, label: 'Dạng cột (Vectơ)' },
        ],
        group: 'Góc nhìn',
      },
      {
        kind: 'choice',
        key: 'sysMode',
        label: 'Trạng thái nghiệm',
        options: [
          { value: 0, label: 'Duy nhất' },
          { value: 1, label: 'Vô số (xₙ+xₚ)' },
          { value: 2, label: 'Vô nghiệm' },
        ],
        group: 'Cấu hình hệ',
      },
      { kind: 'slider', key: 'd1', label: 'Vế phải b₁', min: -1.6, max: 1.6, step: 0.1, group: 'Véc tơ tự do b' },
      { kind: 'slider', key: 'd2', label: 'Vế phải b₂', min: -1.6, max: 1.6, step: 0.1, group: 'Véc tơ tự do b' },
      { kind: 'slider', key: 'd3', label: 'Vế phải b₃', min: -1.6, max: 1.6, step: 0.1, group: 'Véc tơ tự do b' },
    ],
    presets: [
      { id: 'row-unique', label: 'Dạng hàng · Duy nhất', params: { viewMode: 0, sysMode: 0, d1: 0.4, d2: -0.2, d3: 0.3 } },
      { id: 'col-unique', label: 'Dạng cột · x₁v₁+x₂v₂+x₃v₃=b', params: { viewMode: 1, sysMode: 0, d1: 0.8, d2: 0.6, d3: 0.9 } },
      { id: 'infinite', label: 'Vô số (x = xₙ + xₚ)', params: { viewMode: 0, sysMode: 1, d1: 0.2, d2: -0.1, d3: 0.1 } },
      { id: 'none', label: 'Vô nghiệm (Song song)', params: { viewMode: 0, sysMode: 2, d1: -0.8, d2: 0.2, d3: 0.8 } },
    ],
    defaultCamera: { pos: [5.4, 3.8, 5.6], target: [0, 0, 0] },
    legend: [
      { label: 'Mặt (1) / Cột v₁', color: '#1D4ED8' },
      { label: 'Mặt (2) / Cột v₂', color: '#059669' },
      { label: 'Mặt (3) / Cột v₃', color: '#D97706' },
      { label: 'Nghiệm x / Véc tơ b', color: '#DC2626' },
    ],
    theory: [
      {
        heading: 'Ba dạng biểu diễn hệ Ax = b (Bài 1)',
        body: 'Một hệ m phương trình tuyến tính n ẩn là tập các ràng buộc bậc nhất đồng thời lên vectơ ẩn x ∈ ℝⁿ, có thể đọc theo dạng hàng (giao của các mặt phẳng), dạng cột x₁v₁ + ⋯ + xₙvₙ = b (biểu diễn b thành tổ hợp tuyến tính các cột của A), hoặc dạng ma trận mở rộng [A|b]. Trên mô phỏng, khi chuyển "Dạng biểu diễn hệ" giữa Dạng hàng và Dạng cột với cùng bộ vế phải b, giao điểm của 3 mặt phẳng chính là 3 hệ số kéo dài nối đuôi nhau của v₁, v₂, v₃ chạm đầu mút b. Ví dụ: hệ x₁ + 2x₂ = 5 và 3x₁ − x₂ = 1 ở dạng cột là x₁(1, 3)ᵀ + x₂(2, −1)ᵀ = (5, 1)ᵀ, cho nghiệm x₁ = 1, x₂ = 2 vì 1(1, 3)ᵀ + 2(2, −1)ᵀ = (5, 1)ᵀ. Lưu ý thường gặp: khi đọc dạng cột, phải ghép đúng hệ số xⱼ với cột thứ j chứ không phải hàng thứ j.',
        latex: 'x_1v_1 + x_2v_2 + \\cdots + x_nv_n = b \\iff Ax = b',
      },
      {
        heading: 'Hạng, Cronecker–Capelli & Nghiệm đầy đủ (Bài 6)',
        body: 'Hạng r(A) là số hàng khác 0 sau khi khử Gauss về bậc thang; định lí Cronecker–Capelli khẳng định hệ có nghiệm khi và chỉ khi r(A) = r([A|b]) = r. Về hình học, khi r < n, giao của các mặt phẳng không co về một điểm mà là một đường thẳng hoặc mặt phẳng trượt theo n − r phương nghiệm thuần nhất (xem preset "Vô số (x = xₙ + xₚ)"); còn khi r(A) < r([A|b]) các mặt phẳng song song hoặc cắt lệch nhau (preset "Vô nghiệm"). Ví dụ: hệ x₁ + x₂ + x₃ = 2 và 2x₁ + 2x₂ + 2x₃ = 4 có r(A) = r([A|b]) = 1 < 3; đặt x₂ = c₁, x₃ = c₂ thu được nghiệm đầy đủ x = c₁(−1, 1, 0)ᵀ + c₂(−1, 0, 1)ᵀ + (2, 0, 0)ᵀ (thử lại: (2 − c₁ − c₂) + c₁ + c₂ = 2). Sai lầm phổ biến: quên cộng nghiệm riêng xₚ hoặc nhầm r(A) = n với hệ luôn có nghiệm (nếu m > n vẫn có thể vô nghiệm).',
        latex: 'x = c_1s_1 + \\cdots + c_{n-r}s_{n-r} + x_p',
      },
      {
        heading: 'Khử Gauss & Các phép biến đổi sơ cấp theo hàng (Bài 1 & 6)',
        body: 'Khử Gauss là quá trình dùng ba phép biến đổi sơ cấp theo hàng (đổi chỗ hai hàng, nhân hàng với số khác 0, cộng bội của hàng này vào hàng khác) để đưa [A|b] về ma trận bậc thang [U|b′] mà không làm thay đổi tập nghiệm. Về mặt hình học, mỗi phép biến đổi hàng thay các mặt phẳng ban đầu bằng những mặt phẳng mới đơn giản hơn (dần song song với trục tọa độ) nhưng giữ nguyên đường hoặc điểm giao chung. Ví dụ: [1 2 | 5; 3 −1 | 1] thực hiện h₂ ← h₂ − 3h₁ cho [1 2 | 5; 0 −7 | −14], từ đó suy ra x₂ = (−14)/(−7) = 2 rồi thế ngược x₁ = 5 − 2(2) = 1. Lưu ý: khi hệ có nghiệm, tuyệt đối không áp dụng phép biến đổi sơ cấp lên cột trên ma trận mở rộng vì sẽ làm đảo trộn ẩn số.',
        latex: '[A \\mid b] \\xrightarrow{\\text{biến đổi hàng}} [U \\mid b\']',
      },
      {
        heading: 'Quy tắc Cramer & Điều kiện khả nghịch (Bài 4)',
        body: 'Quy tắc Cramer áp dụng riêng cho hệ vuông n × n có định thức det(A) ≠ 0, cho nghiệm duy nhất xⱼ = det(Bⱼ) / det(A), trong đó Bⱼ là ma trận thu được khi thay cột j của A bằng véc tơ vế phải b. Về hình học, mỗi tỉ số det(Bⱼ) / det(A) đo tỉ lệ thể tích có hướng giữa hình hộp khi thay cột j bằng b so với hình hộp gốc tạo bởi các cột của A, nên chỉ tồn tại duy nhất khi hình hộp gốc không xẹp phẳng (|A| ≠ 0). Ví dụ: với hệ x₁ + 2x₂ = 5, 3x₁ − x₂ = 1 có det(A) = −1 − 6 = −7 ≠ 0, det(B₁) = −5 − 2 = −7, det(B₂) = 1 − 15 = −14 nên x₁ = (−7)/(−7) = 1 và x₂ = (−14)/(−7) = 2. Sai lầm hay gặp: áp dụng Cramer khi det(A) = 0 rồi kết luận vội hệ vô nghiệm — thực tế khi det(A) = 0 hệ có thể vô số nghiệm hoặc vô nghiệm, phải dùng Cronecker–Capelli.',
        latex: 'x_j = \\frac{\\det(B_j)}{\\det(A)}, \\qquad \\det(A) \\neq 0',
      },
    ],
    intuition: 'Chuyển giữa "Dạng hàng" và "Dạng cột" với cùng một bộ vế phải b: nghiệm duy nhất vừa là giao điểm của 3 mặt phẳng, vừa là 3 hệ số co giãn nối đuôi nhau của v₁, v₂, v₃ để chạm đúng đầu mút véc tơ b.',
    examTip: 'Khi đề yêu cầu tìm nghiệm đầy đủ, luôn nhớ tách bạch xₙ (ứng với biến tự do cho bằng 1, phần còn lại 0) và xₚ (cho tất cả biến tự do bằng 0).',
    quiz: {
      question: 'Theo định lí Cronecker–Capelli, hệ m phương trình n ẩn Ax = b có vô số nghiệm khi nào?',
      options: [
        { id: 'a', label: 'r(A) < r([A|b])' },
        { id: 'b', label: 'r(A) = r([A|b]) = n' },
        { id: 'c', label: 'r(A) = r([A|b]) < n' },
        { id: 'd', label: 'det(A) ≠ 0' },
      ],
      correctId: 'c',
      explanation: 'Hệ có nghiệm khi r(A) = r([A|b]) = r, và có vô số nghiệm khi còn ít nhất một biến tự do tức r < n.',
    },
    workedExamples: [
      {
        id: 'la-systems-ex1',
        problemStatement: 'Giải hệ phương trình tuyến tính bằng phương pháp khử Gauss: x₁ + 2x₂ − x₃ = 4; 2x₁ + 5x₂ − x₃ = 11; −x₁ − x₂ + 3x₃ = 0.',
        steps: [
          {
            label: 'Bước 1: Lập ma trận mở rộng [A | b]',
            content: 'Ghi các hệ số ẩn x₁, x₂, x₃ và cột vế phải b theo đúng thứ tự phương trình.',
            latex: '[A \\mid b] = \\left[\\begin{array}{ccc|c} 1 & 2 & -1 & 4 \\\\ 2 & 5 & -1 & 11 \\\\ -1 & -1 & 3 & 0 \\end{array}\\right]',
          },
          {
            label: 'Bước 2: Khử ẩn x₁ ở hàng 2 và hàng 3',
            content: 'Thực hiện phép biến đổi sơ cấp theo hàng h₂ ← h₂ − 2h₁ và h₃ ← h₃ + h₁ để tạo số 0 dưới phần tử trụ đầu tiên.',
            latex: '\\left[\\begin{array}{ccc|c} 1 & 2 & -1 & 4 \\\\ 0 & 1 & 1 & 3 \\\\ 0 & 1 & 2 & 4 \\end{array}\\right]',
          },
          {
            label: 'Bước 3: Khử ẩn x₂ ở hàng 3 & kiểm tra hạng',
            content: 'Thực hiện h₃ ← h₃ − h₂. Ma trận bậc thang có r(A) = r([A | b]) = 3 = n nên hệ có nghiệm duy nhất.',
            latex: '\\left[\\begin{array}{ccc|c} 1 & 2 & -1 & 4 \\\\ 0 & 1 & 1 & 3 \\\\ 0 & 0 & 1 & 1 \\end{array}\\right]',
          },
          {
            label: 'Bước 4: Thế ngược tìm nghiệm',
            content: 'Từ dưới lên: x₃ = 1, suy ra x₂ = 3 − x₃ = 2 và x₁ = 4 − 2x₂ + x₃ = 4 − 4 + 1 = 1.',
            latex: 'x_3 = 1, \\quad x_2 = 2, \\quad x_1 = 1',
          },
        ],
        finalAnswer: 'Nghiệm duy nhất là x = (1, 2, 1)ᵀ (kiểm tra: 1 + 4 − 1 = 4; 2 + 10 − 1 = 11; −1 − 2 + 3 = 0).',
      },
      {
        id: 'la-systems-ex2',
        problemStatement: 'Tìm nghiệm đầy đủ dạng x = xₙ + xₚ của hệ: x₁ + x₂ − x₃ = 2; 2x₁ + 3x₂ − x₃ = 5; 3x₁ + 4x₂ − 2x₃ = 7.',
        steps: [
          {
            label: 'Bước 1: Lập ma trận mở rộng và khử x₁',
            content: 'Thực hiện h₂ ← h₂ − 2h₁ và h₃ ← h₃ − 3h₁ trên ma trận mở rộng.',
            latex: '\\left[\\begin{array}{ccc|c} 1 & 1 & -1 & 2 \\\\ 2 & 3 & -1 & 5 \\\\ 3 & 4 & -2 & 7 \\end{array}\\right] \\to \\left[\\begin{array}{ccc|c} 1 & 1 & -1 & 2 \\\\ 0 & 1 & 1 & 1 \\\\ 0 & 1 & 1 & 1 \\end{array}\\right]',
          },
          {
            label: 'Bước 2: Đưa về bậc thang & áp dụng Cronecker–Capelli',
            content: 'Thực hiện h₃ ← h₃ − h₂ thu được hàng 3 toàn 0. Ta có r(A) = r([A | b]) = 2 < 3 = n nên hệ vô số nghiệm với 3 − 2 = 1 biến tự do.',
            latex: '\\left[\\begin{array}{ccc|c} 1 & 1 & -1 & 2 \\\\ 0 & 1 & 1 & 1 \\\\ 0 & 0 & 0 & 0 \\end{array}\\right]',
          },
          {
            label: 'Bước 3: Biểu diễn ẩn chính theo biến tự do',
            content: 'Đặt biến tự do x₃ = c (c ∈ ℝ). Từ hàng 2 được x₂ = 1 − c; thế lên hàng 1 được x₁ = 2 − (1 − c) + c = 1 + 2c.',
            latex: 'x = \\begin{pmatrix}1 + 2c\\\\ 1 - c\\\\ c\\end{pmatrix} = c\\begin{pmatrix}2\\\\ -1\\\\ 1\\end{pmatrix} + \\begin{pmatrix}1\\\\ 1\\\\ 0\\end{pmatrix}',
          },
        ],
        finalAnswer: 'x = c(2, −1, 1)ᵀ + (1, 1, 0)ᵀ với c ∈ ℝ (nghiệm thuần nhất xₙ = c(2, −1, 1)ᵀ, nghiệm riêng xₚ = (1, 1, 0)ᵀ).',
      },
      {
        id: 'la-systems-ex3',
        problemStatement: 'Giải hệ 2x₁ + x₂ = 5; x₁ − 3x₂ = −1 bằng quy tắc Cramer và kiểm chứng lại theo dạng cột x₁v₁ + x₂v₂ = b.',
        steps: [
          {
            label: 'Bước 1: Tính định thức hệ số det(A)',
            content: 'Kiểm tra điều kiện áp dụng quy tắc Cramer det(A) ≠ 0.',
            latex: 'A = \\begin{pmatrix}2 & 1\\\\1 & -3\\end{pmatrix} \\implies \\det(A) = 2(-3) - 1\\cdot 1 = -7 \\neq 0',
          },
          {
            label: 'Bước 2: Lập ma trận B₁, B₂ và tính định thức',
            content: 'Lần lượt thay cột 1 và cột 2 của A bằng véc tơ vế phải b = (5, −1)ᵀ.',
            latex: '\\det(B_1) = \\begin{vmatrix}5 & 1\\\\-1 & -3\\end{vmatrix} = -14, \\qquad \\det(B_2) = \\begin{vmatrix}2 & 5\\\\1 & -1\\end{vmatrix} = -7',
          },
          {
            label: 'Bước 3: Áp dụng xⱼ = det(Bⱼ)/det(A) và thử dạng cột',
            content: 'Thử lại: 2(2, 1)ᵀ + 1(1, −3)ᵀ = (4 + 1, 2 − 3)ᵀ = (5, −1)ᵀ.',
            latex: 'x_1 = \\frac{-14}{-7} = 2, \\qquad x_2 = \\frac{-7}{-7} = 1',
          },
        ],
        finalAnswer: 'Nghiệm duy nhất là x = (2, 1)ᵀ.',
      },
      {
        id: 'la-systems-ex4',
        problemStatement: 'Biện luận sự tồn tại nghiệm của hệ: x₁ + 2x₂ − x₃ = 1; 2x₁ + 4x₂ − 2x₃ = 3; x₁ + x₂ + x₃ = 2.',
        steps: [
          {
            label: 'Bước 1: Lập [A | b] và khử x₁',
            content: 'Thực hiện h₂ ← h₂ − 2h₁ và h₃ ← h₃ − h₁.',
            latex: '\\left[\\begin{array}{ccc|c} 1 & 2 & -1 & 1 \\\\ 2 & 4 & -2 & 3 \\\\ 1 & 1 & 1 & 2 \\end{array}\\right] \\to \\left[\\begin{array}{ccc|c} 1 & 2 & -1 & 1 \\\\ 0 & 0 & 0 & 1 \\\\ 0 & -1 & 2 & 1 \\end{array}\\right]',
          },
          {
            label: 'Bước 2: Đổi hàng để đưa về dạng bậc thang chuẩn',
            content: 'Thực hiện h₂ ↔ h₃ để quan sát rõ số hàng khác 0 của A và của [A | b].',
            latex: '\\left[\\begin{array}{ccc|c} 1 & 2 & -1 & 1 \\\\ 0 & -1 & 2 & 1 \\\\ 0 & 0 & 0 & 1 \\end{array}\\right]',
          },
          {
            label: 'Bước 3: Áp dụng tiêu chuẩn Cronecker–Capelli',
            content: 'Hàng cuối tương ứng 0x₁ + 0x₂ + 0x₃ = 1 (vô lí). Ta có r(A) = 2 < 3 = r([A | b]).',
            latex: 'r(A) = 2 < 3 = r([A \\mid b])',
          },
        ],
        finalAnswer: 'Hệ phương trình vô nghiệm.',
      },
    ],
  },
  {
    id: 'la-transform',
    subjectId: 'linear-algebra',
    code: '1.2',
    title: 'Phép biến đổi tuyến tính, Ma trận & Định thức',
    shortTitle: 'Ma trận & Định thức',
    summary: 'Mô phỏng T(v) = Av, ma trận chính tắc A = [T(e₁) T(e₂) T(e₃)], định thức |A|, nghịch đảo phần phụ đại số và định lí số chiều Im T / Ker T (Bài 2, 3, 4 & 13).',
    mainFormulaLatex: 'T(v) = Av, \\qquad A^{-1} = \\frac{1}{|A|}C^T, \\qquad \\dim\\operatorname{Im}T + \\dim\\operatorname{Ker}T = n',
    formulaCaption: 'Định thức |A| là thể tích có hướng của hình hộp tạo bởi 3 cột của A; A khả nghịch khi |A| ≠ 0.',
    estimatedMinutes: 8,
    hasAnimation: true,
    animationLabel: 'Biến đổi A',
    defaultParams: {
      t: 1,
      a11: 1.2, a12: 0.4, a13: 0,
      a21: 0, a22: 1.0, a23: 0.3,
      a31: 0, a32: 0, a33: 1.1,
    },
    controls: [
      { kind: 'slider', key: 't', label: 'Tiến trình biến đổi t', min: 0, max: 1, step: 0.01, group: 'Mô phỏng' },
      { kind: 'slider', key: 'a11', label: 'a₁₁ (cột e₁, x)', min: -2, max: 2, step: 0.1, group: 'Hàng 1' },
      { kind: 'slider', key: 'a12', label: 'a₁₂ (cột e₂, x)', min: -2, max: 2, step: 0.1, group: 'Hàng 1' },
      { kind: 'slider', key: 'a13', label: 'a₁₃ (cột e₃, x)', min: -2, max: 2, step: 0.1, group: 'Hàng 1' },
      { kind: 'slider', key: 'a21', label: 'a₂₁ (cột e₁, y)', min: -2, max: 2, step: 0.1, group: 'Hàng 2' },
      { kind: 'slider', key: 'a22', label: 'a₂₂ (cột e₂, y)', min: -2, max: 2, step: 0.1, group: 'Hàng 2' },
      { kind: 'slider', key: 'a23', label: 'a₂₃ (cột e₃, y)', min: -2, max: 2, step: 0.1, group: 'Hàng 2' },
      { kind: 'slider', key: 'a31', label: 'a₃₁ (cột e₁, z)', min: -2, max: 2, step: 0.1, group: 'Hàng 3' },
      { kind: 'slider', key: 'a32', label: 'a₃₂ (cột e₂, z)', min: -2, max: 2, step: 0.1, group: 'Hàng 3' },
      { kind: 'slider', key: 'a33', label: 'a₃₃ (cột e₃, z)', min: -2, max: 2, step: 0.1, group: 'Hàng 3' },
    ],
    presets: [
      { id: 'shear', label: 'Trượt (Shear)', params: { t: 1, a11: 1.2, a12: 0.5, a13: 0, a21: 0, a22: 1, a23: 0.3, a31: 0, a32: 0, a33: 1.1 } },
      { id: 'scale', label: 'Đường chéo', params: { t: 1, a11: 1.7, a12: 0, a13: 0, a21: 0, a22: 0.7, a23: 0, a31: 0, a32: 0, a33: 1.4 } },
      { id: 'rotate', label: 'Quay 45° (Oy)', params: { t: 1, a11: 0.7, a12: 0, a13: 0.7, a21: 0, a22: 1, a23: 0, a31: -0.7, a32: 0, a33: 0.7 } },
      { id: 'singular', label: 'Suy biến |A|=0', params: { t: 1, a11: 1, a12: 0.8, a13: 0, a21: 0, a22: 0, a23: 0, a31: 0.2, a32: 0.6, a33: 1 } },
      { id: 'reflect', label: 'Đối xứng (|A|<0)', params: { t: 1, a11: -1, a12: 0, a13: 0, a21: 0, a22: 1, a23: 0, a31: 0, a32: 0, a33: 1 } },
    ],
    defaultCamera: { pos: [4.2, 3.2, 4.4], target: [0.5, 0.5, 0.4] },
    legend: [
      { label: 'T(e₁) = cột 1', color: '#DC2626' },
      { label: 'T(e₂) = cột 2', color: '#059669' },
      { label: 'T(e₃) = cột 3', color: '#1D4ED8' },
      { label: 'Khối ảnh sau T', color: '#3B82F6' },
    ],
    theory: [
      {
        heading: 'Định thức, Khai triển Laplace & Nghịch đảo (Bài 2–4)',
        body: 'Định thức |A| là một đại lượng vô hướng gắn với ma trận vuông A biểu thị hệ số nhân thể tích có hướng của phép biến đổi tương ứng; A khả nghịch khi và chỉ khi |A| ≠ 0, khi đó A⁻¹ = (1/|A|)Cᵀ với Cᵢⱼ = (−1)ⁱ⁺ʲ|Mᵢⱼ| (hoặc dùng khử Gauss [A|I] → [I|A⁻¹]). Trên mô phỏng, kéo các thanh trượt hàng 1–3 cho thấy khi nhân cả 3 cột với hệ số k thì khối hộp phóng theo cả 3 chiều nên thể tích nhân k³ chứ không phải k. Ví dụ: nếu ma trận cấp 3 có |A| = 7 thì |2A| = 2³·7 = 56; với B = [2 1; 5 3] có |B| = 6 − 5 = 1, C = [3 −5; −1 2], suy ra B⁻¹ = Cᵀ = [3 −1; −5 2] (kiểm tra BB⁻¹ = I). Sai lầm phổ biến: nhầm |2A| = 2|A| hoặc tách sai |A + B| = |A| + |B|.',
        latex: 'C_{ij} = (-1)^{i+j}|M_{ij}|, \\quad |tA| = t^n|A|, \\quad (A\\circ B)_{ij} = a_{ij}b_{ij}',
      },
      {
        heading: 'Ảnh Im T và Hạt nhân Ker T (Bài 13)',
        body: 'Với ánh xạ tuyến tính T(v) = Av từ ℝⁿ vào ℝᵐ, ảnh Im T = C(A) là tập mọi véc tơ đầu ra có thể đạt tới, còn hạt nhân Ker T = N(A) = {v : Av = 0} là tập các phương bị ép về gốc tọa độ; hai không gian con thỏa định lí số chiều dim Im T + dim Ker T = n. Khi chọn preset "Suy biến |A|=0" và chạy hoạt ảnh t từ 0 → 1, khối hộp 3D xẹp phẳng thành một hình bình hành (dim Im T = 2), nghĩa là có đúng 1 phương độc lập bị triệt tiêu (dim Ker T = 1). Ví dụ: với ma trận ở preset đó A = [1 0.8 0; 0 0 0; 0.2 0.6 1], hàng 2 toàn 0 nên |A| = 0; giải Av = 0 với v₂ = 1 cho v₁ = −0.8 và v₃ = −0.44 (thử lại hàng 3: 0.2(−0.8) + 0.6(1) − 0.44 = 0). Lưu ý: đừng nhầm |A| = 0 chỉ là phép xoay méo — nó luôn làm không gian mất ít nhất một chiều (thể tích ảnh bằng 0).',
        latex: '\\operatorname{Im}T = C(A), \\quad \\operatorname{Ker}T = N(A), \\quad \\dim\\operatorname{Im}T + \\dim\\operatorname{Ker}T = n',
      },
      {
        heading: 'Ma trận chính tắc T(v) = Av & Ý nghĩa cột của A (Bài 2 & 13)',
        body: 'Mọi phép biến đổi tuyến tính T : ℝⁿ → ℝᵐ được xác định duy nhất bởi ảnh của các véc tơ cơ sở chính tắc e₁, …, eₙ: cột thứ j của ma trận A chính là T(eⱼ). Trên mô phỏng 3D, ba mũi tên đỏ, xanh lá, xanh dương lần lượt biểu diễn T(e₁), T(e₂), T(e₃), còn khối hộp xanh nhạt là ảnh của hình lập phương đơn vị dưới T. Ví dụ: với ma trận mặc định A = [1.2 0.4 0; 0 1 0.3; 0 0 1.1] (tam giác trên), định thức bằng tích đường chéo |A| = 1.2 × 1 × 1.1 = 1.32, và ảnh của v = (1, 1, 0)ᵀ là T(v) = Av = (1.6, 1, 0)ᵀ = 1·T(e₁) + 1·T(e₂). Lưu ý: khi hợp hai phép biến đổi T₂ ∘ T₁, thứ tự nhân ma trận là A₂A₁ (không giao hoán nói chung).',
        latex: 'A = [T(e_1)\\;T(e_2)\\;\\cdots\\;T(e_n)], \\qquad T(v) = Av',
      },
      {
        heading: 'Dấu của định thức: Phép quay và Phép đối xứng (Bài 3)',
        body: 'Giá trị tuyệt đối ||A|| cho tỉ lệ thay đổi thể tích, còn dấu của |A| cho biết phép biến đổi có bảo toàn định hướng không gian hay không: |A| > 0 giữ nguyên quy tắc bàn tay phải, |A| < 0 đảo hướng thành phản chiếu. Trong mô phỏng, preset "Quay 45° (Oy)" giữ nguyên hình dáng lập phương (|R| = 1), còn preset "Đối xứng (|A|<0)" lật ngược cột đỏ T(e₁) sang âm trục x (|A| = −1). Ví dụ: phép quay quanh trục Oy một góc 45° chính xác có R_y = [√2/2 0 √2/2; 0 1 0; −√2/2 0 √2/2] với |R_y| = (√2/2)² + (√2/2)² = 1; phép đối xứng qua Oyz là diag(−1, 1, 1) có |A| = −1. Sai lầm hay gặp: cho rằng định thức âm nghĩa là "thể tích âm" hay "không khả nghịch" — chỉ |A| = 0 mới suy biến.',
        latex: '\\det(R_y(\\theta)) = \\cos^2\\theta + \\sin^2\\theta = 1, \\qquad \\det(\\operatorname{diag}(-1,1,1)) = -1',
      },
    ],
    intuition: 'Bấm "Suy biến |A|=0" rồi chạy hoạt ảnh t từ 0 → 1: khối hộp bị ép thành hình bình hành phẳng, minh họa trực quan dim Im T = 2 và dim Ker T = 1.',
    examTip: 'Khi gặp bài tính det(A¹⁰⁰) hoặc |(−5A)⁻¹|, tuyệt đối không nhân ma trận trực tiếp — hãy đưa số mũ và hệ số vô hướng ra ngoài định thức.',
    quiz: {
      question: 'Cho ma trận vuông A cấp 3 có |A| = 7. Giá trị của |2A| là bao nhiêu?',
      options: [
        { id: 'a', label: '14' },
        { id: 'b', label: '28' },
        { id: 'c', label: '56' },
        { id: 'd', label: '49' },
      ],
      correctId: 'c',
      explanation: 'Với ma trận vuông cấp n = 3, |2A| = 2³|A| = 8 × 7 = 56 (đây là ví dụ trực tiếp ở Bài 3, trang 57 của bài giảng).',
    },
    misconceptions: [
      {
        id: 'det-linear-trap',
        title: 'Nhầm det(2A) = 2·det(A)',
        wrongOptionIds: ['a', 'b', 'd'],
        wrongLabel: 'Phóng thể tích 2×',
        trueLabel: 'Phóng đều 2 mỗi trục (8×)',
        wrongFormulaLatex: '\\det(2A) = 2\\det(A)',
        trueFormulaLatex: '\\det(2A) = 2^3\\det(A) = 8\\det(A)',
        explanation: 'Nhân cả 3 cột của A với 2 làm thể tích hình hộp tăng theo cả 3 chiều: 2 × 2 × 2 = 8 lần chứ không phải 2 lần.',
        deltaMetricLabel: 'Thể tích lệch',
        recommendedParams: { t: 1, a11: 1.0, a12: 0.25, a13: 0, a21: 0, a22: 0.9, a23: 0.15, a31: 0, a32: 0, a33: 1.0 },
        recommendedCamera: 'default',
      },
      {
        id: 'det-zero-rotate',
        title: 'Tưởng |A| = 0 chỉ xoay méo',
        wrongLabel: 'Giữ nguyên khối 3D',
        trueLabel: 'Ép phẳng (V = 0)',
        wrongFormulaLatex: '|A|=0 \\Rightarrow \\text{chỉ xoay khối}',
        trueFormulaLatex: '|A|=0 \\Rightarrow \\dim\\operatorname{Im}T < 3',
        explanation: 'Khi |A| = 0, các cột phụ thuộc tuyến tính nên không gian mất ít nhất 1 chiều và thể tích ảnh bị ép hẳn về 0.',
        deltaMetricLabel: 'Thể tích mất đi',
        recommendedParams: { t: 1, a11: 1, a12: 0.8, a13: 0, a21: 0, a22: 0, a23: 0, a31: 0.2, a32: 0.6, a33: 1 },
        recommendedCamera: 'default',
      },
    ],
    workedExamples: [
      {
        id: 'la-transform-ex1',
        problemStatement: 'Tính định thức và ma trận nghịch đảo A⁻¹ bằng ma trận phần phụ đại số cho A = [2 1 0; 1 1 1; 0 1 1].',
        steps: [
          {
            label: 'Bước 1: Tính định thức |A| theo hàng 1',
            content: 'Khai triển Laplace dọc hàng 1 để kiểm tra điều kiện khả nghịch |A| ≠ 0.',
            latex: '|A| = 2(1\\cdot 1 - 1\\cdot 1) - 1(1\\cdot 1 - 1\\cdot 0) + 0 = -1 \\neq 0',
          },
          {
            label: 'Bước 2: Tính 9 phần phụ đại số Cᵢⱼ = (−1)ⁱ⁺ʲ|Mᵢⱼ|',
            content: 'Lưu ý bảng dấu bàn cờ (+, −, +; −, +, −; +, −, +) khi tính từng định thức con cấp 2.',
            latex: 'C = \\begin{pmatrix} 0 & -1 & 1 \\\\ -1 & 2 & -2 \\\\ 1 & -2 & 1 \\end{pmatrix}',
          },
          {
            label: 'Bước 3: Áp dụng A⁻¹ = (1/|A|)Cᵀ',
            content: 'Chuyển vị C (ở đây C đối xứng) rồi chia cho |A| = −1 (tức đổi dấu toàn bộ phần tử).',
            latex: 'A^{-1} = \\frac{1}{-1}C^T = \\begin{pmatrix} 0 & 1 & -1 \\\\ 1 & -2 & 2 \\\\ -1 & 2 & -1 \\end{pmatrix}',
          },
          {
            label: 'Bước 4: Thử lại tích AA⁻¹',
            content: 'Nhân từng hàng của A với từng cột của A⁻¹ để đảm bảo thu được ma trận đơn vị I₃.',
            latex: 'AA^{-1} = \\begin{pmatrix} 1 & 0 & 0 \\\\ 0 & 1 & 0 \\\\ 0 & 0 & 1 \\end{pmatrix} = I_3',
          },
        ],
        finalAnswer: '|A| = −1 và A⁻¹ = [0 1 −1; 1 −2 2; −1 2 −1].',
      },
      {
        id: 'la-transform-ex2',
        problemStatement: 'Cho ánh xạ tuyến tính T(v) = Av với A = [1 2 −1; 2 4 1; 1 2 2]. Tìm số chiều và một cơ sở của Im T và Ker T.',
        steps: [
          {
            label: 'Bước 1: Khử Gauss ma trận A về dạng bậc thang U',
            content: 'Thực hiện h₂ ← h₂ − 2h₁, h₃ ← h₃ − h₁, sau đó h₃ ← h₃ − h₂.',
            latex: 'A \\to \\begin{pmatrix} 1 & 2 & -1 \\\\ 0 & 0 & 3 \\\\ 0 & 0 & 3 \\end{pmatrix} \\to U = \\begin{pmatrix} 1 & 2 & -1 \\\\ 0 & 0 & 3 \\\\ 0 & 0 & 0 \\end{pmatrix}',
          },
          {
            label: 'Bước 2: Xác định Im T = C(A)',
            content: 'Các cột trụ nằm ở vị trí cột 1 và cột 3 nên dim Im T = r(A) = 2; lấy cột 1 và cột 3 của ma trận A ban đầu làm cơ sở.',
            latex: '\\mathcal{B}_{\\operatorname{Im}T} = \\left\\{\\begin{pmatrix}1\\\\2\\\\1\\end{pmatrix}, \\begin{pmatrix}-1\\\\1\\\\2\\end{pmatrix}\\right\\}',
          },
          {
            label: 'Bước 3: Xác định Ker T = N(A)',
            content: 'Theo định lí số chiều, dim Ker T = 3 − 2 = 1. Giải Uv = 0: 3v₃ = 0 ⇒ v₃ = 0; đặt biến tự do v₂ = 1 ⇒ v₁ = −2.',
            latex: '\\mathcal{B}_{\\operatorname{Ker}T} = \\left\\{\\begin{pmatrix}-2\\\\1\\\\0\\end{pmatrix}\\right\\}',
          },
        ],
        finalAnswer: 'dim Im T = 2 với cơ sở {(1, 2, 1)ᵀ, (−1, 1, 2)ᵀ}; dim Ker T = 1 với cơ sở {(−2, 1, 0)ᵀ}.',
      },
      {
        id: 'la-transform-ex3',
        problemStatement: 'Tìm ma trận nghịch đảo của A = [1 2; 3 7] bằng phương pháp khử Gauss–Jordan [A | I] → [I | A⁻¹].',
        steps: [
          {
            label: 'Bước 1: Ghép ma trận [A | I₂] và khử dưới đường chéo',
            content: 'Thực hiện h₂ ← h₂ − 3h₁.',
            latex: '\\left[\\begin{array}{cc|cc} 1 & 2 & 1 & 0 \\\\ 3 & 7 & 0 & 1 \\end{array}\\right] \\to \\left[\\begin{array}{cc|cc} 1 & 2 & 1 & 0 \\\\ 0 & 1 & -3 & 1 \\end{array}\\right]',
          },
          {
            label: 'Bước 2: Khử ngược lên trên',
            content: 'Thực hiện h₁ ← h₁ − 2h₂ để khối bên trái thành ma trận đơn vị I₂.',
            latex: '\\left[\\begin{array}{cc|cc} 1 & 0 & 7 & -2 \\\\ 0 & 1 & -3 & 1 \\end{array}\\right]',
          },
          {
            label: 'Bước 3: Thử lại tích AA⁻¹',
            content: 'Nhân trực tiếp để kiểm tra không nhầm dấu.',
            latex: '\\begin{pmatrix}1 & 2\\\\3 & 7\\end{pmatrix}\\begin{pmatrix}7 & -2\\\\-3 & 1\\end{pmatrix} = \\begin{pmatrix}1 & 0\\\\0 & 1\\end{pmatrix}',
          },
        ],
        finalAnswer: 'A⁻¹ = [7 −2; −3 1].',
      },
      {
        id: 'la-transform-ex4',
        problemStatement: 'Cho ma trận vuông A cấp 3 thỏa mãn |A| = 4. Tính giá trị của |(−2A)⁻¹ · A³| và |3Aᵀ|.',
        steps: [
          {
            label: 'Bước 1: Đưa số mũ và hệ số vô hướng ra ngoài định thức',
            content: 'Vì A cấp n = 3 nên |−2A| = (−2)³|A| = −8|A|, đồng thời |A⁻¹| = 1/|A| và |A³| = |A|³.',
            latex: '|(-2A)^{-1}A^3| = \\frac{|A|^3}{(-2)^3|A|} = \\frac{|A|^2}{-8}',
          },
          {
            label: 'Bước 2: Thế |A| = 4 vào biểu thức thứ nhất',
            content: 'Tính nhanh mà không cần biết từng phần tử của A.',
            latex: '|(-2A)^{-1}A^3| = \\frac{4^2}{-8} = \\frac{16}{-8} = -2',
          },
          {
            label: 'Bước 3: Tính |3Aᵀ|',
            content: 'Dùng tính chất |Aᵀ| = |A| và |3Aᵀ| = 3³|Aᵀ|.',
            latex: '|3A^T| = 3^3 \\cdot 4 = 27 \\cdot 4 = 108',
          },
        ],
        finalAnswer: '|(−2A)⁻¹ · A³| = −2 và |3Aᵀ| = 108.',
      },
    ],
  },
  {
    id: 'la-vectors',
    subjectId: 'linear-algebra',
    code: '1.3',
    title: 'Không gian véc tơ, 4 Không gian con & Chuẩn',
    shortTitle: '4 Không gian con',
    summary: 'Minh họa không gian cột C(A) = span{u, v}, phần bù trực giao N(Aᵀ), tích vô hướng uᵀv và 3 chuẩn véc tơ ‖u‖₂, ‖u‖₁, ‖u‖∞ (Bài 1, 5, 7 & 11).',
    mainFormulaLatex: 'C(A) = \\operatorname{span}(u, v), \\qquad C(A)^\\perp = N(A^T), \\qquad \\dim C(A) + \\dim N(A^T) = m',
    formulaCaption: 'Mọi véc tơ vuông góc với cả hai cột u, v đều nằm trên đường thẳng phần bù trực giao N(Aᵀ).',
    estimatedMinutes: 7,
    hasAnimation: false,
    defaultParams: {
      ux: 2.0, uy: 0.4, uz: 0.6,
      vx: 0.5, vy: 0.6, vz: 2.0,
      c1: 1.0, c2: 1.0,
      showCross: 1,
      showProj: 1,
    },
    controls: [
      { kind: 'slider', key: 'ux', label: 'uₓ', min: -2.5, max: 2.5, step: 0.1, group: 'Cột 1 (u)' },
      { kind: 'slider', key: 'uy', label: 'uᵧ', min: -2.5, max: 2.5, step: 0.1, group: 'Cột 1 (u)' },
      { kind: 'slider', key: 'uz', label: 'u_z', min: -2.5, max: 2.5, step: 0.1, group: 'Cột 1 (u)' },
      { kind: 'slider', key: 'vx', label: 'vₓ', min: -2.5, max: 2.5, step: 0.1, group: 'Cột 2 (v)' },
      { kind: 'slider', key: 'vy', label: 'vᵧ', min: -2.5, max: 2.5, step: 0.1, group: 'Cột 2 (v)' },
      { kind: 'slider', key: 'vz', label: 'v_z', min: -2.5, max: 2.5, step: 0.1, group: 'Cột 2 (v)' },
      { kind: 'slider', key: 'c1', label: 'Hệ số c₁', min: -1.5, max: 1.5, step: 0.1, group: 'Tổ hợp tuyến tính' },
      { kind: 'slider', key: 'c2', label: 'Hệ số c₂', min: -1.5, max: 1.5, step: 0.1, group: 'Tổ hợp tuyến tính' },
      { kind: 'toggle', key: 'showCross', label: 'Hiện trục N(Aᵀ) (u × v)', group: 'Lớp hiển thị' },
      { kind: 'toggle', key: 'showProj', label: 'Hiện hình chiếu lên u', group: 'Lớp hiển thị' },
    ],
    presets: [
      { id: 'ortho', label: 'Vuông góc (uᵀv = 0)', params: { ux: 2, uy: 0, uz: 0, vx: 0, vy: 0, vz: 2, c1: 1, c2: 1 } },
      { id: 'general', label: 'Mặt phẳng C(A) (dim=2)', params: { ux: 2, uy: 0.4, uz: 0.6, vx: 0.5, vy: 0.6, vz: 2, c1: 1, c2: 1 } },
      { id: 'collinear', label: 'Phụ thuộc (dim=1)', params: { ux: 1.8, uy: 0.9, uz: 0.9, vx: -1.2, vy: -0.6, vz: -0.6, c1: 1, c2: -0.5 } },
    ],
    defaultCamera: { pos: [4.5, 3.6, 4.8], target: [0.5, 0.5, 0.5] },
    legend: [
      { label: 'Cột u của A', color: '#1D4ED8' },
      { label: 'Cột v của A', color: '#059669' },
      { label: 'w = c₁u + c₂v ∈ C(A)', color: '#D97706' },
      { label: 'N(Aᵀ) = C(A)⊥', color: '#DC2626' },
    ],
    theory: [
      {
        heading: 'Định lí cơ bản ĐSTT – Phần 1 & 2 (Bài 5, 7 & 8)',
        body: 'Mọi ma trận A cấp m × n có hạng r(A) = r gắn với bốn không gian con cơ bản: không gian cột C(A) và hạt nhân trái N(Aᵀ) trong ℝᵐ; không gian hàng C(Aᵀ) và không gian nghiệm N(A) trong ℝⁿ. Chúng trực giao từng cặp: N(A) ⊥ C(Aᵀ) và C(A) ⊥ N(Aᵀ). Trên mô phỏng 3D (m = 3, n = 2), mặt phẳng xanh C(A) = span{u, v} luôn vuông góc tuyệt đối với mũi tên đỏ u × v đại diện cho N(Aᵀ). Ví dụ: nếu A cấp 3 × 5 có r(A) = 2 thì dim C(A) = dim C(Aᵀ) = 2, dim N(A) = 5 − 2 = 3 và dim N(Aᵀ) = 3 − 2 = 1 (kiểm tra tổng chiều: 2 + 1 = 3 = m và 2 + 3 = 5 = n). Lưu ý: cơ sở của C(A) phải lấy từ các cột trụ của ma trận A ban đầu, không lấy từ ma trận bậc thang U.',
        latex: 'N(A)^\\perp = C(A^T), \\qquad C(A)^\\perp = N(A^T)',
      },
      {
        heading: 'Chuẩn của véc tơ (Bài 11)',
        body: 'Chuẩn là hàm đo "độ dài" trừu tượng của véc tơ thỏa tính dương, đồng nhất tuyệt đối và bất đẳng thức tam giác; ba chuẩn thông dụng nhất là chuẩn Manhattan (‖x‖₁), chuẩn Euclid (‖x‖₂) và chuẩn cực đại (‖x‖∞). Về hình học trong ℝ³, kéo u, v trên mô phỏng giúp phân biệt độ dài đoạn mũi tên (‖u‖₂) với tổng bước đi theo 3 trục (‖u‖₁) hay tọa độ lớn nhất (‖u‖∞). Ví dụ: với x = (3, −4, 0)ᵀ ta có ‖x‖∞ = 4, ‖x‖₂ = √(9 + 16 + 0) = 5 và ‖x‖₁ = 3 + 4 + 0 = 7, thỏa 4 ≤ 5 ≤ 7 ≤ 5√3 ≈ 8.66 ≤ 12. Sai lầm hay gặp: quên lấy trị tuyệt đối khi tính ‖x‖₁ và ‖x‖∞ nên ra giá trị âm với tọa độ âm.',
        latex: '\\|x\\|_1 = \\sum |x_i|,\\quad \\|x\\|_2 = \\sqrt{\\sum x_i^2},\\quad \\|x\\|_\\infty = \\max |x_i|',
      },
      {
        heading: 'Tích vô hướng, Góc và Hình chiếu lên một véc tơ (Bài 7 & 8)',
        body: 'Tích vô hướng uᵀv = ∑uᵢvᵢ liên hệ đại số với góc hình học θ qua uᵀv = ‖u‖₂‖v‖₂cosθ; hai véc tơ khác 0 vuông góc khi và chỉ khi uᵀv = 0. Khi bật lớp "Hiện hình chiếu lên u" trên mô phỏng, đoạn chiếu thể hiện thành phần của v nằm dọc theo phương u, với hệ số tỉ lệ (uᵀv)/(uᵀu). Ví dụ: với u = (2, 0, 0)ᵀ và v = (1, 1, 0)ᵀ, ta có uᵀv = 2, ‖u‖₂ = 2, ‖v‖₂ = √2 nên cosθ = 2/(2√2) = √2/2 (θ = 45°), và proj_u(v) = (2/4)(2, 0, 0)ᵀ = (1, 0, 0)ᵀ. Lưu ý: khi mẫu thức tính hình chiếu phải dùng uᵀu = ‖u‖₂² (không quên bình phương độ dài của u).',
        latex: '\\cos\\theta = \\frac{u^Tv}{\\|u\\|_2\\|v\\|_2}, \\qquad \\operatorname{proj}_u(v) = \\frac{u^Tv}{u^Tu}u',
      },
      {
        heading: 'Độc lập tuyến tính, Cơ sở và Số chiều (Bài 5)',
        body: 'Hệ {v₁, …, vₖ} độc lập tuyến tính khi phương trình c₁v₁ + ⋯ + cₖvₖ = 0 chỉ có duy nhất nghiệm tầm thường c₁ = ⋯ = cₖ = 0; một hệ vừa độc lập tuyến tính vừa sinh ra không gian con V là một cơ sở, và số véc tơ trong cơ sở gọi là dim V. Trong mô phỏng, kéo hệ số c₁, c₂ quét toàn bộ mặt phẳng khi u, v độc lập tuyến tính (dim = 2), nhưng chọn preset "Phụ thuộc (dim=1)" sẽ thấy mặt phẳng co thành một đường thẳng. Ví dụ: với u = (1.8, 0.9, 0.9)ᵀ và v = (−1.2, −0.6, −0.6)ᵀ, ta có v = (−2/3)u nên {u, v} phụ thuộc tuyến tính và dim span{u, v} = 1 (không tồn tại trục vuông góc duy nhất u × v = 0). Sai lầm thường gặp: thấy 2 véc tơ khác 0 là vội kết luận chúng sinh ra một mặt phẳng mà chưa kiểm tra xem có cùng phương không.',
        latex: 'c_1v_1 + \\cdots + c_kv_k = 0 \\implies c_1 = \\cdots = c_k = 0',
      },
    ],
    intuition: 'Bật "Hiện trục N(Aᵀ)" rồi xoay góc nhìn 3D: mũi tên đỏ luôn vuông góc tuyệt đối với toàn bộ mặt phẳng xanh nhạt C(A) = span{u, v}.',
    examTip: 'Để tìm cơ sở của C(A), luôn lấy các CỘT TRỤ của ma trận A BAN ĐẦU (không lấy của ma trận bậc thang U). Còn cơ sở C(Aᵀ) có thể lấy các hàng khác 0 của U.',
    quiz: {
      question: 'Cho ma trận A cấp 3 × 5 có hạng r(A) = 2. Số chiều của không gian nghiệm N(A) và không gian nghiệm trái N(Aᵀ) lần lượt là:',
      options: [
        { id: 'a', label: 'dim N(A) = 3, dim N(Aᵀ) = 1' },
        { id: 'b', label: 'dim N(A) = 1, dim N(Aᵀ) = 3' },
        { id: 'c', label: 'dim N(A) = 2, dim N(Aᵀ) = 3' },
        { id: 'd', label: 'dim N(A) = 3, dim N(Aᵀ) = 2' },
      ],
      correctId: 'a',
      explanation: 'Ta có n = 5, m = 3, r = 2 nên dim N(A) = n − r = 5 − 2 = 3 và dim N(Aᵀ) = m − r = 3 − 2 = 1.',
    },
    workedExamples: [
      {
        id: 'la-vectors-ex1',
        problemStatement: 'Trong ℝ³, cho u = (1, 2, 2)ᵀ và v = (2, 2, 1)ᵀ. Hãy tính ba chuẩn ‖u‖₁, ‖u‖₂, ‖u‖∞, cos góc θ giữa u và v, và hình chiếu proj_u(v).',
        steps: [
          {
            label: 'Bước 1: Tính 3 chuẩn của véc tơ u',
            content: 'Áp dụng trực tiếp định nghĩa chuẩn Manhattan, Euclid và cực đại lên tọa độ (1, 2, 2)ᵀ.',
            latex: '\\|u\\|_1 = |1|+|2|+|2| = 5, \\quad \\|u\\|_2 = \\sqrt{1+4+4} = 3, \\quad \\|u\\|_\\infty = 2',
          },
          {
            label: 'Bước 2: Tính tích vô hướng uᵀv và cos θ',
            content: 'Tương tự ‖v‖₂ = √(4 + 4 + 1) = 3 và uᵀv = 1·2 + 2·2 + 2·1 = 8.',
            latex: '\\cos\\theta = \\frac{u^Tv}{\\|u\\|_2\\|v\\|_2} = \\frac{8}{3\\cdot 3} = \\frac{8}{9} \\implies \\theta \\approx 27.3^\\circ',
          },
          {
            label: 'Bước 3: Tính hình chiếu trực giao proj_u(v)',
            content: 'Chia uᵀv cho bình phương độ dài uᵀu = ‖u‖₂² = 9 rồi nhân với u.',
            latex: '\\operatorname{proj}_u(v) = \\frac{8}{9}\\begin{pmatrix}1\\\\2\\\\2\\end{pmatrix} = \\begin{pmatrix}8/9\\\\16/9\\\\16/9\\end{pmatrix}',
          },
        ],
        finalAnswer: '‖u‖₁ = 5, ‖u‖₂ = 3, ‖u‖∞ = 2; θ = arccos(8/9) ≈ 27.3°; proj_u(v) = (8/9, 16/9, 16/9)ᵀ.',
      },
      {
        id: 'la-vectors-ex2',
        problemStatement: 'Tìm cơ sở và số chiều của 4 không gian con cơ bản C(A), C(Aᵀ), N(A), N(Aᵀ) đối với A = [1 2 0; 0 0 1; 1 2 1].',
        steps: [
          {
            label: 'Bước 1: Khử Gauss đưa A về bậc thang U',
            content: 'Thực hiện h₃ ← h₃ − h₁ − h₂ thu được hàng 3 toàn 0, suy ra hạng r(A) = 2.',
            latex: 'U = \\begin{pmatrix} 1 & 2 & 0 \\\\ 0 & 0 & 1 \\\\ 0 & 0 & 0 \\end{pmatrix}, \\qquad r = 2',
          },
          {
            label: 'Bước 2: Cơ sở của C(A) và C(Aᵀ)',
            content: 'Cơ sở C(A) lấy cột trụ 1, 3 của A gốc; cơ sở C(Aᵀ) lấy hai hàng khác 0 của U.',
            latex: 'C(A): \\left\\{(1,0,1)^T, (0,1,1)^T\\right\\}, \\qquad C(A^T): \\left\\{(1,2,0)^T, (0,0,1)^T\\right\\}',
          },
          {
            label: 'Bước 3: Cơ sở của N(A) (dim = 3 − 2 = 1)',
            content: 'Giải Ux = 0: x₃ = 0, đặt x₂ = 1 ⇒ x₁ = −2.',
            latex: 'N(A): \\left\\{(-2, 1, 0)^T\\right\\}',
          },
          {
            label: 'Bước 4: Cơ sở của N(Aᵀ) (dim = 3 − 2 = 1)',
            content: 'Giải Aᵀy = 0 gồm y₁ + y₃ = 0 và y₂ + y₃ = 0; đặt y₃ = 1 ⇒ y₁ = y₂ = −1 (kiểm tra yᵀA = 0).',
            latex: 'N(A^T): \\left\\{(-1, -1, 1)^T\\right\\}',
          },
        ],
        finalAnswer: 'dim C(A) = dim C(Aᵀ) = 2; dim N(A) = dim N(Aᵀ) = 1 với các cơ sở như trên.',
      },
      {
        id: 'la-vectors-ex3',
        problemStatement: 'Xét tính độc lập tuyến tính của hệ 3 véc tơ u₁ = (1, 0, 2)ᵀ, u₂ = (2, 1, 3)ᵀ, u₃ = (0, −1, 1)ᵀ và tìm một tổ hợp tuyến tính bằng 0 nếu phụ thuộc.',
        steps: [
          {
            label: 'Bước 1: Xếp các véc tơ thành cột của A và khử Gauss',
            content: 'Thực hiện h₃ ← h₃ − 2h₁ rồi h₃ ← h₃ + h₂.',
            latex: 'A = \\begin{pmatrix}1 & 2 & 0\\\\0 & 1 & -1\\\\2 & 3 & 1\\end{pmatrix} \\to \\begin{pmatrix}1 & 2 & 0\\\\0 & 1 & -1\\\\0 & 0 & 0\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Kết luận độc lập / phụ thuộc',
            content: 'Do hạng r(A) = 2 < 3 (số véc tơ), hệ phụ thuộc tuyến tính và có nghiệm không tầm thường.',
            latex: 'r(A) = 2 < 3 \\implies \\text{phụ thuộc tuyến tính}',
          },
          {
            label: 'Bước 3: Tìm hệ số (c₁, c₂, c₃) ≠ 0',
            content: 'Chọn biến tự do c₃ = 1 ⇒ c₂ = 1 và c₁ = −2 (kiểm tra: −2u₁ + u₂ + u₃ = 0).',
            latex: '-2u_1 + u_2 + u_3 = (0, 0, 0)^T',
          },
        ],
        finalAnswer: 'Hệ phụ thuộc tuyến tính với ràng buộc −2u₁ + u₂ + u₃ = 0.',
      },
      {
        id: 'la-vectors-ex4',
        problemStatement: 'Trong ℝ³, tìm m để w = (1, 3, m)ᵀ thuộc C(A) = span{u = (1, 1, 0)ᵀ, v = (0, 2, 1)ᵀ} và tìm tích có hướng n = u × v ∈ N(Aᵀ).',
        steps: [
          {
            label: 'Bước 1: Lập phương trình tổ hợp tuyến tính w = c₁u + c₂v',
            content: 'Cân bằng từng tọa độ x, y, z.',
            latex: '\\begin{cases} c_1 = 1 \\\\ c_1 + 2c_2 = 3 \\\\ c_2 = m \\end{cases} \\implies c_1 = 1,\\; c_2 = 1,\\; m = 1',
          },
          {
            label: 'Bước 2: Tính tích có hướng n = u × v',
            content: 'Véc tơ n vuông góc với cả u và v nên sinh ra phần bù trực giao N(Aᵀ) = C(A)⊥.',
            latex: 'n = u \\times v = (1\\cdot 1 - 0\\cdot 2,\\; 0\\cdot 0 - 1\\cdot 1,\\; 1\\cdot 2 - 1\\cdot 0)^T = (1, -1, 2)^T',
          },
          {
            label: 'Bước 3: Kiểm chứng trực giao nᵀw = 0',
            content: 'Điều kiện w ∈ C(A) tương đương nᵀw = 0.',
            latex: 'n^Tw = 1\\cdot 1 + (-1)\\cdot 3 + 2m = 0 \\iff m = 1',
          },
        ],
        finalAnswer: 'm = 1 và trục phần bù trực giao N(Aᵀ) được sinh bởi n = (1, −1, 2)ᵀ.',
      },
    ],
  },
  {
    id: 'la-orthogonal',
    subjectId: 'linear-algebra',
    code: '1.4',
    title: 'Trực giao hóa Gram–Schmidt & Ma trận Q',
    shortTitle: 'Gram–Schmidt & Q',
    summary: 'Hoạt ảnh chuyển cơ sở {v₁, v₂, v₃} (mặc định là đúng ví dụ slide Bài 8) thành cơ sở trực giao {uᵢ} và trực chuẩn {wᵢ} của ma trận trực giao Q.',
    mainFormulaLatex: 'u_2 = v_2 - \\frac{u_1^Tv_2}{u_1^Tu_1}u_1, \\qquad w_i = \\frac{u_i}{\\|u_i\\|}, \\qquad Q^T = Q^{-1}',
    formulaCaption: 'Mỗi bước trừ đi hình chiếu lên các phương trực giao trước đó để các véc tơ mới vuông góc đôi một.',
    estimatedMinutes: 8,
    hasAnimation: true,
    animationLabel: 'Trực giao hóa',
    defaultParams: {
      t: 1,
      normalize: 1,
      v1x: 1, v1y: -1, v1z: 2,
      v2x: 2, v2y: -1, v2z: 1,
      v3x: 1, v3y: 1, v3z: 1,
    },
    controls: [
      { kind: 'slider', key: 't', label: 'Tiến trình Gram–Schmidt t', min: 0, max: 1, step: 0.01, group: 'Mô phỏng' },
      { kind: 'toggle', key: 'normalize', label: 'Chuẩn hóa về độ dài 1 (wᵢ = uᵢ/‖uᵢ‖)', group: 'Tùy chọn' },
      { kind: 'slider', key: 'v1x', label: 'v₁ₓ', min: -2, max: 2.5, step: 0.1, group: 'Cơ sở gốc v₁' },
      { kind: 'slider', key: 'v1y', label: 'v₁ᵧ', min: -2, max: 2.5, step: 0.1, group: 'Cơ sở gốc v₁' },
      { kind: 'slider', key: 'v1z', label: 'v₁_z', min: -2, max: 2.5, step: 0.1, group: 'Cơ sở gốc v₁' },
      { kind: 'slider', key: 'v2x', label: 'v₂ₓ', min: -2, max: 2.5, step: 0.1, group: 'Cơ sở gốc v₂' },
      { kind: 'slider', key: 'v2y', label: 'v₂ᵧ', min: -2, max: 2.5, step: 0.1, group: 'Cơ sở gốc v₂' },
      { kind: 'slider', key: 'v2z', label: 'v₂_z', min: -2, max: 2.5, step: 0.1, group: 'Cơ sở gốc v₂' },
      { kind: 'slider', key: 'v3x', label: 'v₃ₓ', min: -2, max: 2.5, step: 0.1, group: 'Cơ sở gốc v₃' },
      { kind: 'slider', key: 'v3y', label: 'v₃ᵧ', min: -2, max: 2.5, step: 0.1, group: 'Cơ sở gốc v₃' },
      { kind: 'slider', key: 'v3z', label: 'v₃_z', min: -2, max: 2.5, step: 0.1, group: 'Cơ sở gốc v₃' },
    ],
    presets: [
      {
        id: 'tlu-slide',
        label: 'Ví dụ Bài 8 (slide 12)',
        params: { t: 1, normalize: 1, v1x: 1, v1y: -1, v1z: 2, v2x: 2, v2y: -1, v2z: 1, v3x: 1, v3y: 1, v3z: 1 },
      },
      {
        id: 'ortho-only',
        label: 'Chỉ trực giao {u₁,u₂,u₃}',
        params: { t: 1, normalize: 0, v1x: 1, v1y: -1, v1z: 2, v2x: 2, v2y: -1, v2z: 1, v3x: 1, v3y: 1, v3z: 1 },
      },
      {
        id: 'skewed',
        label: 'Cơ sở xiên mạnh',
        params: { t: 1, normalize: 1, v1x: 1.8, v1y: 0.4, v1z: 0.2, v2x: 1.4, v2y: 1.5, v2z: 0.3, v3x: 1.0, v3y: 1.0, v3z: 1.6 },
      },
    ],
    defaultCamera: { pos: [4.6, 3.6, 4.8], target: [0.3, 0.3, 0.3] },
    legend: [
      { label: 'u₁ / w₁ (giữ phương v₁)', color: '#DC2626' },
      { label: 'u₂ / w₂ (vuông góc u₁)', color: '#059669' },
      { label: 'u₃ / w₃ (vuông góc u₁, u₂)', color: '#1D4ED8' },
      { label: 'Cơ sở gốc vᵢ (mờ)', color: '#94A3B8' },
    ],
    theory: [
      {
        heading: 'Công thức Gram–Schmidt (Bài 8)',
        body: 'Quá trình Gram–Schmidt chuyển một cơ sở xiên {v₁, …, vₖ} thành cơ sở trực giao {u₁, …, uₖ} bằng cách giữ nguyên véc tơ đầu u₁ = v₁ và ở mỗi bước j trừ đi hình chiếu trực giao của vⱼ lên tất cả các u₁, …, uⱼ₋₁ đã dựng trước đó, giữ nguyên không gian con sinh ra. Trên mô phỏng, phát hoạt ảnh t từ 0 → 1 để thấy các véc tơ gốc mờ bị cắt bỏ thành phần chồng lấn và khóa vuông góc 90° từng đôi một. Ví dụ (đúng dữ liệu mặc định slide Bài 8): với v₁ = (1, −1, 2)ᵀ, v₂ = (2, −1, 1)ᵀ, đặt u₁ = v₁ thì u₁ᵀu₁ = 6, u₁ᵀv₂ = 2 + 1 + 2 = 5, suy ra u₂ = (2, −1, 1)ᵀ − (5/6)(1, −1, 2)ᵀ = (1/6)(7, −1, −4)ᵀ (kiểm tra: u₁ᵀu₂ = (7 + 1 − 8)/6 = 0). Sai lầm phổ biến: chiếu v₃ lên v₁, v₂ gốc thay vì chiếu lên u₁, u₂ đã trực giao.',
        latex: 'u_3 = v_3 - \\frac{u_1^Tv_3}{u_1^Tu_1}u_1 - \\frac{u_2^Tv_3}{u_2^Tu_2}u_2',
      },
      {
        heading: 'Ma trận trực giao Q',
        body: 'Ma trận vuông Q có các cột lập thành một hệ trực chuẩn gọi là ma trận trực giao, đặc trưng bởi đẳng thức QᵀQ = I hay Qᵀ = Q⁻¹. Về hình học, phép nhân với Q luôn bảo toàn độ dài và góc giữa mọi cặp véc tơ vì ‖Qx‖₂² = xᵀQᵀQx = xᵀx = ‖x‖₂², nên Q chỉ có thể là phép quay hoặc kết hợp quay với đối xứng (chọn preset "Ví dụ Bài 8" khi bật chuẩn hóa sẽ thu được 3 cột của Q). Ví dụ: ma trận quay 90° trong mặt phẳng Q = [0 −1; 1 0] thỏa QᵀQ = [0 1; −1 0][0 −1; 1 0] = I nên Q⁻¹ = Qᵀ mà không cần khử Gauss. Lưu ý: ma trận chỉ có các cột vuông góc nhưng độ dài khác 1 KHÔNG phải ma trận trực giao.',
        latex: 'Q^TQ = I \\iff Q^T = Q^{-1}, \\qquad \\|Qx\\|_2 = \\|x\\|_2',
      },
      {
        heading: 'Chuẩn hóa thành cơ sở trực chuẩn & Phân tích QR (Bài 8)',
        body: 'Sau khi có hệ trực giao {uᵢ}, chia từng véc tơ cho chuẩn Euclid wᵢ = uᵢ/‖uᵢ‖₂ ta được hệ trực chuẩn {wᵢ}; xếp các wᵢ làm cột của Q cho phép viết A = QR với R tam giác trên có các phần tử đường chéo dương. Bật/tắt tùy chọn "Chuẩn hóa về độ dài 1" trên mô phỏng để so sánh trực tiếp độ dài giữ nguyên (preset "Chỉ trực giao") với độ dài quy về mặt cầu đơn vị. Ví dụ tiếp nối Bài 8: từ u₁ = (1, −1, 2)ᵀ có ‖u₁‖₂ = √6 nên w₁ = (1/√6)(1, −1, 2)ᵀ; từ u₂ = (1/6)(7, −1, −4)ᵀ có ‖u₂‖₂ = √66/6 nên w₂ = (1/√66)(7, −1, −4)ᵀ; và với v₃ = (1, 1, 1)ᵀ ta tính được u₃ = (5/11)(1, 3, 1)ᵀ (kiểm tra u₁ᵀu₃ = (5/11)(1−3+2) = 0, u₂ᵀu₃ = (5/66)(7−3−4) = 0). Lưu ý: đừng chuẩn hóa quá sớm trước khi kết thúc các phép trừ nếu muốn giữ phân số gọn dễ tính tay.',
        latex: 'w_i = \\frac{u_i}{\\|u_i\\|_2}, \\qquad A = QR',
      },
      {
        heading: 'Ma trận đối xứng Householder Q = I − 2uuᵀ (Bài 8)',
        body: 'Với bất kỳ véc tơ đơn vị u (‖u‖₂ = 1), ma trận phản xạ Householder Q = I − 2uuᵀ vừa đối xứng (Qᵀ = Q) vừa trực giao (Q² = I), đóng vai trò quan trọng trong tính toán QR ổn định số. Về hình học, Q giữ nguyên mọi véc tơ nằm trong siêu phẳng vuông góc với u (vì uᵀx = 0 ⇒ Qx = x) và lật ngược đúng thành phần song song với u (Qu = u − 2u = −u). Ví dụ: chọn u = (1, 0, 0)ᵀ ta được Q = I − 2uuᵀ = diag(−1, 1, 1) phản xạ qua mặt phẳng Oyz; kiểm tra Q² = (I − 2uuᵀ)² = I − 4uuᵀ + 4u(uᵀu)uᵀ = I. Sai lầm hay gặp: quên chuẩn hóa u về độ dài 1 trước khi thế vào công thức I − 2uuᵀ (khi đó phải dùng I − 2uuᵀ/(uᵀu)).',
        latex: 'Q = I - 2uu^T \\quad (\\|u\\|_2 = 1) \\implies Q^T = Q = Q^{-1}',
      },
    ],
    intuition: 'Bấm phát hoạt ảnh từ t = 0 → 1 để xem 3 véc tơ xiên (v₁, v₂, v₃) từ từ trượt dọc đường đứt nét loại bỏ thành phần chồng lấn và khóa vuông góc 90° với nhau.',
    examTip: 'Nhớ kiểm tra kết quả Gram–Schmidt nhanh bằng cách tính tích vô hướng từng cặp u₁ᵀu₂ = u₁ᵀu₃ = u₂ᵀu₃ = 0 trước khi chuẩn hóa.',
    quiz: {
      question: 'Ma trận vuông Q được gọi là ma trận trực giao khi và chỉ khi:',
      options: [
        { id: 'a', label: 'Qᵀ = Q' },
        { id: 'b', label: 'Qᵀ = Q⁻¹ (tức QᵀQ = I)' },
        { id: 'c', label: 'det(Q) = 0' },
        { id: 'd', label: 'Mọi phần tử trên đường chéo bằng 1' },
      ],
      correctId: 'b',
      explanation: 'Các cột của Q lập thành hệ trực chuẩn nên mọi cặp cột khác nhau có tích vô hướng 0 và mỗi cột có độ dài 1, suy ra QᵀQ = I hay Qᵀ = Q⁻¹.',
    },
    workedExamples: [
      {
        id: 'la-orthogonal-ex1',
        problemStatement: 'Trực giao hóa rồi trực chuẩn hóa cơ sở (ví dụ mặc định slide Bài 8): v₁ = (1, −1, 2)ᵀ, v₂ = (2, −1, 1)ᵀ, v₃ = (1, 1, 1)ᵀ.',
        steps: [
          {
            label: 'Bước 1: Giữ nguyên véc tơ đầu u₁ = v₁',
            content: 'Tính sẵn u₁ᵀu₁ để dùng lại ở các bước sau.',
            latex: 'u_1 = (1, -1, 2)^T, \\qquad u_1^Tu_1 = 1 + 1 + 4 = 6',
          },
          {
            label: 'Bước 2: Trừ hình chiếu của v₂ lên u₁',
            content: 'Có u₁ᵀv₂ = 2 + 1 + 2 = 5. Kiểm tra nhanh: u₁ᵀu₂ = (7 + 1 − 8)/6 = 0.',
            latex: 'u_2 = v_2 - \\frac{5}{6}u_1 = \\frac{1}{6}(7, -1, -4)^T, \\qquad u_2^Tu_2 = \\frac{66}{36} = \\frac{11}{6}',
          },
          {
            label: 'Bước 3: Trừ hình chiếu của v₃ lên u₁ và u₂',
            content: 'Có u₁ᵀv₃ = 2 và u₂ᵀv₃ = (7 − 1 − 4)/6 = 1/3. Tổng hai hình chiếu là (1/3)(1, −1, 2)ᵀ + (1/33)(7, −1, −4)ᵀ = (6/11, −4/11, 6/11)ᵀ.',
            latex: 'u_3 = (1,1,1)^T - \\frac{1}{11}(6, -4, 6)^T = \\frac{5}{11}(1, 3, 1)^T',
          },
          {
            label: 'Bước 4: Chuẩn hóa thành hệ trực chuẩn {w₁, w₂, w₃}',
            content: 'Chia từng uᵢ cho độ dài ‖u₁‖₂ = √6, ‖u₂‖₂ = √66/6, ‖u₃‖₂ = 5/√11.',
            latex: 'w_1 = \\frac{1}{\\sqrt{6}}(1,-1,2)^T, \\; w_2 = \\frac{1}{\\sqrt{66}}(7,-1,-4)^T, \\; w_3 = \\frac{1}{\\sqrt{11}}(1,3,1)^T',
          },
        ],
        finalAnswer: 'Hệ trực chuẩn {w₁, w₂, w₃} lập thành 3 cột của ma trận trực giao Q thỏa QᵀQ = I₃.',
      },
      {
        id: 'la-orthogonal-ex2',
        problemStatement: 'Lập ma trận phản xạ Householder Q = I − 2uuᵀ trong ℝ² để phản xạ a = (3, 4)ᵀ về cùng phương e₁ (tức Qa = (5, 0)ᵀ).',
        steps: [
          {
            label: 'Bước 1: Dựng véc tơ pháp tuyến phản xạ v = a − b',
            content: 'Ta có ‖a‖₂ = √(9 + 16) = 5 nên đích b = (5, 0)ᵀ.',
            latex: 'v = a - b = (3, 4)^T - (5, 0)^T = (-2, 4)^T',
          },
          {
            label: 'Bước 2: Chuẩn hóa u = v/‖v‖₂',
            content: 'Tính ‖v‖₂ = √(4 + 16) = 2√5 rồi chia v cho độ dài của nó.',
            latex: 'u = \\frac{1}{\\sqrt{5}}\\begin{pmatrix}-1\\\\2\\end{pmatrix}, \\qquad uu^T = \\frac{1}{5}\\begin{pmatrix}1 & -2\\\\-2 & 4\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Lập Q = I − 2uuᵀ và kiểm chứng',
            content: 'Thực hiện phép trừ ma trận rồi thử lại Qa và QᵀQ = I.',
            latex: 'Q = \\begin{pmatrix}1 & 0\\\\0 & 1\\end{pmatrix} - \\frac{2}{5}\\begin{pmatrix}1 & -2\\\\-2 & 4\\end{pmatrix} = \\frac{1}{5}\\begin{pmatrix}3 & 4\\\\4 & -3\\end{pmatrix}',
          },
        ],
        finalAnswer: 'Q = (1/5)[3 4; 4 −3], thỏa Qᵀ = Q = Q⁻¹ và Qa = (5, 0)ᵀ.',
      },
      {
        id: 'la-orthogonal-ex3',
        problemStatement: 'Thực hiện phân tích A = QR cho ma trận A = [1 1; 0 1; 1 0] (cỡ 3 × 2) bằng Gram–Schmidt.',
        steps: [
          {
            label: 'Bước 1: Chuẩn hóa cột 1 thành q₁',
            content: 'Từ a₁ = (1, 0, 1)ᵀ có ‖a₁‖₂ = √2.',
            latex: 'q_1 = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1\\\\0\\\\1\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Trực giao hóa cột 2 thành u₂ rồi chuẩn hóa thành q₂',
            content: 'Có q₁ᵀa₂ = 1/√2 nên u₂ = a₂ − (q₁ᵀa₂)q₁ = (1/2, 1, −1/2)ᵀ với ‖u₂‖₂ = √6/2.',
            latex: 'u_2 = \\begin{pmatrix}1/2\\\\1\\\\-1/2\\end{pmatrix}, \\qquad q_2 = \\frac{1}{\\sqrt{6}}\\begin{pmatrix}1\\\\2\\\\-1\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Tính ma trận tam giác trên R = QᵀA',
            content: 'Các phần tử rᵢⱼ = qᵢᵀaⱼ (đường chéo dương). Kiểm tra QR = A.',
            latex: 'Q = \\begin{pmatrix}1/\\sqrt{2} & 1/\\sqrt{6}\\\\0 & 2/\\sqrt{6}\\\\1/\\sqrt{2} & -1/\\sqrt{6}\\end{pmatrix}, \\qquad R = \\begin{pmatrix}\\sqrt{2} & 1/\\sqrt{2}\\\\0 & 3/\\sqrt{6}\\end{pmatrix}',
          },
        ],
        finalAnswer: 'A = QR với hai cột q₁, q₂ trực chuẩn và R tam giác trên có đường chéo dương.',
      },
      {
        id: 'la-orthogonal-ex4',
        problemStatement: 'Kiểm tra Q = (1/3)[2 −2 1; 1 2 2; 2 1 −2] là ma trận trực giao và giải nhanh hệ Qx = (3, 6, 0)ᵀ không cần khử Gauss.',
        steps: [
          {
            label: 'Bước 1: Kiểm tra độ dài từng cột của Q',
            content: 'Cả 3 cột đều có tổng bình phương phần tử bằng (4 + 1 + 4)/9 = 1.',
            latex: '\\|c_1\\|_2 = \\|c_2\\|_2 = \\|c_3\\|_2 = 1',
          },
          {
            label: 'Bước 2: Kiểm tra trực giao từng cặp cột',
            content: 'Ba tích vô hướng c₁ᵀc₂, c₁ᵀc₃, c₂ᵀc₃ đều bằng 0 nên QᵀQ = I₃.',
            latex: 'c_1^Tc_2 = \\frac{-4+2+2}{9} = 0,\\quad c_1^Tc_3 = \\frac{2+2-4}{9} = 0,\\quad c_2^Tc_3 = \\frac{-2+4-2}{9} = 0',
          },
          {
            label: 'Bước 3: Giải x = Q⁻¹b = Qᵀb',
            content: 'Dùng nghịch đảo Q⁻¹ = Qᵀ thay cho khử Gauss. Kiểm tra ngược: Q(4, 2, 5)ᵀ = (3, 6, 0)ᵀ.',
            latex: 'x = \\frac{1}{3}\\begin{pmatrix}2 & 1 & 2\\\\-2 & 2 & 1\\\\1 & 2 & -2\\end{pmatrix}\\begin{pmatrix}3\\\\6\\\\0\\end{pmatrix} = \\begin{pmatrix}4\\\\2\\\\5\\end{pmatrix}',
          },
        ],
        finalAnswer: 'Q trực giao (QᵀQ = I₃) và nghiệm của hệ là x = (4, 2, 5)ᵀ.',
      },
    ],
  },
  {
    id: 'la-least-squares',
    subjectId: 'linear-algebra',
    code: '1.5',
    title: 'Bình phương tối thiểu & Hình chiếu trực giao',
    shortTitle: 'Bình phương tối thiểu',
    summary: 'Trực quan hóa hình chiếu p = Pb của b lên mặt phẳng C(A) (đúng ví dụ slide Bài 9) và bài toán hồi quy đường thẳng / parabol gần nhất.',
    mainFormulaLatex: 'A^TA\\hat{x} = A^Tb, \\qquad p = Pb = A(A^TA)^{-1}A^Tb, \\qquad e = b - p \\perp C(A)',
    formulaCaption: 'Khi hệ Ax = b vô nghiệm (b ∉ C(A)), hình chiếu p cho sai số ‖b − p‖ nhỏ nhất.',
    estimatedMinutes: 8,
    hasAnimation: false,
    defaultParams: {
      lsMode: 0,
      bx: -2.0,
      by: 0.0,
      bz: -2.0,
    },
    controls: [
      {
        kind: 'choice',
        key: 'lsMode',
        label: 'Chế độ minh họa (Bài 9)',
        options: [
          { value: 0, label: 'Chiếu lên C(A)' },
          { value: 1, label: 'Đường thẳng' },
          { value: 2, label: 'Parabol' },
        ],
        group: 'Bài toán',
      },
      { kind: 'slider', key: 'bx', label: 'b₁ (Tọa độ x)', min: -2.8, max: 2.8, step: 0.1, group: 'Véc tơ đích b' },
      { kind: 'slider', key: 'by', label: 'b₂ (Tọa độ y)', min: -2.8, max: 2.8, step: 0.1, group: 'Véc tơ đích b' },
      { kind: 'slider', key: 'bz', label: 'b₃ (Tọa độ z)', min: -2.8, max: 2.8, step: 0.1, group: 'Véc tơ đích b' },
    ],
    presets: [
      { id: 'proj-slide', label: 'VD slide 4 (A, b)', params: { lsMode: 0, bx: -2.0, by: 0.0, bz: -2.0 } },
      { id: 'in-col', label: 'b ∈ C(A) (e = 0)', params: { lsMode: 0, bx: 1.0, by: 1.0, bz: 3.0 } },
      { id: 'line-fit', label: 'VD slide 7 (Đường thẳng)', params: { lsMode: 1 } },
      { id: 'para-fit', label: 'VD slide 8 (Parabol)', params: { lsMode: 2 } },
    ],
    defaultCamera: { pos: [5.0, 3.8, 5.2], target: [0, 0, 0] },
    legend: [
      { label: 'Véc tơ b / Dữ liệu', color: '#DC2626' },
      { label: 'Hình chiếu p / Mô hình', color: '#059669' },
      { label: 'Sai số e = b − p', color: '#D97706' },
      { label: 'Không gian cột C(A)', color: '#3B82F6' },
    ],
    theory: [
      {
        heading: 'Phương trình chuẩn & Ma trận chiếu (Bài 9)',
        body: 'Khi hệ Ax = b vô nghiệm (b ∉ C(A)), bài toán bình phương tối thiểu tìm x̂ để cực tiểu hóa sai số Euclid ‖b − Ax‖₂; điều kiện hình học tương đương là véc tơ sai số e = b − p vuông góc với toàn bộ không gian cột C(A), dẫn tới hệ phương trình chuẩn AᵀAx̂ = Aᵀb. Trong chế độ "Chiếu lên C(A)" của mô phỏng, đoạn màu cam e = b − p luôn hạ vuông góc xuống mặt phẳng xanh dù bạn kéo b₁, b₂, b₃ đi bất cứ đâu. Ví dụ: chiếu b = (1, 2, 2)ᵀ lên mặt phẳng Oxy có A = [1 0; 0 1; 0 0]; vì AᵀA = I₂ và Aᵀb = (1, 2)ᵀ nên x̂ = (1, 2)ᵀ, p = (1, 2, 0)ᵀ và e = (0, 0, 2)ᵀ (kiểm tra Aᵀe = (0, 0)ᵀ). Lưu ý: không được tách (AᵀA)⁻¹ thành A⁻¹(Aᵀ)⁻¹ vì ma trận A chữ nhật không có nghịch đảo.',
        latex: 'P = A(A^TA)^{-1}A^T, \\qquad P^T = P = P^2',
      },
      {
        heading: 'Khớp đường thẳng & Parabol (Slide 7–8)',
        body: 'Để khớp một mô hình tuyến tính theo tham số b = C + Dt (hoặc parabol b = C + Dt + Et²) qua m điểm dữ liệu (tᵢ, bᵢ) thường không thẳng hàng, ta lập hệ quá xác định Ax = b với cột 1 toàn số 1, cột 2 chứa tᵢ (và cột 3 chứa tᵢ² nếu khớp parabol) rồi giải AᵀAx̂ = Aᵀb. Trên mô phỏng, chuyển "Chế độ minh họa" sang Đường thẳng hoặc Parabol để thấy tổng bình phương các đoạn đứng màu cam đạt giá trị nhỏ nhất. Ví dụ với đúng 3 điểm slide 7: (−1, −3), (0, 8), (2, 2) cho A = [1 −1; 1 0; 1 2] và b = (−3, 8, 2)ᵀ; ta tính AᵀA = [3 1; 1 5] (det = 14) và Aᵀb = (7, 7)ᵀ, suy ra x̂ = (2, 1)ᵀ tức đường thẳng hồi quy y = 2 + t (thử lại: 3·2+1=7, 1·2+5=7). Sai lầm thường gặp: nhầm biến độc lập t với biến phụ thuộc b khi xếp ma trận A.',
        latex: 'A = \\begin{pmatrix}1 & t_1\\\\ \\vdots & \\vdots\\\\ 1 & t_m\\end{pmatrix}, \\qquad \\hat{x} = \\begin{pmatrix}C\\\\ D\\end{pmatrix}',
      },
      {
        heading: 'Định lí Pythagore & Vì sao hình chiếu trực giao ngắn nhất (Bài 9)',
        body: 'Nếu e = b − p vuông góc với C(A) thì với mọi véc tơ q khác trong C(A), hai cạnh e và (p − q) tạo tam giác vuông nên ‖b − q‖₂² = ‖e‖₂² + ‖p − q‖₂² > ‖e‖₂². Điều này chứng minh hình chiếu trực giao p là điểm duy nhất trên mặt phẳng C(A) gần đầu mút b nhất — đúng với trực giác ở mô hình "bẫy sai lầm" (chiếu xiên luôn kéo dài đoạn sai số). Ví dụ: với b = (1, 2, 2)ᵀ và p = (1, 2, 0)ᵀ ta có ‖b − p‖₂² = 4; nếu chọn một điểm lệch q = (2, 2, 0)ᵀ ∈ Oxy thì ‖b − q‖₂² = (−1)² + 0² + 2² = 5 > 4. Lưu ý: cực tiểu hóa ‖b − Ax‖₂ tương đương cực tiểu hóa ‖b − Ax‖₂² (vì hàm bình phương đồng biến trên [0, ∞)).',
        latex: '\\|b - q\\|_2^2 = \\|b - p\\|_2^2 + \\|p - q\\|_2^2 \\ge \\|b - p\\|_2^2',
      },
      {
        heading: 'Nghiệm chính xác b ∈ C(A) & Tính lũy đẳng của P (Bài 9)',
        body: 'Ma trận chiếu trực giao P = A(AᵀA)⁻¹Aᵀ thỏa Pᵀ = P (đối xứng) và P² = P (lũy đẳng: chiếu thêm lần nữa lên cùng không gian con vẫn giữ nguyên kết quả). Trong mô phỏng, chọn preset "b ∈ C(A) (e = 0)" để thấy khi b nằm sẵn trong mặt phẳng xanh thì hình chiếu p trùng khít lên b và đoạn sai số cam biến mất. Ví dụ: với A = (1, 1, 0)ᵀ có AᵀA = 2, ta có P = (1/2)[1 1 0; 1 1 0; 0 0 0]; nhân lại P² = (1/4)[2 2 0; 2 2 0; 0 0 0] = P, đồng thời nếu b = (2, 2, 0)ᵀ ∈ C(A) thì Pb = (2, 2, 0)ᵀ = b. Sai lầm phổ biến: tưởng rằng P khả nghịch — thực tế P chỉ khả nghịch khi C(A) = ℝᵐ (lúc đó P = I), còn khi chiếu xuống mặt phẳng hay đường thẳng thì det(P) = 0.',
        latex: 'b \\in C(A) \\implies Pb = b,\\; e = 0',
      },
    ],
    intuition: 'Ở chế độ "Chiếu lên C(A)", kéo b rồi xoay camera: đoạn sai số màu cam e = b − p luôn tạo đúng góc vuông tại chân hình chiếu p trên mặt phẳng xanh.',
    examTip: 'Tránh sai lầm phổ biến: KHÔNG ĐƯỢC tách (AᵀA)⁻¹ = A⁻¹(Aᵀ)⁻¹ vì A thường là ma trận chữ nhật không có nghịch đảo.',
    quiz: {
      question: 'Ma trận chiếu trực giao P = A(AᵀA)⁻¹Aᵀ luôn thỏa mãn bộ tính chất nào sau đây?',
      options: [
        { id: 'a', label: 'Pᵀ = P⁻¹ và P² = I' },
        { id: 'b', label: 'Pᵀ = P và P² = P' },
        { id: 'c', label: 'Pᵀ = −P và det(P) = 1' },
        { id: 'd', label: 'P luôn khả nghịch với mọi A' },
      ],
      correctId: 'b',
      explanation: 'Chiếu một véc tơ hai lần lên cùng không gian con vẫn cho chính hình chiếu đó (P² = P) và ma trận chiếu trực giao luôn đối xứng (Pᵀ = P).',
    },
    misconceptions: [
      {
        id: 'non-ortho-proj',
        title: 'Tưởng chiếu xiên cũng ngắn nhất',
        wrongOptionIds: ['a', 'c', 'd'],
        wrongLabel: 'Điểm lệch p_sai (xiên)',
        trueLabel: 'Hình chiếu trực giao p',
        wrongFormulaLatex: 'e_{\\text{sai}} \\not\\perp C(A)',
        trueFormulaLatex: 'e = b - p \\perp C(A)',
        explanation: 'Theo định lý Pythagore, mọi điểm khác p trên mặt phẳng C(A) đều tạo cạnh huyền dài hơn đoạn vuông góc e = b − p.',
        deltaMetricLabel: 'Sai số tăng thêm',
        recommendedParams: { lsMode: 0, bx: -2.0, by: 0.0, bz: -2.0 },
        recommendedCamera: 'default',
      },
    ],
    workedExamples: [
      {
        id: 'la-least-squares-ex1',
        problemStatement: 'Tìm đường thẳng bình phương tối thiểu y = C + Dt khớp 3 điểm (−1, −3), (0, 8), (2, 2) (ví dụ slide 7 Bài 9) và tính véc tơ sai số e.',
        steps: [
          {
            label: 'Bước 1: Lập ma trận hệ quá xác định Ax = b',
            content: 'Cột 1 gồm toàn số 1 (ứng với hệ số C), cột 2 chứa hoành độ tᵢ (ứng với D), véc tơ b chứa tung độ bᵢ.',
            latex: 'A = \\begin{pmatrix}1 & -1\\\\1 & 0\\\\1 & 2\\end{pmatrix}, \\qquad b = \\begin{pmatrix}-3\\\\8\\\\2\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Lập phương trình chuẩn AᵀAx̂ = Aᵀb',
            content: 'Nhân trái cả hai vế với Aᵀ để thu được hệ vuông 2 × 2 luôn có nghiệm.',
            latex: 'A^TA = \\begin{pmatrix}3 & 1\\\\1 & 5\\end{pmatrix}, \\qquad A^Tb = \\begin{pmatrix}7\\\\7\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Giải hệ tìm x̂ = (C, D)ᵀ',
            content: 'Giải 3C + D = 7 và C + 5D = 7: nhân 3 phương trình hai trừ phương trình một được 14D = 14 ⇒ D = 1, thế lại C = 2.',
            latex: '\\hat{x} = \\begin{pmatrix}2\\\\1\\end{pmatrix} \\implies y = 2 + t',
          },
          {
            label: 'Bước 4: Tính hình chiếu p = Ax̂ và sai số e = b − p',
            content: 'Kiểm tra trực giao Aᵀe = (−4 + 6 − 2, 4 + 0 − 4)ᵀ = (0, 0)ᵀ.',
            latex: 'p = \\begin{pmatrix}1\\\\2\\\\4\\end{pmatrix}, \\quad e = b - p = \\begin{pmatrix}-4\\\\6\\\\-2\\end{pmatrix}, \\quad \\|e\\|_2^2 = 56',
          },
        ],
        finalAnswer: 'Đường thẳng gần nhất là y = 2 + t, với bình phương sai số nhỏ nhất ‖e‖₂² = 56.',
      },
      {
        id: 'la-least-squares-ex2',
        problemStatement: 'Lập ma trận chiếu trực giao P lên đường thẳng sinh bởi a = (1, 2, 2)ᵀ và tính hình chiếu p cùng khoảng cách từ b = (3, 0, 3)ᵀ đến đường thẳng đó.',
        steps: [
          {
            label: 'Bước 1: Tính P = a(aᵀa)⁻¹aᵀ',
            content: 'Vì aᵀa = 1² + 2² + 2² = 9, ma trận chiếu có cấp 3 × 3 đối xứng và lũy đẳng (P² = P).',
            latex: 'P = \\frac{1}{9}\\begin{pmatrix}1\\\\2\\\\2\\end{pmatrix}\\begin{pmatrix}1 & 2 & 2\\end{pmatrix} = \\frac{1}{9}\\begin{pmatrix}1 & 2 & 2\\\\2 & 4 & 4\\\\2 & 4 & 4\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Tính hình chiếu p = Pb',
            content: 'Có aᵀb = 3·1 + 0·2 + 3·2 = 9 nên hệ số chiếu là aᵀb / aᵀa = 1.',
            latex: 'p = \\frac{a^Tb}{a^Ta}a = 1\\cdot(1, 2, 2)^T = (1, 2, 2)^T',
          },
          {
            label: 'Bước 3: Tính véc tơ sai số e và khoảng cách ‖e‖₂',
            content: 'Kiểm tra e ⊥ a: 1·2 + 2·(−2) + 2·1 = 0.',
            latex: 'e = b - p = (2, -2, 1)^T \\implies \\|e\\|_2 = \\sqrt{4 + 4 + 1} = 3',
          },
        ],
        finalAnswer: 'Hình chiếu p = (1, 2, 2)ᵀ, véc tơ sai số e = (2, −2, 1)ᵀ và khoảng cách bằng 3.',
      },
      {
        id: 'la-least-squares-ex3',
        problemStatement: 'Khớp parabol bình phương tối thiểu y = C + Dt + Et² qua 5 điểm (−2, 7), (−1, 0), (0, 10), (1, 2), (2, 11).',
        steps: [
          {
            label: 'Bước 1: Lập ma trận thiết kế A và véc tơ b',
            content: 'Ba cột của A lần lượt là 1, t và t² ứng với ba hệ số C, D, E.',
            latex: 'A = \\begin{pmatrix}1 & -2 & 4\\\\1 & -1 & 1\\\\1 & 0 & 0\\\\1 & 1 & 1\\\\1 & 2 & 4\\end{pmatrix}, \\qquad b = \\begin{pmatrix}7\\\\0\\\\10\\\\2\\\\11\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Tính phương trình chuẩn AᵀAx̂ = Aᵀb',
            content: 'Nhờ 5 giá trị t đối xứng quanh 0 nên ∑t = ∑t³ = 0, làm hệ tách gọn.',
            latex: 'A^TA = \\begin{pmatrix}5 & 0 & 10\\\\0 & 10 & 0\\\\10 & 0 & 34\\end{pmatrix}, \\qquad A^Tb = \\begin{pmatrix}30\\\\10\\\\74\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Giải hệ tìm C, D, E',
            content: 'Từ 10D = 10 ⇒ D = 1. Từ 5C + 10E = 30 và 10C + 34E = 74 ⇒ 14E = 14 ⇒ E = 1, C = 4.',
            latex: '\\hat{x} = (4, 1, 1)^T \\implies y = 4 + t + t^2',
          },
          {
            label: 'Bước 4: Kiểm tra véc tơ sai số e = b − Ax̂',
            content: 'Kiểm chứng Aᵀe = (0, 0, 0)ᵀ và tính tổng bình phương sai số.',
            latex: 'e = (1, -4, 6, -4, 1)^T, \\qquad \\|e\\|_2^2 = 70',
          },
        ],
        finalAnswer: 'Parabol khớp tốt nhất là y = 4 + t + t² với bình phương sai số nhỏ nhất ‖e‖₂² = 70.',
      },
      {
        id: 'la-least-squares-ex4',
        problemStatement: 'Chiếu trực giao véc tơ b = (6, 0, 0)ᵀ lên không gian cột của A = [1 0; 1 1; 1 2] và tính khoảng cách từ b đến C(A).',
        steps: [
          {
            label: 'Bước 1: Lập AᵀA và Aᵀb',
            content: 'Tính tích các ma trận để thu về hệ vuông 2 × 2.',
            latex: 'A^TA = \\begin{pmatrix}3 & 3\\\\3 & 5\\end{pmatrix}, \\qquad A^Tb = \\begin{pmatrix}6\\\\0\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Giải hệ phương trình chuẩn',
            content: 'Từ 3C + 3D = 6 và 3C + 5D = 0, trừ hai phương trình được 2D = −6 ⇒ D = −3, C = 5.',
            latex: '\\hat{x} = \\begin{pmatrix}5\\\\-3\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Tìm hình chiếu p = Ax̂ và sai số e = b − p',
            content: 'Kiểm tra Aᵀe = (1 − 2 + 1, 0 − 2 + 2)ᵀ = (0, 0)ᵀ.',
            latex: 'p = (5, 2, -1)^T, \\qquad e = (1, -2, 1)^T, \\qquad \\|e\\|_2 = \\sqrt{6}',
          },
        ],
        finalAnswer: 'Hình chiếu p = (5, 2, −1)ᵀ, sai số e = (1, −2, 1)ᵀ và khoảng cách từ b đến C(A) bằng √6.',
      },
    ],
  },
  {
    id: 'la-eigen',
    subjectId: 'linear-algebra',
    code: '1.6',
    title: 'Giá trị riêng, Chéo hóa & Dạng toàn phương',
    shortTitle: 'GTR & Xác định dương',
    summary: 'Xem phân tích phổ A = QΛQᵀ qua elipxoit 3D hoặc chuyển sang mặt dạng toàn phương f(x,y) = xᵀAx để minh họa tiêu chuẩn Sylvester (Bài 10 & 11).',
    mainFormulaLatex: 'Av = \\lambda v, \\qquad A = Q\\Lambda Q^T, \\qquad f(x) = x^TAx',
    formulaCaption: 'Ma trận đối xứng xác định dương khi và chỉ khi mọi λᵢ > 0 ⇔ mọi định thức con chính đều dương.',
    estimatedMinutes: 9,
    hasAnimation: true,
    animationLabel: 'Biến đổi phổ',
    defaultParams: {
      viewMode: 0,
      t: 1,
      s11: 1.8, s22: 1.0, s33: 0.7,
      s12: 0.45, s23: 0.25,
    },
    controls: [
      {
        kind: 'choice',
        key: 'viewMode',
        label: 'Chế độ trực quan hóa',
        options: [
          { value: 0, label: 'Elipxoit (A=QΛQᵀ)' },
          { value: 1, label: 'Dạng toàn phương xᵀAx' },
        ],
        group: 'Góc nhìn',
      },
      { kind: 'slider', key: 't', label: 'Tiến trình biến đổi t', min: 0, max: 1, step: 0.01, group: 'Mô phỏng' },
      { kind: 'slider', key: 's11', label: 'a₁₁', min: -1.8, max: 2.2, step: 0.1, group: 'Ma trận đối xứng A' },
      { kind: 'slider', key: 's22', label: 'a₂₂', min: -1.8, max: 2.2, step: 0.1, group: 'Ma trận đối xứng A' },
      { kind: 'slider', key: 's33', label: 'a₃₃', min: 0.2, max: 2.2, step: 0.1, group: 'Ma trận đối xứng A' },
      { kind: 'slider', key: 's12', label: 'a₁₂ = a₂₁', min: -1.2, max: 1.2, step: 0.05, group: 'Ma trận đối xứng A' },
      { kind: 'slider', key: 's23', label: 'a₂₃ = a₃₂', min: -1.0, max: 1.0, step: 0.05, group: 'Ma trận đối xứng A' },
    ],
    presets: [
      { id: 'pos-def', label: 'Xác định dương', params: { viewMode: 0, t: 1, s11: 1.8, s22: 1.0, s33: 0.7, s12: 0.45, s23: 0.25 } },
      { id: 'qf-pos', label: 'Chảo (XĐ dương)', params: { viewMode: 1, s11: 1.0, s22: 0.8, s12: 0.2 } },
      { id: 'qf-saddle', label: 'Yên ngựa (Không XĐ)', params: { viewMode: 1, s11: 0.9, s22: -0.9, s12: 0.2 } },
      { id: 'qf-neg', label: 'Vòm ngược (XĐ âm)', params: { viewMode: 1, s11: -1.0, s22: -0.8, s12: 0.1 } },
    ],
    defaultCamera: { pos: [4.5, 3.3, 4.7], target: [0, 0, 0] },
    legend: [
      { label: 'Véc tơ riêng v₁ (λ₁)', color: '#DC2626' },
      { label: 'Véc tơ riêng v₂ (λ₂)', color: '#059669' },
      { label: 'Véc tơ riêng v₃ (λ₃)', color: '#1D4ED8' },
      { label: 'Elipxoit / Mặt xᵀAx', color: '#60A5FA' },
    ],
    theory: [
      {
        heading: 'Chéo hóa S⁻¹AS = Λ & Lũy thừa Aᵏ (Bài 10)',
        body: 'Một véc tơ v ≠ 0 là véc tơ riêng ứng với giá trị riêng λ nếu Av = λv (tức hướng của v không bị quay dưới tác dụng của A, chỉ co giãn λ lần). Khi ma trận vuông cấp n có đủ n véc tơ riêng độc lập tuyến tính xếp làm cột của S, ta chéo hóa được A = SΛS⁻¹ nên tính lũy thừa rất nhanh Aᵏ = SΛᵏS⁻¹; đồng thời luôn có Tr(A) = ∑λᵢ và det(A) = ∏λᵢ. Trên mô phỏng, 3 mũi tên đỏ, xanh lá, xanh dương là 3 trục riêng nằm thẳng dọc bán trục chính của elipxoit ảnh. Ví dụ: A = [3 1; 0 2] có λ₁ = 3 (v₁ = (1, 0)ᵀ), λ₂ = 2 (v₂ = (1, −1)ᵀ), S = [1 1; 0 −1] (S⁻¹ = S); kiểm tra k = 2: S·diag(9, 4)·S = [9 5; 0 4] đúng bằng A². Sai lầm thường gặp: nhầm thứ tự cột trong S và vị trí λᵢ tương ứng trên đường chéo Λ.',
        latex: 'A^k = S\\Lambda^k S^{-1}, \\qquad f(A)v = f(\\lambda)v',
      },
      {
        heading: '4 điều kiện tương đương ma trận XĐ dương (Bài 11)',
        body: 'Ma trận đối xứng thực A = Aᵀ gọi là xác định dương nếu xᵀAx > 0 với mọi x ≠ 0; điều này tương đương với (i) mọi λᵢ > 0, (ii) mọi trụ khử Gauss > 0, và (iii) tiêu chuẩn Sylvester: mọi định thức con chính góc trên trái Δ₁, …, Δₙ đều dương (lúc đó có phân tích Cholesky A = LLᵀ). Trong chế độ "Dạng toàn phương xᵀAx" trên mô phỏng, preset "Chảo (XĐ dương)" có bề mặt hướng lên hoàn toàn trên gốc tọa độ. Ví dụ: A = [2 1; 1 2] có Δ₁ = 2 > 0 và Δ₂ = 4 − 1 = 3 > 0 nên xác định dương (λ₁ = 3, λ₂ = 1). Lưu ý (đúng câu quiz): det(A) > 0 KHÔNG đủ để kết luận xác định dương — phản ví dụ B = diag(−1, −2, 3) có det(B) = 6 > 0 nhưng Δ₁ = −1 < 0 nên không xác định dương.',
        latex: '\\Delta_k > 0\\; (\\forall k = 1,\\dots,n) \\iff \\lambda_i > 0\\; (\\forall i) \\iff x^TAx > 0\\; (\\forall x \\neq 0)',
      },
      {
        heading: 'Phân tích phổ A = QΛQᵀ & Elipxoit trục chính (Bài 10 & 11)',
        body: 'Định lí phổ khẳng định mọi ma trận đối xứng thực A = Aᵀ đều có mọi giá trị riêng là số thực, các véc tơ riêng ứng với hai giá trị riêng khác nhau luôn vuông góc, do đó luôn chéo hóa được bằng ma trận trực giao Q: A = QΛQᵀ. Về hình học ở chế độ "Elipxoit (A=QΛQᵀ)", biến đổi phổ không làm xiên góc giữa 3 bán trục chính mà luôn giữ chúng vuông góc 90° trong không gian 3D. Ví dụ: A = [2 1; 1 2] có λ₁ = 3 với v₁ = (1/√2)(1, 1)ᵀ và λ₂ = 1 với v₂ = (1/√2)(1, −1)ᵀ; kiểm tra Av₁ = 3v₁, Av₂ = v₂ và v₁ᵀv₂ = 0. Sai lầm hay gặp: quên chuẩn hóa các véc tơ riêng về độ dài 1 trước khi xếp vào Q (nếu quên chuẩn hóa thì Q⁻¹ ≠ Qᵀ).',
        latex: 'A = A^T \\implies A = Q\\Lambda Q^T = \\sum_{i=1}^n \\lambda_i q_i q_i^T',
      },
      {
        heading: 'Hình dạng mặt dạng toàn phương f(x,y) = xᵀAx (Bài 11)',
        body: 'Dạng toàn phương hai biến f(x, y) = a₁₁x² + 2a₁₂xy + a₂₂y² được viết gọn thành xᵀAx với A đối xứng; dấu của các giá trị riêng quyết định hình dáng hình học của đồ thị z = f(x, y) gần gốc tọa độ. Chuyển sang chế độ "Dạng toàn phương xᵀAx" trên mô phỏng để đối chiếu ba preset: cả hai λ > 0 tạo hình chảo (cực tiểu), cả hai λ < 0 tạo vòm ngược (cực đại), còn trái dấu tạo mặt yên ngựa (không xác định). Ví dụ: preset "Yên ngựa (Không XĐ)" có A = [0.9 0.2; 0.2 −0.9], suy ra Δ₁ = 0.9 > 0 nhưng Δ₂ = −0.81 − 0.04 = −0.85 < 0 nên hai giá trị riêng trái dấu, mặt vừa cong lên vừa cong xuống tại (0, 0). Lưu ý: số hạng chéo 2a₁₂xy khi đưa vào ma trận A phải chia đôi thành a₁₂ = a₂₁.',
        latex: 'f(x,y) = a_{11}x^2 + 2a_{12}xy + a_{22}y^2 = \\begin{pmatrix}x & y\\end{pmatrix}\\begin{pmatrix}a_{11} & a_{12}\\\\ a_{12} & a_{22}\\end{pmatrix}\\begin{pmatrix}x\\\\ y\\end{pmatrix}',
      },
    ],
    intuition: 'Chuyển sang chế độ "Dạng toàn phương xᵀAx": xác định dương tạo lòng chảo hướng lên trên, xác định âm tạo vòm úp xuống, còn trái dấu tạo mặt yên ngựa.',
    examTip: 'Nếu đề bài cho ma trận không đối xứng muốn kiểm tra xác định dương bằng định thức con chính, hãy cẩn thận áp dụng cho ma trận đối xứng tương ứng (A+Aᵀ)/2.',
    quiz: {
      question: 'Với ma trận đối xứng thực A cấp 3, khẳng định nào KHÔNG tương đương với việc A xác định dương?',
      options: [
        { id: 'a', label: 'Mọi giá trị riêng của A đều dương' },
        { id: 'b', label: 'Mọi định thức con chính cấp 1, 2, 3 đều dương' },
        { id: 'c', label: 'det(A) > 0' },
        { id: 'd', label: 'Mọi trụ Gauss của A đều dương' },
      ],
      correctId: 'c',
      explanation: 'det(A) > 0 chỉ là điều kiện cần (ví dụ hai giá trị riêng âm và một giá trị riêng dương vẫn có det(A) > 0 nhưng không xác định dương).',
    },
    workedExamples: [
      {
        id: 'la-eigen-ex1',
        problemStatement: 'Chéo hóa trực giao ma trận đối xứng A = [2 1; 1 2] thành A = QΛQᵀ rồi tính nhanh A⁴.',
        steps: [
          {
            label: 'Bước 1: Tìm giá trị riêng từ det(A − λI) = 0',
            content: 'Giải phương trình đặc trưng bậc 2 của A.',
            latex: '(2 - \\lambda)^2 - 1 = \\lambda^2 - 4\\lambda + 3 = 0 \\implies \\lambda_1 = 3,\\; \\lambda_2 = 1',
          },
          {
            label: 'Bước 2: Tìm và chuẩn hóa véc tơ riêng',
            content: 'Với λ₁ = 3: −x + y = 0 ⇒ v₁ = (1, 1)ᵀ. Với λ₂ = 1: x + y = 0 ⇒ v₂ = (1, −1)ᵀ. Hai véc tơ tự động vuông góc vì A đối xứng.',
            latex: 'q_1 = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1\\\\1\\end{pmatrix}, \\qquad q_2 = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1\\\\-1\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Lập Q, Λ và tính A⁴ = QΛ⁴Qᵀ',
            content: 'Vì Q đối xứng trực giao (Qᵀ = Q), nâng lũy thừa 4 trên đường chéo Λ cho 3⁴ = 81 và 1⁴ = 1.',
            latex: 'A^4 = \\frac{1}{2}\\begin{pmatrix}1 & 1\\\\1 & -1\\end{pmatrix}\\begin{pmatrix}81 & 0\\\\0 & 1\\end{pmatrix}\\begin{pmatrix}1 & 1\\\\1 & -1\\end{pmatrix} = \\begin{pmatrix}41 & 40\\\\40 & 41\\end{pmatrix}',
          },
        ],
        finalAnswer: 'A = Q·diag(3, 1)·Qᵀ với Q = (1/√2)[1 1; 1 −1], và A⁴ = [41 40; 40 41].',
      },
      {
        id: 'la-eigen-ex2',
        problemStatement: 'Xét tính xác định dương của dạng toàn phương f(x, y) = 2x² − 4xy + 5y² bằng tiêu chuẩn Sylvester.',
        steps: [
          {
            label: 'Bước 1: Viết ma trận đối xứng A',
            content: 'Giữ nguyên các hệ số bình phương trên đường chéo chính và chia đôi hệ số chéo −4xy thành a₁₂ = a₂₁ = −2.',
            latex: 'A = \\begin{pmatrix}2 & -2\\\\-2 & 5\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Tính các định thức con chính góc trên trái',
            content: 'Kiểm tra dấu của Δ₁ và Δ₂.',
            latex: '\\Delta_1 = 2 > 0, \\qquad \\Delta_2 = \\det(A) = 2\\cdot 5 - (-2)^2 = 6 > 0',
          },
          {
            label: 'Bước 3: Đối chiếu bằng dấu các giá trị riêng',
            content: 'Phương trình đặc trưng λ² − 7λ + 6 = 0 cho λ₁ = 6 > 0 và λ₂ = 1 > 0, hoàn toàn khớp với tiêu chuẩn Sylvester.',
            latex: '\\lambda_1 = 6 > 0, \\qquad \\lambda_2 = 1 > 0',
          },
        ],
        finalAnswer: 'A xác định dương (mọi Δₖ > 0); đồ thị z = f(x, y) có dạng lòng chảo hướng lên với cực tiểu duy nhất tại (0, 0).',
      },
      {
        id: 'la-eigen-ex3',
        problemStatement: 'Tìm giá trị riêng, véc tơ riêng và ma trận chéo hóa S của ma trận không đối xứng A = [4 1; 2 3].',
        steps: [
          {
            label: 'Bước 1: Giải phương trình đặc trưng det(A − λI) = 0',
            content: 'Kiểm tra nhanh tổng nghiệm Tr(A) = 7 và tích nghiệm det(A) = 10.',
            latex: '(4-\\lambda)(3-\\lambda) - 2 = \\lambda^2 - 7\\lambda + 10 = 0 \\implies \\lambda_1 = 5,\\; \\lambda_2 = 2',
          },
          {
            label: 'Bước 2: Tìm véc tơ riêng ứng với từng λᵢ',
            content: 'Giải (A − λᵢI)v = 0 để tìm v₁ và v₂.',
            latex: '\\lambda_1 = 5 \\Rightarrow v_1 = \\begin{pmatrix}1\\\\1\\end{pmatrix}, \\qquad \\lambda_2 = 2 \\Rightarrow v_2 = \\begin{pmatrix}1\\\\-2\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Lập S và Λ rồi kiểm chứng AS = SΛ',
            content: 'Do det(S) = −3 ≠ 0, hai cột độc lập tuyến tính nên A chéo hóa được.',
            latex: 'S = \\begin{pmatrix}1 & 1\\\\1 & -2\\end{pmatrix}, \\qquad \\Lambda = \\begin{pmatrix}5 & 0\\\\0 & 2\\end{pmatrix}, \\qquad S^{-1}AS = \\Lambda',
          },
        ],
        finalAnswer: 'A có λ₁ = 5 (v₁ = (1, 1)ᵀ), λ₂ = 2 (v₂ = (1, −2)ᵀ) và chéo hóa được qua S = [1 1; 1 −2].',
      },
      {
        id: 'la-eigen-ex4',
        problemStatement: 'Phân loại và đưa dạng toàn phương f(x, y) = x² + 6xy + y² về dạng chính tắc bằng phép đổi biến trực giao.',
        steps: [
          {
            label: 'Bước 1: Lập ma trận đối xứng A và xét tiêu chuẩn Sylvester',
            content: 'Chia đôi hệ số 6xy thành a₁₂ = a₂₁ = 3. Do Δ₂ < 0 nên dạng toàn phương không xác định (mặt yên ngựa).',
            latex: 'A = \\begin{pmatrix}1 & 3\\\\3 & 1\\end{pmatrix}, \\qquad \\Delta_1 = 1 > 0,\\; \\Delta_2 = 1 - 9 = -8 < 0',
          },
          {
            label: 'Bước 2: Tìm giá trị riêng và véc tơ riêng trực chuẩn',
            content: 'Giải (1 − λ)² − 9 = 0 cho λ₁ = 4, λ₂ = −2.',
            latex: 'q_1 = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1\\\\1\\end{pmatrix}\\;(\\lambda_1=4), \\qquad q_2 = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1\\\\-1\\end{pmatrix}\\;(\\lambda_2=-2)',
          },
          {
            label: 'Bước 3: Viết dạng chính tắc trong hệ trục mới (u, v)',
            content: 'Với (x, y)ᵀ = Q(u, v)ᵀ, kiểm tra điểm (1, 1) có u = √2, v = 0 cho 4u² = 8 = f(1, 1).',
            latex: 'f = 4u^2 - 2v^2',
          },
        ],
        finalAnswer: 'Dạng toàn phương không xác định (mặt yên ngựa), dạng chính tắc là f = 4u² − 2v².',
      },
    ],
  },
  {
    id: 'la-svd',
    subjectId: 'linear-algebra',
    code: '1.7',
    title: 'Đồng dạng, Phân tích SVD & Giả nghịch đảo',
    shortTitle: 'Phân tích SVD & A⁺',
    summary: 'Hoạt ảnh 3 bước quay Vᵀ → co giãn Σ → quay U minh họa A = UΣVᵀ, chuẩn phổ ‖A‖₂ = σ_max, chuẩn Frobenius và giả nghịch đảo Moore–Penrose A⁺ (Bài 12 & 14).',
    mainFormulaLatex: 'A = U\\Sigma V^T, \\qquad A^+ = V\\Sigma^+ U^T, \\qquad \\|A\\|_2 = \\sigma_{\\max}(A)',
    formulaCaption: 'Mọi ma trận chữ nhật A cấp m × n đều phân tích được thành 3 phép hình học: Quay – Co giãn – Quay.',
    estimatedMinutes: 9,
    hasAnimation: true,
    animationLabel: 'Chạy 3 bước SVD',
    defaultParams: {
      t: 3.0,
      vAngle: 30,
      uAngle: -40,
      s1: 2.0,
      s2: 1.2,
      s3: 0.5,
    },
    controls: [
      { kind: 'slider', key: 't', label: 'Giai đoạn (0→1: Vᵀ, 1→2: Σ, 2→3: U)', min: 0, max: 3, step: 0.02, group: 'Hoạt ảnh 3 bước' },
      { kind: 'slider', key: 's1', label: 'Giá trị suy biến σ₁', min: 0, max: 2.4, step: 0.1, group: 'Ma trận đường chéo Σ' },
      { kind: 'slider', key: 's2', label: 'Giá trị suy biến σ₂', min: 0, max: 2.4, step: 0.1, group: 'Ma trận đường chéo Σ' },
      { kind: 'slider', key: 's3', label: 'Giá trị suy biến σ₃', min: 0, max: 2.4, step: 0.1, group: 'Ma trận đường chéo Σ' },
      { kind: 'slider', key: 'vAngle', label: 'Góc quay đầu Vᵀ', min: -90, max: 90, step: 5, unit: '°', group: 'Ma trận trực giao' },
      { kind: 'slider', key: 'uAngle', label: 'Góc quay cuối U', min: -90, max: 90, step: 5, unit: '°', group: 'Ma trận trực giao' },
    ],
    presets: [
      { id: 'full-rank', label: 'Hạng đầy r = 3', params: { t: 3, s1: 2.0, s2: 1.2, s3: 0.5, vAngle: 30, uAngle: -40 } },
      { id: 'rank-2', label: 'Ép phẳng r = 2 (σ₃=0)', params: { t: 3, s1: 2.0, s2: 1.1, s3: 0.0, vAngle: 35, uAngle: -30 } },
      { id: 'step-sigma', label: 'Xem bước co giãn Σ', params: { t: 2.0, s1: 2.0, s2: 1.2, s3: 0.5 } },
      { id: 'rank-1', label: 'Hạng r = 1 (Trục đơn)', params: { t: 3, s1: 2.2, s2: 0, s3: 0, vAngle: 20, uAngle: -25 } },
    ],
    defaultCamera: { pos: [4.6, 3.2, 4.8], target: [0, 0, 0] },
    legend: [
      { label: 'Trục chính σ₁ u₁', color: '#DC2626' },
      { label: 'Trục chính σ₂ u₂', color: '#059669' },
      { label: 'Trục chính σ₃ u₃', color: '#1D4ED8' },
      { label: 'Mặt cầu biến đổi', color: '#3B82F6' },
    ],
    theory: [
      {
        heading: 'Liên hệ SVD với 4 không gian con (Bài 12)',
        body: 'Phân tích giá trị suy biến (SVD) viết mọi ma trận thực A cấp m × n thành A = UΣVᵀ, với U (m × m), V (n × n) trực giao và Σ (m × n) chứa các giá trị suy biến không âm σ₁ ≥ ⋯ ≥ σᵣ > 0 (trong đó σᵢ = √λᵢ(AᵀA)). Về hình học, r cột đầu của V là cơ sở trực chuẩn cho miền đầu vào có nghĩa C(Aᵀ), còn r cột đầu của U là các bán trục chính đầu ra C(A) (quan sát 3 mũi tên đỏ, xanh lá, xanh dương trên mô phỏng). Ví dụ: A = [3 0; 0 4; 0 0] có AᵀA = diag(9, 16) nên σ₁ = 4, σ₂ = 3; chuẩn phổ ‖A‖₂ = σ_max = 4 và chuẩn Frobenius ‖A‖_F = √(3² + 4²) = 5 = √(4² + 3²). Sai lầm phổ biến: nhầm giá trị suy biến σᵢ với giá trị riêng λᵢ của A (σᵢ luôn không âm và chỉ bằng |λᵢ| khi A đối xứng).',
        latex: '\\sigma_i = \\sqrt{\\lambda_i(A^TA)}, \\qquad \\|A\\|_F = \\sqrt{\\sum_{i,j} a_{ij}^2} = \\sqrt{\\sum \\sigma_i^2}',
      },
      {
        heading: 'Giả nghịch đảo Moore–Penrose A⁺ (Bài 14)',
        body: 'Ma trận giả nghịch đảo A⁺ = VΣ⁺Uᵀ (trong đó Σ⁺ chuyển vị Σ rồi lấy nghịch đảo 1/σᵢ tại các vị trí σᵢ > 0 và giữ 0 ở vị trí còn lại) là tổng quát duy nhất của ma trận nghịch đảo cho cả ma trận chữ nhật lẫn ma trận suy biến. Về hình học, A⁺ đảo ngược lần lượt ba bước SVD trên không gian ảnh C(A), đưa các hướng thuộc N(Aᵀ) về 0 nên cho nghiệm bình phương tối thiểu chuẩn nhỏ nhất x⁺ = A⁺b (xem các preset hạng r = 2 hoặc r = 1 trên mô phỏng khi có σᵢ = 0). Ví dụ: với A = [2 0; 0 0] ta có A⁺ = [0.5 0; 0 0] (thử lại AA⁺A = A, A⁺AA⁺ = A⁺), và với b = (6, 5)ᵀ thì x⁺ = A⁺b = (3, 0)ᵀ. Lưu ý: nghịch đảo thứ tự tích là VΣ⁺Uᵀ, tuyệt đối không viết nhầm thành UΣ⁺Vᵀ.',
        latex: 'A^+ = V\\Sigma^+ U^T, \\qquad x^+ = A^+b',
      },
      {
        heading: 'Ý nghĩa hình học 3 bước: Quay Vᵀ → Co giãn Σ → Quay U (Bài 12)',
        body: 'Vì Vᵀ và U là ma trận trực giao còn Σ là ma trận đường chéo không âm, tác dụng của A lên mặt cầu đơn vị luôn tách thành đúng 3 chuyển động hình học tuần tự: (1) quay theo Vᵀ (giữ nguyên mặt cầu), (2) co giãn dọc các trục tọa độ theo σ₁, σ₂, σ₃ thành elipxoit, và (3) quay lần cuối theo U. Hãy kéo thanh trượt "Giai đoạn t" từ 0 → 1 → 2 → 3 trên mô phỏng: ở preset "Ép phẳng r = 2 (σ₃=0)", bước Σ ép hẳn mặt cầu thành một elip phẳng nằm trên Oxy trước khi U xoay nghiêng tấm elip đó. Ví dụ: với σ₁ = 2, σ₂ = 1.1, σ₃ = 0, mọi véc tơ đầu vào có thành phần thứ 3 khác 0 sau Vᵀ đều bị chiếu về 0 ở bước Σ nên ảnh chỉ là elip 2D bán trục (2, 1.1). Sai lầm thường gặp: hiểu nhầm bước quay đầu Vᵀ làm biến dạng mặt cầu — thực tế chỉ duy nhất Σ làm thay đổi độ dài.',
        latex: '\\|V^Tx\\|_2 = \\|x\\|_2, \\qquad \\Sigma e_i = \\sigma_i e_i, \\qquad \\|Uy\\|_2 = \\|y\\|_2',
      },
      {
        heading: 'Xấp xỉ hạng thấp Eckart–Young & Dạng hạng 1 (Bài 12 & 14)',
        body: 'Khai triển ngoại tích A = ∑σᵢuᵢvᵢᵀ phân rã ma trận thành tổng r lớp hạng 1 xếp theo độ quan trọng giảm dần của σᵢ; theo định lí Eckart–Young, giữ lại k số hạng đầu cho xấp xỉ hạng k tốt nhất theo cả chuẩn phổ lẫn chuẩn Frobenius. Trên mô phỏng, khi hạ dần σ₃ (rồi σ₂) về 0 ở các preset hạng 2 và hạng 1, elipxoit co về elip rồi đoạn thẳng đơn — minh họa trực quan việc nén dữ liệu/ảnh mà giữ lại trục năng lượng lớn nhất. Ví dụ: A = [3 0; 0 4; 0 0] = 4(0,1,0)ᵀ(0,1) + 3(1,0,0)ᵀ(1,0); giữ lại k = 1 cho xấp xỉ tốt nhất A₁ = [0 0; 0 4; 0 0] với sai số phổ ‖A − A₁‖₂ = σ₂ = 3. Lưu ý: khi tính nhanh A⁺ cho ma trận hạng 1 A = σuvᵀ (‖u‖ = ‖v‖ = 1), dùng ngay A⁺ = (1/σ)vuᵀ.',
        latex: 'A_k = \\sum_{i=1}^k \\sigma_i u_i v_i^T, \\qquad \\|A - A_k\\|_2 = \\sigma_{k+1}',
      },
    ],
    intuition: 'Bấm "Chạy 3 bước SVD": mặt cầu đơn vị lần lượt xoay theo Vᵀ (giữ nguyên hình cầu), co giãn dọc 3 trục tọa độ theo σ₁, σ₂, σ₃ thành elipxoit, rồi xoay lần cuối theo U.',
    examTip: 'Khi tính nhanh A⁺ cho ma trận hạng 1 dạng A = σuvᵀ, chỉ cần áp dụng công thức A⁺ = (1/σ)vuᵀ mà không cần khai triển thêm.',
    quiz: {
      question: 'Nếu ma trận A có phân tích SVD là A = UΣVᵀ thì ma trận giả nghịch đảo Moore–Penrose A⁺ được tính bằng:',
      options: [
        { id: 'a', label: 'A⁺ = UΣ⁺Vᵀ' },
        { id: 'b', label: 'A⁺ = VΣ⁺Uᵀ' },
        { id: 'c', label: 'A⁺ = VᵀΣ⁺U' },
        { id: 'd', label: 'A⁺ = UᵀΣ⁺V' },
      ],
      correctId: 'b',
      explanation: 'Vì U và V trực giao nên nghịch đảo thứ tự tích cho A⁺ = (Vᵀ)⁻¹ Σ⁺ U⁻¹ = VΣ⁺Uᵀ (Bài 14, trang 179).',
    },
    workedExamples: [
      {
        id: 'la-svd-ex1',
        problemStatement: 'Tìm phân tích SVD A = UΣVᵀ, chuẩn phổ ‖A‖₂ và chuẩn Frobenius ‖A‖_F của A = [3 2 2; 2 3 −2].',
        steps: [
          {
            label: 'Bước 1: Tính AAᵀ (cỡ 2 × 2) để tìm σᵢ và U',
            content: 'Dùng AAᵀ gọn hơn AᵀA (3 × 3). Giải phương trình đặc trưng (17 − λ)² − 64 = 0 được λ₁ = 25, λ₂ = 9.',
            latex: 'AA^T = \\begin{pmatrix}17 & 8\\\\8 & 17\\end{pmatrix} \\implies \\sigma_1 = 5,\\; \\sigma_2 = 3',
          },
          {
            label: 'Bước 2: Lập ma trận trực giao U (2 × 2)',
            content: 'Tìm véc tơ riêng chuẩn hóa của AAᵀ ứng với λ₁ = 25 và λ₂ = 9.',
            latex: 'u_1 = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1\\\\1\\end{pmatrix}, \\qquad u_2 = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1\\\\-1\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Tính v₁, v₂ = (1/σᵢ)Aᵀuᵢ và hoàn thiện v₃',
            content: 'Bổ sung v₃ vuông góc với v₁, v₂ (qua tích có hướng) để đủ ma trận V trực giao 3 × 3.',
            latex: 'v_1 = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1\\\\1\\\\0\\end{pmatrix}, \\; v_2 = \\frac{1}{3\\sqrt{2}}\\begin{pmatrix}1\\\\-1\\\\4\\end{pmatrix}, \\; v_3 = \\frac{1}{3}\\begin{pmatrix}2\\\\-2\\\\-1\\end{pmatrix}',
          },
          {
            label: 'Bước 4: Lập Σ và tính hai chuẩn ma trận',
            content: 'Kiểm tra lại tích σ₁u₁v₁ᵀ + σ₂u₂v₂ᵀ = (1/2)[5 5 0; 5 5 0] + (1/2)[1 −1 4; −1 1 −4] = A.',
            latex: '\\Sigma = \\begin{pmatrix}5 & 0 & 0\\\\0 & 3 & 0\\end{pmatrix}, \\quad \\|A\\|_2 = 5, \\quad \\|A\\|_F = \\sqrt{5^2+3^2} = \\sqrt{34}',
          },
        ],
        finalAnswer: 'A = UΣVᵀ với σ₁ = 5, σ₂ = 3; ‖A‖₂ = 5 và ‖A‖_F = √34.',
      },
      {
        id: 'la-svd-ex2',
        problemStatement: 'Tính giả nghịch đảo Moore–Penrose A⁺ và nghiệm chuẩn nhỏ nhất x⁺ = A⁺b cho ma trận hạng 1 A = [2 4; 1 2] và b = (5, 0)ᵀ.',
        steps: [
          {
            label: 'Bước 1: Phân tích A về dạng hạng 1 σuvᵀ',
            content: 'Nhận xét A = (2, 1)ᵀ(1, 2). Chuẩn hóa cả hai véc tơ (đều có độ dài √5) để tách ra σ = 5.',
            latex: 'A = 5 \\cdot \\frac{1}{\\sqrt{5}}\\begin{pmatrix}2\\\\1\\end{pmatrix} \\cdot \\frac{1}{\\sqrt{5}}\\begin{pmatrix}1 & 2\\end{pmatrix} = \\sigma u v^T',
          },
          {
            label: 'Bước 2: Áp dụng A⁺ = (1/σ)vuᵀ',
            content: 'Công thức rút gọn riêng cho ma trận hạng 1 giúp không cần tính đầy đủ ma trận V, U trực giao.',
            latex: 'A^+ = \\frac{1}{5}vu^T = \\frac{1}{25}\\begin{pmatrix}1\\\\2\\end{pmatrix}\\begin{pmatrix}2 & 1\\end{pmatrix} = \\frac{1}{25}\\begin{pmatrix}2 & 1\\\\4 & 2\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Tính x⁺ = A⁺b và kiểm tra',
            content: 'Kiểm tra Aᵀ(b − Ax⁺): Ax⁺ = (4, 2)ᵀ, e = (1, −2)ᵀ, đúng Aᵀe = (0, 0)ᵀ.',
            latex: 'x^+ = \\frac{1}{25}\\begin{pmatrix}2 & 1\\\\4 & 2\\end{pmatrix}\\begin{pmatrix}5\\\\0\\end{pmatrix} = \\begin{pmatrix}0.4\\\\0.8\\end{pmatrix}',
          },
        ],
        finalAnswer: 'A⁺ = (1/25)[2 1; 4 2] và nghiệm bình phương tối thiểu chuẩn nhỏ nhất là x⁺ = (0.4, 0.8)ᵀ.',
      },
      {
        id: 'la-svd-ex3',
        problemStatement: 'Nối tiếp Ví dụ 1 (A = [3 2 2; 2 3 −2]), hãy lập xấp xỉ hạng 1 tốt nhất A₁ theo định lí Eckart–Young và kiểm chứng sai số ‖A − A₁‖₂, ‖A − A₁‖_F.',
        steps: [
          {
            label: 'Bước 1: Giữ lại số hạng suy biến lớn nhất σ₁ = 5',
            content: 'Dùng u₁ = (1/√2)(1, 1)ᵀ và v₁ = (1/√2)(1, 1, 0)ᵀ đã tìm ở Ví dụ 1.',
            latex: 'A_1 = \\sigma_1 u_1 v_1^T = \\frac{5}{2}\\begin{pmatrix}1\\\\1\\end{pmatrix}\\begin{pmatrix}1 & 1 & 0\\end{pmatrix} = \\begin{pmatrix}2.5 & 2.5 & 0\\\\2.5 & 2.5 & 0\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Tính ma trận sai số A − A₁',
            content: 'Phần dư chính là số hạng thứ hai σ₂u₂v₂ᵀ.',
            latex: 'A - A_1 = \\begin{pmatrix}0.5 & -0.5 & 2\\\\-0.5 & 0.5 & -2\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Đối chiếu sai số và phần năng lượng giữ lại',
            content: 'Vì chỉ còn σ₂ = 3 nên cả chuẩn phổ lẫn chuẩn Frobenius của sai số đều bằng 3; năng lượng giữ lại là 25/34 ≈ 73.5%.',
            latex: '\\|A - A_1\\|_F = \\sqrt{0.25+0.25+4+0.25+0.25+4} = 3 = \\sigma_2',
          },
        ],
        finalAnswer: 'A₁ = [2.5 2.5 0; 2.5 2.5 0] với sai số ‖A − A₁‖₂ = ‖A − A₁‖_F = 3 (giữ lại ≈ 73.5% năng lượng).',
      },
      {
        id: 'la-svd-ex4',
        problemStatement: 'Tìm giả nghịch đảo A⁺ và nghiệm bình phương tối thiểu chuẩn nhỏ nhất cho hệ suy biến Ax = (2, 4, 5)ᵀ với A = [1 1; 1 1; 0 0].',
        steps: [
          {
            label: 'Bước 1: Phân tích A về dạng hạng 1 σuvᵀ',
            content: 'Ta có A = (1, 1, 0)ᵀ(1, 1) nên σ₁ = √2 · √2 = 2 và σ₂ = 0 (r = 1).',
            latex: 'A = 2 \\cdot \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1\\\\1\\\\0\\end{pmatrix}\\cdot \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1 & 1\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Tính A⁺ = (1/σ₁)vuᵀ',
            content: 'Dùng công thức nhanh cho ma trận hạng 1 (kiểm tra AA⁺A = A).',
            latex: 'A^+ = \\frac{1}{2}\\cdot\\frac{1}{2}\\begin{pmatrix}1\\\\1\\end{pmatrix}\\begin{pmatrix}1 & 1 & 0\\end{pmatrix} = \\frac{1}{4}\\begin{pmatrix}1 & 1 & 0\\\\1 & 1 & 0\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Tìm nghiệm x⁺ = A⁺b',
            content: 'Mọi nghiệm BTNN đều thỏa x₁ + x₂ = 3; chọn x₁ = x₂ = 1.5 cho chuẩn Euclid ‖x‖₂ nhỏ nhất.',
            latex: 'x^+ = \\frac{1}{4}\\begin{pmatrix}1 & 1 & 0\\\\1 & 1 & 0\\end{pmatrix}\\begin{pmatrix}2\\\\4\\\\5\\end{pmatrix} = \\begin{pmatrix}1.5\\\\1.5\\end{pmatrix}',
          },
        ],
        finalAnswer: 'A⁺ = (1/4)[1 1 0; 1 1 0] và nghiệm chuẩn nhỏ nhất là x⁺ = (1.5, 1.5)ᵀ.',
      },
    ],
  },
  {
    id: 'la-basis',
    subjectId: 'linear-algebra',
    code: '1.8',
    title: 'Tọa độ véc tơ & Ma trận chuyển cơ sở',
    shortTitle: 'Chuyển cơ sở',
    summary: 'So sánh cùng một véc tơ hình học v trong hai hệ cơ sở E (chính tắc) và F = {v₁, v₂, v₃} qua công thức [v]_E = C[v]_F (Bài 14).',
    mainFormulaLatex: 'C = [u_1\\;u_2\\;\\cdots\\;u_n]^{-1}[v_1\\;v_2\\;\\cdots\\;v_n], \\qquad [v]_E = C[v]_F',
    formulaCaption: 'Bản thân mũi tên hình học v không đổi — chỉ có bộ số tọa độ đọc theo lưới cơ sở E hay F là thay đổi.',
    estimatedMinutes: 6,
    hasAnimation: false,
    defaultParams: {
      basisMode: 0,
      tilt: 1.0,
    },
    controls: [
      {
        kind: 'choice',
        key: 'basisMode',
        label: 'Không gian cơ sở',
        options: [
          { value: 0, label: 'Cơ sở 2D (nhúng 3D)' },
          { value: 1, label: 'Cơ sở 3D tổng quát' },
        ],
        group: 'Cấu hình',
      },
      { kind: 'slider', key: 'tilt', label: 'Độ xiên lưới cơ sở F', min: 0, max: 1.4, step: 0.05, group: 'Biến đổi hệ cơ sở' },
    ],
    presets: [
      { id: 'standard', label: 'F trùng E (C = I)', params: { basisMode: 0, tilt: 0 } },
      { id: 'skew-2d', label: 'Cơ sở xiên 2D (Bài 14)', params: { basisMode: 0, tilt: 1.0 } },
      { id: 'skew-3d', label: 'Cơ sở xiên 3D', params: { basisMode: 1, tilt: 1.0 } },
    ],
    defaultCamera: { pos: [4.5, 3.6, 4.8], target: [0.5, 0.4, 0.5] },
    legend: [
      { label: 'Véc tơ hình học v', color: '#DC2626' },
      { label: 'Lưới cơ sở chính tắc E', color: '#94A3B8' },
      { label: 'Cơ sở mới F = {v₁,v₂,v₃}', color: '#1D4ED8' },
      { label: 'Tọa độ chiếu trong F', color: '#D97706' },
    ],
    theory: [
      {
        heading: 'Ma trận chuyển cơ sở từ E sang F (Bài 14)',
        body: 'Ma trận chuyển cơ sở C từ cơ sở cũ E = {u₁, …, uₙ} sang cơ sở mới F = {v₁, …, vₙ} được tạo thành bằng cách xếp tọa độ [vⱼ]_E thành cột thứ j của C, tương đương công thức C = [u₁ … uₙ]⁻¹[v₁ … vₙ]; ma trận C luôn khả nghịch và C⁻¹ chuyển ngược từ F về E. Trên mô phỏng, khi kéo "Độ xiên lưới cơ sở F", các mũi tên xanh dương tạo nên chính các cột của C so với lưới xám chính tắc E. Ví dụ: trong ℝ² với E chính tắc và F = {v₁ = (1, 1)ᵀ, v₂ = (0, 2)ᵀ}, ta có C = [1 0; 1 2] (det C = 2 ≠ 0) và C⁻¹ = [1 0; −0.5 0.5] (thử lại CC⁻¹ = I). Sai lầm thường gặp: xếp tọa độ véc tơ cơ sở mới theo HÀNG thay vì theo CỘT khi lập ma trận C.',
        latex: 'C = [u_1\\;\\cdots\\;u_n]^{-1}[v_1\\;\\cdots\\;v_n], \\qquad C_{F \\to E} = C^{-1}',
      },
      {
        heading: 'Đổi tọa độ & Ma trận đồng dạng',
        body: 'Tọa độ của cùng một véc tơ hình học v biến đổi ngược chiều với cơ sở: [v]_E = C[v]_F và [v]_F = C⁻¹[v]_E; do đó cùng một phép biến đổi tuyến tính được biểu diễn bởi A trong cơ sở E và B = C⁻¹AC trong cơ sở F (hai ma trận đồng dạng). Trên mô phỏng, mũi tên đỏ v luôn đứng yên tuyệt đối khi bạn đổi độ xiên của lưới F — chỉ có cặp/bộ tọa độ chiếu màu cam dọc theo trục F thay đổi. Ví dụ (nối tiếp ví dụ trên): với [v]_E = (2, 6)ᵀ, ta có [v]_F = C⁻¹[v]_E = [1 0; −0.5 0.5](2, 6)ᵀ = (2, 2)ᵀ (kiểm tra ngược: 2(1, 1)ᵀ + 2(0, 2)ᵀ = (2, 6)ᵀ). Lưu ý mẹo nhớ ngược chiều: C chuyển cơ sở từ E → F nhưng lại nhân đổi tọa độ từ [v]_F → [v]_E.',
        latex: '[v]_F = C^{-1}[v]_E, \\qquad B = C^{-1}AC',
      },
      {
        heading: 'Điều kiện lập thành cơ sở & Tính khả nghịch của C (Bài 5 & 14)',
        body: 'Tập n véc tơ F = {v₁, …, vₙ} trong không gian n chiều chỉ lập thành một cơ sở khi chúng độc lập tuyến tính, điều kiện tương đương là ma trận cột C = [[v₁]_E … [vₙ]_E] có det(C) ≠ 0 (mọi véc tơ đều có biểu diễn tọa độ duy nhất trong F). Trong mô phỏng, ở preset "F trùng E (C = I)" hai lưới vuông góc chuẩn; khi tăng độ xiên vẫn giữ det(C) ≠ 0 thì mọi điểm trong không gian đều đọc được duy nhất qua hai trục xanh. Ví dụ: tập F′ = {(1, 2)ᵀ, (2, 4)ᵀ} trong ℝ² cho C = [1 2; 2 4] có det(C) = 4 − 4 = 0, vì vậy F′ phụ thuộc tuyến tính và không thể làm cơ sở (không tồn tại C⁻¹). Sai lầm hay gặp: cho rằng cứ đủ n véc tơ khác 0 là tự động tạo thành cơ sở của ℝⁿ mà quên kiểm tra det(C) ≠ 0.',
        latex: '\\det(C) \\neq 0 \\iff F = \\{v_1, \\dots, v_n\\} \\text{ là một cơ sở}',
      },
      {
        heading: 'Bất biến dưới phép đồng dạng B = C⁻¹AC (Bài 12 & 14)',
        body: 'Hai ma trận đồng dạng A và B = C⁻¹AC mô tả cùng một ánh xạ tuyến tính nhìn từ hai hệ trục khác nhau nên luôn giữ nguyên các đại lượng nội tại: định thức det(B) = det(A), vết Tr(B) = Tr(A), hạng r(B) = r(A) và toàn bộ giá trị riêng (cùng đa thức đặc trưng). Về mặt ý nghĩa, chuyển sang cơ sở riêng F biến một ma trận phức tạp A thành ma trận đường chéo đơn giản nhất Λ — đó chính là cầu nối giữa bài Chuyển cơ sở (1.8) và Chéo hóa (1.6). Ví dụ: với A = diag(3, 1) và C = [1 0; 1 2], ta tính B = C⁻¹AC = [1 0; −0.5 0.5][3 0; 1 2] = [3 0; −1 1]; kiểm tra Tr(B) = 3 + 1 = 4 = Tr(A) và det(B) = 3 = det(A). Lưu ý: dù giá trị riêng không đổi, véc tơ riêng sẽ đổi tọa độ sang [v]_F = C⁻¹[v]_E.',
        latex: '\\det(C^{-1}AC) = \\det(A), \\qquad \\operatorname{Tr}(C^{-1}AC) = \\operatorname{Tr}(A)',
      },
    ],
    intuition: 'Kéo "Độ xiên lưới cơ sở F" từ 0 lên 1.4: mũi tên đỏ v đứng yên tuyệt đối trong không gian, nhưng hình bình hành đứt nét chiếu theo trục F thay đổi liên tục làm [v]_F đổi theo.',
    examTip: 'Hãy nhớ mẹo ngược chiều: ma trận C chuyển cơ sở từ E → F lại dùng để nhân đổi tọa độ từ [v]_F → [v]_E (tức [v]_E = C[v]_F).',
    quiz: {
      question: 'Nếu C là ma trận chuyển cơ sở từ E sang F, tọa độ của véc tơ v trong cơ sở F được tính theo [v]_E bởi công thức nào?',
      options: [
        { id: 'a', label: '[v]_F = C[v]_E' },
        { id: 'b', label: '[v]_F = C⁻¹[v]_E' },
        { id: 'c', label: '[v]_F = Cᵀ[v]_E' },
        { id: 'd', label: '[v]_F = [v]_E + C' },
      ],
      correctId: 'b',
      explanation: 'Ta có [v]_E = C[v]_F nên nhân trái hai vế với C⁻¹ thu được [v]_F = C⁻¹[v]_E (Bài 14, trang 176).',
    },
    workedExamples: [
      {
        id: 'la-basis-ex1',
        problemStatement: 'Trong ℝ², cho cơ sở chính tắc E và cơ sở mới F = {v₁ = (1, 1)ᵀ, v₂ = (0, 2)ᵀ}. Tìm ma trận chuyển cơ sở C từ E sang F và tọa độ [v]_F của v = (3, 7)ᵀ.',
        steps: [
          {
            label: 'Bước 1: Lập ma trận chuyển cơ sở C',
            content: 'Xếp tọa độ [v₁]_E, [v₂]_E thành các CỘT của C. Do det(C) = 2 ≠ 0 nên F là cơ sở hợp lệ.',
            latex: 'C = \\begin{pmatrix}1 & 0\\\\1 & 2\\end{pmatrix}, \\qquad \\det(C) = 2 \\neq 0',
          },
          {
            label: 'Bước 2: Tính ma trận nghịch đảo C⁻¹',
            content: 'Áp dụng công thức nghịch đảo cấp 2 cho C để đổi ngược tọa độ từ E sang F.',
            latex: 'C^{-1} = \\frac{1}{2}\\begin{pmatrix}2 & 0\\\\-1 & 1\\end{pmatrix} = \\begin{pmatrix}1 & 0\\\\-0.5 & 0.5\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Nhân [v]_F = C⁻¹[v]_E và kiểm tra ngược',
            content: 'Kiểm tra lại: 3(1, 1)ᵀ + 2(0, 2)ᵀ = (3, 7)ᵀ đúng bằng [v]_E.',
            latex: '[v]_F = \\begin{pmatrix}1 & 0\\\\-0.5 & 0.5\\end{pmatrix}\\begin{pmatrix}3\\\\7\\end{pmatrix} = \\begin{pmatrix}3\\\\2\\end{pmatrix}',
          },
        ],
        finalAnswer: 'C = [1 0; 1 2] và tọa độ của v trong cơ sở F là [v]_F = (3, 2)ᵀ.',
      },
      {
        id: 'la-basis-ex2',
        problemStatement: 'Cho phép biến đổi tuyến tính T(x, y) = (3x, x + 2y) trên ℝ². Tìm ma trận B của T trong cơ sở F = {(1, 1)ᵀ, (0, 2)ᵀ} và kiểm chứng bất biến Tr, det.',
        steps: [
          {
            label: 'Bước 1: Lập ma trận chính tắc A và dùng C = [1 0; 1 2]',
            content: 'Hai cột của A là T(e₁) = (3, 1)ᵀ và T(e₂) = (0, 2)ᵀ; ta có Tr(A) = 5 và det(A) = 6.',
            latex: 'A = \\begin{pmatrix}3 & 0\\\\1 & 2\\end{pmatrix}, \\qquad C^{-1} = \\begin{pmatrix}1 & 0\\\\-0.5 & 0.5\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Tính tích trung gian AC',
            content: 'Chú ý thứ tự nhân trong phép đồng dạng B = C⁻¹AC.',
            latex: 'AC = \\begin{pmatrix}3 & 0\\\\1 & 2\\end{pmatrix}\\begin{pmatrix}1 & 0\\\\1 & 2\\end{pmatrix} = \\begin{pmatrix}3 & 0\\\\3 & 4\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Tính B = C⁻¹(AC) và đối chiếu bất biến',
            content: 'Hai véc tơ của F đúng là hai véc tơ riêng của A nên B có dạng đường chéo; Tr(B) = 5 = Tr(A) và det(B) = 6 = det(A).',
            latex: 'B = \\begin{pmatrix}1 & 0\\\\-0.5 & 0.5\\end{pmatrix}\\begin{pmatrix}3 & 0\\\\3 & 4\\end{pmatrix} = \\begin{pmatrix}3 & 0\\\\0 & 2\\end{pmatrix}',
          },
        ],
        finalAnswer: 'Ma trận của T trong cơ sở F là B = diag(3, 2), bảo toàn Tr(B) = 5 và det(B) = 6.',
      },
      {
        id: 'la-basis-ex3',
        problemStatement: 'Trong ℝ², tìm ma trận chuyển cơ sở C trực tiếp từ E = {u₁ = (1, 1)ᵀ, u₂ = (1, −1)ᵀ} sang F = {v₁ = (2, 0)ᵀ, v₂ = (1, 3)ᵀ}.',
        steps: [
          {
            label: 'Bước 1: Xếp ma trận cột U = [u₁ u₂] và V = [v₁ v₂]',
            content: 'Áp dụng công thức tổng quát C = U⁻¹V khi cả hai cơ sở đều khác cơ sở chính tắc.',
            latex: 'U = \\begin{pmatrix}1 & 1\\\\1 & -1\\end{pmatrix}, \\qquad V = \\begin{pmatrix}2 & 1\\\\0 & 3\\end{pmatrix}',
          },
          {
            label: 'Bước 2: Tính U⁻¹',
            content: 'Có det(U) = −2, suy ra U⁻¹ = (1/2)[1 1; 1 −1].',
            latex: 'U^{-1} = \\frac{1}{-2}\\begin{pmatrix}-1 & -1\\\\-1 & 1\\end{pmatrix} = \\frac{1}{2}\\begin{pmatrix}1 & 1\\\\1 & -1\\end{pmatrix}',
          },
          {
            label: 'Bước 3: Nhân C = U⁻¹V và kiểm chứng theo cột',
            content: 'Thử lại cột 1: 1·u₁ + 1·u₂ = (2, 0)ᵀ = v₁; cột 2: 2·u₁ − 1·u₂ = (1, 3)ᵀ = v₂.',
            latex: 'C = \\frac{1}{2}\\begin{pmatrix}1 & 1\\\\1 & -1\\end{pmatrix}\\begin{pmatrix}2 & 1\\\\0 & 3\\end{pmatrix} = \\begin{pmatrix}1 & 2\\\\1 & -1\\end{pmatrix}',
          },
        ],
        finalAnswer: 'Ma trận chuyển cơ sở từ E sang F là C = [1 2; 1 −1].',
      },
      {
        id: 'la-basis-ex4',
        problemStatement: 'Kiểm tra tập F = {v₁ = (1, 1, 0)ᵀ, v₂ = (0, 1, 1)ᵀ, v₃ = (1, 0, 1)ᵀ} có là cơ sở của ℝ³ không, sau đó tìm tọa độ [w]_F của w = (2, 4, 2)ᵀ.',
        steps: [
          {
            label: 'Bước 1: Lập ma trận cột C và tính det(C)',
            content: 'Khai triển theo hàng 1 để kiểm tra điều kiện độc lập tuyến tính.',
            latex: 'C = \\begin{pmatrix}1 & 0 & 1\\\\1 & 1 & 0\\\\0 & 1 & 1\\end{pmatrix}, \\qquad \\det(C) = 1(1) + 1(1) = 2 \\neq 0',
          },
          {
            label: 'Bước 2: Giải hệ C[w]_F = w tìm tọa độ',
            content: 'Hệ đối xứng c₁ + c₃ = 2, c₁ + c₂ = 4, c₂ + c₃ = 2. Cộng 3 phương trình được c₁ + c₂ + c₃ = 4.',
            latex: 'c_1 = 4 - 2 = 2, \\qquad c_2 = 4 - 2 = 2, \\qquad c_3 = 4 - 4 = 0',
          },
          {
            label: 'Bước 3: Thử lại tổ hợp tuyến tính',
            content: 'Thế trực tiếp các hệ số vừa tìm vào v₁, v₂, v₃.',
            latex: '2(1, 1, 0)^T + 2(0, 1, 1)^T + 0(1, 0, 1)^T = (2, 4, 2)^T = w',
          },
        ],
        finalAnswer: 'F là cơ sở của ℝ³ (det C = 2 ≠ 0) và tọa độ [w]_F = (2, 2, 0)ᵀ.',
      },
    ],
  },

  // ===================== 02. GIẢI TÍCH HÀM MỘT BIẾN =====================
  {
    id: 'c1-derivative',
    subjectId: 'calculus-1',
    code: '2.1',
    title: 'Đạo hàm, Cát tuyến & Tiếp tuyến',
    shortTitle: 'Đạo hàm & Tiếp tuyến',
    summary: 'Kéo bước h tiến về 0 để chứng kiến đường cát tuyến hội tụ thành tiếp tuyến đúng bằng đạo hàm f′(x₀).',
    mainFormulaLatex: "f'(x_0) = \\lim_{h \\to 0} \\frac{f(x_0 + h) - f(x_0)}{h}",
    formulaCaption: 'Khi Δx = h → 0, độ dốc cát tuyến tiến đến độ dốc tiếp tuyến tại x₀.',
    estimatedMinutes: 7,
    hasAnimation: true,
    animationLabel: 'Thu h → 0',
    defaultParams: {
      funcIdx: 0,
      x0: 0.9,
      h: 1.0,
      showDerivCurve: 1,
    },
    controls: [
      {
        kind: 'choice',
        key: 'funcIdx',
        label: 'Chọn hàm số f(x)',
        options: [
          { value: 0, label: 'x³/3 − x' },
          { value: 1, label: 'sin + 0.5cos' },
          { value: 2, label: '2x²e^(−0.3x²)' },
          { value: 3, label: 'ln(x+3.2)' },
        ],
        group: 'Hàm số',
      },
      { kind: 'slider', key: 'x0', label: 'Điểm khảo sát x₀', min: -2.2, max: 2.2, step: 0.05, group: 'Tham số' },
      { kind: 'slider', key: 'h', label: 'Bước tiến h = Δx', min: 0.02, max: 1.8, step: 0.02, group: 'Tham số' },
      { kind: 'toggle', key: 'showDerivCurve', label: 'Hiện đồ thị đạo hàm f′(x)', group: 'Lớp hiển thị' },
    ],
    presets: [
      { id: 'secant', label: 'Cát tuyến lớn (h=1.2)', params: { h: 1.2 } },
      { id: 'limit', label: 'Tiệm cận tiếp tuyến', params: { h: 0.04 } },
      { id: 'extremum', label: 'Tại cực trị (f′=0)', params: { funcIdx: 0, x0: 1.0, h: 0.4 } },
    ],
    defaultCamera: { pos: [2.8, 3.2, 6.2], target: [0.3, 0.2, 0] },
    legend: [
      { label: 'Đường cong f(x)', color: '#0F766E' },
      { label: 'Tiếp tuyến tại x₀', color: '#D97706' },
      { label: 'Cát tuyến qua x₀ & x₀+h', color: '#DC2626' },
      { label: 'Đồ thị đạo hàm f′(x)', color: '#1D4ED8' },
    ],
    theory: [
      {
        heading: 'Định nghĩa giới hạn của đạo hàm',
        body: 'Theo Bài số 3 (mục I.1–I.3, tr. 16–19), với điểm cố định P(x₀, f(x₀)) và điểm Q ứng với x₀ + Δx gần P trên đồ thị y = f(x), độ dốc của cát tuyến PQ là m_sec = [f(x₀ + Δx) − f(x₀)]/Δx; tiếp tuyến tại P là vị trí giới hạn của cát tuyến PQ khi Q trượt dọc đường cong đến P (tức Δx → 0). Đạo hàm của f(x) tại x (ký hiệu f′(x) hay df/dx) được định nghĩa là giới hạn f′(x) = lim_{Δx→0} [f(x + Δx) − f(x)]/Δx nếu giới hạn tồn tại; khi tồn tại tại x = a ta nói f khả vi tại a. Trong mô phỏng, biến bước h chính là số gia Δx: kéo h tiến về 0 (preset "Tiệm cận tiếp tuyến") để quan sát cát tuyến đỏ quay dần và trùng khít tiếp tuyến vàng có độ dốc f′(x₀). Ví dụ với f(x) = x² (tr. 16–17): m_sec = [(x₀ + Δx)² − x₀²]/Δx = 2x₀ + Δx → f′(x₀) = 2x₀. Chú ý (tr. 18): khi tồn tại tiếp tuyến thì cát tuyến PQ phải tiến về cùng một vị trí giới hạn khi Δx → 0 từ cả bên phải lẫn bên trái — tránh nhầm độ dốc cát tuyến Δy/Δx khi Δx còn lớn với đạo hàm f′(x₀).',
        latex: "f'(x) = \\lim_{\\Delta x \\to 0} \\frac{f(x + \\Delta x) - f(x)}{\\Delta x}",
      },
      {
        heading: 'Quan hệ giữa f(x) và f′(x)',
        body: 'Về mặt ý nghĩa (Bài 3, mục I.3, Chú ý tr. 19), f′(x) chính là độ dốc của tiếp tuyến tại P; nếu y = f(x) thì dy/dx còn gọi là suất biến đổi của y theo x, và trong chuyển động v(t) = dy/dt là vận tốc tức thời còn |v(t)| = |f′(t)| là tốc độ. Theo Bài 5 (mục I, tr. 32 & mục II, Định lý 4, tr. 36), với hàm f(x) liên tục trên [a, b] và khả vi trên (a, b): nếu f′(x) > 0 thì f(x) tăng trên [a, b], nếu f′(x) < 0 thì f(x) giảm trên [a, b]; tại điểm cực trị mà f khả vi ta có f′(c) = 0 (điểm tới hạn / điểm dừng). Bật lớp "Hiện đồ thị đạo hàm f′(x)" màu xanh dương trên mô phỏng để thấy: nơi đường xanh ở trên trục Ox thì f tăng, nơi cắt trục Ox thì tiếp tuyến nằm ngang. Ví dụ với f(x) = x³/3 − x: f′(x) = x² − 1 = 0 ⇔ x = ±1, dương ngoài (−1, 1) và âm trong (−1, 1), nên cực đại f(−1) = 2/3 và cực tiểu f(1) = −2/3. Lưu ý tránh kết luận ngược rằng cứ f′(x₀) = 0 là cực trị (chẳng hạn f(x) = x³ có f′(0) = 0 nhưng vẫn tăng trên ℝ).',
      },
      {
        heading: 'Quy tắc 3 bước tìm đạo hàm theo định nghĩa (Bài 3)',
        body: 'Tài liệu trình bày quy tắc 3 bước chuẩn để tìm đạo hàm tại một điểm theo định nghĩa (Bài 3, mục I.3b, tr. 19–20): Bước 1 tìm số gia f(x + Δx) − f(x) và tiến hành rút gọn; Bước 2 thiết lập tỷ số [f(x₀ + Δx) − f(x₀)]/Δx; Bước 3 tính giới hạn của tỷ số khi Δx → 0 — nếu giới hạn tồn tại thì đó chính là đạo hàm cần tìm. Về trực giác trên mô phỏng, Bước 1 là độ lệch dọc Δy giữa hai đầu cát tuyến, Bước 2 là độ dốc cát tuyến m_sec, và Bước 3 tương ứng việc thu h = Δx → 0. Ví dụ trong giáo trình (tr. 19): với f(x) = x³, Bước 1: (x + Δx)³ − x³ = Δx[3x² + 3xΔx + (Δx)²]; Bước 2: chia Δx được 3x² + 3xΔx + (Δx)²; Bước 3: lim_{Δx→0}[3x² + 3xΔx + (Δx)²] = 3x². Sai lầm thường gặp là quên rút gọn nhân tử Δx ở Bước 2 khiến giới hạn Bước 3 vẫn ở dạng vô định 0/0, hoặc khi gặp căn thức √x (tr. 20) quên nhân lượng liên hợp.',
        latex: '\\text{Bước 2: } \\frac{f(x_0 + \\Delta x) - f(x_0)}{\\Delta x} \\xrightarrow{\\Delta x \\to 0} f\'(x_0)',
      },
      {
        heading: 'Khả vi, liên tục và phương trình tiếp tuyến (Bài 3)',
        body: 'Theo mục Chú ý cuối phần I.3 (Bài 3, tr. 20–21): nếu hàm số y = f(x) khả vi tại x₀ thì chắc chắn liên tục tại x₀ (vì lim_{Δx→0} Δy = lim_{Δx→0} (Δy/Δx)·Δx = f′(x₀)·0 = 0), và do đó hàm không liên tục tại x₀ thì không khả vi tại x₀. Khi f khả vi tại x₀, phương trình tiếp tuyến tại điểm P(x₀, f(x₀)) là y = f(x₀) + f′(x₀)(x − x₀), thể hiện trực quan bằng đường thẳng màu vàng áp sát đường cong trên mô phỏng. Ví dụ với f(x) = ln(x + 3.2) tại x₀ = −2.2: f(−2.2) = ln 1 = 0, f′(−2.2) = 1/(−2.2 + 3.2) = 1, nên tiếp tuyến là y = x + 2.2 (tại x = −2.1 cho y = 0.1, xấp xỉ sát ln 1.1 ≈ 0.0953). Chú ý quan trọng (tr. 21): một hàm có thể liên tục tại một điểm mà không khả vi tại điểm đó (đồ thị có điểm gãy nhọn như hình minh họa tr. 18 hoặc hàm |x| tại x = 0, nơi giới hạn trái và phải của tỷ số sai phân khác nhau).',
        latex: "y = f(x_0) + f'(x_0)(x - x_0)",
      },
      {
        heading: 'Các quy tắc tính đạo hàm & quy tắc dây chuyền (Bài 3)',
        body: 'Sau định nghĩa, Bài 3 hệ thống các phép toán cơ bản về đạo hàm (mục II.1, tr. 21) cho f(x), g(x) có đạo hàm trên (a, b): (c)′ = 0, (x)′ = 1, (xⁿ)′ = nxⁿ⁻¹, (f + g)′ = f′ + g′, (C·f)′ = C·f′, quy tắc tích (f·g)′ = f′g + fg′, quy tắc thương (f/g)′ = (f′g − fg′)/g² (g ≠ 0); và cho hàm hợp y = f(u) với u = g(x) là quy tắc dây chuyền dy/dx = (dy/du)·(du/dx) cùng hệ quả d(uⁿ)/dx = nuⁿ⁻¹(du/dx) (mục III, tr. 21–22). Trên mô phỏng, hãy chọn hàm f(x) = 2x²e^(−0.3x²) để thấy tích của đa thức và hàm mũ hợp: dùng quy tắc tích và dây chuyền thu được f′(x) = 4xe^(−0.3x²) + 2x²(−0.6xe^(−0.3x²)) = x(4 − 1.2x²)e^(−0.3x²), triệt tiêu tại x = 0 và x = ±√(10/3) ≈ ±1.826. Lỗi thường gặp là viết nhầm (f·g)′ = f′·g′ hoặc quên nhân thừa số du/dx khi lấy đạo hàm hàm hợp (như ví dụ y = (x³ + 2)¹⁰⁰ tr. 22 phải ra 300x²(x³ + 2)⁹⁹).',
        latex: "(f\\cdot g)' = f'g + fg',\\qquad \\left(\\frac{f}{g}\\right)' = \\frac{f'g - fg'}{g^2},\\qquad \\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx}",
      },
    ],
    intuition: 'Chọn hàm x³/3 − x rồi đặt x₀ = 1.0: đường tiếp tuyến nằm ngang hoàn toàn song song trục x, và đồ thị đạo hàm f′(x) cắt đúng điểm 0!',
    examTip: 'Nhớ kiểm tra tính liên tục trước khi xét khả vi: khả vi suy ra liên tục, nhưng liên tục chưa chắc khả vi (ví dụ |x| tại x = 0).',
    quiz: {
      question: 'Tại điểm x₀ = 1 của hàm f(x) = (1/3)x³ − x, hệ số góc của tiếp tuyến bằng bao nhiêu?',
      options: [
        { id: 'a', label: '0' },
        { id: 'b', label: '1' },
        { id: 'c', label: '−2/3' },
        { id: 'd', label: '2' },
      ],
      correctId: 'a',
      explanation: "Ta có f'(x) = x² − 1, suy ra f'(1) = 1² − 1 = 0 (tiếp tuyến nằm ngang tại điểm cực tiểu địa phương).",
    },
    misconceptions: [
      {
        id: 'secant-vs-tangent',
        title: 'Nhầm cát tuyến là đạo hàm f′(x₀)',
        wrongOptionIds: ['b', 'c', 'd'],
        wrongLabel: 'Độ dốc cát tuyến (Δy/Δx)',
        trueLabel: 'Tiếp tuyến thật f′(x₀)',
        wrongFormulaLatex: 'm_{\\text{cát}} = \\frac{f(x_0+h)-f(x_0)}{h}',
        trueFormulaLatex: "f'(x_0) = \\lim_{h\\to 0}\\frac{f(x_0+h)-f(x_0)}{h}",
        explanation: 'Với bước h còn lớn, cát tuyến chỉ đo tốc độ trung bình giữa hai điểm chứ chưa phải đạo hàm tức thời tại x₀.',
        deltaMetricLabel: 'Góc lệch',
        recommendedParams: { funcIdx: 0, x0: 0.9, h: 1.2, showDerivCurve: 0 },
        recommendedCamera: 'front',
      },
    ],
    workedExamples: [
      {
        id: 'c1-derivative-ex1',
        problemStatement: 'Theo Ví dụ 1 (Bài 3, mục I.2, tr. 18): Dùng quy tắc 3 bước theo định nghĩa để tính f′(x₀) của hàm số f(x) = 2x² − 3x, từ đó viết phương trình tiếp tuyến tại x₀ = 1.',
        steps: [
          {
            label: 'Bước 1: Tìm số gia f(x₀ + Δx) − f(x₀) và rút gọn',
            content: 'Thay x₀ + Δx và x₀ vào f(x) rồi đặt nhân tử chung Δx.',
            latex: 'f(x_0 + \\Delta x) - f(x_0) = [2(x_0 + \\Delta x)^2 - 3(x_0 + \\Delta x)] - [2x_0^2 - 3x_0] = \\Delta x(4x_0 + 2\\Delta x - 3)',
          },
          {
            label: 'Bước 2: Thiết lập tỷ số [f(x₀ + Δx) − f(x₀)] / Δx',
            content: 'Chia hai vế cho Δx (với Δx ≠ 0) để thu được độ dốc cát tuyến m_sec.',
            latex: '\\frac{f(x_0 + \\Delta x) - f(x_0)}{\\Delta x} = 4x_0 + 2\\Delta x - 3',
          },
          {
            label: 'Bước 3: Lấy giới hạn khi Δx → 0',
            content: 'Giới hạn tồn tại với mọi x₀ ∈ ℝ nên chính là đạo hàm f′(x₀).',
            latex: "f'(x_0) = \\lim_{\\Delta x \\to 0} (4x_0 + 2\\Delta x - 3) = 4x_0 - 3",
          },
          {
            label: 'Bước 4: Viết phương trình tiếp tuyến tại x₀ = 1',
            content: 'Ta có f(1) = 2(1)² − 3(1) = −1 và độ dốc tiếp tuyến f′(1) = 4(1) − 3 = 1.',
            latex: 'y = f(1) + f\'(1)(x - 1) = -1 + 1(x - 1) = x - 2',
          },
        ],
        finalAnswer: 'f′(x₀) = 4x₀ − 3; tại x₀ = 1 có f′(1) = 1 và tiếp tuyến là y = x − 2.',
      },
      {
        id: 'c1-derivative-ex2',
        problemStatement: 'Theo Ví dụ 2 (Bài 3, mục II.1, tr. 21): Áp dụng quy tắc đạo hàm của một thương để tính đạo hàm y = (3x² − 2) / (x² + 1).',
        steps: [
          {
            label: 'Bước 1: Xác định tử số f(x), mẫu số g(x) và đạo hàm riêng của từng hàm',
            content: 'Dùng công thức (xⁿ)′ = nxⁿ⁻¹ và đạo hàm hàm hằng bằng 0 (mẫu x² + 1 > 0 với mọi x).',
            latex: "f(x) = 3x^2 - 2 \\Rightarrow f'(x) = 6x, \\qquad g(x) = x^2 + 1 \\Rightarrow g'(x) = 2x",
          },
          {
            label: 'Bước 2: Áp dụng quy tắc đạo hàm thương (f/g)′ = (f′g − fg′)/g²',
            content: 'Lưu ý dấu trừ ở giữa tử số: lấy đạo hàm tử nhân mẫu TRỪ tử nhân đạo hàm mẫu.',
            latex: "y' = \\frac{6x(x^2 + 1) - (3x^2 - 2)(2x)}{(x^2 + 1)^2}",
          },
          {
            label: 'Bước 3: Khai triển và rút gọn tử số',
            content: 'Hạng tử 6x³ triệt tiêu hoàn toàn, còn lại 6x + 4x = 10x.',
            latex: "y' = \\frac{(6x^3 + 6x) - (6x^3 - 4x)}{(x^2 + 1)^2} = \\frac{10x}{(x^2 + 1)^2}",
          },
        ],
        finalAnswer: "y' = 10x / (x² + 1)².",
      },
    ],
  },
  {
    id: 'c1-riemann',
    subjectId: 'calculus-1',
    code: '2.2',
    title: 'Tích phân Riemann & Diện tích',
    shortTitle: 'Tổng Riemann',
    summary: 'Tăng dần số hình chữ nhật 3D để chứng kiến tổng diện tích Riemann hội tụ về tích phân xác định.',
    mainFormulaLatex: '\\int_a^b f(x)\\,dx = \\lim_{n \\to \\infty} \\sum_{i=1}^n f(x_i^*)\\,\\Delta x',
    formulaCaption: 'Mỗi thanh khối tương ứng một phần diện tích xấp xỉ f(xᵢ*)Δx.',
    estimatedMinutes: 6,
    hasAnimation: false,
    defaultParams: {
      funcIdx: 1,
      a: -2.0,
      b: 2.0,
      n: 12,
      method: 1,
    },
    controls: [
      {
        kind: 'choice',
        key: 'funcIdx',
        label: 'Chọn hàm số f(x)',
        options: [
          { value: 0, label: '1 + 0.35x²' },
          { value: 1, label: '1.6 + sin(1.3x)' },
          { value: 2, label: '2.6e^(−0.25x²)' },
        ],
        group: 'Hàm số',
      },
      { kind: 'slider', key: 'n', label: 'Số phân đoạn n', min: 2, max: 48, step: 1, group: 'Chia nhỏ' },
      { kind: 'slider', key: 'a', label: 'Cận dưới a', min: -2.8, max: 1.5, step: 0.1, group: 'Cận tích phân' },
      { kind: 'slider', key: 'b', label: 'Cận trên b', min: -1.5, max: 2.8, step: 0.1, group: 'Cận tích phân' },
      {
        kind: 'choice',
        key: 'method',
        label: 'Quy tắc lấy mẫu',
        options: [
          { value: 0, label: 'Trái' },
          { value: 1, label: 'Điểm giữa' },
          { value: 2, label: 'Phải' },
        ],
        group: 'Phương pháp',
      },
    ],
    presets: [
      { id: 'coarse', label: 'Chia thô (n=6)', params: { n: 6, method: 0 } },
      { id: 'mid', label: 'Điểm giữa (n=12)', params: { n: 12, method: 1 } },
      { id: 'fine', label: 'Hội tụ (n=40)', params: { n: 40, method: 1 } },
    ],
    defaultCamera: { pos: [3.2, 3.0, 6.0], target: [0, 0.9, 0] },
    legend: [
      { label: 'Đường cong y = f(x)', color: '#0F766E' },
      { label: 'Thanh Riemann f(xᵢ*)Δx', color: '#0284C7' },
    ],
    theory: [
      {
        heading: 'Tại sao điểm giữa chính xác hơn trái/phải?',
        body: 'Trong Bài số 7 (mục II.1–2, tr. 47–48), giáo trình định nghĩa tích phân xác định qua bài toán diện tích hình thang cong: chia đoạn [a, b] thành n đoạn con đều nhau Δx_k = (b − a)/n bởi các điểm chia x₀ = a < x₁ < … < xₙ = b. Ta lập tổng dưới sₙ = ∑_{k=1}ⁿ f(x̄_k)Δx_k (với f(x̄_k) = m_k là GTNN trên đoạn con) và tổng trên Sₙ = ∑_{k=1}ⁿ f(x̿_k)Δx_k (với f(x̿_k) = M_k là GTLN). Với điểm x_k* bất kỳ thuộc [x_{k−1}, x_k], luôn có sₙ ≤ ∑_{k=1}ⁿ f(x_k*)Δx_k ≤ Sₙ; giới hạn (nếu tồn tại) khi max Δx_k → 0 được gọi là tích phân xác định từ a đến b của f(x)dx (và mọi hàm liên tục đều khả tích). Khi giữ n = 6 trên mô phỏng và đổi giữa Trái / Điểm giữa / Phải, chọn x_k* ở điểm giữa giúp phần nhô lên trên đường cong bù trừ gần hết phần hụt xuống ở mỗi thanh chữ nhật. Ví dụ với ∫₀² x²dx = 8/3 ≈ 2.667, chia n = 2 (Δx = 1): Trái cho L₂ = (0² + 1²)·1 = 1, Phải cho R₂ = (1² + 2²)·1 = 5, còn Điểm giữa cho M₂ = (0.5² + 1.5²)·1 = 2.5 (gần 8/3 nhất). Lưu ý không nhầm giá trị tích phân xác định với một tổng hữu hạn sₙ hay Sₙ khi n chưa đủ lớn.',
        latex: 's_n \\le \\sum_{k=1}^{n} f(x_k^*)\\,\\Delta x_k \\le S_n, \\qquad \\int_a^b f(x)\\,dx = \\lim_{\\max \\Delta x_k \\to 0} \\sum_{k=1}^{n} f(x_k^*)\\,\\Delta x_k',
      },
      {
        heading: 'Định lý cơ bản của Giải tích',
        body: 'Theo Bài số 7 (mục II.4, tr. 52), nếu f(x) là hàm liên tục trên đoạn [a, b] và F(x) là một nguyên hàm bất kỳ của f(x) thì ∫ₐᵇ f(x)dx = F(x)|ₐᵇ = F(b) − F(a). Đồng thời, mục tích phân với cận thay đổi (tr. 52) chỉ ra hàm F(x) = ∫ₐˣ f(t)dt có đạo hàm dF(x)/dx = f(x) (ví dụ 2 tr. 52: d/dx ∫ₐˣ dt/(1+t²) = 1/(1+x²)). Trên mô phỏng, khi kéo cận trên b sang phải, diện tích cộng dồn tăng với đúng tốc độ bằng tung độ f(b) tại mép phải, và khi đặt n = 40 (preset "Hội tụ") tổng xấp xỉ tiến sát kết quả Định lý cơ bản. Ví dụ với hàm f(x) = 1 + 0.35x² trên [−2, 2]: ∫₋₂² (1 + 0.35x²)dx = [x + (7/60)x³]₋₂² = 88/15 ≈ 5.867. Chú ý (tr. 52): khi tính tích phân xác định bằng phương pháp thế (đổi biến), bắt buộc phải đổi (thế) luôn cận tích phân cho đúng biến mới; đồng thời không áp dụng công thức F(b) − F(a) vượt qua điểm gián đoạn không bị chặn.',
        latex: "\\int_a^b f(x)\\,dx = F(x)\\Big|_a^b = F(b) - F(a),\\qquad \\frac{d}{dx}\\int_a^x f(t)\\,dt = f(x)",
      },
      {
        heading: 'Diện tích đại số và diện tích hình học (Bài 7)',
        body: 'Bài số 7 (mục II.3a–b, tr. 50–51) phân biệt rõ hai khái niệm: nếu f(x) đổi dấu trên [a, b] chia miền thành các phần diện tích dương A₁, A₂, A₃, A₄ xen kẽ trên (+) và dưới (−) trục Ox thì tích phân xác định ∫ₐᵇ f(x)dx = A₁ − A₂ + A₃ − A₄ được gọi là diện tích đại số; còn diện tích hình học là tổng phần dương S = ∫ₐᵇ |f(x)|dx = A₁ + A₂ + A₃ + A₄. Ba hàm trong mô phỏng hiện đều không âm trên đoạn khảo sát nên diện tích đại số trùng diện tích hình học, nhưng với hàm đổi dấu các thanh bên dưới Ox sẽ mang giá trị âm. Ví dụ 1 (tr. 50–51): xét y = x(x² − 1) trên [−1, 1]; trên [−1, 0] có f(x) ≥ 0 nên A₁ = ∫₋₁⁰ x(x² − 1)dx = 1/4, trên [0, 1] có f(x) ≤ 0 nên A₂ = −∫₀¹ x(x² − 1)dx = 1/4; do đó diện tích đại số I = A₁ − A₂ = 0 nhưng diện tích hình học thực bằng A₁ + A₂ = 1/2. Lưu ý tránh lấy thẳng ∫ₐᵇ f(x)dx làm diện tích hình học khi chưa xét dấu f(x).',
        latex: '\\int_a^b f(x)\\,dx = A_1 - A_2 + A_3 - A_4, \\qquad S = \\int_a^b |f(x)|\\,dx = A_1 + A_2 + A_3 + A_4',
      },
      {
        heading: 'Thành phần diện tích dA & Quy trình 4 bước (Bài 10)',
        body: 'Trong Bài số 10 — Ứng dụng của tích phân xác định: Diện tích miền phẳng (mục I.1a–b, tr. 68), diện tích mỗi hình chữ nhật mỏng dA = y·dx = f(x)dx được gọi là thành phần diện tích; diện tích miền phẳng là tổng liên tục A = ∫ dA = ∫ₐᵇ f(x)dx. Với miền giữa hai đường cong y = f(x) ở trên và y = g(x) ở dưới trên [a, b], vi phân diện tích là dA = [f(x) − g(x)]dx. Giáo trình đưa ra quy trình 4 bước chuẩn (tr. 68): Bước 1 vẽ miền, xác định các đường biên và tìm tọa độ giao điểm; Bước 2 chọn vi phân diện tích theo dải thẳng đứng (rộng dx) hoặc dải nằm ngang (rộng dy); Bước 3 biểu thị dA theo biến x hoặc y; Bước 4 lấy tích phân dA theo cận tương ứng. Ví dụ 2 (tr. 69): miền giữa y = 3 − x² và y = x + 1 có giao điểm (−2, −1) và (1, 2), nên A = ∫₋₂¹ [(3 − x²) − (x + 1)]dx = ∫₋₂¹ (2 − x² − x)dx = 9/2 (đvdt). Lỗi hay gặp là trừ ngược đường dưới trừ đường trên (ra diện tích âm) hoặc chọn sai biến dx/dy khiến phải tách nhiều miền không cần thiết.',
        latex: 'dA = [f(x) - g(x)]\\,dx, \\qquad A = \\int dA = \\int_a^b [f(x) - g(x)]\\,dx',
      },
    ],
    intuition: 'Đặt n = 6 rồi đổi qua lại giữa Trái / Điểm giữa / Phải — bạn sẽ thấy ngay sai số giảm mạnh với Điểm giữa!',
    examTip: 'Trong đề thi tích phân Riemann, nhớ biến đổi tổng có dạng (1/n)∑f(i/n) thành tích phân ∫₀¹ f(x)dx.',
    quiz: {
      question: 'Với hàm số đồng biến trên [a, b], tổng Riemann bên trái luôn có quan hệ gì với tích phân chính xác?',
      options: [
        { id: 'a', label: 'Luôn nhỏ hơn hoặc bằng tích phân chính xác' },
        { id: 'b', label: 'Luôn lớn hơn tích phân chính xác' },
        { id: 'c', label: 'Luôn bằng tích phân chính xác với mọi n' },
        { id: 'd', label: 'Không xác định được mối quan hệ' },
      ],
      correctId: 'a',
      explanation: 'Khi f(x) tăng dần, giá trị ở đầu mút trái xᵢ₋₁ luôn là giá trị nhỏ nhất trên đoạn con, nên diện tích các thanh chữ nhật nằm dưới đường cong.',
    },
    workedExamples: [
      {
        id: 'c1-riemann-ex1',
        problemStatement: 'Ví dụ 1 (Bài 10, mục I.1b, tr. 68–69): Tính diện tích miền phẳng giới hạn bởi các đường y = x² và y = 4 theo hai cách (dải thẳng đứng dx và dải nằm ngang dy).',
        steps: [
          {
            label: 'Bước 1: Tìm tọa độ giao điểm của hai đường biên',
            content: 'Giải phương trình hoành độ giao điểm x² = 4 được x = −2 và x = 2; hai giao điểm là (−2, 4) và (2, 4).',
            latex: 'x^2 = 4 \\iff x = \\pm 2, \\qquad y \\in [0, 4]',
          },
          {
            label: 'Bước 2 (Cách 1 — dải thẳng đứng dx): Lập dA và tính tích phân',
            content: 'Với x ∈ [−2, 2], đường trên là y = 4 và đường dưới là y = x² nên chiều dài dải là (4 − x²), thành phần diện tích dA = (4 − x²)dx.',
            latex: 'A = \\int_{-2}^{2} (4 - x^2)\\,dx = \\left(4x - \\frac{x^3}{3}\\right)\\Bigg|_{-2}^{2} = \\left(8 - \\frac{8}{3}\\right) - \\left(-8 + \\frac{8}{3}\\right) = \\frac{32}{3}',
          },
          {
            label: 'Bước 3 (Cách 2 — dải nằm ngang dy): Lập dA theo y và đối chiếu',
            content: 'Với y ∈ [0, 4], hai nhánh parabol là x = ±√y nên chiều dài dải ngang là √y − (−√y) = 2√y, thành phần diện tích dA = 2√y·dy.',
            latex: 'A = \\int_{0}^{4} 2\\sqrt{y}\\,dy = \\left(\\frac{4}{3}y^{3/2}\\right)\\Bigg|_{0}^{4} = \\frac{4}{3}\\cdot 8 = \\frac{32}{3}',
          },
        ],
        finalAnswer: 'Diện tích miền phẳng là 32/3 (đvdt) — trùng khớp ở cả hai cách chọn vi phân diện tích.',
      },
      {
        id: 'c1-riemann-ex2',
        problemStatement: 'Ví dụ 2 (Bài 7, mục II.2, tr. 49): Xét hàm số y = f(x) = x² trên đoạn [0, b] (b > 0). Tính diện tích miền nằm dưới đồ thị bằng định nghĩa tích phân xác định.',
        steps: [
          {
            label: 'Bước 1: Chia đều đoạn [0, b] thành n đoạn con',
            content: 'Mỗi đoạn con có chiều rộng Δx_k = b/n với các điểm chia x₀ = 0, x₁ = b/n, x₂ = 2b/n, …, xₙ = nb/n = b.',
            latex: '\\Delta x_k = \\frac{b}{n}, \\qquad x_k = \\frac{kb}{n} \\quad (k = 1, 2, \\dots, n)',
          },
          {
            label: 'Bước 2: Lập tổng diện tích các thanh chữ nhật Sₙ',
            content: 'Chọn đầu mút phải x_k nên chiều cao các thanh là f(x_k) = (kb/n)², rồi áp dụng đẳng thức 1² + 2² + … + n² = n(n+1)(2n+1)/6.',
            latex: 'S_n = \\sum_{k=1}^{n} \\left(\\frac{kb}{n}\\right)^2 \\frac{b}{n} = \\frac{b^3}{n^3}\\cdot\\frac{n(n+1)(2n+1)}{6} = \\frac{b^3}{6}\\left(1 + \\frac{1}{n}\\right)\\left(2 + \\frac{1}{n}\\right)',
          },
          {
            label: 'Bước 3: Cho n → ∞ để thu được tích phân xác định',
            content: 'Khi số thanh chữ nhật tăng vô hạn, Sₙ hội tụ đúng về diện tích chính xác (khớp Định lý cơ bản [x³/3]₀ᵇ = b³/3).',
            latex: 'S = \\lim_{n \\to \\infty} S_n = \\frac{b^3}{6}\\cdot 1\\cdot 2 = \\frac{b^3}{3} = \\int_0^b x^2\\,dx',
          },
        ],
        finalAnswer: '∫₀ᵇ x² dx = b³/3 (tổng quát với số nguyên dương n: ∫₀ᵇ xⁿ dx = bⁿ⁺¹/(n + 1)).',
      },
    ],
  },
  {
    id: 'c1-revolution',
    subjectId: 'calculus-1',
    code: '2.3',
    title: 'Thể tích vật thể tròn xoay',
    shortTitle: 'Vật thể tròn xoay',
    summary: 'Quay đường cong y = r(x) quanh trục Ox để tạo khối 3D và tách một đĩa cắt vi phân dV = πr²dx.',
    mainFormulaLatex: 'V = \\pi \\int_a^b [r(x)]^2\\,dx',
    formulaCaption: 'Cộng dồn diện tích mặt cắt đĩa tròn π[r(x)]² dọc theo trục quay Ox.',
    estimatedMinutes: 7,
    hasAnimation: true,
    animationLabel: 'Quay 360°',
    defaultParams: {
      funcIdx: 0,
      sweepAngle: 285,
      b: 2.0,
      sliceX: 0.4,
    },
    controls: [
      {
        kind: 'choice',
        key: 'funcIdx',
        label: 'Hình dạng đường sinh',
        options: [
          { value: 0, label: 'Bình gốm' },
          { value: 1, label: 'Paraboloid' },
          { value: 2, label: 'Loa kèn' },
        ],
        group: 'Hàm số',
      },
      { kind: 'slider', key: 'sweepAngle', label: 'Góc quay θ', min: 15, max: 360, step: 5, unit: '°', group: 'Mô phỏng' },
      { kind: 'slider', key: 'b', label: 'Cận trên b', min: -0.6, max: 2.1, step: 0.1, group: 'Giới hạn' },
      { kind: 'slider', key: 'sliceX', label: 'Vị trí lát đĩa x₀', min: -1.9, max: 2.0, step: 0.1, group: 'Lát cắt vi phân' },
    ],
    presets: [
      { id: 'vase', label: 'Bình gốm 285°', params: { funcIdx: 0, sweepAngle: 285, b: 2.0 } },
      { id: 'full', label: 'Khối kín 360°', params: { sweepAngle: 360 } },
      { id: 'horn', label: 'Loa kèn Gabriel', params: { funcIdx: 2, sweepAngle: 270, b: 2.0, sliceX: -1.2 } },
    ],
    defaultCamera: { pos: [4.2, 2.8, 4.6], target: [0, 0, 0] },
    legend: [
      { label: 'Vật thể tròn xoay', color: '#0F766E' },
      { label: 'Đường sinh r(x)', color: '#D97706' },
      { label: 'Đĩa cắt dV = πr²dx', color: '#DC2626' },
    ],
    theory: [
      {
        heading: 'Phương pháp đĩa (Disk Method)',
        body: 'Theo Bài số 11 (mục 1a, tr. 74), miền phẳng giới hạn bởi y = f(x), x = a, x = b quay quanh trục Ox sẽ tạo nên một vật thể tròn xoay trong không gian ba chiều. Khi cắt tại x bởi mặt phẳng vuông góc trục Ox, ta nhận được một đĩa tròn bán kính y = f(x) và bề dày dx, nên vi phân thể tích là dV = πy²dx = π[f(x)]²dx; cộng dồn khi x biến thiên từ a đến b thu được V = ∫ dV = ∫ₐᵇ π[f(x)]²dx. Trên mô phỏng, hãy bấm "Quay 360°" để xem đường sinh vàng quét thành khối đặc và kéo thanh "Vị trí lát đĩa x₀" để trượt lát cắt đỏ dV dọc trục Ox. Ví dụ 2 (tr. 74–75): quay tam giác vuông có cạnh huyền y = (r/h)x trên [0, h] quanh Ox được hình nón có V = ∫₀ʰ (πr²/h²)x²dx = (1/3)πr²h. Sai lầm thường gặp là quên bình phương bán kính y = f(x) hoặc bỏ quên hằng số π trước dấu tích phân.',
        latex: 'dV = \\pi y^2\\,dx = \\pi [f(x)]^2\\,dx, \\qquad V = \\int_a^b \\pi [f(x)]^2\\,dx',
      },
      {
        heading: 'Mở rộng: Phương pháp vành khăn',
        body: 'Theo phần Chú ý mục 1a (Bài 11, tr. 75), nếu dải phẳng quay quanh trục quay nhưng cách trục một khoảng nào đó, vi phân thể tích sinh ra là một đĩa có lỗ hổng ở trong ("giống như cái bồn rửa" — phương pháp vành khăn). Gọi y₁ là bán kính ngoài và y₂ là bán kính trong (y₁ ≥ y₂ ≥ 0), thể tích vật thể là V = ∫ₐᵇ π(y₁² − y₂²)dx. Trên mô phỏng, trực giác tương đương với việc khoét rỗng phần lõi đồng trục bán kính y₂ bên trong khối tròn xoay bán kính y₁. Ví dụ quay miền giữa y₁ = x và y₂ = x² trên [0, 1] quanh trục Ox: V = ∫₀¹ π(x² − x⁴)dx = π[x³/3 − x⁵/5]₀¹ = 2π/15. Cẩn thận tránh nhầm hiệu các bình phương (y₁² − y₂²) thành bình phương của hiệu (y₁ − y₂)² — tính sai kiểu đó chỉ cho π/30 (bằng 1/4 đáp án đúng).',
        latex: 'V = \\int dV = \\int_a^b \\pi\\big(y_1^2 - y_2^2\\big)\\,dx',
      },
      {
        heading: 'Phương pháp vỏ (Shell Method) (Bài 11)',
        body: 'Theo Bài số 11 (mục 1b, tr. 75–76), xét dải mỏng có cạnh dx và chiều cao y quay một vòng quanh trục Oy: nó tạo ra một vỏ hình trụ mỏng có bán kính x, chiều cao y = f(x), do đó vi phân thể tích là dV = 2πxy·dx và thể tích là V = ∫₀ᵇ 2πx·f(x)dx. Giáo trình tóm tắt hai quy tắc thực hành (tr. 75–76): nếu quay quanh trục Oy thì V = 2π∫(bán kính)·(chiều cao)dx; nếu quay quanh trục Ox thì V = 2π∫(bán kính)·(chiều cao)dy. Khác với các lát đĩa đỏ cắt vuông góc Ox trên mô phỏng, các vỏ trụ lồng đồng tâm quanh trục quay như các lớp củ hành. Ví dụ 3 (tr. 76): tính thể tích hình cầu tâm O bán kính a bằng phương pháp vỏ cho dV = 2πx(2y)dx = 4πx√(a² − x²)dx, tích phân từ 0 đến a cũng ra V = (4/3)πa³. Lưu ý tránh dùng nhầm công thức đĩa π∫y²dx khi đề bài yêu cầu quay quanh trục Oy mà vẫn tích phân theo biến x.',
        latex: 'dV = 2\\pi x y\\,dx, \\qquad V = 2\\pi \\int_0^b (\\text{bán kính})\\cdot(\\text{chiều cao})\\,dx',
      },
      {
        heading: 'Loa kèn Gabriel & Tích phân suy rộng Riemann loại 1 (Bài 8)',
        body: 'Chọn preset "Loa kèn Gabriel" trong mô phỏng để quan sát đường cong y = 1/x trên [1, +∞) quay quanh trục Ox: ta gặp tích phân suy rộng Riemann loại 1 (Bài số 8, mục I.3, tr. 56): ∫ₐ^{+∞} dx/x^α (a > 0) hội tụ về a^{1−α}/(α − 1) khi α > 1 và phân kì khi α ≤ 1. Với thể tích loa kèn, bán kính bình phương là [1/x]² = 1/x² có α = 2 > 1 nên V = π∫₁^{+∞} dx/x² = lim_{A→+∞} π(1 − 1/A) = π hữu hạn; trong khi diện tích mặt tròn xoay (Bài 11, mục 3, tr. 79) là A = ∫₁^{+∞} 2π(1/x)√(1 + 1/x⁴)dx > 2π∫₁^{+∞} dx/x phân kì (vì α = 1 ≤ 1). Lưu ý tránh nhầm điều kiện hội tụ của ∫₁^{+∞} dx/x^α là α > 1 chứ không phải α ≥ 1, và không suy diễn thể tích hữu hạn kéo theo diện tích mặt hữu hạn.',
        latex: 'V = \\pi \\int_1^{+\\infty} \\frac{dx}{x^2} = \\pi, \\qquad \\int_a^{+\\infty} \\frac{dx}{x^\\alpha} \\text{ hội tụ } \\iff \\alpha > 1',
      },
    ],
    intuition: 'Bấm phát "Quay 360°" hoặc kéo góc quay để nhìn mặt cắt 2D quét thành khối gốm 3D, sau đó trượt vị trí đĩa đỏ để đo bán kính r(x₀).',
    examTip: 'Chú ý phân biệt đề bài quay quanh trục Ox (tích phân theo x, bán kính y) hay quay quanh trục Oy (tích phân theo y hoặc dùng phương pháp vỏ trụ 2πx·f(x)).',
    quiz: {
      question: 'Công thức thể tích khi quay đường cong y = f(x) (≥ 0) trên [a, b] quanh trục Ox là:',
      options: [
        { id: 'a', label: '2π ∫ₐᵇ f(x) dx' },
        { id: 'b', label: 'π ∫ₐᵇ [f(x)]² dx' },
        { id: 'c', label: '∫ₐᵇ [f(x)]² dx' },
        { id: 'd', label: 'π ∫ₐᵇ f(x) dx' },
      ],
      correctId: 'b',
      explanation: 'Mỗi lát cắt vuông góc trục Ox là hình tròn bán kính r = f(x), diện tích πr² = π[f(x)]², nên thể tích là π∫ₐᵇ [f(x)]²dx.',
    },
    workedExamples: [
      {
        id: 'c1-revolution-ex1',
        problemStatement: 'Ví dụ 1 (Bài 11, mục 1a, tr. 74): Tính thể tích hình cầu tâm O bán kính a bằng phương pháp đĩa.',
        steps: [
          {
            label: 'Bước 1: Biểu diễn hình cầu là vật thể tròn xoay quanh Ox',
            content: 'Quay nửa đường tròn phía trên trục hoành quanh đường kính nằm trên Ox.',
            latex: 'y = \\sqrt{a^2 - x^2}, \\qquad -a \\le x \\le a',
          },
          {
            label: 'Bước 2: Viết vi phân thể tích dV của đĩa tròn',
            content: 'Áp dụng công thức dV = πy²dx.',
            latex: 'dV = \\pi y^2\\,dx = \\pi\\big(a^2 - x^2\\big)\\,dx',
          },
          {
            label: 'Bước 3: Tích phân và tận dụng tính đối xứng chẵn',
            content: 'Thay tích phân trên [−a, a] bằng 2 lần tích phân trên [0, a].',
            latex: 'V = \\int_{-a}^{a} \\pi(a^2 - x^2)\\,dx = 2\\pi \\int_{0}^{a} (a^2 - x^2)\\,dx = 2\\pi\\left(a^2x - \\frac{x^3}{3}\\right)\\Bigg|_{0}^{a} = \\frac{4}{3}\\pi a^3',
          },
        ],
        finalAnswer: 'Thể tích hình cầu bán kính a là V = (4/3)πa³ (đvtt).',
      },
      {
        id: 'c1-revolution-ex2',
        problemStatement: 'Ví dụ 4 (Bài 11, mục 1b, tr. 76): Tính thể tích vật thể tròn xoay do hình phẳng giới hạn bởi y = x² và y = 2 − x² trong góc phần tư thứ nhất quay quanh trục Oy bằng phương pháp vỏ.',
        steps: [
          {
            label: 'Bước 1: Tìm giao điểm và chiều cao vỏ trụ',
            content: 'Giải x² = 2 − x² ⇔ 2x² = 2 ⇔ x = ±1; trong góc phần tư thứ nhất x ∈ [0, 1], đường y = 2 − x² nằm trên y = x².',
            latex: 'y_{\\text{cao}} = (2 - x^2) - x^2 = 2 - 2x^2, \\qquad x \\in [0, 1]',
          },
          {
            label: 'Bước 2: Lập thành phần thể tích dV của vỏ trụ mỏng',
            content: 'Bán kính quay quanh Oy là x, chiều cao vỏ là (2 − 2x²).',
            latex: 'dV = 2\\pi x y_{\\text{cao}}\\,dx = 2\\pi x(2 - 2x^2)\\,dx = 4\\pi(x - x^3)\\,dx',
          },
          {
            label: 'Bước 3: Lấy tích phân từ 0 đến 1',
            content: 'Có thể kiểm chứng bằng phương pháp đĩa theo y: π∫₀¹ y dy + π∫₁² (2 − y)dy = π/2 + π/2 = π.',
            latex: 'V = 4\\pi \\int_{0}^{1} (x - x^3)\\,dx = 4\\pi\\left(\\frac{x^2}{2} - \\frac{x^4}{4}\\right)\\Bigg|_{0}^{1} = 4\\pi\\left(\\frac{1}{2} - \\frac{1}{4}\\right) = \\pi',
          },
        ],
        finalAnswer: 'Thể tích vật thể tròn xoay là V = π (đvtt).',
      },
    ],
  },
  {
    id: 'c1-taylor',
    subjectId: 'calculus-1',
    code: '2.4',
    title: 'Chuỗi Taylor & Khai triển Maclaurin',
    shortTitle: 'Chuỗi Taylor',
    summary: 'Quan sát đa thức Taylor ôm sát hàm số gốc khi tăng bậc n — cùng "rèm sai số" trực quan giữa hai đường.',
    mainFormulaLatex: 'T_n(x) = \\sum_{k=0}^{n} \\frac{f^{(k)}(x_0)}{k!}(x - x_0)^k',
    formulaCaption: 'Đa thức bậc n trùng giá trị và mọi đạo hàm đến cấp n với f(x) tại tâm x₀.',
    estimatedMinutes: 8,
    hasAnimation: false,
    defaultParams: {
      funcIdx: 0,
      degree: 5,
      x0: 0,
      showError: 1,
    },
    controls: [
      {
        kind: 'choice',
        key: 'funcIdx',
        label: 'Chọn hàm cần xấp xỉ',
        options: [
          { value: 0, label: 'sin(x)' },
          { value: 1, label: 'cos(x)' },
          { value: 2, label: 'e^(0.7x)' },
          { value: 3, label: '1/(1+0.5x²)' },
        ],
        group: 'Hàm số',
      },
      { kind: 'slider', key: 'degree', label: 'Bậc đa thức n', min: 0, max: 11, step: 1, group: 'Khai triển' },
      { kind: 'slider', key: 'x0', label: 'Tâm khai triển x₀', min: -1.5, max: 1.5, step: 0.1, group: 'Khai triển' },
      { kind: 'toggle', key: 'showError', label: 'Hiện vùng sai số |f − Tₙ|', group: 'Lớp hiển thị' },
    ],
    presets: [
      { id: 'linear', label: 'Tuyến tính (n=1)', params: { degree: 1, x0: 0 } },
      { id: 'cubic', label: 'Bậc ba (n=3)', params: { funcIdx: 0, degree: 3, x0: 0 } },
      { id: 'high', label: 'Bậc cao (n=9)', params: { degree: 9, x0: 0 } },
    ],
    defaultCamera: { pos: [2.6, 3.0, 6.2], target: [0, 0.3, 0] },
    legend: [
      { label: 'Hàm gốc f(x)', color: '#0F766E' },
      { label: 'Đa thức Taylor Tₙ(x)', color: '#D97706' },
      { label: 'Vùng sai số |f(x) − Tₙ(x)|', color: '#DC2626' },
    ],
    theory: [
      {
        heading: 'Xấp xỉ đa thức cục bộ',
        body: 'Theo Bài số 13 (mục III, tr. 95), nếu hàm số f(x) có đạo hàm mọi cấp tại x = a thì chuỗi Taylor của f(x) tại x = a là ∑_{n=0}^{+∞} [f⁽ⁿ⁾(a)/n!](x − a)ⁿ, trong đó số aₙ = f⁽ⁿ⁾(a)/n! gọi là hệ số Taylor. Khi cắt ở bậc n, đa thức Tₙ(x) trùng với f(x) về giá trị và mọi đạo hàm đến cấp n tại tâm x₀ = a: với n = 1 ta được tiếp tuyến, và khi tăng bậc n trong mô phỏng (preset "Bậc ba" → "Bậc cao"), đường cong vàng Tₙ(x) ôm sát đường xanh ngọc ngày càng xa quanh tâm x₀. Ví dụ với f(x) = e^(0.7x) tại x₀ = 0: do f⁽ᵏ⁾(0) = 0.7ᵏ nên T₃(x) = 1 + 0.7x + 0.245x² + (0.343/6)x³; tại x = 0.5 cho T₃(0.5) ≈ 1.4184 so với e^{0.35} ≈ 1.4190. Lỗi hay gặp là quên giai thừa n! ở mẫu số hoặc quên thay x bằng (x − a) khi khai triển tại tâm a ≠ 0.',
        latex: '\\sum_{n=0}^{+\\infty} \\frac{f^{(n)}(a)}{n!}(x - a)^n = f(a) + \\frac{f\'(a)}{1!}(x-a) + \\frac{f\'\'(a)}{2!}(x-a)^2 + \\cdots',
      },
      {
        heading: '5 khai triển Maclaurin (x₀ = 0) cần nhớ',
        body: 'Khi a = 0 ta nhận được chuỗi Maclaurin (Bài 13, mục III, tr. 95). Mục "Một số triển cần nhớ" (tr. 97) liệt kê 5 chuỗi nền tảng thường dùng nhất: eˣ = ∑xⁿ/n! (∀x ∈ ℝ), sin x = ∑(−1)ⁿx^{2n+1}/(2n+1)! (∀x ∈ ℝ), cos x = ∑(−1)ⁿx^{2n}/(2n)! (∀x ∈ ℝ), ln(1+x) = ∑(−1)^{n+1}xⁿ/n (−1 < x ≤ 1) và 1/(1−x) = ∑xⁿ (−1 < x < 1) — ngoài ra còn 1/(1+x) = ∑(−1)ⁿxⁿ (|x| < 1) và tan⁻¹x = ∑(−1)ⁿx^{2n+1}/(2n+1) (−1 ≤ x ≤ 1). Trên mô phỏng, với hàm sin(x) tại x₀ = 0, chuyển bậc n từ số lẻ lên số chẵn liền sau không làm đồ thị vàng thay đổi vì mọi đạo hàm cấp chẵn tại 0 đều triệt tiêu. Chú ý đặc biệt trong giáo trình (tr. 96–97): hàm f(x) = e^(−1/x²) khi x ≠ 0, f(0) = 0 có đạo hàm mọi cấp tại 0 đều bằng 0 nên chuỗi Maclaurin của nó là 0 + 0 + … chỉ hội tụ về f(x) tại duy nhất x = 0 — dù khả vi vô hạn, hàm vẫn chưa chắc khai triển được bằng chuỗi Taylor.',
        latex: 'e^x = \\sum_{n=0}^{\\infty}\\frac{x^n}{n!},\\quad \\sin x = \\sum_{n=0}^{\\infty}(-1)^n\\frac{x^{2n+1}}{(2n+1)!},\\quad \\cos x = \\sum_{n=0}^{\\infty}(-1)^n\\frac{x^{2n}}{(2n)!}',
      },
      {
        heading: 'Phần dư Rₙ(x) và điều kiện hội tụ (Bài 13)',
        body: 'Trong Bài số 13 (mục III, tr. 95–96), khi viết khai triển Maclaurin hữu hạn f(x) = f(0) + f′(0)x + … + [f⁽ⁿ⁾(0)/n!]xⁿ + Rₙ(x), đại lượng Rₙ(x) được gọi là phần dư với công thức Rₙ(x) = [f⁽ⁿ⁺¹⁾(c)/(n+1)!]xⁿ⁺¹ (0 < c < x; tổng quát tại tâm a thay x bằng x − a). Chuỗi Taylor hội tụ về đúng hàm f(x) khi và chỉ khi lim_{n→∞} Rₙ(x) = 0. Hãy bật lớp "Hiện vùng sai số |f − Tₙ|" trên mô phỏng để nhìn trực tiếp |Rₙ(x)|: xa tâm x₀, lũy thừa |x − x₀|^{n+1} làm dải đỏ mở rộng như hình phễu; gần tâm, mẫu (n+1)! kéo sai số về 0. Ví dụ 1 (tr. 95–96): với f(x) = eˣ, đặt M = max eᶜ trên [0, x] (hoặc [x, 0]) thì |Rₙ(x)| ≤ M|x|^{n+1}/(n+1)! → 0 khi n → ∞ nên chuỗi hội tụ về eˣ với mọi x ∈ ℝ. Sai lầm thường gặp là cho rằng Tₙ(x) xấp xỉ tốt f(x) trên toàn ℝ mà không kiểm tra điều kiện phần dư Rₙ(x) → 0.',
        latex: 'R_n(x) = \\frac{f^{(n+1)}(c)}{(n+1)!}(x - a)^{n+1}, \\qquad \\lim_{n \\to \\infty} R_n(x) = 0',
      },
      {
        heading: 'Bán kính hội tụ R & phép thế chuỗi (Bài 13)',
        body: 'Theo Bài số 13 (mục II.B.2, tr. 90–92), dựa trên Bổ đề Abel mọi chuỗi lũy thừa ∑ aₙxⁿ đều có bán kính hội tụ R xác định bởi R = lim_{n→+∞} |aₙ/aₙ₊₁| hoặc R = lim_{n→+∞} 1/ⁿ√|aₙ|. Quy tắc 3 bước tìm miền hội tụ (tr. 91): Bước 1 tính R (nếu R = 0 chỉ hội tụ tại 0, R = +∞ hội tụ trên ℝ, nếu 0 < R < +∞ thì hội tụ trên (−R, R)); Bước 2 kiểm tra riêng tính hội tụ tại hai đầu mút x = ±R; Bước 3 kết luận (với chuỗi tâm a, đặt z = x − a, tr. 92). Trên mô phỏng, chọn hàm f(x) = 1/(1 + 0.5x²) và tăng n lên cao: dù hàm không có điểm gián đoạn trên ℝ, đồ thị vàng vẫn vọt ra khỏi đường xanh ngọc ngoài |x| = √2 ≈ 1.414! Lý do theo phép thế (mục IV.4, Ví dụ 7, tr. 99): thay x bởi −0.5x² vào 1/(1−x) = ∑xⁿ (|x| < 1) thu được ∑(−0.5x²)ⁿ, hội tụ khi |0.5x²| < 1 ⇔ |x| < √2. Lưu ý tránh quên kiểm tra riêng hai đầu mút x = a ± R.',
        latex: 'R = \\lim_{n \\to +\\infty} \\left|\\frac{a_n}{a_{n+1}}\\right|, \\qquad \\frac{1}{1 + 0.5x^2} = \\sum_{n=0}^{\\infty} \\left(-\\frac{x^2}{2}\\right)^n \\; (|x| < \\sqrt{2})',
      },
    ],
    intuition: 'Hãy chọn hàm 1/(1+0.5x²) và tăng n từ 1 lên 10: dù n rất lớn, hai đầu bên ngoài |x| > √2 vẫn vọt ra xa — đó là trực giác về bán kính hội tụ!',
    examTip: 'Khi khai triển sin(x) đến x⁵ tại x₀ = 0, nhớ mẫu số là 3! = 6 và 5! = 120, và chỉ có bậc lẻ xuất hiện.',
    quiz: {
      question: 'Bậc n = 3 của khai triển Maclaurin cho hàm sin(x) là đa thức nào?',
      options: [
        { id: 'a', label: 'x − x³/3' },
        { id: 'b', label: 'x − x³/6' },
        { id: 'c', label: '1 − x²/2' },
        { id: 'd', label: 'x + x³/6' },
      ],
      correctId: 'b',
      explanation: 'sin(x) = x − x³/3! + O(x⁵) = x − x³/6 + O(x⁵).',
    },
    misconceptions: [
      {
        id: 'taylor-global-trap',
        title: 'Tưởng Taylor đúng trên mọi x',
        wrongOptionIds: ['a', 'c', 'd'],
        wrongLabel: 'Vùng lệch khi rời xa x₀',
        trueLabel: 'Xấp xỉ sát gần tâm x₀',
        wrongFormulaLatex: 'T_n(x) \\approx f(x)\\;\\forall x',
        trueFormulaLatex: 'T_n(x) = f(x) + O((x-x_0)^{n+1})',
        explanation: 'Đa thức Taylor chỉ khớp tốt gần tâm x₀; càng rời xa tâm, số hạng dư bậc cao tăng vọt và hai đồ thị tách hẳn nhau.',
        deltaMetricLabel: 'Sai số cực đại',
        recommendedParams: { funcIdx: 0, degree: 3, x0: 0, showError: 1 },
        recommendedCamera: 'front',
      },
    ],
    workedExamples: [
      {
        id: 'c1-taylor-ex1',
        problemStatement: 'Ví dụ 9 (Bài 13, mục IV.4, tr. 100): Khai triển hàm số f(x) = 6 / (x + 5) theo lũy thừa của (x − 1) (tìm theo cả công thức Taylor tại x = 1 và phép thế chuỗi hình học) và xác định miền hội tụ.',
        steps: [
          {
            label: 'Bước 1 (Cách 1 — công thức Taylor tại a = 1): Tính các đạo hàm tại x = 1',
            content: 'Viết f(x) = 6(x + 5)⁻¹ và tính đạo hàm đến cấp n để tìm hệ số aₙ = f⁽ⁿ⁾(1)/n!.',
            latex: "f^{(n)}(x) = (-1)^n \\cdot 6 \\cdot n!\\,(x + 5)^{-(n+1)} \\implies \\frac{f^{(n)}(1)}{n!} = \\frac{(-1)^n}{6^n}",
          },
          {
            label: 'Bước 2 (Cách 2 — phép thế): Biến đổi về dạng 1 / (1 + u)',
            content: 'Tách mẫu số x + 5 = 6 + (x − 1) rồi áp dụng khai triển 1/(1 + u) = ∑_{n=0}∞ (−1)ⁿuⁿ với |u| < 1.',
            latex: 'f(x) = \\frac{6}{6 + (x - 1)} = \\frac{1}{1 + \\frac{x - 1}{6}} = \\sum_{n=0}^{+\\infty} \\frac{(-1)^n}{6^n}(x - 1)^n',
          },
          {
            label: 'Bước 3: Tìm bán kính hội tụ và xét hai đầu mút x = −5, x = 7',
            content: 'Chuỗi hội tụ tuyệt đối khi |(x − 1)/6| < 1 ⇔ −5 < x < 7 (R = 6). Tại x = −5 chuỗi trở thành ∑1 (phân kì); tại x = 7 chuỗi trở thành ∑(−1)ⁿ (phân kì vì số hạng tổng quát không tiến về 0).',
            latex: '\\left|\\frac{x - 1}{6}\\right| < 1 \\iff -5 < x < 7',
          },
        ],
        finalAnswer: 'f(x) = ∑_{n=0}^{+∞} [(−1)ⁿ / 6ⁿ](x − 1)ⁿ với bán kính hội tụ R = 6 và miền hội tụ mở (−5, 7).',
      },
      {
        id: 'c1-taylor-ex2',
        problemStatement: 'Ví dụ 2 (Bài 13, mục III, tr. 96): Tìm chuỗi Maclaurin (Taylor tại a = 0) của hàm f(x) = sin x và chứng minh chuỗi hội tụ về sin x với mọi x ∈ ℝ.',
        steps: [
          {
            label: 'Bước 1: Tính các đạo hàm của sin x tại a = 0',
            content: 'Các đạo hàm lặp tuần hoàn theo chu kỳ 4: sin x, cos x, −sin x, −cos x; mọi đạo hàm cấp chẵn tại 0 đều bằng 0.',
            latex: "f(0)=0,\\quad f'(0)=1,\\quad f''(0)=0,\\quad f'''(0)=-1,\\dots",
          },
          {
            label: 'Bước 2: Viết chuỗi Maclaurin của f(x) = sin x',
            content: 'Thay vào công thức (2) tr. 95, chỉ giữ các lũy thừa bậc lẻ 2n + 1 đan dấu.',
            latex: '\\sin x \\sim x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots + (-1)^n\\frac{x^{2n+1}}{(2n+1)!} + \\cdots = \\sum_{n=0}^{+\\infty} (-1)^n\\frac{x^{2n+1}}{(2n+1)!}',
          },
          {
            label: 'Bước 3: Đánh giá phần dư Rₙ(x) khi n → ∞',
            content: 'Với mọi x, |f⁽ⁿ⁺¹⁾(c)| chỉ là |sin c| hoặc |cos c| nên luôn ≤ 1, suy ra phần dư tiến về 0 với mọi x ∈ ℝ.',
            latex: '|R_n(x)| = \\left|\\frac{f^{(n+1)}(c)}{(n+1)!}x^{n+1}\\right| \\le \\frac{|x|^{n+1}}{(n+1)!} \\xrightarrow{n \\to \\infty} 0 \\quad (\\forall x \\in \\mathbb{R})',
          },
        ],
        finalAnswer: 'sin x = ∑_{n=0}^{+∞} (−1)ⁿ x^{2n+1}/(2n+1)! hội tụ với mọi x ∈ ℝ.',
      },
    ],
  },

  // ===================== 03. GIẢI TÍCH HÀM NHIỀU BIẾN =====================
  {
    id: 'c2-surface',
    subjectId: 'calculus-2',
    code: '3.1',
    title: 'Mặt cong z = f(x, y) & Đường mức',
    shortTitle: 'Mặt cong & Đường mức',
    summary: 'Khảo sát địa hình 3D của hàm hai biến cùng mặt phẳng cắt ngang z = k và hình chiếu đường mức.',
    mainFormulaLatex: 'z = f(x, y), \\qquad C_k = \\{(x, y) \\in \\mathbb{R}^2 : f(x, y) = k\\}',
    formulaCaption: 'Đường mức là tập điểm có cùng độ cao z = k, chiếu xuống mặt phẳng đáy Oxy.',
    estimatedMinutes: 7,
    hasAnimation: true,
    animationLabel: 'Quét mức z = k',
    defaultParams: {
      surfIdx: 0,
      levelK: 0.4,
      showSlice: 1,
    },
    controls: [
      {
        kind: 'choice',
        key: 'surfIdx',
        label: 'Chọn mặt cong z = f(x, y)',
        options: [
          { value: 0, label: 'Sóng tròn' },
          { value: 1, label: 'Paraboloid' },
          { value: 2, label: 'Yên ngựa' },
          { value: 3, label: 'Gaussian' },
        ],
        group: 'Hàm hai biến',
      },
      { kind: 'slider', key: 'levelK', label: 'Cao độ mặt cắt k', min: -1.2, max: 1.8, step: 0.05, group: 'Đường mức' },
      { kind: 'toggle', key: 'showSlice', label: 'Hiện mặt phẳng cắt z = k', group: 'Lớp hiển thị' },
    ],
    presets: [
      { id: 'ripple', label: 'Sóng tròn sin(r)', params: { surfIdx: 0, levelK: 0.4, showSlice: 1 } },
      { id: 'saddle', label: 'Yên ngựa z=k', params: { surfIdx: 2, levelK: 0.3, showSlice: 1 } },
      { id: 'gauss', label: 'Đỉnh Gaussian', params: { surfIdx: 3, levelK: 0.8, showSlice: 1 } },
    ],
    defaultCamera: { pos: [5.2, 4.4, 5.4], target: [0, 0.2, 0] },
    legend: [
      { label: 'Mặt cong cao (z > 0)', color: '#D97706' },
      { label: 'Mặt cong thấp (z < 0)', color: '#1D4ED8' },
      { label: 'Mặt cắt z = k', color: '#059669' },
    ],
    theory: [
      {
        heading: 'Cách đọc bản đồ đường mức',
        body: 'Theo Bài số 2 (mục I.5–I.6, tr. 16–17), với hàm hai biến z = f(x, y), một đường cong nằm trong miền xác định trên đó f(x, y) = c (hằng số) được gọi là một đường mức; tập hợp các đường mức tạo thành bản đồ trắc địa giúp hình dung địa hình thung lũng, đồi, núi trong 3D từ hình vẽ 2D. Tương tự, với hàm ba biến w = f(x, y, z), tập điểm có w = f(x, y, z) = c là mặt mức (Ví dụ 3 tr. 17: w = x + 2y + 3z có mặt mức là các mặt phẳng song song; w = √(x² + y² + z²) có mặt mức là các mặt cầu đồng tâm x² + y² + z² = c²). Trên mô phỏng, bật "Hiện mặt phẳng cắt z = k" màu xanh lá rồi bấm "Quét mức z = k": nơi các đường mức xếp sát nhau (với bước k đều) là sườn dốc đứng, còn các vòng tròn đồng tâm bao quanh đỉnh (Gaussian) hay đáy (Paraboloid). Ví dụ với Gaussian f(x, y) = e^{−(x²+y²)}, đường mức ứng với k = 0.8 là đường tròn r = √(−ln 0.8) ≈ 0.472, còn k > 1 thì đường mức rỗng. Lưu ý không nhầm đường mức z = k với vết x = k hay y = k; hai đường mức ứng với k₁ ≠ k₂ không bao giờ cắt nhau.',
        latex: 'C_k = \\{(x, y) \\in D : f(x, y) = k\\}',
      },
      {
        heading: 'Nhận diện mặt bậc hai quen thuộc',
        body: 'Theo Bài số 1 (mục II.4, tr. 12–14), phương trình bậc hai tổng quát trong ℝ³ có đúng sáu loại mặt bậc hai không suy biến: ellipsoid, hyperboloid một tầng, hyperboloid hai tầng, mặt nón elliptic, paraboloid elliptic (Ví dụ 5 tr. 14: z = ax² + by² với a, b cùng dấu; lát cắt ngang z = k là elip khi k > 0, gốc O khi k = 0, rỗng khi k < 0) và paraboloid hyperbolic hay mặt yên ngựa (Ví dụ 6 tr. 14: z = by² − ax² với a, b cùng dấu). Hãy chọn preset "Yên ngựa z=k" trong mô phỏng và kéo k đổi dấu qua 0: lát cắt trên Oyz là parabol mở lên, trên Ozx là parabol mở xuống; khi k > 0 đường mức là cặp hyperbol cắt trục hướng lên, tại k = 0 suy biến thành hai đường thẳng cắt nhau hình chữ X, và khi k < 0 xoay 90°. Lưu ý tránh kết luận một mặt cong chỉ từ một lát cắt duy nhất vì mặt yên ngựa nhìn theo từng trục đều có dạng parabol.',
        latex: 'z = ax^2 + by^2 \\;(\\text{paraboloid elliptic}), \\qquad z = by^2 - ax^2 \\;(\\text{yên ngựa})',
      },
      {
        heading: 'Mặt trụ và mặt tròn xoay trong ℝ³ (Bài 1)',
        body: 'Bài số 1 (mục II.2–II.3, tr. 10–12) định nghĩa mặt trụ là hình sinh ra bởi một đường thẳng (đường sinh) dịch chuyển song song với đường thẳng L và tựa trên đường cong phẳng (C) (đường chuẩn). Kết luận quan trọng (tr. 11): bất cứ phương trình nào trong hệ tọa độ Oxyz khuyết một biến đều biểu diễn một mặt trụ có các đường sinh song song với trục tương ứng biến bị khuyết — Ví dụ 1 (tr. 11): x²/9 + y²/4 = 1 là mặt trụ elliptic (đường sinh song song Oz); Ví dụ 2 (tr. 11): z = x² là mặt trụ parabolic (đường sinh song song Oy). Mặt tròn xoay (tr. 11–12) tạo thành khi quay đường cong (C): f(y, z) = 0 trong mặt phẳng Oyz quanh trục Oz, có phương trình f(±√(x² + y²), z) = 0 (Ví dụ 3 tr. 12: đường thẳng z = 3y quay quanh Oz cho mặt nón hai tầng z² = 9(x² + y²)). Sai lầm thường gặp là vẽ phương trình x²/9 + y²/4 = 1 trong ℝ³ chỉ thành một đường elip trên Oxy thay vì kéo dài song song Oz thành mặt trụ.',
        latex: '\\frac{x^2}{9} + \\frac{y^2}{4} = 1 \\;(\\text{trụ elliptic}), \\qquad z = x^2 \\;(\\text{trụ parabolic}), \\qquad f\\!\\left(\\pm\\sqrt{x^2+y^2},\\,z\\right) = 0',
      },
      {
        heading: 'Hàm hai biến, miền xác định và giới hạn (Bài 2)',
        body: 'Theo Bài số 2 (mục I.1–I.4, tr. 15–16), với D ⊆ ℝ², quy tắc gán mỗi cặp (x, y) ∈ D với duy nhất z ∈ ℝ là hàm số hai biến z = f(x, y); miền xác định (MXĐ) là tập mọi điểm (x, y) làm công thức có nghĩa (Ví dụ 1 tr. 15: z = 1/(x − y) có MXĐ {x ≠ y}; z = √(9 − x² − y²) có MXĐ {x² + y² ≤ 9}). Giới hạn lim_{(x,y)→(x₀,y₀)} f(x, y) = L đòi hỏi |f(x, y) − L| < ε khi khoảng cách d(M, M₀) = √((x − x₀)² + (y − y₀)²) < δ (tức hội tụ về cùng một giá trị L theo MỌI đường tiến về M₀), và f liên tục tại (x₀, y₀) khi giới hạn đó bằng f(x₀, y₀). Bốn mặt trong mô phỏng đều có MXĐ = ℝ² và liên tục khắp nơi nên mặt cắt z = k luôn liền mạch. Lưu ý không được kết luận giới hạn tồn tại chỉ vì vài đường thẳng đặc biệt cho cùng kết quả (phản ví dụ kinh điển xy²/(x² + y⁴) → 0 trên mọi đường thẳng y = mx nhưng → 1/2 dọc x = y²).',
        latex: 'd(M, M_0) = \\sqrt{(x - x_0)^2 + (y - y_0)^2} < \\delta \\implies |f(x,y) - L| < \\varepsilon',
      },
    ],
    intuition: 'Bấm phát "Quét mức z = k" trên mặt Yên ngựa để thấy hai cặp nhánh hyperbol chạm nhau thành chữ X đúng tại k = 0 rồi đổi hướng!',
    examTip: 'Để tìm giới hạn lim f(x,y) khi (x,y)→(0,0) không tồn tại, hãy thử tiến theo hai đường cong khác nhau (ví dụ y = kx hoặc y = x²) để cho hai kết quả khác nhau.',
    quiz: {
      question: 'Các đường mức của mặt yên ngựa z = x² − y² khi k ≠ 0 có dạng hình học gì?',
      options: [
        { id: 'a', label: 'Các đường tròn đồng tâm' },
        { id: 'b', label: 'Các đường hyperbol' },
        { id: 'c', label: 'Các đường thẳng song song' },
        { id: 'd', label: 'Các hình elip đồng dạng' },
      ],
      correctId: 'b',
      explanation: 'Phương trình x² − y² = k (với k ≠ 0) là phương trình chính tắc của họ đường hyperbol.',
    },
    workedExamples: [
      {
        id: 'c2-surface-ex1',
        problemStatement: 'Theo Ví dụ 1 (Bài 2, mục I.2, tr. 15) và định nghĩa đường mức (tr. 16–17): Tìm miền xác định D và mô tả các đường mức ứng với cao độ c = 0, c = 1, c = 2 của hàm số z = g(x, y) = √(9 − x² − y²).',
        steps: [
          {
            label: 'Bước 1: Tìm miền xác định D của g(x, y)',
            content: 'Điều kiện để căn bậc hai có nghĩa là biểu thức dưới căn không âm — tạo thành hình tròn đóng tâm O bán kính 3 trên mặt phẳng Oxy.',
            latex: '9 - x^2 - y^2 \\ge 0 \\iff D = \\{(x, y) \\mid x^2 + y^2 \\le 9\\}',
          },
          {
            label: 'Bước 2: Lập phương trình họ đường mức g(x, y) = c',
            content: 'Do 0 ≤ g(x, y) ≤ 3, bình phương hai vế thu được các đường tròn đồng tâm O.',
            latex: '\\sqrt{9 - x^2 - y^2} = c \\iff x^2 + y^2 = 9 - c^2 \\qquad (0 \\le c \\le 3)',
          },
          {
            label: 'Bước 3: Thế các cao độ c = 0, 1, 2',
            content: 'Khi c tăng dần từ 0 lên 3, bán kính đường mức thu nhỏ dần về điểm đỉnh (0, 0, 3) của nửa trên mặt cầu.',
            latex: 'c = 0: r = 3; \\qquad c = 1: r = 2\\sqrt{2} \\approx 2.83; \\qquad c = 2: r = \\sqrt{5} \\approx 2.24',
          },
        ],
        finalAnswer: 'MXĐ D = {(x, y) | x² + y² ≤ 9}; các đường mức là những đường tròn tâm O bán kính 3, 2√2 và √5.',
      },
      {
        id: 'c2-surface-ex2',
        problemStatement: 'Ví dụ 2 (Bài 2, mục I.4, tr. 16): Chứng minh hàm số f(x, y) = xy/(x² + y²) khi (x, y) ≠ (0, 0) và f(0, 0) = 0 không liên tục tại gốc tọa độ (0, 0).',
        steps: [
          {
            label: 'Bước 1: Cho điểm (x, y) tiến về (0, 0) dọc đường thẳng y = mx (m ≠ 0)',
            content: 'Thay y = mx với x ≠ 0 vào công thức hàm số và rút gọn x².',
            latex: 'f(x, mx) = \\frac{x(mx)}{x^2 + m^2 x^2} = \\frac{mx^2}{x^2(1 + m^2)} = \\frac{m}{1 + m^2}',
          },
          {
            label: 'Bước 2: So sánh kết quả với giá trị f(0, 0) = 0',
            content: 'Với mọi m ≠ 0, giới hạn theo đường thẳng y = mx khác 0 (và còn phụ thuộc hệ số góc m: ví dụ m = 1 cho 1/2, m = −1 cho −1/2).',
            latex: '\\lim_{x \\to 0} f(x, mx) = \\frac{m}{1 + m^2} \\neq 0 = f(0, 0)',
          },
          {
            label: 'Bước 3: Kết luận',
            content: 'Do giới hạn phụ thuộc đường dẫn và không bằng f(0, 0) nên không tồn tại giới hạn tại (0, 0), suy ra hàm gián đoạn tại gốc.',
            latex: '\\nexists \\lim_{(x,y) \\to (0,0)} f(x, y)',
          },
        ],
        finalAnswer: 'Hàm f(x, y) không liên tục (và không có giới hạn) tại gốc tọa độ (0, 0).',
      },
    ],
  },
  {
    id: 'c2-gradient',
    subjectId: 'calculus-2',
    code: '3.2',
    title: 'Đạo hàm riêng, Gradient & Tiếp diện',
    shortTitle: 'Gradient & Tiếp diện',
    summary: 'Di chuyển điểm (x₀, y₀) trên mặt cong để quan sát vectơ Gradient, mặt phẳng tiếp xúc và đạo hàm theo hướng.',
    mainFormulaLatex: '\\nabla f = \\left(\\frac{\\partial f}{\\partial x},\\, \\frac{\\partial f}{\\partial y}\\right), \\qquad D_{\\vec{u}}f = \\nabla f \\cdot \\vec{u}',
    formulaCaption: 'Vectơ Gradient luôn chỉ theo hướng hàm số tăng nhanh nhất và vuông góc đường mức.',
    estimatedMinutes: 9,
    hasAnimation: false,
    defaultParams: {
      surfIdx: 3,
      x0: 0.9,
      y0: 0.6,
      dirAngle: 215,
    },
    controls: [
      {
        kind: 'choice',
        key: 'surfIdx',
        label: 'Chọn mặt cong',
        options: [
          { value: 0, label: 'Sóng tròn' },
          { value: 1, label: 'Paraboloid' },
          { value: 2, label: 'Yên ngựa' },
          { value: 3, label: 'Gaussian' },
        ],
        group: 'Hàm hai biến',
      },
      { kind: 'slider', key: 'x0', label: 'Tọa độ x₀', min: -1.8, max: 1.8, step: 0.1, group: 'Điểm tiếp xúc' },
      { kind: 'slider', key: 'y0', label: 'Tọa độ y₀', min: -1.8, max: 1.8, step: 0.1, group: 'Điểm tiếp xúc' },
      { kind: 'slider', key: 'dirAngle', label: 'Góc hướng u (θ)', min: 0, max: 360, step: 5, unit: '°', group: 'Đạo hàm hướng' },
    ],
    presets: [
      { id: 'hill', label: 'Sườn đồi Gaussian', params: { surfIdx: 3, x0: 0.9, y0: 0.6, dirAngle: 215 } },
      { id: 'saddle', label: 'Trên mặt yên ngựa', params: { surfIdx: 2, x0: 1.0, y0: 0.8, dirAngle: 45 } },
      { id: 'bowl', label: 'Lòng chảo Paraboloid', params: { surfIdx: 1, x0: 1.2, y0: -0.9, dirAngle: 140 } },
    ],
    defaultCamera: { pos: [5.0, 4.2, 5.2], target: [0.3, 0.5, 0.2] },
    legend: [
      { label: 'Mặt phẳng tiếp xúc', color: '#059669' },
      { label: 'Vectơ pháp tuyến n', color: '#1D4ED8' },
      { label: 'Gradient ∇f (đáy)', color: '#DC2626' },
      { label: 'Hướng u đang xét', color: '#D97706' },
    ],
    theory: [
      {
        heading: 'Mặt phẳng tiếp xúc (Xấp xỉ tuyến tính)',
        body: 'Theo Bài số 2 (mục III, tr. 20–22), mặt phẳng T đi qua P₀(x₀, y₀, z₀) trên mặt cong z = f(x, y) là mặt phẳng tiếp xúc nếu khi P → P₀ dọc mặt cong, góc giữa P₀P và T tiến tới 0. Hai vectơ tiếp tuyến V₁ = i + fₓ(x₀, y₀)k và V₂ = j + fᵧ(x₀, y₀)k cho vectơ pháp tuyến N = V₂ × V₁ = fₓ(x₀, y₀)i + fᵧ(x₀, y₀)j − k, suy ra phương trình tiếp diện fₓ(x₀, y₀)(x − x₀) + fᵧ(x₀, y₀)(y − y₀) − (z − z₀) = 0 (hay z − z₀ = fₓ(x − x₀) + fᵧ(y − y₀)). Trên mô phỏng, tấm phẳng xanh lá áp sát mặt cong tại P₀ và mũi tên xanh dương n vuông góc hoàn toàn với tấm phẳng đó. Với mặt ẩn F(x, y, z) = 0 (Ví dụ 11–12 tr. 22: mặt cầu x² + y² + z² = 14 tại (1, 2, 3)), đạo hàm ẩn cho ∂z/∂x = −x/z = −1/3, ∂z/∂y = −y/z = −2/3 nên tiếp diện là x + 2y + 3z = 14. Chú ý (tr. 21): mặt nón z = √(x² + y²) không có tiếp diện tại gốc tọa độ O dù liên tục.',
        latex: 'f_x(x_0, y_0)(x - x_0) + f_y(x_0, y_0)(y - y_0) - (z - z_0) = 0',
      },
      {
        heading: 'Nguyên lý tối ưu hóa (Gradient Descent)',
        body: 'Theo Bài số 3 (mục II.2a–d, tr. 25–28), gradient của hàm w = f(x, y, z) là vectơ grad f = (∂f/∂x)i + (∂f/∂y)j + (∂f/∂z)k (ký hiệu toán tử del ∇f, tr. 29); đạo hàm theo hướng vectơ đơn vị u là df/ds = lim_{Δs→0}(Δf/Δs) = (grad f)·u = |grad f|cos θ. Ba tính chất cốt lõi (tr. 26–27): (1) df/ds là đại lượng vô hướng bằng tích vô hướng của grad f với u; (2) hướng của grad f trùng hướng hàm f tăng nhanh nhất (ngược hướng −grad f là giảm nhanh nhất — nền tảng của tối ưu hóa); (3) độ dài |grad f| là tốc độ tăng lớn nhất của f. Trên mô phỏng, xoay góc hướng u (mũi tên cam) trùng mũi tên đỏ grad f để đạt tốc độ tăng cực đại |grad f|. Ví dụ xét f(x, y) = x² + y² tại (1, −2): grad f = (2, −4), |grad f| = 2√5 ≈ 4.472. Lưu ý sai lầm thường gặp là quên chuẩn hóa vectơ hướng v thành vectơ đơn vị u = v/|v| trước khi lấy tích vô hướng.',
        latex: '\\operatorname{grad} f = \\nabla f = \\frac{\\partial f}{\\partial x}\\mathbf{i} + \\frac{\\partial f}{\\partial y}\\mathbf{j} + \\frac{\\partial f}{\\partial z}\\mathbf{k}, \\qquad \\frac{df}{ds} = (\\operatorname{grad} f)\\cdot \\mathbf{u} = |\\operatorname{grad} f|\\cos\\theta',
      },
      {
        heading: 'Gradient vuông góc với mặt mức & đường mức (Bài 3)',
        body: 'Theo Tính chất 4 (Bài số 3, mục II.2d, tr. 28–29): gradient của hàm f(x, y, z) tại điểm P₀ là pháp tuyến (vuông góc) của mặt mức f(x, y, z) = c₀ tại P₀. Lý do: khi dịch chuyển dọc bất kỳ đường cong nào trên mặt mức, Δf = 0 nên df/ds = (grad f)·(dR/ds) = 0, tức grad f vuông góc với mọi vectơ tiếp tuyến. Hệ quả: tiếp diện mặt mức tại P₀ có phương trình fₓ(P₀)(x − x₀) + fᵧ(P₀)(y − y₀) + f_z(P₀)(z − z₀) = 0 (Ví dụ 3 tr. 29: mặt xy²z³ = 12 tại P(3, −2, 1) có grad f = 4(1, −3, 9) ⇒ tiếp diện x − 3y + 9z = 18 và pháp tuyến (x − 3)/1 = (y + 2)/−3 = (z − 1)/9). Trong 2D (preset "Sườn đồi Gaussian" / "Lòng chảo Paraboloid" trên mô phỏng), mũi tên đỏ grad f luôn cắt vuông góc 90° các đường tròn mức — tránh nhầm rằng grad f chạy dọc đường mức.',
        latex: '(\\operatorname{grad} f)\\cdot\\frac{d\\mathbf{R}}{ds} = 0 \\implies \\operatorname{grad} f \\perp \\text{mặt mức } f(x,y,z) = c_0',
      },
      {
        heading: 'Đạo hàm riêng, vi phân toàn phần & thứ tự đạo hàm (Bài 2 & 3)',
        body: 'Theo Bài 2 (mục II.1–3, tr. 17–20), đạo hàm riêng ∂z/∂x = lim_{Δx→0}[f(x + Δx, y) − f(x, y)]/Δx tính bằng cách giữ các biến khác như hằng số; ý nghĩa hình học: fₓ(x₀, y₀) = tan α và fᵧ(x₀, y₀) = tan β là độ dốc giao tuyến khi cắt mặt bởi y = y₀ và x = x₀. Nếu fₓ, fᵧ tồn tại và liên tục quanh (x₀, y₀) thì hàm khả vi và có vi phân toàn phần dz = fₓdx + fᵧdy (Bài 3, mục I.2, tr. 24); còn nếu fₓᵧ, fᵧₓ liên tục tại (x₀, y₀) thì fₓᵧ(x₀, y₀) = fᵧₓ(x₀, y₀) (Ví dụ 8 tr. 20). Chú ý quan trọng (Bài 2 tr. 18): khác hàm một biến, đạo hàm riêng không được hiểu như phân số (Ví dụ 7: pV = nRT cho (∂p/∂V)(∂V/∂T)(∂T/∂p) = −1). Đồng thời, tồn tại fₓ, fᵧ tại một điểm chưa kéo theo liên tục (Ví dụ 9 tr. 24: f = xy/(x² + y²) có fₓ(0,0) = fᵧ(0,0) = 0 nhưng gián đoạn tại gốc).',
        latex: 'dz = \\frac{\\partial f}{\\partial x}\\,dx + \\frac{\\partial f}{\\partial y}\\,dy, \\qquad f_{xy}(x_0, y_0) = f_{yx}(x_0, y_0)',
      },
    ],
    intuition: 'Xoay góc hướng u sao cho mũi tên cam trùng với mũi tên đỏ ∇f dưới mặt đáy: giá trị đạo hàm hướng D_u f sẽ đạt đỉnh bằng đúng ||∇f||!',
    examTip: 'Phương trình mặt phẳng tiếp xúc mặt z = f(x, y) dễ nhớ nhất bằng cách chuyển z sang vế trái: fₓ(x−x₀) + fᵧ(y−y₀) − (z−z₀) = 0.',
    quiz: {
      question: 'Tại điểm (x₀, y₀) có ∇f ≠ 0, đạo hàm theo hướng D_u f đạt giá trị LỚN NHẤT khi vectơ đơn vị u:',
      options: [
        { id: 'a', label: 'Vuông góc với ∇f' },
        { id: 'b', label: 'Cùng chiều với vectơ ∇f' },
        { id: 'c', label: 'Ngược chiều với vectơ ∇f' },
        { id: 'd', label: 'Song song với trục Ox' },
      ],
      correctId: 'b',
      explanation: 'Vì D_u f = ∇f · u = ||∇f|| cos(θ), giá trị lớn nhất bằng ||∇f|| đạt được khi cos(θ) = 1 (u cùng hướng với ∇f).',
    },
    misconceptions: [
      {
        id: 'grad-tangent-trap',
        title: 'Tưởng ∇f chạy dọc đường mức',
        wrongOptionIds: ['a', 'c', 'd'],
        wrongLabel: 'Tiếp tuyến đường mức (D_u f ≈ 0)',
        trueLabel: 'Gradient ∇f vuông góc (cực đại)',
        wrongFormulaLatex: '\\nabla f \\parallel \\text{đường mức}',
        trueFormulaLatex: '\\nabla f \\perp \\text{đường mức}\\; (90^\\circ)',
        explanation: 'Đi dọc theo đường mức thì độ cao f(x,y) không đổi (D_u f = 0). Muốn tăng nhanh nhất, ∇f bắt buộc vuông góc 90° với đường mức.',
        deltaMetricLabel: 'Góc lệch',
        recommendedParams: { surfIdx: 3, x0: 0.9, y0: 0.6, dirAngle: 215 },
        recommendedCamera: 'default',
      },
    ],
    workedExamples: [
      {
        id: 'c2-gradient-ex1',
        problemStatement: 'Ví dụ 2 (Bài 3, mục II.2, tr. 27): Cho f(x, y, z) = x² − y + z². Tìm đạo hàm theo hướng df/ds tại điểm P(1, 2, 1) theo hướng vectơ v = 4i − 2j + 4k, và cho biết hướng hàm giảm nhanh nhất tại P.',
        steps: [
          {
            label: 'Bước 1: Tính vectơ grad f tại điểm P(1, 2, 1)',
            content: 'Tính ba đạo hàm riêng ∂f/∂x = 2x, ∂f/∂y = −1, ∂f/∂z = 2z rồi thế tọa độ P(1, 2, 1).',
            latex: '\\operatorname{grad} f\\big|_{(1,2,1)} = (2x\\mathbf{i} - \\mathbf{j} + 2z\\mathbf{k})\\big|_{(1,2,1)} = 2\\mathbf{i} - \\mathbf{j} + 2\\mathbf{k}',
          },
          {
            label: 'Bước 2: Chuẩn hóa vectơ chỉ hướng v thành vectơ đơn vị u',
            content: 'Độ dài |v| = √(4² + (−2)² + 4²) = √36 = 6.',
            latex: '\\mathbf{u} = \\frac{\\mathbf{v}}{|\\mathbf{v}|} = \\frac{4\\mathbf{i} - 2\\mathbf{j} + 4\\mathbf{k}}{6} = \\frac{2}{3}\\mathbf{i} - \\frac{1}{3}\\mathbf{j} + \\frac{2}{3}\\mathbf{k}',
          },
          {
            label: 'Bước 3: Tính đạo hàm theo hướng df/ds = (grad f)·u',
            content: 'Nhân vô hướng hai vectơ để thu kết quả vô hướng (trên mỗi đơn vị độ dài theo hướng u, hàm tăng 3 đơn vị).',
            latex: '\\frac{df}{ds} = (2\\mathbf{i} - \\mathbf{j} + 2\\mathbf{k})\\cdot\\left(\\frac{2}{3}\\mathbf{i} - \\frac{1}{3}\\mathbf{j} + \\frac{2}{3}\\mathbf{k}\\right) = \\frac{4 + 1 + 4}{3} = 3',
          },
          {
            label: 'Bước 4: Suy ra hướng giảm nhanh nhất (bài toán nhiệt độ tr. 27)',
            content: 'Vì grad f là hướng tăng nhanh nhất nên hướng giảm nhanh nhất ngược lại là −grad f.',
            latex: '-\\operatorname{grad} f\\big|_P = -2\\mathbf{i} + \\mathbf{j} - 2\\mathbf{k}',
          },
        ],
        finalAnswer: 'df/ds = 3 tại P(1, 2, 1); hướng giảm nhanh nhất là −grad f = (−2, 1, −2).',
      },
      {
        id: 'c2-gradient-ex2',
        problemStatement: 'Ví dụ 10 (Bài 2, mục III, tr. 22): Tìm phương trình mặt phẳng tiếp xúc với mặt cong z = f(x, y) = 2xy³ − 5x² tại điểm P₀(3, 2, 3).',
        steps: [
          {
            label: 'Bước 1: Kiểm tra điểm P₀(3, 2, 3) nằm trên mặt cong',
            content: 'Thế x = 3, y = 2 vào f(x, y) thấy đúng bằng z₀ = 3 (và fₓ, fᵧ là đa thức nên liên tục khắp nơi, bảo đảm tồn tại tiếp diện).',
            latex: 'f(3, 2) = 2(3)(2)^3 - 5(3)^2 = 48 - 45 = 3',
          },
          {
            label: 'Bước 2: Tính fₓ(3, 2) và fᵧ(3, 2)',
            content: 'Lấy đạo hàm riêng từng biến rồi thay (3, 2).',
            latex: 'f_x = 2y^3 - 10x \\Rightarrow f_x(3,2) = 16 - 30 = -14; \\qquad f_y = 6xy^2 \\Rightarrow f_y(3,2) = 72',
          },
          {
            label: 'Bước 3: Lập phương trình mặt phẳng tiếp xúc',
            content: 'Thế vào công thức fₓ(x₀, y₀)(x − x₀) + fᵧ(x₀, y₀)(y − y₀) − (z − z₀) = 0.',
            latex: '-14(x - 3) + 72(y - 2) - (z - 3) = 0 \\iff 14x - 72y + z + 99 = 0',
          },
        ],
        finalAnswer: 'Phương trình tiếp diện tại (3, 2, 3) là z − 3 = −14(x − 3) + 72(y − 2), hay 14x − 72y + z + 99 = 0.',
      },
    ],
  },
  {
    id: 'c2-double-integral',
    subjectId: 'calculus-2',
    code: '3.3',
    title: 'Tích phân bội hai (Thể tích 3D)',
    shortTitle: 'Tích phân bội hai',
    summary: 'Lấp đầy thể tích dưới mặt cong z = f(x, y) bằng lưới cột chữ nhật Riemann 3D để tính ∬ f(x,y) dA.',
    mainFormulaLatex: 'V = \\iint_D f(x, y)\\,dA \\approx \\sum_{i=1}^N \\sum_{j=1}^N f(x_i^*, y_j^*)\\,\\Delta x\\,\\Delta y',
    formulaCaption: 'Mỗi cột hộp có đáy diện tích ΔA = Δx·Δy và chiều cao f(xᵢ*, yⱼ*).',
    estimatedMinutes: 7,
    hasAnimation: false,
    defaultParams: {
      surfIdx: 0,
      gridN: 10,
      surfaceOpacity: 0.45,
    },
    controls: [
      {
        kind: 'choice',
        key: 'surfIdx',
        label: 'Chọn hàm mật độ f(x, y)',
        options: [
          { value: 0, label: 'Gaussian' },
          { value: 1, label: 'Sóng sin·cos' },
          { value: 2, label: 'Paraboloid' },
        ],
        group: 'Hàm hai biến',
      },
      { kind: 'slider', key: 'gridN', label: 'Mật độ lưới N × N', min: 4, max: 20, step: 1, group: 'Chia nhỏ' },
      { kind: 'slider', key: 'surfaceOpacity', label: 'Độ mờ mặt cong', min: 0.1, max: 0.9, step: 0.05, group: 'Lớp hiển thị' },
    ],
    presets: [
      { id: 'coarse', label: 'Lưới thô 6×6', params: { gridN: 6, surfaceOpacity: 0.45 } },
      { id: 'medium', label: 'Trung bình 12×12', params: { gridN: 12, surfaceOpacity: 0.45 } },
      { id: 'fine', label: 'Mịn 20×20', params: { gridN: 20, surfaceOpacity: 0.35 } },
    ],
    defaultCamera: { pos: [5.4, 4.4, 5.4], target: [0, 0.8, 0] },
    legend: [
      { label: 'Mặt cong trên z = f(x, y)', color: '#B45309' },
      { label: 'Cột thể tích f(x*,y*)ΔA', color: '#0284C7' },
    ],
    theory: [
      {
        heading: 'Định lý Fubini (Tính bằng tích phân lặp)',
        body: 'Theo Bài số 7 (§7 Tích phân bội hai và tích phân lặp, mục 1–2, tr. 51–55), phủ miền bị chặn R bằng lưới hình chữ nhật nhỏ diện tích ΔA_k và lấy tổng ∑_{k=1}ⁿ f(x_k, y_k)ΔA_k; giới hạn duy nhất khi n → ∞ (nếu tồn tại) là tích phân bội hai ∬_R f(x, y)dA. Khi f(x, y) ≥ 0, đó chính là thể tích khối trụ cong đáy R mặt trên z = f(x, y). Trên mô phỏng, kéo mật độ lưới từ 6×6 lên 20×20 để thấy các cột xanh lấp kín khối dưới mặt cong; khi chuyển về tích phân lặp, ta luôn tính theo thứ tự từ bên trong ra ngoài (coi biến ngoài như hằng số). Lưu ý: nếu f(x, y) nhận cả giá trị âm lẫn dương (như mặt "Sóng sin·cos" trên mô phỏng), ∬_R f(x, y)dA biểu diễn thể tích đại số chứ không phải thể tích hình học.',
        latex: '\\iint_R f(x,y)\\,dA = \\lim_{n \\to \\infty} \\sum_{k=1}^{n} f(x_k, y_k)\\,\\Delta A_k',
      },
      {
        heading: 'Đổi biến sang tọa độ cực',
        body: 'Theo Bài số 8 (mục I–II, tr. 59–66), khi miền R có tính đối xứng tròn (miền dạng tròn đơn giản R: {r₁(θ) ≤ r ≤ r₂(θ), α ≤ θ ≤ β}), ta phân hoạch đáy thành các "hình chữ nhật cực" diện tích dA = (dr)(r dθ) = r dr dθ — trùng khớp với định thức Jacobian J = ∂(x, y)/∂(r, θ) = r(cos²θ + sin²θ) = r (Ví dụ 11 tr. 64). Ví dụ 10 (tr. 66): tính ∬_R (16 − x² − y²)dx dy trên đĩa x² + y² ≤ 4 cho ∫₀^{2π} dθ ∫₀² (16 − r²)r dr = 2π[8r² − r⁴/4]₀² = 56π. Sai lầm phổ biến nhất là quên nhân hệ số Jacobian r trong dA = r dr dθ (tổng quát trong phép đổi biến x = x(u, v), y = y(u, v) phải nhân |J| = |∂(x, y)/∂(u, v)|, tr. 65).',
        latex: '\\iint_R f(x,y)\\,dA = \\int_\\alpha^\\beta \\int_{r_1(\\theta)}^{r_2(\\theta)} f(r\\cos\\theta, r\\sin\\theta)\\,r\\,dr\\,d\\theta',
      },
      {
        heading: 'Miền thẳng đứng đơn giản & nằm ngang đơn giản (Bài 7)',
        body: 'Bài số 7 (mục 2c–d, tr. 55–57) phân loại hai dạng miền đặc biệt trong ℝ²: miền thẳng đứng đơn giản R: {a ≤ x ≤ b, y₁(x) ≤ y ≤ y₂(x)} tính bằng ∫ₐᵇ ∫_{y₁(x)}^{y₂(x)} f(x, y)dy dx; miền nằm ngang đơn giản R: {x₁(y) ≤ x ≤ x₂(y), c ≤ y ≤ d} tính bằng ∫_c^d ∫_{x₁(y)}^{x₂(y)} f(x, y)dx dy. Chọn đúng dạng giúp tránh phải tách miền (như Ví dụ 5 tr. 56–57 giữa x = y² và x − y = 2: viết theo miền nằm ngang chỉ cần 1 tích phân cho 189/10) hoặc gỡ bỏ các tích phân không có nguyên hàm sơ cấp (Ví dụ 6 tr. 57). Lưu ý tuyệt đối không đổi chỗ cận một cách máy móc — cận của tích phân ngoài cùng luôn phải là hằng số.',
        latex: '\\int_a^b \\int_{y_1(x)}^{y_2(x)} f(x,y)\\,dy\\,dx = \\int_c^d \\int_{x_1(y)}^{x_2(y)} f(x,y)\\,dx\\,dy',
      },
      {
        heading: 'Ứng dụng hình học và vật lý (Bài 7 & 8)',
        body: 'Khi f(x, y) ≡ 1, tích phân bội hai cho diện tích miền R: A = ∬_R dA (Bài 7 tr. 54). Trong phần ứng dụng vật lý (Bài 8, mục III.2, tr. 69–71), nếu bản mỏng R có tỉ trọng (mật độ) δ(x, y) thì khối lượng là M = ∬_R δ(x, y)dA, mô men đối với trục Ox, Oy là Mₓ = ∬_R yδ(x, y)dA và Mᵧ = ∬_R xδ(x, y)dA, và tâm khối lượng (trọng tâm) là x̄ = Mᵧ/M, ȳ = Mₓ/M. Ví dụ 3 (tr. 69): bản mỏng hình vuông [0, a] × [0, a] có tỉ trọng δ = x + y thì M = ∫₀ᵃ ∫₀ᵃ (x + y)dx dy = a³ (đvkl). Chú ý tránh đảo lộn Mₓ với Mᵧ khi tính tọa độ trọng tâm (x̄ đi với Mᵧ, còn ȳ đi với Mₓ).',
        latex: 'M = \\iint_R \\delta(x,y)\\,dA, \\qquad \\bar{x} = \\frac{M_y}{M}, \\qquad \\bar{y} = \\frac{M_x}{M}',
      },
    ],
    intuition: 'Tăng mật độ lưới từ 4×4 (16 cột) lên 20×20 (400 cột): bề mặt bậc thang trở nên trơn láng và bám sát mặt cong Gaussian phía trên.',
    examTip: 'Lỗi phổ biến nhất trong bài thi tích phân bội hai là quên hệ số Jacobian r khi chuyển sang tọa độ cực!',
    quiz: {
      question: 'Khi đổi biến tích phân bội hai sang tọa độ cực (x = r cosθ, y = r sinθ), yếu tố diện tích dA trở thành:',
      options: [
        { id: 'a', label: 'dr dθ' },
        { id: 'b', label: 'r dr dθ' },
        { id: 'c', label: 'r² dr dθ' },
        { id: 'd', label: '2πr dr dθ' },
      ],
      correctId: 'b',
      explanation: 'Định thức Jacobian của phép biến đổi cực là ∂(x,y)/∂(r,θ) = r(cos²θ + sin²θ) = r, nên dA = r dr dθ.',
    },
    workedExamples: [
      {
        id: 'c2-double-integral-ex1',
        problemStatement: 'Ví dụ 4 (Bài 7, mục 2d, tr. 56): Tính tích phân bội hai I = ∬_R 2xy dA theo hai cách khác nhau, trong đó R là miền bị chặn bởi parabol x = y² và đường thẳng y = x.',
        steps: [
          {
            label: 'Bước 1: Tìm giao điểm của x = y² và y = x',
            content: 'Giải x² = x được x = 0 và x = 1; hai giao điểm là (0, 0) và (1, 1).',
            latex: 'y = x,\\; x = y^2 \\implies (0, 0) \\text{ và } (1, 1)',
          },
          {
            label: 'Bước 2 (Cách 1 — miền thẳng đứng đơn giản): Tích phân theo y trước, x sau',
            content: 'R = {0 ≤ x ≤ 1, x ≤ y ≤ √x}; tính từ bên trong ra ngoài.',
            latex: 'I = \\int_0^1 \\int_x^{x^{1/2}} 2xy\\,dy\\,dx = \\int_0^1 \\big[xy^2\\big]_x^{x^{1/2}}\\,dx = \\int_0^1 (x^2 - x^3)\\,dx = \\frac{1}{3} - \\frac{1}{4} = \\frac{1}{12}',
          },
          {
            label: 'Bước 3 (Cách 2 — miền nằm ngang đơn giản): Tích phân theo x trước, y sau',
            content: 'Viết lại miền R = {y² ≤ x ≤ y, 0 ≤ y ≤ 1} rồi tính từ bên trong ra ngoài (hoàn thiện phần bỏ lửng trong giáo trình).',
            latex: 'I = \\int_0^1 \\int_{y^2}^y 2xy\\,dx\\,dy = \\int_0^1 \\big[x^2 y\\big]_{y^2}^y\\,dy = \\int_0^1 (y^3 - y^5)\\,dy = \\frac{1}{4} - \\frac{1}{6} = \\frac{1}{12}',
          },
        ],
        finalAnswer: 'I = 1/12 (khớp hoàn toàn trên cả hai thứ tự lấy tích phân).',
      },
      {
        id: 'c2-double-integral-ex2',
        problemStatement: 'Ví dụ 6 (Bài 7, mục 2d, tr. 57): Tính tích phân lặp I = ∫₀¹ ∫_{2y}² 4e^{x²} dx dy bằng cách đổi thứ tự lấy tích phân.',
        steps: [
          {
            label: 'Bước 1: Xác định miền tích phân và lý do phải đổi thứ tự',
            content: 'Miền hiện tại là miền nằm ngang đơn giản R = {2y ≤ x ≤ 2, 0 ≤ y ≤ 1} (tam giác đỉnh (0, 0), (2, 0), (2, 1)), nhưng ∫e^{x²}dx không phải hàm sơ cấp.',
            latex: 'R = \\{(x, y) : 0 \\le x \\le 2,\\; 0 \\le y \\le \\frac{1}{2}x\\}',
          },
          {
            label: 'Bước 2: Đổi sang miền thẳng đứng đơn giản và tính tích phân trong',
            content: 'Khi tích phân theo y trước, e^{x²} được coi là hằng số.',
            latex: 'I = \\int_0^2 \\int_0^{x/2} 4e^{x^2}\\,dy\\,dx = \\int_0^2 \\big[4ye^{x^2}\\big]_0^{x/2}\\,dx = \\int_0^2 2xe^{x^2}\\,dx',
          },
          {
            label: 'Bước 3: Tính tích phân ngoài bằng đổi biến u = x²',
            content: 'Vì d(x²) = 2x dx nên nguyên hàm trực tiếp là e^{x²}.',
            latex: 'I = \\big[e^{x^2}\\big]_0^2 = e^4 - 1 \\approx 53.60',
          },
        ],
        finalAnswer: 'I = e⁴ − 1 ≈ 53.60.',
      },
    ],
  },
  {
    id: 'c2-extrema',
    subjectId: 'calculus-2',
    code: '3.4',
    title: 'Cực trị hàm nhiều biến & Tiêu chuẩn Hessian',
    shortTitle: 'Cực trị & Hessian',
    summary: 'Phân biệt cực đại, cực tiểu và điểm yên ngựa trên mặt cong 3D thông qua định thức ma trận Hessian.',
    mainFormulaLatex: 'D = f_{xx}f_{yy} - (f_{xy})^2 = \\det\\begin{bmatrix} f_{xx} & f_{xy} \\\\ f_{xy} & f_{yy} \\end{bmatrix}',
    formulaCaption: 'Phân loại điểm dừng (∇f = 0) dựa trên dấu của D và đạo hàm cấp hai fₓₓ.',
    estimatedMinutes: 8,
    hasAnimation: false,
    defaultParams: {
      surfIdx: 0,
      x0: 1.0,
      y0: 1.0,
    },
    controls: [
      {
        kind: 'choice',
        key: 'surfIdx',
        label: 'Chọn mặt khảo sát',
        options: [
          { value: 0, label: 'Đa cực trị' },
          { value: 1, label: 'Cực tiểu' },
          { value: 2, label: 'Yên ngựa' },
          { value: 3, label: 'Cực đại' },
        ],
        group: 'Hàm hai biến',
      },
      { kind: 'slider', key: 'x0', label: 'Vị trí thăm dò x₀', min: -1.8, max: 1.8, step: 0.1, group: 'Con trỏ Hessian' },
      { kind: 'slider', key: 'y0', label: 'Vị trí thăm dò y₀', min: -1.8, max: 1.8, step: 0.1, group: 'Con trỏ Hessian' },
    ],
    presets: [
      { id: 'min', label: 'Điểm cực tiểu (1,1)', params: { surfIdx: 0, x0: 1.0, y0: 1.0 } },
      { id: 'max', label: 'Điểm cực đại (−1,−1)', params: { surfIdx: 0, x0: -1.0, y0: -1.0 } },
      { id: 'saddle', label: 'Điểm yên ngựa (1,−1)', params: { surfIdx: 0, x0: 1.0, y0: -1.0 } },
    ],
    defaultCamera: { pos: [5.4, 4.4, 5.2], target: [0, 0, 0] },
    legend: [
      { label: 'Cực tiểu (D>0, fₓₓ>0)', color: '#059669' },
      { label: 'Cực đại (D>0, fₓₓ<0)', color: '#1D4ED8' },
      { label: 'Yên ngựa (D<0)', color: '#DC2626' },
      { label: 'Con trỏ thăm dò', color: '#D97706' },
    ],
    theory: [
      {
        heading: 'Quy tắc 3 bước tìm cực trị tự do',
        body: 'Theo Bài số 5 (mục 1–3, tr. 36–39), điều kiện cần để hàm z = f(x, y) có đạo hàm riêng cấp một đạt cực trị tại điểm trong (x₀, y₀) là fₓ(x₀, y₀) = 0 và fᵧ(x₀, y₀) = 0 (gọi là điểm dừng — một dạng điểm tới hạn). Tuy nhiên điều ngược lại KHÔNG đúng: Ví dụ 2 (tr. 38) xét z = y² − x² có điểm dừng (0, 0) nhưng f(x, 0) = −x² < 0 và f(0, y) = y² > 0 nên (0, 0) là điểm yên ngựa! Quy trình 3 bước: (1) giải hệ fₓ = 0, fᵧ = 0 tìm các điểm dừng; (2) tính A = fₓₓ, B = fₓᵧ, C = fᵧᵧ và biệt số D = AC − B² = fₓₓfᵧᵧ − (fₓᵧ)² tại từng điểm dừng; (3) phân loại theo dấu D và A. Trên mô phỏng (mặt "Đa cực trị"), bấm lần lượt 3 preset để quan sát trực quan 1 cực tiểu, 1 cực đại và 2 điểm yên ngựa.',
        latex: 'D = f_{xx}(x_0, y_0)f_{yy}(x_0, y_0) - [f_{xy}(x_0, y_0)]^2 = AC - B^2',
      },
      {
        heading: 'Phân loại điểm dừng',
        body: 'Theo bảng tổng kết điều kiện đủ (Bài số 5, mục 3, tr. 38) giả thiết các đạo hàm riêng cấp hai liên tục quanh điểm dừng (x₀, y₀): nếu D > 0 và A < 0 thì (x₀, y₀) là điểm cực đại; nếu D > 0 và A > 0 thì là điểm cực tiểu; nếu D < 0 thì là điểm yên ngựa (không phải cực trị); nếu D = 0 thì chưa có kết luận — khi đó theo Chú ý (tr. 41), phải xét trực tiếp dấu số gia Δz = f(x₀ + Δx, y₀ + Δy) − f(x₀, y₀) trong lân cận (x₀, y₀). Ví dụ 7 (tr. 41–42): hàm f(x, y) = x³y³ tại (0, 0) có A = B = C = 0 nên D = 0, nhưng dọc y = x được x⁶ > 0 còn dọc y = −x được −x⁶ < 0 (∀x ≠ 0) nên (0, 0) là điểm yên ngựa. Lưu ý tránh kết luận "không có cực trị" chỉ vì D = 0.',
      },
      {
        heading: 'Tìm GTLN, GTNN trên miền đóng, bị chặn (Bài 5)',
        body: 'Theo Định lý (Bài số 5, mục 4, tr. 40), hàm số z = f(x, y) liên tục trên miền đóng, bị chặn D ⊂ ℝ² luôn đạt cả GTLN và GTNN trên D. Giáo trình nêu 3 bước chuẩn (tr. 40): Bước 1 tìm các điểm tới hạn thuộc phần trong của D; Bước 2 xét GTLN và GTNN của z = f(x, y) trên biên của D; Bước 3 so sánh các giá trị ở Bước 1 và Bước 2 để kết luận. Ví dụ 6 (tr. 40–41): xét f(x, y) = x² − 2xy + 2y trên hình chữ nhật [0, 3] × [0, 2]; điểm dừng trong là (1, 1) cho f(1, 1) = 1; trên bốn cạnh biên thu được các giá trị cực trị là 0 (tại (0, 0) và (2, 2)), 1, 4 và 9 (tại (3, 0)) ⇒ GTLN bằng 9 và GTNN bằng 0. Sai lầm hay gặp là chỉ xét điểm dừng bên trong mà quên kiểm tra trên các cạnh biên và điểm góc.',
      },
      {
        heading: 'Phương pháp nhân tử Lagrange & ứng dụng kinh tế (Bài 6)',
        body: 'Theo Bài số 6 (mục 1, tr. 43–46), để tìm cực trị của z = f(x, y) với ràng buộc g(x, y) = 0, về hình học tại điểm cực trị đường mức f(x, y) = c tiếp xúc đường ràng buộc g(x, y) = 0 nên grad f = λ grad g. Ta lập hàm Lagrange L(x, y, λ) = f(x, y) − λg(x, y) (trong đó biến λ gọi là nhân tử Lagrange) và giải hệ Lₓ = 0, Lᵧ = 0, L_λ = 0; kiểm tra grad g ≠ 0 và có thể xét điều kiện đủ qua dấu vi phân toàn phần cấp hai d²L(x₀, y₀) = Lₓₓ(dx)² + 2Lₓᵧdx dy + Lᵧᵧ(dy)² với gₓdx + gᵧdy = 0 (d²L > 0 cực tiểu, d²L < 0 cực đại). Chú ý cuối Bài 6 (tr. 50): trong kinh tế, phương pháp nhân tử Lagrange được dùng trực tiếp để tối ưu hóa tổng sản lượng của một công ty phụ thuộc vào ràng buộc tài nguyên sẵn có. Lỗi hay gặp là chia cả hai vế cho x, y hay λ mà chưa xét trường hợp bằng 0.',
        latex: 'L(x, y, \\lambda) = f(x, y) - \\lambda g(x, y), \\qquad \\frac{\\partial L}{\\partial x} = 0,\\; \\frac{\\partial L}{\\partial y} = 0,\\; \\frac{\\partial L}{\\partial \\lambda} = 0',
      },
    ],
    intuition: 'Trong hàm đa cực trị, bấm lần lượt 3 preset: bạn sẽ quan sát rõ 4 ghim đánh dấu gồm 1 đáy cực tiểu xanh lá, 1 đỉnh cực đại xanh dương và 2 điểm yên ngựa đỏ!',
    examTip: 'Với hàm x³ − 3x + y³ − 3y, nhớ ghép đủ cả 4 cặp (x, y) từ x = ±1 và y = ±1 — rất nhiều sinh viên chỉ ghép (±1, ±1) và sót 2 điểm yên ngựa!',
    quiz: {
      question: 'Tại điểm dừng M₀ của hàm hai biến, nếu D = fₓₓfᵧᵧ − (fₓᵧ)² < 0 thì M₀ là điểm gì?',
      options: [
        { id: 'a', label: 'Cực tiểu địa phương' },
        { id: 'b', label: 'Cực đại địa phương' },
        { id: 'c', label: 'Điểm yên ngựa (không phải cực trị)' },
        { id: 'd', label: 'Không thể kết luận' },
      ],
      correctId: 'c',
      explanation: 'Khi D < 0, hai trị riêng của ma trận Hessian trái dấu nhau nên mặt cong uốn lên theo một phương và uốn xuống theo phương kia — đó là điểm yên ngựa.',
    },
    misconceptions: [
      {
        id: 'saddle-is-min',
        title: 'Thấy ∇f = 0 tưởng chắc chắn cực tiểu',
        wrongOptionIds: ['a', 'b', 'd'],
        wrongLabel: 'Mặt chảo giả (cực tiểu)',
        trueLabel: 'Mặt yên ngựa thật (D < 0)',
        wrongFormulaLatex: '\\nabla f = 0 \\Rightarrow \\text{cực tiểu}',
        trueFormulaLatex: 'D = f_{xx}f_{yy}-f_{xy}^2 < 0 \\Rightarrow \\text{yên ngựa}',
        explanation: 'Điều kiện ∇f = 0 chỉ mới là điểm dừng. Tại yên ngựa (D < 0), có 1 phương uốn lên nhưng 1 phương uốn xuống nên không thể là cực tiểu.',
        deltaMetricLabel: 'Độ lệch z',
        recommendedParams: { surfIdx: 0, x0: 1.0, y0: -1.0 },
        recommendedCamera: 'default',
      },
    ],
    workedExamples: [
      {
        id: 'c2-extrema-ex1',
        problemStatement: 'Ví dụ 4 (Bài 5, mục 3, tr. 39): Tìm và phân loại tất cả cực trị của hàm số z = f(x, y) = x³ + y³ − 3xy.',
        steps: [
          {
            label: 'Bước 1: Giải hệ điều kiện cần tìm điểm dừng',
            content: 'Từ 3x² − 3y = 0 suy ra y = x², thế vào 3y² − 3x = 0 được x(x³ − 1) = 0 ⇒ x = 0 hoặc x = 1.',
            latex: '\\begin{cases} 3x^2 - 3y = 0 \\\\ 3y^2 - 3x = 0 \\end{cases} \\iff M_1(0, 0) \\text{ hoặc } M_2(1, 1)',
          },
          {
            label: 'Bước 2: Tính các đạo hàm riêng cấp hai',
            content: 'Tính zₓₓ, zᵧᵧ và zₓᵧ trên toàn ℝ².',
            latex: 'z_{xx} = 6x, \\qquad z_{yy} = 6y, \\qquad z_{xy} = -3',
          },
          {
            label: 'Bước 3: Tính biệt số D = AC − B² tại từng điểm dừng',
            content: 'Tại M₁(0, 0): A = 0, B = −3, C = 0 ⇒ D = −9 < 0 (điểm yên ngựa). Tại M₂(1, 1): A = 6, B = −3, C = 6 ⇒ D = 36 − 9 = 27 > 0 và A = 6 > 0 (cực tiểu).',
            latex: 'D(0,0) = -9 < 0; \\qquad D(1,1) = 27 > 0,\\; A(1,1) = 6 > 0,\\; z(1,1) = -1',
          },
        ],
        finalAnswer: 'M₁(0, 0) là điểm yên ngựa (không phải cực trị); M₂(1, 1) là điểm cực tiểu với giá trị z = −1.',
      },
      {
        id: 'c2-extrema-ex2',
        problemStatement: 'Ví dụ 2 (Bài 6, mục 1, tr. 46–47): Tìm giá trị lớn nhất và nhỏ nhất của hàm z = f(x, y) = x² + 2y² trên đường tròn x² + y² = 1 bằng phương pháp nhân tử Lagrange.',
        steps: [
          {
            label: 'Bước 1: Lập hàm Lagrange L(x, y, λ) = f − λg',
            content: 'Viết điều kiện ràng buộc thành g(x, y) = x² + y² − 1 = 0.',
            latex: 'L(x, y, \\lambda) = x^2 + 2y^2 - \\lambda(x^2 + y^2 - 1)',
          },
          {
            label: 'Bước 2: Giải hệ Lₓ = 0, Lᵧ = 0, L_λ = 0',
            content: 'Từ 2x(1 − λ) = 0 có x = 0 (kéo theo y = ±1, λ = 2) hoặc λ = 1 (kéo theo 2y = 0 ⇒ y = 0, x = ±1).',
            latex: '\\begin{cases} 2x = 2\\lambda x \\\\ 4y = 2\\lambda y \\\\ x^2 + y^2 = 1 \\end{cases} \\implies M_1(0,1),\\; M_2(0,-1),\\; M_3(1,0),\\; M_4(-1,0)',
          },
          {
            label: 'Bước 3: Kiểm tra grad g ≠ 0 và so sánh giá trị f',
            content: 'Tại cả 4 điểm, grad g = (2x, 2y) ≠ 0; tính f tại từng điểm rồi kết luận GTLN/GTNN.',
            latex: 'f(0, \\pm 1) = 2, \\qquad f(\\pm 1, 0) = 1',
          },
        ],
        finalAnswer: 'GTLN bằng 2 tại (0, 1), (0, −1) và GTNN bằng 1 tại (1, 0), (−1, 0).',
      },
    ],
  },
  ...XSTK_MODULES,
];

export const SUBJECT_MAP: Record<SubjectId, SubjectDef> = {
  'linear-algebra': SUBJECTS[0],
  'calculus-1': SUBJECTS[1],
  'calculus-2': SUBJECTS[2],
  'probability-stats': SUBJECTS[3],
};

export const MODULE_MAP: Record<ModuleId, ModuleDef> = MODULES.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<ModuleId, ModuleDef>,
);

export function getModulesBySubject(subjectId: SubjectId): ModuleDef[] {
  return MODULES.filter((m) => m.subjectId === subjectId);
}
