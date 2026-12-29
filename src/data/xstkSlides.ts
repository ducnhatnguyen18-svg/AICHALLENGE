import type { ModuleId } from '../types/math';

export interface XstkSlideItem {
  id: string;
  number: number;
  label: string;
  title: string;
  pages: number;
  pdfUrl: string;
  mappedModuleId: ModuleId;
  mappedModuleCode: string;
  summary: string;
}

export const XSTK_SLIDES: XstkSlideItem[] = [
  {
    id: 'bai-1',
    number: 1,
    label: 'Bài 1',
    title: 'Xác suất của biến cố',
    pages: 18,
    pdfUrl: '/assets/aistudio/1_1_d181cbc0.pdf',
    mappedModuleId: 'prob-events',
    mappedModuleCode: '4.1',
    summary: 'Phép thử, không gian mẫu Ω, các phép toán biến cố, quy tắc đếm, xác suất cổ điển.',
  },
  {
    id: 'bai-2',
    number: 2,
    label: 'Bài 2',
    title: 'Quy tắc xác suất',
    pages: 13,
    pdfUrl: '/assets/aistudio/2_2_f5816e83.pdf',
    mappedModuleId: 'prob-bayes',
    mappedModuleCode: '4.2',
    summary: 'Quy tắc cộng, xác suất có điều kiện, quy tắc nhân, công thức đầy đủ và Bayes.',
  },
  {
    id: 'bai-3',
    number: 3,
    label: 'Bài 3',
    title: 'Biến ngẫu nhiên một chiều',
    pages: 12,
    pdfUrl: '/assets/aistudio/3_3_3fd78fc8.pdf',
    mappedModuleId: 'prob-rv1d',
    mappedModuleCode: '4.3',
    summary: 'BNN rời rạc/liên tục, hàm xác suất PMF, hàm mật độ PDF và hàm tích lũy CDF.',
  },
  {
    id: 'bai-4',
    number: 4,
    label: 'Bài 4',
    title: 'Đặc trưng của BNN một chiều',
    pages: 11,
    pdfUrl: '/assets/aistudio/4_4_cf464db9.pdf',
    mappedModuleId: 'prob-rv1d',
    mappedModuleCode: '4.3',
    summary: 'Kỳ vọng E(X), phương sai D(X), độ lệch chuẩn σ và tính chất hàm g(X).',
  },
  {
    id: 'bai-5',
    number: 5,
    label: 'Bài 5',
    title: 'Biến ngẫu nhiên hai chiều',
    pages: 14,
    pdfUrl: '/assets/aistudio/5_5_9246daf5.pdf',
    mappedModuleId: 'prob-rv2d',
    mappedModuleCode: '4.4',
    summary: 'Phân phối đồng thời, phân phối biên duyên, có điều kiện và tính độc lập.',
  },
  {
    id: 'bai-6',
    number: 6,
    label: 'Bài 6',
    title: 'Đặc trưng của BNN hai chiều',
    pages: 10,
    pdfUrl: '/assets/aistudio/6_6_23e4965f.pdf',
    mappedModuleId: 'prob-rv2d',
    mappedModuleCode: '4.4',
    summary: 'Kỳ vọng E(XY), hiệp phương sai Cov(X,Y) và hệ số tương quan ρ.',
  },
  {
    id: 'bai-7',
    number: 7,
    label: 'Bài 7',
    title: 'Một số phân phối xác suất thường gặp',
    pages: 15,
    pdfUrl: '/assets/aistudio/7_7_9b59a8cb.pdf',
    mappedModuleId: 'prob-distributions',
    mappedModuleCode: '4.5',
    summary: 'Phân phối Nhị thức B(n,p), Siêu bội H(N,n,k), Chuẩn N(μ,σ²) và Chuẩn tắc Z.',
  },
  {
    id: 'bai-8',
    number: 8,
    label: 'Bài 8',
    title: 'Mẫu ngẫu nhiên – Một số thống kê quan trọng',
    pages: 16,
    pdfUrl: '/assets/aistudio/8_8_ca4caea6.pdf',
    mappedModuleId: 'prob-sampling',
    mappedModuleCode: '4.6',
    summary: 'Trung bình mẫu, phương sai mẫu, Định lý giới hạn trung tâm (CLT) và Student-t.',
  },
  {
    id: 'bai-9',
    number: 9,
    label: 'Bài 9',
    title: 'Bài toán ước lượng trung bình',
    pages: 20,
    pdfUrl: '/assets/aistudio/9_9_1df99672.pdf',
    mappedModuleId: 'prob-estimation',
    mappedModuleCode: '4.7',
    summary: 'Khoảng tin cậy cho μ (σ đã biết / chưa biết) và hiệu hai trung bình μ₁ − μ₂.',
  },
  {
    id: 'bai-10',
    number: 10,
    label: 'Bài 10',
    title: 'Bài toán ước lượng tỷ lệ',
    pages: 11,
    pdfUrl: '/assets/aistudio/10_10_29bb7f0e.pdf',
    mappedModuleId: 'prob-estimation',
    mappedModuleCode: '4.7',
    summary: 'Khoảng tin cậy cho tỷ lệ p, hiệu hai tỷ lệ p₁ − p₂, sai số và cỡ mẫu tối thiểu.',
  },
  {
    id: 'bai-11',
    number: 11,
    label: 'Bài 11',
    title: 'Kiểm định giả thuyết về trung bình',
    pages: 23,
    pdfUrl: '/assets/aistudio/11_11_c9b1ea03.pdf',
    mappedModuleId: 'prob-hypothesis',
    mappedModuleCode: '4.8',
    summary: 'Giả thuyết H₀/H₁, miền bác bỏ, sai lầm loại I/II, kiểm định 1 và 2 trung bình.',
  },
  {
    id: 'bai-12',
    number: 12,
    label: 'Bài 12',
    title: 'Kiểm định cho tỷ lệ',
    pages: 6,
    pdfUrl: '/assets/aistudio/12_12_92b03676.pdf',
    mappedModuleId: 'prob-hypothesis',
    mappedModuleCode: '4.8',
    summary: 'Kiểm định 1 tỷ lệ và so sánh 2 tỷ lệ cỡ mẫu lớn bằng phân phối chuẩn Z.',
  },
  {
    id: 'bai-13',
    number: 13,
    label: 'Bài 13',
    title: 'Hồi quy và tương quan tuyến tính',
    pages: 9,
    pdfUrl: '/assets/aistudio/13_13_9afbd7ee.pdf',
    mappedModuleId: 'prob-regression',
    mappedModuleCode: '4.9',
    summary: 'Mô hình tuyến tính đơn ŷ = a + bx, bình phương tối thiểu SSE, ước lượng s².',
  },
  {
    id: 'bai-14',
    number: 14,
    label: 'Bài 14',
    title: 'Khoảng tin cậy cho hệ số hồi quy – Dự báo',
    pages: 5,
    pdfUrl: '/assets/aistudio/14_14_613ca3ae.pdf',
    mappedModuleId: 'prob-regression',
    mappedModuleCode: '4.9',
    summary: 'KTC cho α, β, KTC cho giá trị trung bình μ_{Y|x₀} và khoảng dự báo cho y₀.',
  },
];

export function getSlidesForModule(moduleId: ModuleId): XstkSlideItem[] {
  return XSTK_SLIDES.filter((s) => s.mappedModuleId === moduleId);
}

export function getSlideButtonLabel(moduleId: ModuleId): string | null {
  const slides = getSlidesForModule(moduleId);
  if (slides.length === 0) return null;
  if (slides.length === 1) return `Slide gốc (${slides[0].label})`;
  return `Slide gốc (Bài ${slides[0].number}–${slides[slides.length - 1].number})`;
}
