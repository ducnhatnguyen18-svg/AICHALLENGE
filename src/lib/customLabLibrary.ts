import type { CustomLabSpec, OmniboxSamplePrompt } from '../types/customLab';

const LIBRARY_STORAGE_KEY = 'mathhelp_custom_labs_v1';
const MAX_SAVED_LABS = 30;

export const OMNIBOX_SAMPLE_PROMPTS: OmniboxSamplePrompt[] = [
  {
    id: 'sample-integral',
    label: 'Tích phân diện tích',
    shortDesc: '∫ (2x − x²) dx',
    prompt:
      'Tính diện tích hình phẳng giới hạn bởi y = 2x − x² và đường thẳng y = c·x từ x = 0 đến x = b (với c = 0.5, b = 2). Cho mình kéo b và c để xem diện tích đổi trực tiếp.',
  },
  {
    id: 'sample-matrix',
    label: 'Ma trận 3×3 bất kỳ',
    shortDesc: 'det(A) & biến hình 3D',
    prompt:
      'Cho ma trận A = [[1.5, k, 0], [0, 1, 0.4], [0.2, 0, s]]. Hãy dựng mô hình biến đổi khối hộp đơn vị theo tham số t: 0 → 1 và tính định thức |A| trực tiếp.',
  },
  {
    id: 'sample-lagrange',
    label: 'Tối ưu có điều kiện',
    shortDesc: 'Lagrange min x²+y²',
    prompt:
      'Tìm cực tiểu của f(x, y) = 0.25(x² + y²) + 0.2xy với ràng buộc đường thẳng x + y = c (mặc định c = 2). Minh họa mặt cong f, đường ràng buộc trên mặt và điểm tối ưu.',
  },
];

export function loadCustomLabs(): CustomLabSpec[] {
  try {
    const raw = window.localStorage.getItem(LIBRARY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomLabSpec =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as CustomLabSpec).id === 'string' &&
        typeof (item as CustomLabSpec).title === 'string' &&
        Boolean((item as CustomLabSpec).scene),
    );
  } catch {
    return [];
  }
}

export function saveCustomLabToStorage(lab: CustomLabSpec): CustomLabSpec[] {
  const existing = loadCustomLabs();
  const filtered = existing.filter((x) => x.id !== lab.id);
  const next = [lab, ...filtered].slice(0, MAX_SAVED_LABS);
  try {
    window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function deleteCustomLabFromStorage(id: string): CustomLabSpec[] {
  const next = loadCustomLabs().filter((x) => x.id !== id);
  try {
    window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function parseCustomLabIdFromSearch(search: string): string | null {
  try {
    const sp = new URLSearchParams(search);
    const id = sp.get('lab')?.trim();
    if (!id || !/^[a-zA-Z0-9_-]{4,40}$/.test(id)) return null;
    return id;
  } catch {
    return null;
  }
}

export function buildCustomLabShareUrl(labId: string, overrideOrigin?: string): string {
  const base = (overrideOrigin || `${window.location.origin}${window.location.pathname}`).replace(
    /\/+$/,
    '',
  );
  return `${base}/?lab=${encodeURIComponent(labId)}`;
}

export function getTopicLabel(topic: CustomLabSpec['topic']): string {
  switch (topic) {
    case 'linear-algebra':
      return 'Đại số tuyến tính';
    case 'calculus-1':
      return 'Giải tích 1';
    case 'calculus-2':
      return 'Giải tích 2';
    case 'optimization':
      return 'Tối ưu hóa';
    case 'geometry':
      return 'Hình học 3D';
    default:
      return 'Toán 3D';
  }
}

export function getTopicBadgeClass(topic: CustomLabSpec['topic']): string {
  switch (topic) {
    case 'linear-algebra':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'calculus-1':
      return 'bg-teal-50 text-teal-800 border-teal-200';
    case 'calculus-2':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'optimization':
      return 'bg-rose-50 text-rose-800 border-rose-200';
    case 'geometry':
      return 'bg-violet-50 text-violet-800 border-violet-200';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-200';
  }
}
