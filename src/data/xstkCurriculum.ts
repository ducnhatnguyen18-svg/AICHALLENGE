import { ModuleDef, SubjectDef } from '../types/math';

export const XSTK_SUBJECT: SubjectDef = {
  id: 'probability-stats',
  indexLabel: '04',
  title: 'Xác suất & Thống kê',
  shortTitle: 'Xác suất & TK',
  englishTitle: 'Probability & Statistics',
  description:
    'Phủ trọn 14 bài giảng Bộ môn Toán – ĐH Thủy lợi (Vũ Mạnh Tới): xác suất cổ điển, Bayes, biến ngẫu nhiên 1D/2D, phân phối thông dụng, CLT, ước lượng, kiểm định giả thuyết và hồi quy tuyến tính.',
  accentHex: '#7C3AED',
  accentSoftBg: 'bg-violet-50',
  accentTextClass: 'text-[#7C3AED]',
  accentBorderClass: 'border-violet-200',
  imageUrl: '/src/assets/images/subject_prob_stats_1798541930558.jpg',
  imageAlt: 'Mô hình 3D đường cong chuẩn Gaussian tím violet, xúc xắc mờ và bảng Galton',
  topicsSummary: '9 chuyên đề · Theo 14 bài giảng ĐH Thủy lợi',
};

export const XSTK_MODULES: ModuleDef[] = [
  // ===================== 4.1 BIẾN CỐ & XÁC SUẤT CỔ ĐIỂN (BÀI 1) =====================
  {
    id: 'prob-events',
    subjectId: 'probability-stats',
    code: '4.1',
    title: 'Biến cố, Quy tắc đếm & Xác suất cổ điển',
    shortTitle: 'Biến cố & Đếm',
    summary:
      'Không gian mẫu 3D hai xúc xắc 6×6 và sơ đồ Venn 3D trực quan hóa phép hợp, giao, biến cố đối cùng hội tụ tần suất thực nghiệm.',
    mainFormulaLatex: 'P(A) = \\frac{|A|}{|\\Omega|}, \\qquad P(A \\cup B) = P(A) + P(B) - P(A \\cap B)',
    formulaCaption: 'Định nghĩa xác suất cổ điển & quy tắc cộng tổng quát (Bài 1 & 2)',
    estimatedMinutes: 12,
    hasAnimation: true,
    animationLabel: 'Mô phỏng gieo N lần',
    defaultParams: {
      mode: 0, // 0: Không gian mẫu 6x6, 1: Venn 3D
      sumLimit: 8,
      pA: 0.67,
      pB: 0.8,
      pAB: 0.57,
      trials: 120,
      seed: 1,
    },
    controls: [
      {
        kind: 'choice',
        key: 'mode',
        label: 'Chế độ hiển thị 3D',
        options: [
          { value: 0, label: 'Không gian mẫu 6×6' },
          { value: 1, label: 'Sơ đồ Venn 3D' },
        ],
      },
      {
        kind: 'slider',
        key: 'sumLimit',
        label: 'Ngưỡng tổng xúc xắc (X + Y < k)',
        symbolLatex: 'k',
        min: 3,
        max: 13,
        step: 1,
        group: 'Không gian mẫu 6×6',
      },
      {
        kind: 'slider',
        key: 'pA',
        label: 'Xác suất biến cố A',
        symbolLatex: 'P(A)',
        min: 0.1,
        max: 0.9,
        step: 0.01,
        group: 'Sơ đồ Venn 3D',
      },
      {
        kind: 'slider',
        key: 'pB',
        label: 'Xác suất biến cố B',
        symbolLatex: 'P(B)',
        min: 0.1,
        max: 0.9,
        step: 0.01,
        group: 'Sơ đồ Venn 3D',
      },
      {
        kind: 'slider',
        key: 'pAB',
        label: 'Xác suất giao A ∩ B',
        symbolLatex: 'P(AB)',
        min: 0,
        max: 0.8,
        step: 0.01,
        group: 'Sơ đồ Venn 3D',
      },
      {
        kind: 'slider',
        key: 'trials',
        label: 'Số phép thử mô phỏng',
        symbolLatex: 'N',
        min: 20,
        max: 600,
        step: 20,
      },
    ],
    presets: [
      {
        id: 'dice-lt-8',
        label: '2 xúc xắc tổng < 8 (Bài 1)',
        params: { mode: 0, sumLimit: 8, trials: 180 },
      },
      {
        id: 'dice-lt-6',
        label: '2 xúc xắc tổng < 6',
        params: { mode: 0, sumLimit: 6, trials: 240 },
      },
      {
        id: 'venn-math-ab',
        label: 'VD Toán A & B (Bài 2)',
        params: { mode: 1, pA: 0.67, pB: 0.8, pAB: 0.57, trials: 200 },
      },
      {
        id: 'venn-disjoint',
        label: 'A, B xung khắc (P(AB)=0)',
        params: { mode: 1, pA: 0.35, pB: 0.4, pAB: 0, trials: 200 },
      },
    ],
    defaultCamera: { pos: [7.5, 6.2, 8.2], target: [0, 0.8, 0] },
    theory: [
      {
        heading: '1. Không gian mẫu & xác suất cổ điển (Bài 1)',
        body: 'Phép thử ngẫu nhiên tạo tập mọi khả năng có thể xảy ra Ω. Khi các điểm mẫu đồng khả năng, xác suất của biến cố A là tỷ lệ giữa số kết quả thuận lợi và kích thước không gian mẫu.',
        latex: 'P(A) = \\frac{|A|}{|\\Omega|}, \\qquad 0 \\le P(A) \\le 1, \\quad P(\\Omega)=1, \\quad P(\\varnothing)=0',
      },
      {
        heading: '2. Phân biệt nhanh Hoán vị · Chỉnh hợp · Tổ hợp',
        body: 'Mọi bài đếm cơ bản cần kiểm tra 2 câu hỏi: các phần tử có phân biệt không, và có tính thứ tự không? Phân hoạch n phần tử thành r nhóm dùng công thức đa thức.',
        latex: 'P_n = n!, \\qquad A_n^k = \\frac{n!}{(n-k)!}, \\qquad C_n^k = \\frac{n!}{k!(n-k)!}',
      },
      {
        heading: '3. Phép toán biến cố & De Morgan',
        body: 'Hợp A∪B (ít nhất một xảy ra), giao A∩B (cả hai cùng xảy ra), đối Ā (không xảy ra A). Hai biến cố xung khắc khi A∩B = ∅; độc lập khi P(AB) = P(A)P(B).',
        latex: '\\overline{A \\cup B} = \\overline{A} \\cap \\overline{B}, \\qquad P(A \\cup B) = P(A) + P(B) - P(AB)',
      },
      {
        heading: '4. Điều kiện áp dụng',
        body: 'Chỉ dùng công thức |A|/|Ω| khi các điểm mẫu có khả năng xảy ra như nhau. Trong bài rút nhiều vật "cùng lúc" dùng C_n^k; rút "lần lượt không hoàn lại" dùng A_n^k; "có hoàn lại" dùng quy tắc nhân n^k.',
      },
    ],
    intuition:
      'Trên lưới 6×6, mỗi cột là một kết quả (x, y) đồng khả năng. Khi tăng số lần gieo N, tần suất thực nghiệm n_A/N tiến dần về tỷ lệ số cột tím |A|/36. Ở chế độ Venn 3D, phần giao màu hổ phách chính là vùng bị đếm hai lần nếu quên trừ P(A∩B).',
    examTip:
      'Bẫy hay gặp: nhầm "xung khắc" (A∩B = ∅) với "độc lập" (P(AB) = P(A)P(B)), hoặc quên trừ phần giao P(AB) khi tính P(A∪B).',
    workedExamples: [
      {
        id: 'prob-events-ex1',
        problemStatement:
          'Gieo đồng thời hai con xúc xắc đồng chất. Tính số khả năng và xác suất để tổng số chấm nhỏ hơn 8 (Bài 1, mục 1.2.2).',
        steps: [
          {
            label: 'Bước 1: Xác định không gian mẫu Ω',
            content: 'Mỗi con xúc xắc có 6 mặt đồng khả năng nên theo quy tắc nhân có 36 cặp (x, y).',
            latex: '|\\Omega| = 6 \\times 6 = 36',
          },
          {
            label: 'Bước 2: Đếm số kết quả thuận lợi |A| (tổng < 8)',
            content: 'Chia theo trường hợp tổng s = 2, 3, 4, 5, 6, 7 có số cặp lần lượt là 1, 2, 3, 4, 5, 6.',
            latex: '|A| = 1 + 2 + 3 + 4 + 5 + 6 = 21',
          },
          {
            label: 'Bước 3: Áp dụng định nghĩa cổ điển',
            content: 'Chia số kết quả thuận lợi cho tổng số điểm mẫu.',
            latex: 'P(A) = \\frac{21}{36} = \\frac{7}{12} \\approx 0.5833',
          },
        ],
        finalAnswer: 'Có 21 khả năng, xác suất P(A) = 7/12 ≈ 0,5833.',
      },
    ],
    quiz: {
      question:
        'Theo Ví dụ 1 (Bài 2): SV qua Toán A với P(A)=2/3, qua Toán B với P(B)=4/5 và qua cả hai với P(AB)=4/7. Xác suất để SV qua ít nhất một môn là?',
      options: [
        { id: 'a', label: '94/105 ≈ 0,8952', latex: '\\frac{94}{105}' },
        { id: 'b', label: '22/15 ≈ 1,4667', latex: '\\frac{2}{3}+\\frac{4}{5}' },
        { id: 'c', label: '34/105 ≈ 0,3238', latex: '\\frac{34}{105}' },
        { id: 'd', label: '11/105 ≈ 0,1048', latex: '\\frac{11}{105}' },
      ],
      correctId: 'a',
      explanation:
        'Áp dụng quy tắc cộng tổng quát: P(A∪B) = P(A) + P(B) − P(AB) = 2/3 + 4/5 − 4/7 = (70 + 84 − 60)/105 = 94/105 ≈ 0,8952. Lưu ý 34/105 là xác suất qua đúng 1 môn.',
      explanationLatex: 'P(A\\cup B)=\\frac{2}{3}+\\frac{4}{5}-\\frac{4}{7}=\\frac{94}{105}',
    },
    legend: [
      { label: 'Biến cố A / Tổng < k', color: '#7C3AED' },
      { label: 'Biến cố B (Venn)', color: '#059669' },
      { label: 'Giao A ∩ B (cần trừ 1 lần)', color: '#D97706' },
      { label: 'Phần bù Ω \\ A', color: '#94A3B8' },
    ],
    misconceptions: [
      {
        id: 'events-double-count',
        title: 'Quên trừ phần giao P(A∩B)',
        wrongOptionIds: ['b'],
        wrongLabel: 'Cộng trực tiếp P(A) + P(B)',
        trueLabel: 'Trừ đúng 1 lần P(A ∩ B)',
        wrongFormulaLatex: 'P(A\\cup B) \\stackrel{\\text{sai}}{=} P(A)+P(B)',
        trueFormulaLatex: 'P(A\\cup B) = P(A)+P(B)-P(A\\cap B)',
        explanation:
          'Vùng giao A ∩ B thuộc cả hai tập nên khi cộng P(A) + P(B) bị tính hai lần. Khối hổ phách 3D nổi lên hiển thị đúng phần bị dư.',
        deltaMetricLabel: 'Phần đếm trùng = P(A ∩ B)',
        recommendedParams: { mode: 1, pA: 0.67, pB: 0.8, pAB: 0.57, trials: 200 },
      },
    ],
  },

  // ===================== 4.2 XÁC SUẤT CÓ ĐIỀU KIỆN & BAYES (BÀI 2) =====================
  {
    id: 'prob-bayes',
    subjectId: 'probability-stats',
    code: '4.2',
    title: 'Xác suất có điều kiện, Đầy đủ & Bayes',
    shortTitle: 'Bayes & Đầy đủ',
    summary:
      'Khối 1.000 phần tử chia rõ TP / FP / TN / FN và sơ đồ cây phân hoạch 3 máy sản xuất giúp nhìn thấu nghịch lý bệnh hiếm.',
    mainFormulaLatex: 'P(B_i \\mid A) = \\frac{P(B_i)P(A \\mid B_i)}{\\sum_{j=1}^n P(B_j)P(A \\mid B_j)}',
    formulaCaption: 'Công thức xác suất đầy đủ & định lý Bayes (Bài 2, mục 2.4)',
    estimatedMinutes: 14,
    hasAnimation: false,
    defaultParams: {
      mode: 0, // 0: Khối 1000 phần tử (TP/FP/TN/FN), 1: Cây phân hoạch 3 máy
      prevalence: 0.01,
      sensitivity: 0.99,
      specificity: 0.95,
      b1: 0.3,
      b2: 0.45,
      d1: 0.02,
      d2: 0.03,
      d3: 0.02,
    },
    controls: [
      {
        kind: 'choice',
        key: 'mode',
        label: 'Chế độ trực quan 3D',
        options: [
          { value: 0, label: 'Khối 1.000 người (TP/FP)' },
          { value: 1, label: 'Cây phân hoạch 3 nhánh' },
        ],
      },
      {
        kind: 'slider',
        key: 'prevalence',
        label: 'Tỷ lệ nền P(B)',
        symbolLatex: 'P(B)',
        min: 0.005,
        max: 0.5,
        step: 0.005,
        group: 'Sàng lọc 2 trạng thái',
      },
      {
        kind: 'slider',
        key: 'sensitivity',
        label: 'Độ nhạy P(+ | B)',
        symbolLatex: 'Se',
        min: 0.5,
        max: 0.995,
        step: 0.005,
        group: 'Sàng lọc 2 trạng thái',
      },
      {
        kind: 'slider',
        key: 'specificity',
        label: 'Độ đặc hiệu P(− | B̄)',
        symbolLatex: 'Sp',
        min: 0.5,
        max: 0.995,
        step: 0.005,
        group: 'Sàng lọc 2 trạng thái',
      },
      {
        kind: 'slider',
        key: 'b1',
        label: 'Tỷ trọng máy B₁',
        symbolLatex: 'P(B_1)',
        min: 0.1,
        max: 0.7,
        step: 0.05,
        group: 'Phân hoạch 3 máy',
      },
      {
        kind: 'slider',
        key: 'b2',
        label: 'Tỷ trọng máy B₂',
        symbolLatex: 'P(B_2)',
        min: 0.1,
        max: 0.7,
        step: 0.05,
        group: 'Phân hoạch 3 máy',
      },
      {
        kind: 'slider',
        key: 'd1',
        label: 'Phế phẩm B₁',
        symbolLatex: 'P(A|B_1)',
        min: 0.01,
        max: 0.2,
        step: 0.01,
        group: 'Phân hoạch 3 máy',
      },
      {
        kind: 'slider',
        key: 'd2',
        label: 'Phế phẩm B₂',
        symbolLatex: 'P(A|B_2)',
        min: 0.01,
        max: 0.2,
        step: 0.01,
        group: 'Phân hoạch 3 máy',
      },
      {
        kind: 'slider',
        key: 'd3',
        label: 'Phế phẩm B₃',
        symbolLatex: 'P(A|B_3)',
        min: 0.01,
        max: 0.2,
        step: 0.01,
        group: 'Phân hoạch 3 máy',
      },
    ],
    presets: [
      {
        id: 'rare-disease',
        label: 'Bệnh hiếm 1% (Se 99%, Sp 95%)',
        params: { mode: 0, prevalence: 0.01, sensitivity: 0.99, specificity: 0.95 },
      },
      {
        id: 'factory-3-machines',
        label: '3 máy sản xuất (Bài 2)',
        params: { mode: 1, b1: 0.3, b2: 0.45, d1: 0.02, d2: 0.03, d3: 0.02 },
      },
      {
        id: 'moderate-prev',
        label: 'Tỷ lệ nền 20%',
        params: { mode: 0, prevalence: 0.2, sensitivity: 0.95, specificity: 0.95 },
      },
    ],
    defaultCamera: { pos: [7.2, 5.4, 8.2], target: [0, 1.0, 0] },
    theory: [
      {
        heading: '1. Xác suất có điều kiện & Quy tắc nhân',
        body: 'Khi biết A đã xảy ra, không gian mẫu thu gọn về A. Từ đó suy ra quy tắc nhân cho 2 biến cố bất kỳ và trường hợp độc lập.',
        latex: 'P(B \\mid A) = \\frac{P(AB)}{P(A)}, \\qquad P(AB) = P(A)P(B \\mid A)',
      },
      {
        heading: '2. Hệ biến cố đầy đủ & Xác suất đầy đủ',
        body: 'Các biến cố {B₁,…,Bₙ} tạo thành hệ đầy đủ khi đôi một xung khắc (Bᵢ∩Bⱼ = ∅) và hợp bằng Ω. Xác suất của A là tổng có trọng số qua từng nhánh.',
        latex: 'P(A) = \\sum_{i=1}^n P(B_i)\\,P(A \\mid B_i)',
      },
      {
        heading: '3. Công thức Bayes (suy ngược nguyên nhân)',
        body: 'Khi biến cố kết quả A đã xảy ra, Bayes tính xác suất hậu nghiệm để nguyên nhân đến từ nhánh Bᵢ.',
        latex: 'P(B_i \\mid A) = \\frac{P(B_i)\\,P(A \\mid B_i)}{P(A)}',
      },
      {
        heading: '4. Điều kiện áp dụng',
        body: 'Kiểm tra tổng xác suất tiền nghiệm ∑P(Bᵢ) = 1 và P(A) > 0. Với bài sàng lọc y tế, đừng bao giờ đồng nhất độ nhạy P(+|B) với xác suất mắc bệnh thực sự P(B|+).',
      },
    ],
    intuition:
      'Trong khối 1.000 người khi bệnh chỉ chiếm 1% (10 người bệnh), xét nghiệm đặc hiệu 95% vẫn báo dương tính giả cho ~50 người khỏe! Do đó người có kết quả dương tính chỉ có ~16,7% thực sự mắc bệnh — nhìn bằng thể tích TP so với FP là rõ ngay.',
    examTip:
      'Luôn vẽ cây xác suất và ghi rõ P(A|B) khác P(B|A). Sau khi tính P(A) = ∑P(Bᵢ)P(A|Bᵢ), kiểm tra tổng các hậu nghiệm ∑P(Bᵢ|A) = 1.',
    workedExamples: [
      {
        id: 'prob-bayes-ex1',
        problemStatement:
          'Ba máy B₁, B₂, B₃ sản xuất 30%, 45%, 25% tổng sản phẩm; tỷ lệ phế phẩm tương ứng là 2%, 3%, 2%. Chọn ngẫu nhiên 1 sản phẩm thấy là phế phẩm, tính xác suất nó do máy B₃ sản xuất (Bài 2, mục 2.4).',
        steps: [
          {
            label: 'Bước 1: Xác suất đầy đủ sản phẩm là phế phẩm A',
            content: 'Ba máy lập thành hệ đầy đủ vì 0,30 + 0,45 + 0,25 = 1.',
            latex: 'P(A) = 0.30(0.02) + 0.45(0.03) + 0.25(0.02) = 0.0245',
          },
          {
            label: 'Bước 2: Áp dụng công thức Bayes cho máy B₃',
            content: 'Lấy đóng góp của máy B₃ chia cho tổng xác suất phế phẩm P(A).',
            latex: 'P(B_3 \\mid A) = \\frac{0.25 \\times 0.02}{0.0245} = \\frac{0.005}{0.0245} = \\frac{10}{49} \\approx 0.2041',
          },
        ],
        finalAnswer: 'P(phế phẩm) = 0,0245 và P(B₃ | phế phẩm) = 10/49 ≈ 20,41%.',
      },
    ],
    quiz: {
      question:
        'Trong Ví dụ 3 máy (B₁: 30%/2%, B₂: 45%/3%, B₃: 25%/2%), nếu sản phẩm chọn ra là phế phẩm thì xác suất do máy B₂ sản xuất là?',
      options: [
        { id: 'a', label: '0,03 (3%)' },
        { id: 'b', label: '27/49 ≈ 0,5510', latex: '\\frac{27}{49}' },
        { id: 'c', label: '10/49 ≈ 0,2041', latex: '\\frac{10}{49}' },
        { id: 'd', label: '0,45 (45%)' },
      ],
      correctId: 'b',
      explanation:
        'Ta có P(A) = 0,0245 và nhánh B₂ là 0,45×0,03 = 0,0135. Suy ra P(B₂|A) = 0,0135 / 0,0245 = 27/49 ≈ 55,10%.',
      explanationLatex: 'P(B_2\\mid A) = \\frac{0.45\\times 0.03}{0.0245} = \\frac{27}{49}',
    },
    legend: [
      { label: 'Dương tính thật (TP)', color: '#7C3AED' },
      { label: 'Dương tính giả (FP)', color: '#E11D48' },
      { label: 'Âm tính giả (FN)', color: '#D97706' },
      { label: 'Âm tính thật (TN)', color: '#CBD5E1' },
    ],
    misconceptions: [
      {
        id: 'bayes-base-rate',
        title: 'Ngụy biện tỷ lệ nền (Base-Rate Fallacy)',
        wrongOptionIds: ['a', 'd'],
        wrongLabel: 'Nghĩ xét nghiệm 99% ⇒ 99% mắc bệnh',
        trueLabel: 'Hậu nghiệm P(B | +) = TP / (TP + FP)',
        wrongFormulaLatex: 'P(B \\mid +) \\stackrel{\\text{sai}}{=} P(+ \\mid B) = 99\\%',
        trueFormulaLatex: 'P(B \\mid +) = \\frac{P(B)P(+\\mid B)}{P(+)}',
        explanation:
          'Khi tỷ lệ bệnh hiếm (1%), số ca dương tính giả (FP màu đỏ) lớn gấp nhiều lần số ca dương tính thật (TP màu tím), kéo xác suất thực sự xuống rất thấp.',
        deltaMetricLabel: 'Tỷ lệ FP / (TP + FP) chiếm đa số',
        recommendedParams: { mode: 0, prevalence: 0.01, sensitivity: 0.99, specificity: 0.95 },
      },
    ],
  },

  // ===================== 4.3 BIẾN NGẪU NHIÊN 1 CHIỀU (BÀI 3 & 4) =====================
  {
    id: 'prob-rv1d',
    subjectId: 'probability-stats',
    code: '4.3',
    title: 'Biến ngẫu nhiên 1 chiều & Đặc trưng số',
    shortTitle: 'BNN 1 chiều',
    summary:
      'Cầu bập bênh khối tâm E(X) cho phân phối rời rạc (PMF) và đường cong mật độ PDF/CDF liên tục kèm dải μ ± σ.',
    mainFormulaLatex: 'E(X) = \\sum x f(x), \\qquad D(X) = E(X^2) - [E(X)]^2',
    formulaCaption: 'Kỳ vọng & phương sai của BNN một chiều (Bài 3 & 4)',
    estimatedMinutes: 14,
    hasAnimation: false,
    defaultParams: {
      mode: 0, // 0: Rời rạc PMF + cầu bập bênh, 1: Liên tục PDF/CDF (20000/x^3)
      presetIdx: 0, // 0: {0,1,2,3} [1/35..], 1: {0,1,2,3} [0.2,0.4,0.3,0.1]
      aScale: 2,
      bShift: 1,
      cutA: 120,
      cutB: 250,
    },
    controls: [
      {
        kind: 'choice',
        key: 'mode',
        label: 'Loại biến ngẫu nhiên',
        options: [
          { value: 0, label: 'Rời rạc (Cầu bập bênh)' },
          { value: 1, label: 'Liên tục (PDF & CDF)' },
        ],
      },
      {
        kind: 'choice',
        key: 'presetIdx',
        label: 'Bảng phân phối mẫu (Slide)',
        options: [
          { value: 0, label: 'Bài 4 (4.1): {1,12,18,4}/35' },
          { value: 1, label: 'Bài 4 (4.2): [0.2,0.4,0.3,0.1]' },
        ],
        group: 'Rời rạc',
      },
      {
        kind: 'slider',
        key: 'aScale',
        label: 'Hệ số biến đổi Y = aX + b',
        symbolLatex: 'a',
        min: 0.5,
        max: 3,
        step: 0.5,
      },
      {
        kind: 'slider',
        key: 'bShift',
        label: 'Độ dời b',
        symbolLatex: 'b',
        min: -2,
        max: 3,
        step: 0.5,
      },
      {
        kind: 'slider',
        key: 'cutA',
        label: 'Cận dưới a (tuổi thọ)',
        symbolLatex: 'a',
        min: 100,
        max: 350,
        step: 10,
        group: 'Liên tục 20000/x³',
      },
      {
        kind: 'slider',
        key: 'cutB',
        label: 'Cận trên b (tuổi thọ)',
        symbolLatex: 'b',
        min: 120,
        max: 450,
        step: 10,
        group: 'Liên tục 20000/x³',
      },
    ],
    presets: [
      {
        id: 'disc-b4-1',
        label: 'VD 1 (4.1): {0,1,2,3} phân số /35',
        params: { mode: 0, presetIdx: 0, aScale: 1, bShift: 0 },
      },
      {
        id: 'disc-b4-2',
        label: 'VD 1 (4.2): [0.2,0.4,0.3,0.1]',
        params: { mode: 0, presetIdx: 1, aScale: 2, bShift: 1 },
      },
      {
        id: 'cont-life',
        label: 'Tuổi thọ 20000/x³ (Bài 4)',
        params: { mode: 1, cutA: 100, cutB: 200 },
      },
    ],
    defaultCamera: { pos: [5.8, 4.4, 7.6], target: [0, 1.0, 0] },
    theory: [
      {
        heading: '1. Hàm xác suất (rời rạc) & Hàm mật độ (liên tục)',
        body: 'BNN rời rạc thỏa ∑f(x) = 1. BNN liên tục có f(x) ≥ 0, ∫f(x)dx = 1 và xác suất tại một điểm đơn lẻ luôn bằng 0: P(X = x₀) = 0.',
        latex: 'P(a \\le X \\le b) = \\int_a^b f(x)\\,dx = F(b) - F(a)',
      },
      {
        heading: '2. Kỳ vọng E(X) & Phương sai D(X)',
        body: 'Kỳ vọng là "khối tâm" cân bằng phân phối; phương sai đo độ phân tán quanh μ. Trong thực tế dùng công thức tính nhanh E(X²) − [E(X)]².',
        latex: 'E(X)=\\int_{-\\infty}^{+\\infty} x f(x)\\,dx, \\qquad \\sigma=\\sqrt{D(X)}',
      },
      {
        heading: '3. Tính chất tuyến tính Y = aX + b',
        body: 'Tịnh tiến cộng thêm hằng số b làm dời kỳ vọng nhưng KHÔNG làm thay đổi độ phân tán; nhân a làm phương sai phóng đại lên a² lần.',
        latex: 'E(aX+b)=aE(X)+b, \\qquad D(aX+b)=a^2 D(X)',
      },
      {
        heading: '4. Điều kiện áp dụng',
        body: 'Kiểm tra ∫f(x)dx = 1 trước khi tính E(X). Với hàm phân phối tích lũy F(x), đạo hàm F′(x) = f(x) tại các điểm liên tục.',
      },
    ],
    intuition:
      'Hãy tưởng tượng các cột xác suất PMF là những quả nặng đặt trên thanh thước gỗ. Điểm đặt chốt tam giác sao cho thanh nằm ngang cân bằng chính là kỳ vọng E(X) = μ. Độ lệch chuẩn σ cho biết các khối nặng trải xa hay gần chốt.',
    examTip:
      'Bẫy kinh điển trong phòng thi: viết D(aX + b) = a·D(X) + b thay vì a²·D(X). Hằng số b không bao giờ làm tăng phương sai!',
    workedExamples: [
      {
        id: 'prob-rv1d-ex1',
        problemStatement:
          'Cho BNN rời rạc X có bảng phân phối {0, 1, 2, 3} với xác suất {1/35, 12/35, 18/35, 4/35}. Tính kỳ vọng E(X) và phương sai D(X) (Bài 4, mục 4.1).',
        steps: [
          {
            label: 'Bước 1: Tính kỳ vọng E(X)',
            content: 'Nhân từng giá trị x với xác suất tương ứng rồi cộng lại.',
            latex: 'E(X) = 0\\cdot\\frac{1}{35}+1\\cdot\\frac{12}{35}+2\\cdot\\frac{18}{35}+3\\cdot\\frac{4}{35}=\\frac{60}{35}=\\frac{12}{7}\\approx 1.7143',
          },
          {
            label: 'Bước 2: Tính E(X²) và phương sai D(X)',
            content: 'Áp dụng công thức D(X) = E(X²) − [E(X)]².',
            latex: 'E(X^2) = \\frac{12 + 72 + 36}{35} = \\frac{24}{7} \\implies D(X)=\\frac{24}{7}-\\left(\\frac{12}{7}\\right)^2=\\frac{24}{49}\\approx 0.4898',
          },
        ],
        finalAnswer: 'E(X) = 12/7 ≈ 1,7143; D(X) = 24/49 ≈ 0,4898; σ ≈ 0,6999.',
      },
    ],
    quiz: {
      question:
        'Nếu E(X) = 1,3 và D(X) = 0,81 (Ví dụ Bài 4), đặt Y = 2X + 5 thì phương sai D(Y) bằng bao nhiêu?',
      options: [
        { id: 'a', label: '1,62 (= 2 × 0,81)' },
        { id: 'b', label: '6,62 (= 2 × 0,81 + 5)' },
        { id: 'c', label: '3,24 (= 4 × 0,81)' },
        { id: 'd', label: '8,24 (= 4 × 0,81 + 5)' },
      ],
      correctId: 'c',
      explanation:
        'Theo tính chất phương sai: D(aX + b) = a²D(X) = 2² × 0,81 = 4 × 0,81 = 3,24. Phép cộng +5 chỉ tịnh tiến toàn bộ phân phối nên không ảnh hưởng độ phân tán.',
      explanationLatex: 'D(2X+5)=2^2 D(X)=4\\times 0.81=3.24',
    },
    legend: [
      { label: 'Cột xác suất PMF / Mật độ PDF', color: '#7C3AED' },
      { label: 'Chốt khối tâm μ = E(X)', color: '#D97706' },
      { label: 'Dải μ ± σ / Vùng P(a≤X≤b)', color: '#059669' },
      { label: 'Đường tích lũy CDF F(x)', color: '#0284C7' },
    ],
    misconceptions: [
      {
        id: 'rv1d-var-linear',
        title: 'Nhầm D(aX+b) = aD(X)+b',
        wrongOptionIds: ['a', 'b', 'd'],
        wrongLabel: 'Cộng b vào phương sai / không bình phương a',
        trueLabel: 'D(aX + b) = a²D(X)',
        wrongFormulaLatex: 'D(aX+b) \\stackrel{\\text{sai}}{=} aD(X)+b',
        trueFormulaLatex: 'D(aX+b) = a^2 D(X)',
        explanation:
          'Bóng ma đỏ hiển thị độ rộng bị tính sai khi dùng a thay vì a². Tịnh tiến +b giữ nguyên khoảng cách giữa mọi cặp điểm nên phương sai bất biến theo b.',
        deltaMetricLabel: 'Tỷ lệ sai lệch do quên bình phương a',
        recommendedParams: { mode: 0, presetIdx: 1, aScale: 2, bShift: 2 },
      },
    ],
  },

  // ===================== 4.4 BIẾN NGẪU NHIÊN 2 CHIỀU (BÀI 5 & 6) =====================
  {
    id: 'prob-rv2d',
    subjectId: 'probability-stats',
    code: '4.4',
    title: 'Biến ngẫu nhiên 2 chiều & Tương quan',
    shortTitle: 'BNN 2 chiều',
    summary:
      'Bảng xác suất đồng thời 3×3 kèm hình chiếu biên duyên trên tường sau, và mặt chuông chuẩn 2 chiều có lát cắt có điều kiện.',
    mainFormulaLatex: '\\sigma_{XY} = E(XY) - \\mu_X \\mu_Y, \\qquad \\rho_{XY} = \\frac{\\sigma_{XY}}{\\sigma_X \\sigma_Y}',
    formulaCaption: 'Hiệp phương sai & hệ số tương quan tuyến tính (Bài 5 & 6)',
    estimatedMinutes: 15,
    hasAnimation: false,
    defaultParams: {
      mode: 0, // 0: Rời rạc 3x3 + biên duyên, 1: Chuẩn 2D + lát cắt có điều kiện
      tableIdx: 1, // 0: Rút 2 ruột bút bi (Bài 5), 1: Bảng (X,Y) Bài 6
      rho: 0.65,
      sliceY: 0.8,
    },
    controls: [
      {
        kind: 'choice',
        key: 'mode',
        label: 'Chế độ mô phỏng 3D',
        options: [
          { value: 0, label: 'Bảng đồng thời 3×3' },
          { value: 1, label: 'Chuẩn 2D liên tục' },
        ],
      },
      {
        kind: 'choice',
        key: 'tableIdx',
        label: 'Bộ số liệu rời rạc (Slide)',
        options: [
          { value: 0, label: 'Bài 5: Rút 2 ruột bút bi' },
          { value: 1, label: 'Bài 6: Bảng (X, Y) chuẩn' },
        ],
        group: 'Rời rạc 3×3',
      },
      {
        kind: 'slider',
        key: 'rho',
        label: 'Hệ số tương quan ρ',
        symbolLatex: '\\rho',
        min: -0.95,
        max: 0.95,
        step: 0.05,
        group: 'Chuẩn 2D liên tục',
      },
      {
        kind: 'slider',
        key: 'sliceY',
        label: 'Mặt cắt điều kiện Y = y₀',
        symbolLatex: 'y_0',
        min: -1.8,
        max: 1.8,
        step: 0.1,
        group: 'Chuẩn 2D liên tục',
      },
    ],
    presets: [
      {
        id: 'rv2d-b6',
        label: 'Bảng (X, Y) Bài 6',
        params: { mode: 0, tableIdx: 1 },
      },
      {
        id: 'rv2d-pens',
        label: 'Rút 2 ruột bút bi (Bài 5)',
        params: { mode: 0, tableIdx: 0 },
      },
      {
        id: 'rv2d-bvn-pos',
        label: 'Chuẩn 2D (ρ = +0.75)',
        params: { mode: 1, rho: 0.75, sliceY: 1.0 },
      },
      {
        id: 'rv2d-bvn-neg',
        label: 'Chuẩn 2D (ρ = -0.75)',
        params: { mode: 1, rho: -0.75, sliceY: 0.6 },
      },
    ],
    defaultCamera: { pos: [7.6, 5.8, 7.6], target: [0, 0.8, 0] },
    theory: [
      {
        heading: '1. Phân phối đồng thời & Phân phối biên duyên',
        body: 'Chiếu bảng f(x, y) theo cột (tổng theo y) được biên duyên g(x), theo hàng (tổng theo x) được h(y). Hai BNN độc lập ⇔ f(x, y) = g(x)h(y) với mọi (x, y).',
        latex: 'g(x) = \\sum_y f(x,y), \\qquad h(y) = \\sum_x f(x,y)',
      },
      {
        heading: '2. Phân phối có điều kiện',
        body: 'Lát cắt qua mặt phẳng Y = y₀ sau khi chuẩn hóa bằng h(y₀) cho hàm mật độ (hoặc phân phối) có điều kiện của X khi biết Y = y₀.',
        latex: 'f(x \\mid y) = \\frac{f(x,y)}{h(y)}, \\quad h(y) > 0',
      },
      {
        heading: '3. Hiệp phương sai & Hệ số tương quan ρ',
        body: 'Hệ số tương quan chuẩn hóa nằm trong [−1, 1], đo mức độ phụ thuộc TUYẾN TÍNH giữa X và Y. Khi |ρ| = 1, X và Y phụ thuộc tuyến tính hoàn toàn.',
        latex: '-1 \\le \\rho_{XY} = \\frac{\\sigma_{XY}}{\\sigma_X \\sigma_Y} \\le 1',
      },
      {
        heading: '4. Điều kiện quan trọng (Độc lập vs Không tương quan)',
        body: 'X, Y độc lập ⇒ ρ = 0. Chiều ngược lại KHÔNG đúng nói chung: ρ = 0 chỉ nói không có liên hệ tuyến tính (vẫn có thể liên hệ phi tuyến như Y = X²).',
      },
    ],
    intuition:
      'Trong không gian 3D, nhìn từ hai bên tường sau sẽ thấy hai biểu đồ biên duyên g(x) và h(y). Ở mặt chuẩn 2 chiều, kéo ρ gần ±1 làm hình bầu dục đường mức kéo dẹt thành dải tuyến tính; cắt mặt phẳng Y = y₀ sẽ thấy đỉnh của X dịch theo đúng đường hồi quy μ_{X|y₀} = ρy₀.',
    examTip:
      'Câu hỏi lý thuyết kinh điển: "Nếu Cov(X, Y) = 0 thì X, Y có độc lập không?" — Trả lời: Chưa chắc (phản ví dụ: X đối xứng quanh 0, Y = X²).',
    workedExamples: [
      {
        id: 'prob-rv2d-ex1',
        problemStatement:
          'Từ bảng phân phối (X, Y) ở Bài 6 (X, Y ∈ {0, 1, 2}), tính Cov(X, Y) và hệ số tương quan ρ.',
        steps: [
          {
            label: 'Bước 1: Tìm kỳ vọng biên duyên μₓ, μᵧ và E(XY)',
            content: 'Cộng theo hàng được g(x) = [0,5; 0,25; 0,25]; cộng theo cột được h(y) = [0,2; 0,5; 0,3].',
            latex: '\\mu_X = 0.75, \\quad \\mu_Y = 1.1, \\quad E(XY) = 0.1(1) + 0.1(2) + 0.2(2) = 0.7',
          },
          {
            label: 'Bước 2: Tính hiệp phương sai và ρ',
            content: 'Với σₓ² = 0,6875 và σᵧ² = 0,49, ta thu được tương quan âm nhẹ.',
            latex: '\\sigma_{XY} = 0.7 - 0.75(1.1) = -0.125, \\qquad \\rho = \\frac{-0.125}{\\sqrt{0.6875 \\times 0.49}} \\approx -0.2154',
          },
        ],
        finalAnswer: 'Cov(X, Y) = −0,125 và ρ ≈ −0,2154.',
      },
    ],
    quiz: {
      question:
        'Khẳng định nào dưới đây là ĐÚNG với hai biến ngẫu nhiên bất kỳ X và Y?',
      options: [
        { id: 'a', label: 'Nếu ρ = 0 thì X và Y độc lập' },
        { id: 'b', label: 'Nếu X và Y độc lập thì Cov(X, Y) = 0' },
        { id: 'c', label: 'Hệ số tương quan có thể đạt giá trị 1,5' },
        { id: 'd', label: 'Cov(X, Y) luôn không âm' },
      ],
      correctId: 'b',
      explanation:
        'Độc lập kéo theo E(XY) = E(X)E(Y) nên Cov(X, Y) = 0. Chiều ngược lại không đúng với các quan hệ phi tuyến đối xứng (như Y = X²).',
      explanationLatex: 'X \\perp Y \\implies \\sigma_{XY}=0 \\quad (\\text{nhưng } \\sigma_{XY}=0 \\not\\Rightarrow X\\perp Y)',
    },
    legend: [
      { label: 'Xác suất đồng thời f(x, y)', color: '#7C3AED' },
      { label: 'Biên duyên g(x), h(y)', color: '#059669' },
      { label: 'Lát cắt điều kiện f(x | y₀)', color: '#D97706' },
      { label: 'Đường mức elip đồng mật độ', color: '#475569' },
    ],
    misconceptions: [
      {
        id: 'rv2d-uncorr-indep',
        title: 'ρ = 0 KHÔNG đồng nghĩa độc lập',
        wrongOptionIds: ['a'],
        wrongLabel: 'Nghĩ ρ = 0 ⇒ X, Y không có quan hệ gì',
        trueLabel: 'Đám mây parabol Y = X² có ρ = 0 nhưng phụ thuộc hoàn toàn',
        wrongFormulaLatex: '\\rho_{XY}=0 \\stackrel{\\text{sai}}{\\implies} X \\perp Y',
        trueFormulaLatex: 'Y=X^2 \\; (X\\in[-1,1]):\\; \\rho=0 \\text{ nhưng phụ thuộc!}',
        explanation:
          'Bóng ma đỏ dựng đám mây điểm parabol Y = X² đối xứng qua trục Y: hệ số tương quan tuyến tính bằng 0, nhưng biết X là biết chính xác 100% giá trị Y.',
        deltaMetricLabel: 'Tương quan tuyến tính = 0, phụ thuộc hàm số = 100%',
        recommendedParams: { mode: 1, rho: 0, sliceY: 0.5 },
      },
    ],
  },

  // ===================== 4.5 PHÂN PHỐI THÔNG DỤNG (BÀI 7) =====================
  {
    id: 'prob-distributions',
    subjectId: 'probability-stats',
    code: '4.5',
    title: 'Phân phối Nhị thức, Siêu bội & Chuẩn',
    shortTitle: 'Các phân phối',
    summary:
      'Bảng Galton 3D sinh phân phối chuẩn và so sánh trực tiếp Nhị thức B(n,p), Siêu bội H(N,n,K) cùng vùng diện tích chuẩn N(μ, σ²).',
    mainFormulaLatex: 'b(x;n,p)=C_n^x p^x q^{n-x}, \\qquad Z=\\frac{X-\\mu}{\\sigma}\\sim N(0,1)',
    formulaCaption: 'Nhị thức, Siêu bội & Chuẩn hóa Z (Bài 7)',
    estimatedMinutes: 15,
    hasAnimation: true,
    animationLabel: 'Thả bi Galton',
    defaultParams: {
      mode: 0, // 0: Nhị thức vs Siêu bội, 1: Chuẩn N(mu, sigma^2)
      n: 15,
      p: 0.4,
      Npop: 20,
      Kpop: 10,
      nHyper: 5,
      showHyper: 1,
      mu: 800,
      sigma: 40,
      aCut: 778,
      bCut: 834,
      animPhase: 0.6,
    },
    controls: [
      {
        kind: 'choice',
        key: 'mode',
        label: 'Phân phối hiển thị',
        options: [
          { value: 0, label: 'Nhị thức / Siêu bội + Galton' },
          { value: 1, label: 'Phân phối Chuẩn N(μ, σ²)' },
        ],
      },
      {
        kind: 'slider',
        key: 'n',
        label: 'Số phép thử Bernoulli n',
        symbolLatex: 'n',
        min: 5,
        max: 25,
        step: 1,
        group: 'Nhị thức B(n, p)',
      },
      {
        kind: 'slider',
        key: 'p',
        label: 'Xác suất thành công p',
        symbolLatex: 'p',
        min: 0.1,
        max: 0.9,
        step: 0.05,
        group: 'Nhị thức B(n, p)',
      },
      {
        kind: 'toggle',
        key: 'showHyper',
        label: 'Hiện đối chiếu Siêu bội H(N, n, K)',
        group: 'Siêu bội',
      },
      {
        kind: 'slider',
        key: 'Npop',
        label: 'Tổng thể N',
        symbolLatex: 'N',
        min: 10,
        max: 100,
        step: 5,
        group: 'Siêu bội',
      },
      {
        kind: 'slider',
        key: 'mu',
        label: 'Trung bình μ',
        symbolLatex: '\\mu',
        min: 20,
        max: 900,
        step: 10,
        group: 'Chuẩn N(μ, σ²)',
      },
      {
        kind: 'slider',
        key: 'sigma',
        label: 'Độ lệch chuẩn σ',
        symbolLatex: '\\sigma',
        min: 2,
        max: 80,
        step: 1,
        group: 'Chuẩn N(μ, σ²)',
      },
      {
        kind: 'slider',
        key: 'aCut',
        label: 'Cận trái a',
        symbolLatex: 'a',
        min: 0,
        max: 950,
        step: 2,
        group: 'Chuẩn N(μ, σ²)',
      },
      {
        kind: 'slider',
        key: 'bCut',
        label: 'Cận phải b',
        symbolLatex: 'b',
        min: 0,
        max: 1000,
        step: 2,
        group: 'Chuẩn N(μ, σ²)',
      },
    ],
    presets: [
      {
        id: 'bin-15-patients',
        label: '15 bệnh nhân, p=0.4 (Bài 7)',
        params: { mode: 0, n: 15, p: 0.4, showHyper: 0 },
      },
      {
        id: 'hyper-20-balls',
        label: 'H(20,5,10) vs B(5,0.5)',
        params: { mode: 0, n: 5, p: 0.5, Npop: 20, Kpop: 10, nHyper: 5, showHyper: 1 },
      },
      {
        id: 'norm-bulb-800',
        label: 'Bóng đèn N(800, 40²) (Bài 7)',
        params: { mode: 1, mu: 800, sigma: 40, aCut: 778, bCut: 834 },
      },
      {
        id: 'norm-30-5',
        label: 'Chuẩn N(30, 5²) (Bài 7)',
        params: { mode: 1, mu: 30, sigma: 5, aCut: 25, bCut: 36 },
      },
    ],
    defaultCamera: { pos: [7.4, 5.2, 8.6], target: [0, 1.3, 0] },
    theory: [
      {
        heading: '1. Nhị thức B(n, p) vs Siêu bội H(N, n, K)',
        body: 'Nhị thức áp dụng cho n phép thử độc lập (hoặc rút CÓ hoàn lại). Siêu bội áp dụng cho rút KHÔNG hoàn lại từ tổng thể hữu hạn N.',
        latex: 'E(X)=np, \\; D_{\\text{Bin}}=npq, \\qquad D_{\\text{Hyp}}=\\frac{N-n}{N-1}\\,n\\frac{K}{N}\\left(1-\\frac{K}{N}\\right)',
      },
      {
        heading: '2. Phân phối Chuẩn & Quy tắc chuẩn hóa Z',
        body: 'Mọi phân phối chuẩn N(μ, σ²) đều đưa về chuẩn tắc Z ~ N(0, 1) để tra bảng A.3 hoặc dùng bảng động Z/t/χ² ngay trên app.',
        latex: 'P(a < X < b) = \\Phi\\!\\left(\\frac{b-\\mu}{\\sigma}\\right) - \\Phi\\!\\left(\\frac{a-\\mu}{\\sigma}\\right)',
      },
      {
        heading: '3. Điều kiện xấp xỉ',
        body: 'Khi cỡ tổng thể N rất lớn so với mẫu n (thường n/N < 0,05), hệ số hiệu chỉnh tổng thể hữu hạn (N−n)/(N−1) ≈ 1 nên Siêu bội xấp xỉ tốt bằng Nhị thức.',
      },
    ],
    intuition:
      'Bảng Galton 3D cho thấy mỗi viên bi rẽ trái/phải ngẫu nhiên (Bernoulli) tích lũy dần thành hình chuông chuẩn. Khi bật đối chiếu Siêu bội với N nhỏ (N = 20), cột hổ phách nhọn hơn cột tím vì rút không hoàn lại làm giảm phương sai.',
    examTip:
      'Phân biệt kỹ "σ" (độ lệch chuẩn) và "σ²" (phương sai) trong đề bài phân phối chuẩn! Với câu hỏi "có ít nhất k", hãy lấy 1 − P(X ≤ k − 1).',
    workedExamples: [
      {
        id: 'prob-dist-ex1',
        problemStatement:
          'Tuổi thọ bóng đèn tuân theo N(800; 40²). Tính xác suất để bóng có tuổi thọ từ 778h đến 834h (Bài 7, Ví dụ 3).',
        steps: [
          {
            label: 'Bước 1: Chuẩn hóa hai đầu mút về Z',
            content: 'Áp dụng công thức z = (x − μ) / σ với μ = 800, σ = 40.',
            latex: 'z_1 = \\frac{778 - 800}{40} = -0.55, \\qquad z_2 = \\frac{834 - 800}{40} = 0.85',
          },
          {
            label: 'Bước 2: Tính hiệu tích lũy chuẩn tắc Φ',
            content: 'Tra bảng A.3: Φ(0,85) ≈ 0,8023 và Φ(−0,55) ≈ 0,2912.',
            latex: 'P(778 < X < 834) = \\Phi(0.85) - \\Phi(-0.55) \\approx 0.8023 - 0.2912 = 0.5112',
          },
        ],
        finalAnswer: 'P(778 < X < 834) ≈ 0,5112 (51,12%).',
      },
    ],
    quiz: {
      question:
        'Bệnh nhân sống sót có p = 0,4. Trong n = 15 người (Bài 7), số người sống sót trung bình E(X) và phương sai D(X) là?',
      options: [
        { id: 'a', label: 'E = 6; D = 3,6' },
        { id: 'b', label: 'E = 6; D = 6' },
        { id: 'c', label: 'E = 9; D = 3,6' },
        { id: 'd', label: 'E = 6; D = 2,4' },
      ],
      correctId: 'a',
      explanation:
        'Với X ~ B(15, 0,4): E(X) = np = 15×0,4 = 6 và D(X) = np(1−p) = 6×0,6 = 3,6.',
      explanationLatex: '\\mu = np = 6, \\qquad \\sigma^2 = npq = 15(0.4)(0.6)=3.6',
    },
    legend: [
      { label: 'Nhị thức B(n, p) / Mật độ chuẩn', color: '#7C3AED' },
      { label: 'Siêu bội H(N, n, K)', color: '#D97706' },
      { label: 'Diện tích P(a ≤ X ≤ b)', color: '#059669' },
      { label: 'Bi rơi bảng Galton', color: '#0284C7' },
    ],
    misconceptions: [
      {
        id: 'dist-bin-vs-hyper',
        title: 'Dùng Nhị thức khi rút không hoàn lại từ N nhỏ',
        wrongOptionIds: ['b'],
        wrongLabel: 'Bỏ qua hệ số hiệu chỉnh (N−n)/(N−1)',
        trueLabel: 'Phân biệt Nhị thức (có hoàn lại) vs Siêu bội (N nhỏ)',
        wrongFormulaLatex: 'D_{\\text{Hyp}} \\stackrel{\\text{sai}}{=} npq',
        trueFormulaLatex: 'D_{\\text{Hyp}} = \\frac{N-n}{N-1} npq',
        explanation:
          'Khi N = 20, n = 5, rút không hoàn lại làm phương sai giảm còn 15/19 ≈ 79% so với Nhị thức. Cột đỏ bóng ma cho thấy độ sai lệch của đỉnh xác suất.',
        deltaMetricLabel: 'Hệ số thu hẹp phương sai (N−n)/(N−1)',
        recommendedParams: { mode: 0, n: 5, p: 0.5, Npop: 20, Kpop: 10, nHyper: 5, showHyper: 1 },
      },
    ],
  },

  // ===================== 4.6 MẪU NGẪU NHIÊN & CLT (BÀI 8) =====================
  {
    id: 'prob-sampling',
    subjectId: 'probability-stats',
    code: '4.6',
    title: 'Mẫu ngẫu nhiên, CLT, Student-t & χ²',
    shortTitle: 'CLT & Student-t',
    summary:
      'Trạm lấy mẫu minh họa Định lý giới hạn trung tâm (CLT) thu hẹp bề rộng σ/√n, cùng mặt 3D theo bậc tự do ν cho phân phối t_ν và χ²_ν.',
    mainFormulaLatex: 'Z = \\frac{\\bar{X} - \\mu}{\\sigma / \\sqrt{n}} \\xrightarrow{n \\ge 30} N(0, 1), \\qquad T = \\frac{\\bar{X} - \\mu}{s / \\sqrt{n}} \\sim t(n-1)',
    formulaCaption: 'Định lý giới hạn trung tâm & thống kê Student-t (Bài 8)',
    estimatedMinutes: 14,
    hasAnimation: true,
    animationLabel: 'Tăng cỡ mẫu n',
    defaultParams: {
      mode: 0, // 0: CLT sampling station, 1: Mặt 3D Student-t vs Z, 2: Mặt 3D Chi-square
      popType: 1, // 0: Đều, 1: Lệch phải (Mũ), 2: Chuẩn
      n: 30,
      df: 8,
    },
    controls: [
      {
        kind: 'choice',
        key: 'mode',
        label: 'Mô hình 3D',
        options: [
          { value: 0, label: 'Trạm lấy mẫu CLT' },
          { value: 1, label: 'Mặt 3D Student-t vs Z' },
          { value: 2, label: 'Mặt 3D Chi-square χ²' },
        ],
      },
      {
        kind: 'choice',
        key: 'popType',
        label: 'Phân phối tổng thể gốc',
        options: [
          { value: 0, label: 'Đều U(0, 1)' },
          { value: 1, label: 'Lệch phải (Exp)' },
          { value: 2, label: 'Chuẩn N(0, 1)' },
        ],
        group: 'Trạm lấy mẫu CLT',
      },
      {
        kind: 'slider',
        key: 'n',
        label: 'Cỡ mẫu n',
        symbolLatex: 'n',
        min: 2,
        max: 80,
        step: 1,
        group: 'Trạm lấy mẫu CLT',
      },
      {
        kind: 'slider',
        key: 'df',
        label: 'Bậc tự do ν = n − 1',
        symbolLatex: '\\nu',
        min: 1,
        max: 40,
        step: 1,
        group: 'Mặt 3D t & χ²',
      },
    ],
    presets: [
      { id: 'clt-small', label: 'Tổng thể lệch, n = 4', params: { mode: 0, popType: 1, n: 4 } },
      { id: 'clt-30', label: 'Ngưỡng CLT n = 30', params: { mode: 0, popType: 1, n: 30 } },
      { id: 't-df-15', label: 'Student-t ν = 15 (Bài 8)', params: { mode: 1, df: 15 } },
      { id: 'chi-df-8', label: 'Chi-square χ² ν = 8', params: { mode: 2, df: 8 } },
    ],
    defaultCamera: { pos: [7.6, 5.2, 8.2], target: [0, 1.0, 0] },
    theory: [
      {
        heading: '1. Trung bình mẫu & phương sai mẫu hiệu chỉnh',
        body: 'Phương sai mẫu s² chia cho (n − 1) để là ước lượng không chệch của phương sai tổng thể σ².',
        latex: '\\bar{x} = \\frac{1}{n}\\sum_{i=1}^n x_i, \\qquad s^2 = \\frac{1}{n-1}\\sum_{i=1}^n (x_i - \\bar{x})^2',
      },
      {
        heading: '2. Định lý giới hạn trung tâm (CLT)',
        body: 'Dù tổng thể ban đầu lệch hay đều, khi cỡ mẫu n ≥ 30 thì phân phối của trung bình mẫu X̄ xấp xỉ chuẩn với sai số chuẩn SE = σ/√n.',
        latex: '\\bar{X} \\approx N\\!\\left(\\mu,\\, \\frac{\\sigma^2}{n}\\right) \\quad (n \\ge 30)',
      },
      {
        heading: '3. Phân phối Student-t (đuôi nặng hơn Z)',
        body: 'Khi σ chưa biết và n < 30 (tổng thể xấp xỉ chuẩn), thay σ bằng s làm thống kê T theo phân phối t với ν = n − 1 bậc tự do. Khi ν → ∞, t_ν hội tụ về Z.',
      },
    ],
    intuition:
      'Kéo thanh n từ 2 lên 50 ở tổng thể lệch phải: histogram của X̄ không chỉ tự đối xứng hóa thành hình chuông mà còn ép sát lại quanh μ với tốc độ 1/√n. Ở mặt 3D t_ν, phần "đuôi dày" cao hơn đường Z khi ν nhỏ.',
    examTip:
      'Nhớ điều kiện chọn bảng: n ≥ 30 dùng Z (bảng A.3); n < 30 và chưa biết σ dùng Student-t bậc ν = n − 1 (bảng A.4).',
    workedExamples: [
      {
        id: 'prob-samp-ex1',
        problemStatement:
          'Tìm giá trị tới hạn t_{α/2} với bậc tự do ν = 15 và mức ý nghĩa α = 0,05 (Bài 8, mục Student-t).',
        steps: [
          {
            label: 'Bước 1: Xác định diện tích đuôi phải',
            content: 'Vì đối xứng 2 phía nên mỗi đuôi mang xác suất α/2.',
            latex: '\\alpha/2 = 0.025, \\qquad \\nu = 15',
          },
          {
            label: 'Bước 2: Tra bảng A.4 (hoặc công cụ Tra bảng Z/t/χ²)',
            content: 'Đọc giao giữa dòng ν = 15 và cột P(T > t) = 0,025.',
            latex: 't_{0.025;\\,15} \\approx 2.131 \\quad (> z_{0.025}=1.960)',
          },
        ],
        finalAnswer: 't_{0,025; 15} ≈ 2,131.',
      },
    ],
    quiz: {
      question:
        'Nếu tăng cỡ mẫu n gấp 4 lần (từ 16 lên 64), sai số chuẩn σ/√n của trung bình mẫu X̄ thay đổi thế nào?',
      options: [
        { id: 'a', label: 'Giảm 4 lần' },
        { id: 'b', label: 'Giảm 2 lần' },
        { id: 'c', label: 'Tăng 2 lần' },
        { id: 'd', label: 'Không đổi' },
      ],
      correctId: 'b',
      explanation:
        'Do sai số chuẩn tỉ lệ nghịch với √n, khi n tăng 4 lần thì √n tăng 2 lần nên σ/√n giảm đúng 2 lần.',
      explanationLatex: '\\frac{\\sigma}{\\sqrt{4n}} = \\frac{1}{2}\\cdot\\frac{\\sigma}{\\sqrt{n}}',
    },
    legend: [
      { label: 'Phân phối X̄ / Mặt t_ν & χ²_ν', color: '#7C3AED' },
      { label: 'Đường chuẩn tắc Z ~ N(0, 1)', color: '#059669' },
      { label: 'Lát cắt hiện tại ν', color: '#D97706' },
      { label: 'Tổng thể gốc (mờ)', color: '#94A3B8' },
    ],
    misconceptions: [
      {
        id: 'samp-se-vs-sigma',
        title: 'Nhầm độ lệch chuẩn của X̄ là σ thay vì σ/√n',
        wrongOptionIds: ['a', 'd'],
        wrongLabel: 'Nghĩ độ rộng không giảm theo n',
        trueLabel: 'SE(X̄) = σ / √n thu hẹp theo 1/√n',
        wrongFormulaLatex: 'SE(\\bar{X}) \\stackrel{\\text{sai}}{=} \\sigma',
        trueFormulaLatex: 'SE(\\bar{X}) = \\frac{\\sigma}{\\sqrt{n}}',
        explanation:
          'Bóng ma đỏ giữ nguyên độ rộng σ của tổng thể, trong khi phân phối của trung bình mẫu X̄ thực tế co hẹp rất nhanh khi n lớn.',
        deltaMetricLabel: 'Hệ số thu hẹp thực tế = 1/√n',
        recommendedParams: { mode: 0, popType: 1, n: 36 },
      },
    ],
  },

  // ===================== 4.7 ƯỚC LƯỢNG KHOẢNG TIN CẬY (BÀI 9 & 10) =====================
  {
    id: 'prob-estimation',
    subjectId: 'probability-stats',
    code: '4.7',
    title: 'Ước lượng điểm & Khoảng tin cậy',
    shortTitle: 'Khoảng tin cậy',
    summary:
      'Thác 50 khoảng tin cậy 3D quanh tham số thật μ (hoặc p): thanh xanh bắt trúng, thanh đỏ trượt, phủ trọn 4 bài toán Bài 9 & 10.',
    mainFormulaLatex: '\\bar{x} - z_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}} < \\mu < \\bar{x} + z_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}}',
    formulaCaption: 'Khoảng tin cậy (1 − α)100% cho trung bình & tỷ lệ (Bài 9 & 10)',
    estimatedMinutes: 15,
    hasAnimation: true,
    animationLabel: 'Rút lại 50 mẫu',
    defaultParams: {
      mode: 0, // 0: 1 TB (σ biết), 1: 1 TB (t), 2: 1 Tỷ lệ (HBO), 3: Hiệu 2 TB/TL
      confLevel: 95,
      n: 35,
      seed: 1,
    },
    controls: [
      {
        kind: 'choice',
        key: 'mode',
        label: 'Dạng bài ước lượng',
        options: [
          { value: 0, label: '1 TB (σ đã biết — Z)' },
          { value: 1, label: '1 TB (n < 30 — Student-t)' },
          { value: 2, label: '1 Tỷ lệ (HBO — 340/500)' },
          { value: 3, label: 'Hiệu 2 TB (A vs B)' },
        ],
      },
      {
        kind: 'choice',
        key: 'confLevel',
        label: 'Độ tin cậy 1 − α',
        options: [
          { value: 90, label: '90%' },
          { value: 95, label: '95%' },
          { value: 99, label: '99%' },
        ],
      },
      {
        kind: 'slider',
        key: 'n',
        label: 'Cỡ mẫu n',
        symbolLatex: 'n',
        min: 7,
        max: 500,
        step: 1,
      },
      {
        kind: 'slider',
        key: 'seed',
        label: 'Bộ mẫu ngẫu nhiên',
        symbolLatex: 's',
        min: 1,
        max: 20,
        step: 1,
      },
    ],
    presets: [
      { id: 'est-zinc', label: 'Kẽm sông n=35 (Bài 9)', params: { mode: 0, confLevel: 95, n: 35 } },
      { id: 'est-t7', label: '1 TB t, n=7 (Bài 9)', params: { mode: 1, confLevel: 95, n: 7 } },
      { id: 'est-hbo', label: 'HBO 340/500 (Bài 10)', params: { mode: 2, confLevel: 95, n: 500 } },
      { id: 'est-diff', label: 'Hiệu 2 TB A & B (Bài 9)', params: { mode: 3, confLevel: 95, n: 50 } },
    ],
    defaultCamera: { pos: [7.8, 5.2, 8.8], target: [0, 1.5, 0] },
    theory: [
      {
        heading: '1. Khoảng tin cậy cho 1 trung bình (Bài 9)',
        body: 'Nếu biết σ (hoặc n ≥ 30) dùng z_{α/2}. Nếu chưa biết σ và n < 30 (tổng thể chuẩn) dùng t_{α/2; n−1}.',
        latex: '\\varepsilon = z_{\\alpha/2}\\frac{\\sigma}{\\sqrt{n}} \\quad \\text{hoặc} \\quad \\varepsilon = t_{\\alpha/2;\\,n-1}\\frac{s}{\\sqrt{n}}',
      },
      {
        heading: '2. Khoảng tin cậy cho 1 tỷ lệ & hiệu 2 tỷ lệ (Bài 10)',
        body: 'Yêu cầu cỡ mẫu lớn (n ≥ 30). Khi tìm cỡ mẫu tối thiểu chưa biết p̂, dùng chặn p̂q̂ ≤ 1/4.',
        latex: '\\hat{p} \\pm z_{\\alpha/2}\\sqrt{\\frac{\\hat{p}\\hat{q}}{n}}, \\qquad n_{\\min}=\\left[\\frac{z_{\\alpha/2}^2\\hat{p}\\hat{q}}{\\varepsilon^2}\\right]+1',
      },
      {
        heading: '3. Ý nghĩa đúng của độ tin cậy 95%',
        body: 'Tham số μ (hay p) là HẰNG SỐ cố định. 95% có nghĩa là nếu lặp lại phép lấy mẫu nhiều lần, ~95% số khoảng tin cậy dựng được sẽ chứa tham số thật.',
      },
    ],
    intuition:
      'Mỗi thanh ngang là một khoảng tin cậy từ 1 mẫu khác nhau, rơi thành thác 50 mẫu dọc theo trục đứng màu tím của tham số thật μ. Tăng độ tin cậy từ 90% lên 99% làm mọi thanh dài ra để giảm số thanh đỏ trượt.',
    examTip:
      'Đừng nhầm công thức cỡ mẫu n với làm tròn thông thường: luôn lấy phần nguyên + 1 (làm tròn LÊN) để đảm bảo sai số ≤ ε.',
    workedExamples: [
      {
        id: 'prob-est-ex1',
        problemStatement:
          'Điều tra ngẫu nhiên 500 gia đình có tivi thấy 340 gia đình dùng chương trình HBO. Tìm khoảng tin cậy 95% cho tỷ lệ p (Bài 10, Ví dụ 1).',
        steps: [
          {
            label: 'Bước 1: Ước lượng điểm p̂ và tra z_{0,025}',
            content: 'Với độ tin cậy 95%, α = 0,05 ⇒ z_{α/2} = 1,96.',
            latex: '\\hat{p} = \\frac{340}{500} = 0.68, \\qquad \\hat{q} = 0.32, \\qquad z_{0.025} = 1.96',
          },
          {
            label: 'Bước 2: Tính sai số biên ε và khoảng tin cậy',
            content: 'Áp dụng công thức tỷ lệ cỡ mẫu lớn n = 500 ≥ 30.',
            latex: '\\varepsilon = 1.96\\sqrt{\\frac{0.68\\times 0.32}{500}} \\approx 0.0409 \\implies p \\in (0.6391;\\; 0.7209)',
          },
        ],
        finalAnswer: 'Khoảng tin cậy 95%: (63,91% ; 72,09%), sai số biên ε ≈ 4,09%.',
      },
    ],
    quiz: {
      question:
        'Phát biểu nào giải thích ĐÚNG nhất về khoảng tin cậy 95% (2,4006; 2,5994) cho hàm lượng kẽm trung bình μ?',
      options: [
        { id: 'a', label: 'Có 95% xác suất μ nhảy vào bên trong khoảng này' },
        { id: 'b', label: '95% số khoảng tạo theo quy trình lấy mẫu lặp lại sẽ phủ μ thật' },
        { id: 'c', label: '95% các điểm nước sông có nồng độ kẽm nằm trong khoảng này' },
        { id: 'd', label: 'Chắc chắn μ = 2,50' },
      ],
      correctId: 'b',
      explanation:
        'Tham số tổng thể μ là hằng số cố định (đã nằm hoặc không nằm trong 1 khoảng cụ thể). Độ tin cậy 95% nói về tỷ lệ phủ dài hạn của phương pháp xây dựng khoảng.',
      explanationLatex: 'P(\\Theta_L < \\mu < \\Theta_U) = 0.95 \\quad (\\Theta_L,\\Theta_U\\text{ ngẫu nhiên})',
    },
    legend: [
      { label: 'Khoảng chứa tham số thật', color: '#059669' },
      { label: 'Khoảng bị trượt', color: '#E11D48' },
      { label: 'Trục tham số thật μ / p', color: '#7C3AED' },
    ],
    misconceptions: [
      {
        id: 'est-fixed-mu',
        title: 'Tham số μ không ngẫu nhiên — khoảng mới ngẫu nhiên',
        wrongOptionIds: ['a', 'c'],
        wrongLabel: 'Nghĩ μ dao động với xác suất 95%',
        trueLabel: 'Trục μ đứng yên, các thanh mẫu dao động quanh μ',
        wrongFormulaLatex: '\\mu \\text{ ngẫu nhiên nhảy vào } (a,b)',
        trueFormulaLatex: '\\mu \\text{ cố định};\\; (\\bar{X}-\\varepsilon, \\bar{X}+\\varepsilon)\\text{ ngẫu nhiên}',
        explanation:
          'Bóng ma đỏ mô tả sai lầm coi μ là điểm nhảy qua lại; thực tế đường tím μ thẳng đứng bất biến, chỉ các thanh xanh/đỏ chạy ngẫu nhiên theo mẫu.',
        deltaMetricLabel: 'Tỷ lệ thanh xanh tiến về 1 − α',
        recommendedParams: { mode: 0, confLevel: 95, n: 35, seed: 2 },
      },
    ],
  },

  // ===================== 4.8 KIỂM ĐỊNH GIẢ THUYẾT (BÀI 11 & 12) =====================
  {
    id: 'prob-hypothesis',
    subjectId: 'probability-stats',
    code: '4.8',
    title: 'Kiểm định giả thuyết, Lực kiểm định & p-value',
    shortTitle: 'Kiểm định H₀/H₁',
    summary:
      'Mặt 3D lực kiểm định (H₀ vs H₁ theo cỡ mẫu n), hiển thị trực quan sai lầm loại I (α đỏ), loại II (β hổ phách), cọc z_obs và p-value.',
    mainFormulaLatex: 'z = \\frac{\\hat{p} - p_0}{\\sqrt{p_0 q_0 / n}}, \\qquad \\text{Power} = 1 - \\beta',
    formulaCaption: 'Miền bác bỏ, sai lầm loại I/II & lực kiểm định (Bài 11 & 12)',
    estimatedMinutes: 16,
    hasAnimation: false,
    defaultParams: {
      testType: 1, // 0: TB (Z), 1: Tỷ lệ (Thuốc an thần), 2: TB (t)
      sided: 1, // 0: 2 phía, 1: 1 phía phải, -1: 1 phía trái
      alpha: 0.04,
      n: 100,
      effect: 0.1,
    },
    controls: [
      {
        kind: 'choice',
        key: 'testType',
        label: 'Loại kiểm định (Slide)',
        options: [
          { value: 0, label: 'Trung bình (Dây câu 8kg)' },
          { value: 1, label: 'Tỷ lệ (Thuốc an thần 60%)' },
          { value: 2, label: 'Trung bình t (Hút bụi)' },
        ],
      },
      {
        kind: 'choice',
        key: 'sided',
        label: 'Đối thuyết H₁',
        options: [
          { value: -1, label: 'Trái (<)' },
          { value: 0, label: '2 phía (≠)' },
          { value: 1, label: 'Phải (>)' },
        ],
      },
      {
        kind: 'slider',
        key: 'alpha',
        label: 'Mức ý nghĩa α',
        symbolLatex: '\\alpha',
        min: 0.01,
        max: 0.1,
        step: 0.01,
      },
      {
        kind: 'slider',
        key: 'n',
        label: 'Cỡ mẫu n',
        symbolLatex: 'n',
        min: 12,
        max: 200,
        step: 4,
      },
      {
        kind: 'slider',
        key: 'effect',
        label: 'Độ lệch chuẩn hóa (μ₁−μ₀)/σ',
        symbolLatex: '\\Delta',
        min: 0.05,
        max: 0.6,
        step: 0.05,
      },
    ],
    presets: [
      {
        id: 'hyp-sedative',
        label: 'Thuốc an thần 70/100, α=0.04 (Bài 12)',
        params: { testType: 1, sided: 1, alpha: 0.04, n: 100, effect: 0.2 },
      },
      {
        id: 'hyp-fishing',
        label: 'Dây câu μ₀=8, n=50, α=0.01 (Bài 11)',
        params: { testType: 0, sided: -1, alpha: 0.01, n: 50, effect: 0.4 },
      },
      {
        id: 'hyp-vacuum',
        label: 'Máy hút bụi n=12, α=0.05 (Bài 11)',
        params: { testType: 2, sided: -1, alpha: 0.05, n: 12, effect: 0.34 },
      },
    ],
    defaultCamera: { pos: [7.6, 5.4, 8.6], target: [0, 1.0, 0] },
    theory: [
      {
        heading: '1. Quy trình 5 bước kiểm định chuẩn (Bài 11 & 12)',
        body: '(1) Đặt H₀: θ = θ₀ và H₁ phù hợp. (2) Tính chỉ tiêu kiểm định z (hoặc t). (3) Xác định miền bác bỏ D từ α. (4) So sánh z ∈ D hay không. (5) Kết luận theo ngữ cảnh.',
      },
      {
        heading: '2. Sai lầm loại I (α), loại II (β) & Lực kiểm định',
        body: 'α = P(bác bỏ H₀ | H₀ đúng) cố định trước. β = P(chấp nhận H₀ | H₁ đúng). Tăng n là cách duy nhất đồng thời giảm cả α và β để đẩy lực kiểm định 1 − β lên cao.',
        latex: '\\alpha = P(\\text{Bác bỏ } H_0 \\mid H_0), \\qquad \\beta = P(\\text{Chấp nhận } H_0 \\mid H_1)',
      },
      {
        heading: '3. Quy tắc p-value',
        body: 'Nếu p-value < α thì bác bỏ H₀ (chấp nhận H₁). Lưu ý mẫu số của kiểm định 1 tỷ lệ luôn dùng p₀q₀ chứ KHÔNG dùng p̂q̂.',
        latex: 'z_{\\text{obs}} = \\frac{\\hat{p} - p_0}{\\sqrt{p_0 q_0 / n}}',
      },
    ],
    intuition:
      'Hai mặt 3D chạy dọc theo cỡ mẫu n: mặt tím là phân phối dưới H₀, mặt xanh là dưới H₁. Khi kéo n lớn hơn, hai ngọn núi tách xa nhau hơn, làm vùng sai lầm loại II (β màu hổ phách) thu hẹp rõ rệt và lực kiểm định (xanh lá) tăng mạnh.',
    examTip:
      'Khi đặt đối thuyết H₁: nhận định "lớn hơn/tốt hơn" → đuôi phải; "nhỏ hơn/ít hơn" → đuôi trái; "khác/như nhau" → 2 phía. Đừng dùng p̂q̂ ở mẫu số kiểm định 1 tỷ lệ!',
    workedExamples: [
      {
        id: 'prob-hyp-ex1',
        problemStatement:
          'Thuốc an thần cũ tác dụng với 60% người dùng. Thử thuốc mới trên 100 người thấy 70 người có tác dụng. Với α = 0,04, thuốc mới có tốt hơn không? (Bài 12, Ví dụ 1).',
        steps: [
          {
            label: 'Bước 1: Lập giả thuyết & tính chỉ tiêu z',
            content: 'Từ khóa "tốt hơn" dẫn đến kiểm định 1 phía phải.',
            latex: 'H_0: p = 0.60, \\quad H_1: p > 0.60, \\qquad z = \\frac{0.70 - 0.60}{\\sqrt{0.60\\times 0.40/100}} = 2.0412',
          },
          {
            label: 'Bước 2: So sánh với giá trị tới hạn z_{0,04}',
            content: 'Miền bác bỏ D = [z_{0,04}; +∞) với z_{0,04} ≈ 1,7507 (p-value ≈ 0,0206).',
            latex: 'z = 2.0412 > 1.7507 \\implies z \\in D \\text{ (Bác bỏ } H_0)',
          },
        ],
        finalAnswer: 'Đủ cơ sở (α = 4%) kết luận thuốc mới tốt hơn thuốc cũ (z = 2,0412; p ≈ 0,0206).',
      },
    ],
    quiz: {
      question:
        'Trong kiểm định tỷ lệ thuốc an thần (H₀: p = 0,60; n = 100; x = 70), nếu cố định cỡ mẫu n và giảm α từ 0,05 xuống 0,01 thì sai lầm loại II (β) thay đổi thế nào?',
      options: [
        { id: 'a', label: 'β cũng giảm theo' },
        { id: 'b', label: 'β tăng lên' },
        { id: 'c', label: 'β không đổi' },
        { id: 'd', label: 'β luôn bằng 1 − α' },
      ],
      correctId: 'b',
      explanation:
        'Với n cố định, siết α nhỏ hơn đẩy ngưỡng tới hạn ra xa về phía H₁ nên phần đuôi trái của H₁ lọt vào vùng chấp nhận H₀ lớn hơn ⇒ β tăng. Không có chuyện β = 1 − α!',
      explanationLatex: '\\alpha \\downarrow \\; (n\\text{ cố định}) \\implies z_{\\alpha}\\uparrow \\implies \\beta\\uparrow',
    },
    legend: [
      { label: 'Vùng sai lầm loại I (α)', color: '#E11D48' },
      { label: 'Vùng sai lầm loại II (β)', color: '#D97706' },
      { label: 'Lực kiểm định (1 − β)', color: '#059669' },
      { label: 'Cọc thống kê z_obs', color: '#7C3AED' },
    ],
    misconceptions: [
      {
        id: 'hyp-alpha-beta-tradeoff',
        title: 'Siết α (cố định n) làm β tăng — không phải giảm!',
        wrongOptionIds: ['a', 'd'],
        wrongLabel: 'Nghĩ α nhỏ đồng nghĩa β nhỏ (hoặc α+β=1)',
        trueLabel: 'α + β ≠ 1; muốn cả hai nhỏ phải tăng cỡ mẫu n',
        wrongFormulaLatex: '\\alpha + \\beta \\stackrel{\\text{sai}}{=} 1',
        trueFormulaLatex: '\\alpha \\downarrow \\implies \\beta \\uparrow \\quad (\\text{khi } n \\text{ cố định})',
        explanation:
          'Bóng ma đỏ tô nhầm vùng β. Hai phân phối H₀ và H₁ là hai đường cong khác nhau, nên diện tích α và β đánh đổi lẫn nhau khi giữ nguyên cỡ mẫu n.',
        deltaMetricLabel: 'Phân phối H₁ càng xa H₀ thì β càng nhỏ',
        recommendedParams: { testType: 1, sided: 1, alpha: 0.01, n: 100, effect: 0.2 },
      },
    ],
  },

  // ===================== 4.9 HỒI QUY, TƯƠNG QUAN & DỰ BÁO — CAPSTONE (BÀI 13 & 14) =====================
  {
    id: 'prob-regression',
    subjectId: 'probability-stats',
    code: '4.9',
    title: 'Hồi quy, Tương quan & Dự báo (Capstone)',
    shortTitle: 'Hồi quy OLS',
    summary:
      'Capstone liên kết ĐSTT + GT2 + XSTK trên bộ số liệu thực tế Bài 13 & 14: ô vuông phần dư eᵢ², lòng chảo SSE(a,b) và dải loa kèn CI/PI.',
    mainFormulaLatex: '\\hat{y} = a + bx, \\qquad b = \\frac{S_{xy}}{S_{xx}}, \\qquad a = \\bar{y} - b\\bar{x}',
    formulaCaption: 'Bình phương tối thiểu OLS, cực tiểu SSE(a,b) & dự báo tại x₀ (Bài 13 & 14)',
    estimatedMinutes: 18,
    hasAnimation: false,
    defaultParams: {
      mode: 0, // 0: Đường hồi quy + ô vuông phần dư, 1: Lòng chảo 3D SSE(a,b), 2: Dải loa kèn CI/PI
      showOutlier: 0,
      x0: 4.8,
      confLevel: 98,
    },
    controls: [
      {
        kind: 'choice',
        key: 'mode',
        label: 'Chế độ Capstone 3D',
        options: [
          { value: 0, label: 'Đường hồi quy & eᵢ²' },
          { value: 1, label: 'Lòng chảo SSE(a, b)' },
          { value: 2, label: 'Dải loa kèn CI vs PI' },
        ],
      },
      {
        kind: 'toggle',
        key: 'showOutlier',
        label: 'Thêm điểm ngoại lai (x=7.8, y=148)',
      },
      {
        kind: 'slider',
        key: 'x0',
        label: 'Điểm dự báo x₀ (lượng mưa)',
        symbolLatex: 'x_0',
        min: 1.5,
        max: 8.0,
        step: 0.1,
      },
      {
        kind: 'choice',
        key: 'confLevel',
        label: 'Độ tin cậy dự báo 1 − α',
        options: [
          { value: 90, label: '90%' },
          { value: 95, label: '95%' },
          { value: 98, label: '98%' },
        ],
      },
    ],
    presets: [
      {
        id: 'reg-rain-default',
        label: 'Số liệu mưa & ô nhiễm (Bài 13)',
        params: { mode: 0, showOutlier: 0, x0: 4.8, confLevel: 98 },
      },
      {
        id: 'reg-sse-bowl',
        label: 'Mặt SSE(a, b) cực tiểu (ĐSTT+GT2)',
        params: { mode: 1, showOutlier: 0 },
      },
      {
        id: 'reg-ci-pi-98',
        label: 'Dự báo x₀=4.8, 98% (Bài 14)',
        params: { mode: 2, showOutlier: 0, x0: 4.8, confLevel: 98 },
      },
      {
        id: 'reg-outlier',
        label: 'Tác động điểm ngoại lai',
        params: { mode: 0, showOutlier: 1, x0: 4.8 },
      },
    ],
    defaultCamera: { pos: [7.8, 5.6, 8.6], target: [0, 1.2, 0] },
    theory: [
      {
        heading: '1. Cực tiểu hóa bình phương tối thiểu SSE(a, b) (Bài 13)',
        body: 'Chọn (a, b) sao cho tổng diện tích các ô vuông phần dư SSE = ∑(yᵢ − a − bxᵢ)² nhỏ nhất — liên kết trực tiếp với Đạo hàm riêng (GT2) và Hệ phương trình chuẩn (ĐSTT).',
        latex: 's^2 = \\frac{SSE}{n-2} = \\frac{S_{yy} - b S_{xy}}{n-2}, \\qquad R^2 = \\frac{S_{xy}^2}{S_{xx}S_{yy}}',
      },
      {
        heading: '2. Khoảng tin cậy cho α, β & dự báo tại x₀ (Bài 14)',
        body: 'Với bậc tự do ν = n − 2, khoảng tin cậy cho trung bình μ_{Y|x₀} luôn hẹp hơn khoảng dự đoán cho một giá trị đơn lẻ y₀ (do có thêm số hạng +1 bên trong căn).',
        latex: '\\text{CI}: \\hat{y}_0 \\pm t_{\\alpha/2}s\\sqrt{\\frac{1}{n}+\\frac{(x_0-\\bar{x})^2}{S_{xx}}}, \\qquad \\text{PI}: \\hat{y}_0 \\pm t_{\\alpha/2}s\\sqrt{1+\\frac{1}{n}+\\frac{(x_0-\\bar{x})^2}{S_{xx}}}',
      },
    ],
    intuition:
      'Ở chế độ "Dải loa kèn", hãy kéo x₀ ra xa trung bình mẫu x̄ = 5,0: cả hai dải đều loe rộng hình loa kèn vì độ bất định tăng mạnh khi ngoại suy. Dải hổ phách (dự đoán y₀ đơn lẻ) luôn rộng hơn nhiều so với dải tím (ước lượng trung bình).',
    examTip:
      'Đừng quên bậc tự do trong hồi quy đơn là ν = n − 2 (không phải n − 1), và phân biệt rõ câu hỏi "giá trị trung bình μ_{Y|x₀}" (CI) với "giá trị đơn lẻ y₀" (PI).',
    workedExamples: [
      {
        id: 'prob-reg-ex1',
        problemStatement:
          'Từ bảng lượng mưa x và ô nhiễm y (n = 9 điểm, Bài 13 & 14), tìm phương trình hồi quy ŷ = a + bx và dự báo tại x₀ = 4,8.',
        steps: [
          {
            label: 'Bước 1: Tính các tổng bình phương Sₓₓ, Sᵧᵧ, Sₓᵧ',
            content: 'Với x̄ = 5,0 và ȳ = 121,5556 trên 9 cặp quan sát.',
            latex: 'S_{xx} = 19.62, \\quad S_{xy} = -114.90, \\quad S_{yy} = 770.22',
          },
          {
            label: 'Bước 2: Tìm hệ số b, a và dự báo tại x₀ = 4,8',
            content: 'Độ dốc âm phản ánh mưa càng lớn thì lượng hạt ô nhiễm càng giảm.',
            latex: 'b = \\frac{-114.90}{19.62} \\approx -5.8563, \\quad a \\approx 150.837, \\quad \\hat{y}(4.8) \\approx 122.73',
          },
        ],
        finalAnswer: 'ŷ ≈ 150,84 − 5,86x; tại x₀ = 4,8 dự báo ŷ₀ ≈ 122,73 mcg/cum (R² ≈ 87,4%).',
      },
    ],
    quiz: {
      question:
        'Tại cùng điểm x₀ = 4,8 và độ tin cậy 98% (Bài 14), khoảng dự đoán (PI) cho một ngày đơn lẻ y₀ luôn thế nào so với khoảng tin cậy (CI) cho trung bình μ_{Y|x₀}?',
      options: [
        { id: 'a', label: 'Hẹp hơn CI vì chỉ xét 1 ngày' },
        { id: 'b', label: 'Rộng hơn CI do có thêm số hạng +1 dưới căn' },
        { id: 'c', label: 'Bằng đúng CI' },
        { id: 'd', label: 'Chỉ khác nhau khi x₀ = x̄' },
      ],
      correctId: 'b',
      explanation:
        'Dự đoán 1 quan sát đơn lẻ gánh thêm nhiễu ngẫu nhiên riêng σ² nên dưới căn có thêm "+1", khiến PI luôn rộng hơn CI tại mọi giá trị x₀.',
      explanationLatex: '\\sqrt{1+\\frac{1}{n}+\\frac{(x_0-\\bar{x})^2}{S_{xx}}} > \\sqrt{\\frac{1}{n}+\\frac{(x_0-\\bar{x})^2}{S_{xx}}}',
    },
    legend: [
      { label: 'Đường hồi quy ŷ = a + bx / Lòng chảo SSE', color: '#7C3AED' },
      { label: 'Ô vuông phần dư eᵢ² / Điểm ngoại lai', color: '#E11D48' },
      { label: 'Khoảng tin cậy CI (μ_{Y|x₀})', color: '#059669' },
      { label: 'Khoảng dự đoán PI (y₀ đơn lẻ)', color: '#D97706' },
    ],
    misconceptions: [
      {
        id: 'reg-ci-vs-pi',
        title: 'Nhầm khoảng tin cậy CI với khoảng dự đoán PI',
        wrongOptionIds: ['a', 'c'],
        wrongLabel: 'Dùng công thức CI cho dự đoán một quan sát y₀',
        trueLabel: 'PI có thêm "+1" dưới dấu căn nên rộng hơn hẳn',
        wrongFormulaLatex: 'PI \\stackrel{\\text{sai}}{=} \\hat{y}_0 \\pm t s \\sqrt{\\frac{1}{n}+\\frac{(x_0-\\bar{x})^2}{S_{xx}}}',
        trueFormulaLatex: 'PI = \\hat{y}_0 \\pm t s \\sqrt{1 + \\frac{1}{n}+\\frac{(x_0-\\bar{x})^2}{S_{xx}}}',
        explanation:
          'Bóng ma đỏ minh họa sự thu hẹp quá tự tin khi bỏ số 1 dưới căn: hầu hết điểm dữ liệu thực tế rơi ra ngoài dải CI hẹp.',
        deltaMetricLabel: 'Độ lệch giữa bề rộng PI và CI rất lớn',
        recommendedParams: { mode: 2, showOutlier: 0, x0: 4.8, confLevel: 98 },
      },
    ],
  },
];
