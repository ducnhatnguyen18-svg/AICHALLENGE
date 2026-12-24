import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import { db } from './firebase';
import type { CustomLabElement, CustomLabSpec } from '../types/customLab';

export interface GalleryCreation {
  id: string;
  authorUid: string;
  authorName: string;
  title: string;
  labSpec: CustomLabSpec;
  likeCount: number;
  remixOfId: string | null;
  createdAtMs: number;
}

export interface StudioSuggestion {
  paramKey: string;
  suggestedValue: number;
  reason: string;
}

export const GALLERY_COLLECTION = 'gallery_creations';
const LIKES_STORAGE_KEY = 'mathhelp_studio_likes_v1';

export const STUDIO_PALETTE_COLORS = [
  { hex: '#1D4ED8', label: 'Xanh lam' },
  { hex: '#0F766E', label: 'Xanh ngọc' },
  { hex: '#B45309', label: 'Hổ phách' },
  { hex: '#E11D48', label: 'Đỏ hồng' },
  { hex: '#334155', label: 'Xám đá' },
] as const;

export const ELEMENT_TYPE_LABELS: Record<CustomLabElement['type'], string> = {
  surface3d: 'Mặt cong 3D',
  parametricCurve3d: 'Đường tham số 3D',
  curve2d: 'Đường cong 2D',
  area2d: 'Miền diện tích 2D',
  revolution3d: 'Khối tròn xoay',
  contour3d: 'Đường mức',
  vector3d: 'Vectơ 3D',
  point3d: 'Điểm 3D',
  plane3d: 'Mặt phẳng',
  parallelepiped3d: 'Hình hộp',
};

export function createElementTemplate(type: CustomLabElement['type']): CustomLabElement {
  switch (type) {
    case 'surface3d':
      return {
        type: 'surface3d',
        expr: '0.6*sin(a*x)*cos(b*y)',
        opacity: 0.86,
        wireframe: true,
        contours: true,
        label: 'Mặt sóng',
      };
    case 'parametricCurve3d':
      return {
        type: 'parametricCurve3d',
        xExpr: '1.6*cos(a*t)',
        yExpr: '1.6*sin(b*t)',
        zExpr: '0.6*sin(2*t)',
        tMin: -3.14,
        tMax: 3.14,
        color: '#E11D48',
        radius: 0.04,
        label: 'Đường cong không gian',
      };
    case 'curve2d':
      return {
        type: 'curve2d',
        expr: '0.8*sin(a*x)',
        xMin: '-2.4',
        xMax: '2.4',
        color: '#0F766E',
        label: 'Đường cong y(x)',
      };
    case 'plane3d':
      return {
        type: 'plane3d',
        aExpr: '0',
        bExpr: '0',
        cExpr: '1',
        dExpr: '0',
        color: '#1D4ED8',
        opacity: 0.2,
        label: 'Mặt phẳng cắt',
      };
    case 'vector3d':
      return {
        type: 'vector3d',
        origin: ['0', '0', '0'],
        end: ['a', 'b', '1'],
        color: '#B45309',
        label: 'v',
      };
    case 'point3d':
      return {
        type: 'point3d',
        coords: ['a*0.5', 'b*0.5', '0.6'],
        color: '#E11D48',
        label: 'P',
        dropLine: true,
      };
    case 'revolution3d':
      return {
        type: 'revolution3d',
        expr: '0.35*x^2 + 0.35',
        aExpr: '-1.5',
        bExpr: '1.5',
        sweepDegExpr: '360',
        color: '#0F766E',
        opacity: 0.72,
        label: 'Khối tròn xoay',
      };
    case 'area2d':
      return {
        type: 'area2d',
        exprTop: '0.8*cos(x)+1',
        exprBottom: '0',
        aExpr: '-1.5',
        bExpr: '1.5',
        color: '#0F766E',
        opacity: 0.3,
        label: 'Miền tích phân',
      };
    case 'contour3d':
      return {
        type: 'contour3d',
        expr: 'x^2 + y^2',
        levelExpr: '1.5',
        color: '#B45309',
        onFloor: true,
        label: 'Đường mức',
      };
    case 'parallelepiped3d':
      return {
        type: 'parallelepiped3d',
        v1: ['1.2', '0', '0'],
        v2: ['0.3', '1.2', '0'],
        v3: ['0', '0.2', '1.0'],
        color: '#1D4ED8',
        opacity: 0.28,
        label: 'Hình hộp',
      };
  }
}

export function createDefaultStudioSpec(): CustomLabSpec {
  return {
    id: `studio_${Date.now().toString(36)}`,
    title: 'Bản nháp Studio',
    topic: 'calculus-2',
    summary: 'Không gian sáng tạo hình học 3D tự do.',
    problemStatement: '',
    mainFormulaLatex: 'z = 0.65\\sin(a x)\\cos(b y)',
    intuition: 'Kết hợp nhiều phần tử hình học và điều chỉnh tham số để khám phá cấu trúc không gian.',
    parameters: [
      {
        key: 'a',
        label: 'Tần số x (a)',
        symbolLatex: 'a',
        min: 0.5,
        max: 4,
        step: 0.1,
        defaultValue: 1.6,
      },
      {
        key: 'b',
        label: 'Tần số y (b)',
        symbolLatex: 'b',
        min: 0.5,
        max: 4,
        step: 0.1,
        defaultValue: 1.4,
      },
    ],
    scene: {
      mode: '3d',
      xMin: -2.4,
      xMax: 2.4,
      yMin: -2.4,
      yMax: 2.4,
      zClamp: 3.4,
      camera: { pos: [5.4, 4.2, 5.4], target: [0, 0.2, 0] },
      elements: [
        {
          type: 'surface3d',
          expr: '0.65*sin(a*x)*cos(b*y)',
          opacity: 0.86,
          wireframe: true,
          contours: true,
          label: 'Mặt sóng giao thoa',
        },
        {
          type: 'parametricCurve3d',
          xExpr: '1.8*cos(t)',
          yExpr: '1.8*sin(t)',
          zExpr: '0.65*sin(a*1.8*cos(t))*cos(b*1.8*sin(t)) + 0.04',
          tMin: 0,
          tMax: 6.28,
          color: '#E11D48',
          radius: 0.035,
          label: 'Vòng giao tuyến',
        },
      ],
    },
    metrics: [],
    legend: [],
    steps: [],
    similarExercises: [],
    createdAt: Date.now(),
    source: 'template',
  };
}

export function summarizeFormulaForTitle(spec: CustomLabSpec): string {
  const firstSurface = spec.scene.elements.find((e) => e.type === 'surface3d');
  if (firstSurface && 'expr' in firstSurface) {
    return `z = ${firstSurface.expr}`;
  }
  const firstCurve3d = spec.scene.elements.find((e) => e.type === 'parametricCurve3d');
  if (firstCurve3d && firstCurve3d.type === 'parametricCurve3d') {
    return `r(t) = (${firstCurve3d.xExpr}, ${firstCurve3d.yExpr}, ${firstCurve3d.zExpr})`;
  }
  const firstCurve2d = spec.scene.elements.find((e) => e.type === 'curve2d');
  if (firstCurve2d && firstCurve2d.type === 'curve2d') {
    return `y = ${firstCurve2d.expr}`;
  }
  return spec.mainFormulaLatex || '';
}

export function loadLikedCreationIds(): Set<string> {
  try {
    const raw = localStorage.getItem(LIKES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((v): v is string => typeof v === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export function saveLikedCreationIds(ids: Set<string>): void {
  try {
    localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // Ignore storage quota errors
  }
}

function toTimestampMs(raw: unknown): number {
  if (raw && typeof raw === 'object' && 'toMillis' in raw && typeof (raw as Timestamp).toMillis === 'function') {
    return (raw as Timestamp).toMillis();
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  return Date.now();
}

export async function listGalleryCreations(maxCount = 40): Promise<GalleryCreation[]> {
  const safeLimit = Math.max(1, Math.min(50, Math.floor(maxCount)));
  const q = query(
    collection(db, GALLERY_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(safeLimit),
  );
  const snap = await getDocs(q);
  const items: GalleryCreation[] = [];
  snap.forEach((docSnap) => {
    const data = docSnap.data();
    if (!data || typeof data !== 'object' || !data.labSpec) return;
    items.push({
      id: docSnap.id,
      authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
      authorName: typeof data.authorName === 'string' ? data.authorName : 'Tác giả ẩn danh',
      title: typeof data.title === 'string' ? data.title : 'Tác phẩm không tên',
      labSpec: data.labSpec as CustomLabSpec,
      likeCount: typeof data.likeCount === 'number' && Number.isFinite(data.likeCount) ? data.likeCount : 0,
      remixOfId: typeof data.remixOfId === 'string' ? data.remixOfId : null,
      createdAtMs: toTimestampMs(data.createdAt),
    });
  });
  return items;
}

export async function createGalleryCreation(payload: {
  authorUid: string;
  authorName: string;
  title: string;
  labSpec: CustomLabSpec;
  remixOfId: string | null;
}): Promise<GalleryCreation> {
  const cleanName = payload.authorName.trim().slice(0, 80) || 'Thành viên MathHelp';
  const cleanTitle = payload.title.trim().slice(0, 100) || 'Tác phẩm không tên';
  const cleanRemixOfId =
    payload.remixOfId && /^[a-zA-Z0-9_-]{1,128}$/.test(payload.remixOfId)
      ? payload.remixOfId
      : null;

  // Strip undefined fields so Firestore rejects nothing
  const cleanSpec = JSON.parse(
    JSON.stringify({
      ...payload.labSpec,
      title: cleanTitle,
      createdAt: Date.now(),
    }),
  ) as CustomLabSpec;

  const ref = await addDoc(collection(db, GALLERY_COLLECTION), {
    authorUid: payload.authorUid,
    authorName: cleanName,
    title: cleanTitle,
    labSpec: cleanSpec,
    likeCount: 0,
    remixOfId: cleanRemixOfId,
    createdAt: serverTimestamp(),
  });

  return {
    id: ref.id,
    authorUid: payload.authorUid,
    authorName: cleanName,
    title: cleanTitle,
    labSpec: cleanSpec,
    likeCount: 0,
    remixOfId: cleanRemixOfId,
    createdAtMs: Date.now(),
  };
}

export async function updateGalleryLikeCount(creationId: string, nextCount: number): Promise<void> {
  const safeCount = Math.max(0, Math.round(nextCount));
  await updateDoc(doc(db, GALLERY_COLLECTION, creationId), {
    likeCount: safeCount,
  });
}

export async function deleteGalleryCreation(creationId: string): Promise<void> {
  await deleteDoc(doc(db, GALLERY_COLLECTION, creationId));
}
