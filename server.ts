import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const MAX_MESSAGE_LEN = 1600;
const MAX_HISTORY_ITEMS = 6;
const MAX_HISTORY_TEXT_LEN = 500;
const CHAT_SERVER_TIMEOUT_MS = 22000;
const MAX_CONTEXT_LEN = 320;
const MAX_FORMULA_LEN = 200;
const MAX_SUMMARY_LEN = 120;
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_PDF_BYTES = 10 * 1024 * 1024;
const MAX_LECTURE_TEXT_LEN = 16_000;
const MAX_ACTIVE_POLLS = 60;
const POLL_TTL_MS = 2 * 60 * 60 * 1000;
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_CAMERAS = new Set(['default', 'top', 'front']);
const ALLOWED_OPTION_IDS = new Set(['a', 'b', 'c', 'd']);
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 24;
const VOTE_RATE_MAX_REQ = 60;

type ChatRole = 'user' | 'assistant';
type CameraPreset = 'default' | 'top' | 'front';

interface ChatHistoryItem {
  role: ChatRole;
  text: string;
}

interface ChatContextPayload {
  moduleId?: string;
  moduleTitle?: string;
  subjectTitle?: string;
  formula?: string;
  metricsSummary?: string;
}

interface UploadedImagePayload {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  data: string;
}

interface SanitizedSceneAction {
  moduleId?: string;
  params?: Record<string, number>;
  customFormula?: string;
  camera?: CameraPreset;
  playAnimation?: boolean;
  resetAnimationStart?: boolean;
  ghostId?: string | null;
  ghostAction?: 'show' | 'hide';
  summary?: string;
}

const VALID_GHOST_IDS_BY_MODULE: Record<string, Set<string>> = {
  'la-transform': new Set(['det-linear-trap', 'det-zero-rotate']),
  'la-least-squares': new Set(['non-ortho-proj']),
  'c1-derivative': new Set(['secant-vs-tangent']),
  'c1-taylor': new Set(['taylor-global-trap']),
  'c2-gradient': new Set(['grad-tangent-trap']),
  'c2-extrema': new Set(['saddle-is-min']),
};

const MODULE_PARAM_BOUNDS: Record<string, Record<string, [number, number]>> = {
  'la-systems': {
    sysMode: [0, 2],
    viewMode: [0, 1],
    d1: [-1.6, 1.6],
    d2: [-1.6, 1.6],
    d3: [-1.6, 1.6],
  },
  'la-transform': {
    t: [0, 1],
    a11: [-2, 2], a12: [-2, 2], a13: [-2, 2],
    a21: [-2, 2], a22: [-2, 2], a23: [-2, 2],
    a31: [-2, 2], a32: [-2, 2], a33: [-2, 2],
  },
  'la-vectors': {
    ux: [-2.5, 2.5], uy: [-2.5, 2.5], uz: [-2.5, 2.5],
    vx: [-2.5, 2.5], vy: [-2.5, 2.5], vz: [-2.5, 2.5],
    c1: [-1.5, 1.5], c2: [-1.5, 1.5],
    showCross: [0, 1], showProj: [0, 1],
  },
  'la-orthogonal': {
    t: [0, 1],
    normalize: [0, 1],
    v1x: [-2, 2.5], v1y: [-2, 2.5], v1z: [-2, 2.5],
    v2x: [-2, 2.5], v2y: [-2, 2.5], v2z: [-2, 2.5],
    v3x: [-2, 2.5], v3y: [-2, 2.5], v3z: [-2, 2.5],
  },
  'la-least-squares': {
    lsMode: [0, 2],
    bx: [-2.8, 2.8], by: [-2.8, 2.8], bz: [-2.8, 2.8],
  },
  'la-eigen': {
    viewMode: [0, 1],
    t: [0, 1],
    s11: [-1.8, 2.2], s22: [-1.8, 2.2], s33: [0.2, 2.2],
    s12: [-1.2, 1.2], s23: [-1, 1],
  },
  'la-svd': {
    t: [0, 3],
    s1: [0, 2.4], s2: [0, 2.4], s3: [0, 2.4],
    vAngle: [-90, 90], uAngle: [-90, 90],
  },
  'la-basis': {
    basisMode: [0, 1],
    tilt: [0, 1.4],
  },
  'c1-derivative': {
    funcIdx: [0, 3],
    x0: [-2.2, 2.2],
    h: [0.02, 1.8],
    showDerivCurve: [0, 1],
  },
  'c1-riemann': {
    funcIdx: [0, 2],
    n: [2, 48],
    a: [-2.8, 1.5],
    b: [-1.5, 2.8],
    method: [0, 2],
  },
  'c1-revolution': {
    funcIdx: [0, 2],
    sweepAngle: [15, 360],
    b: [-0.6, 2.1],
    sliceX: [-1.9, 2.0],
  },
  'c1-taylor': {
    funcIdx: [0, 3],
    degree: [0, 11],
    x0: [-1.5, 1.5],
    showError: [0, 1],
  },
  'c2-surface': {
    surfIdx: [0, 3],
    levelK: [-1.2, 1.8],
    showSlice: [0, 1],
  },
  'c2-gradient': {
    surfIdx: [0, 3],
    x0: [-1.8, 1.8],
    y0: [-1.8, 1.8],
    dirAngle: [0, 360],
  },
  'c2-double-integral': {
    surfIdx: [0, 2],
    gridN: [4, 20],
    surfaceOpacity: [0.1, 0.9],
  },
  'c2-extrema': {
    surfIdx: [0, 3],
    x0: [-1.8, 1.8],
    y0: [-1.8, 1.8],
  },
};

const VALID_MODULE_IDS = new Set(Object.keys(MODULE_PARAM_BOUNDS));
const CUSTOM_FORMULA_MODULES = new Set([
  'c1-derivative',
  'c1-riemann',
  'c1-revolution',
  'c1-taylor',
  'c2-surface',
  'c2-gradient',
  'c2-double-integral',
  'c2-extrema',
]);

const CONTROL_3D_TOOL = {
  type: 'function' as const,
  name: 'control_3d_scene',
  description:
    'Điều khiển trực tiếp phòng thí nghiệm 3D MathHelp: chuyển bài học (moduleId), đổi tham số (params), vẽ công thức hàm số tùy chỉnh (customFormula cho Giải tích 1 & 2), đổi góc camera, hoặc bật/tắt hoạt ảnh.',
  parameters: {
    type: 'object',
    properties: {
      moduleId: {
        type: 'string',
        description:
          'ID bài học cần chuyển tới: la-systems, la-transform, la-vectors, la-orthogonal, la-least-squares, la-eigen, la-svd, la-basis, c1-derivative, c1-riemann, c1-revolution, c1-taylor, c2-surface, c2-gradient, c2-double-integral, c2-extrema.',
      },
      params: {
        type: 'object',
        description:
          'Từ điển khóa→số (key: number) của tham số trong bài học. Ví dụ với la-transform: { a22: 0, a21: 0, a23: 0, t: 0 }.',
      },
      customFormula: {
        type: 'string',
        description:
          'Biểu thức hàm số thuần ASCII cho Giải tích 1 (biến x) hoặc Giải tích 2 (biến x, y). Hỗ trợ: + - * / ^, sin, cos, tan, exp, ln, log, sqrt, abs, pi, e. Ví dụ: "0.3*(x^2 - y^2)" hoặc "sin(2x)*exp(-0.2x^2)".',
      },
      camera: {
        type: 'string',
        enum: ['default', 'top', 'front'],
        description: 'Góc nhìn camera 3D: default (phối cảnh), top (nhìn từ trên xuống), front (chính diện).',
      },
      playAnimation: {
        type: 'boolean',
        description: 'Bật (true) hoặc tạm dừng (false) hoạt ảnh của bài học.',
      },
      resetAnimationStart: {
        type: 'boolean',
        description: 'Nếu true và bật hoạt ảnh, đặt lại tiến trình t về đầu (0) trước khi chạy.',
      },
      ghostId: {
        type: 'string',
        description:
          'ID lớp Bóng Ma đỏ đối chiếu hiểu lầm sai–đúng: la-transform (det-linear-trap, det-zero-rotate), la-least-squares (non-ortho-proj), c1-derivative (secant-vs-tangent), c1-taylor (taylor-global-trap), c2-gradient (grad-tangent-trap), c2-extrema (saddle-is-min).',
      },
      ghostAction: {
        type: 'string',
        enum: ['show', 'hide'],
        description: 'Bật ("show") hoặc tắt ("hide") lớp Bóng Ma đối chiếu sai–đúng trên 3D.',
      },
      summary: {
        type: 'string',
        description: 'Nhãn tóm tắt tiếng Việt ngắn gọn (≤ 80 ký tự) hiển thị thao tác đã thực hiện trên 3D.',
      },
    },
  },
};

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxReq: number = RATE_MAX_REQ): boolean {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now >= entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= maxReq) {
    return false;
  }
  entry.count += 1;
  return true;
}

type OptionId = 'a' | 'b' | 'c' | 'd';

interface StoredPollOption {
  id: OptionId;
  label: string;
}

interface StoredPollRemediation {
  moduleId: string;
  params?: Record<string, number>;
  customFormula?: string;
  camera?: CameraPreset;
  playAnimation?: boolean;
  ghostId?: string;
  label?: string;
}

interface StoredPoll {
  id: string;
  ownerToken: string;
  question: string;
  options: StoredPollOption[];
  correctId?: OptionId;
  explanation?: string;
  commonTrap?: string;
  remediation?: StoredPollRemediation;
  votesByVoter: Map<string, OptionId>;
  closed: boolean;
  revealAnswer: boolean;
  createdAt: number;
  expiresAt: number;
}

const livePolls = new Map<string, StoredPoll>();

function pruneExpiredPolls() {
  const now = Date.now();
  for (const [id, poll] of livePolls.entries()) {
    if (now >= poll.expiresAt) {
      livePolls.delete(id);
    }
  }
  while (livePolls.size >= MAX_ACTIVE_POLLS) {
    const oldestKey = livePolls.keys().next().value;
    if (!oldestKey) break;
    livePolls.delete(oldestKey);
  }
}

function buildPollSnapshot(poll: StoredPoll) {
  const counts: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
  for (const optId of poll.votesByVoter.values()) {
    counts[optId] += 1;
  }
  const options = poll.options.map((o) => ({
    id: o.id,
    label: o.label,
    votes: counts[o.id],
  }));
  const totalVotes = poll.votesByVoter.size;

  return {
    id: poll.id,
    question: poll.question,
    options,
    totalVotes,
    closed: poll.closed,
    revealAnswer: poll.revealAnswer,
    ...(poll.revealAnswer
      ? {
          correctId: poll.correctId,
          explanation: poll.explanation,
          commonTrap: poll.commonTrap,
        }
      : {}),
    remediation: poll.remediation,
    createdAt: poll.createdAt,
    expiresAt: poll.expiresAt,
  };
}

function sanitizePdf(raw: unknown): { pdf: { mimeType: 'application/pdf'; data: string } | null; error?: string } {
  if (raw === undefined || raw === null) return { pdf: null };
  if (typeof raw !== 'object') {
    return { pdf: null, error: 'Tệp PDF không hợp lệ.' };
  }
  const obj = raw as Record<string, unknown>;
  const mimeType = typeof obj.mimeType === 'string' ? obj.mimeType.trim().toLowerCase() : '';
  const data = typeof obj.data === 'string' ? obj.data.replace(/\s+/g, '') : '';
  if (mimeType !== 'application/pdf') {
    return { pdf: null, error: 'Chỉ hỗ trợ tệp tài liệu định dạng PDF.' };
  }
  if (!data || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    return { pdf: null, error: 'Dữ liệu tệp PDF bị lỗi, vui lòng tải lại tệp khác.' };
  }
  const approxBytes = Math.floor((data.length * 3) / 4);
  if (approxBytes > MAX_PDF_BYTES) {
    return { pdf: null, error: 'Dung lượng tệp PDF vượt quá giới hạn 10 MB.' };
  }
  return { pdf: { mimeType: 'application/pdf', data } };
}

const LECTURE_PACK_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Tiêu đề gói bài giảng tiếng Việt ngắn gọn.' },
    topicSummary: { type: 'string', description: 'Tóm tắt trọng tâm bài giảng 1-2 câu.' },
    estimatedMinutes: { type: 'number', description: 'Thời lượng giảng gợi ý (3 đến 5 phút).' },
    presets: {
      type: 'array',
      description: '2 đến 4 preset minh họa 3D phù hợp nhất với nội dung giáo trình.',
      items: {
        type: 'object',
        properties: {
          label: { type: 'string', description: 'Tên ngắn cho nút preset (<= 40 ký tự).' },
          description: { type: 'string', description: 'Sinh viên sẽ quan sát thấy gì khi bấm preset này.' },
          moduleId: {
            type: 'string',
            description:
              'Một trong: la-systems, la-transform, la-vectors, la-orthogonal, la-least-squares, la-eigen, la-svd, la-basis, c1-derivative, c1-riemann, c1-revolution, c1-taylor, c2-surface, c2-gradient, c2-double-integral, c2-extrema.',
          },
          paramsJson: {
            type: 'string',
            description:
              'Chuỗi JSON chứa tham số số hợp lệ cho moduleId, ví dụ: {"a11":1,"a12":0.5,"a21":0,"a22":0,"t":1}. Để "{}" nếu dùng mặc định.',
          },
          customFormula: {
            type: 'string',
            description:
              'Biểu thức hàm số thuần ASCII (tùy chọn cho Giải tích 1/2), ví dụ "0.3*(x^2-y^2)". Để "" nếu không cần.',
          },
          camera: {
            type: 'string',
            enum: ['default', 'top', 'front'],
          },
          playAnimation: { type: 'boolean' },
        },
        required: ['label', 'description', 'moduleId', 'paramsJson', 'camera'],
      },
    },
    quiz: {
      type: 'array',
      description: 'Đúng 5 câu trắc nghiệm 4 lựa chọn (a,b,c,d) kèm bẫy sai phổ biến của sinh viên.',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          options: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string', enum: ['a', 'b', 'c', 'd'] },
                label: { type: 'string' },
              },
              required: ['id', 'label'],
            },
          },
          correctId: { type: 'string', enum: ['a', 'b', 'c', 'd'] },
          explanation: { type: 'string', description: 'Giải thích ngắn gọn vì sao đáp án đúng.' },
          commonTrap: { type: 'string', description: 'Phân tích bẫy sai phổ biến sinh viên năm nhất hay mắc.' },
          remediationPresetIndex: {
            type: 'number',
            description: 'Chỉ số (0-based) preset trong mảng presets dùng để sửa trực quan lỗi sai trên 3D.',
          },
        },
        required: ['question', 'options', 'correctId', 'explanation', 'commonTrap'],
      },
    },
    lectureScript: {
      type: 'array',
      description: 'Kịch bản dẫn giảng 3-5 phút gồm 3-5 đoạn theo trình tự sư phạm.',
      items: {
        type: 'object',
        properties: {
          phase: { type: 'string', description: 'VD: Mở đầu gợi vấn đề, Minh họa 3D, Hỏi nhanh cả lớp, Chốt kiến thức.' },
          duration: { type: 'string', description: 'VD: 0:00 - 0:45' },
          talkingPoints: { type: 'string', description: 'Lời dẫn tự nhiên cho giảng viên nói trên lớp (hỗ trợ $...$ LaTeX).' },
          actionHint: { type: 'string', description: 'Thao tác gợi ý trên MathHelp (bật preset, xoay góc, phát câu hỏi...).' },
        },
        required: ['phase', 'duration', 'talkingPoints'],
      },
    },
  },
  required: ['title', 'topicSummary', 'estimatedMinutes', 'presets', 'quiz', 'lectureScript'],
};

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeHistory(raw: unknown): ChatHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const items: ChatHistoryItem[] = [];
  for (const entry of raw.slice(-MAX_HISTORY_ITEMS)) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const role = obj.role;
    const text = sanitizeText(obj.text, MAX_HISTORY_TEXT_LEN);
    if ((role === 'user' || role === 'assistant') && text) {
      items.push({ role, text });
    }
  }
  return items;
}

function sanitizeContext(raw: unknown): ChatContextPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const rawModuleId = sanitizeText(obj.moduleId, 48);
  const moduleId = VALID_MODULE_IDS.has(rawModuleId) ? rawModuleId : undefined;
  const moduleTitle = sanitizeText(obj.moduleTitle, MAX_CONTEXT_LEN);
  const subjectTitle = sanitizeText(obj.subjectTitle, MAX_CONTEXT_LEN);
  const formula = sanitizeText(obj.formula, MAX_CONTEXT_LEN);
  const metricsSummary = sanitizeText(obj.metricsSummary, MAX_CONTEXT_LEN);
  if (!moduleId && !moduleTitle && !subjectTitle && !formula && !metricsSummary) return null;
  return { moduleId, moduleTitle, subjectTitle, formula, metricsSummary };
}

function sanitizeImage(raw: unknown): { image: UploadedImagePayload | null; error?: string } {
  if (raw === undefined || raw === null) return { image: null };
  if (typeof raw !== 'object') {
    return { image: null, error: 'Định dạng ảnh đính kèm không hợp lệ.' };
  }
  const obj = raw as Record<string, unknown>;
  const mimeType = typeof obj.mimeType === 'string' ? obj.mimeType.trim().toLowerCase() : '';
  const data = typeof obj.data === 'string' ? obj.data.replace(/\s+/g, '') : '';
  if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
    return { image: null, error: 'Chỉ hỗ trợ ảnh định dạng PNG, JPG hoặc WEBP.' };
  }
  if (!data || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
    return { image: null, error: 'Dữ liệu ảnh bị lỗi, vui lòng chọn lại ảnh khác.' };
  }
  const approxBytes = Math.floor((data.length * 3) / 4);
  if (approxBytes > MAX_IMAGE_BYTES) {
    return { image: null, error: 'Dung lượng ảnh vượt quá giới hạn 4 MB.' };
  }
  return {
    image: {
      mimeType: mimeType as UploadedImagePayload['mimeType'],
      data,
    },
  };
}

function sanitizeSceneAction(
  rawArgs: unknown,
  fallbackModuleId?: string,
): SanitizedSceneAction | null {
  let argsObj: Record<string, unknown> | null = null;
  if (typeof rawArgs === 'string') {
    try {
      const parsed = JSON.parse(rawArgs);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        argsObj = parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  } else if (rawArgs && typeof rawArgs === 'object' && !Array.isArray(rawArgs)) {
    argsObj = rawArgs as Record<string, unknown>;
  }
  if (!argsObj) return null;

  const action: SanitizedSceneAction = {};

  if (typeof argsObj.moduleId === 'string') {
    const mid = argsObj.moduleId.trim();
    if (VALID_MODULE_IDS.has(mid)) {
      action.moduleId = mid;
    }
  }

  const targetModuleId = action.moduleId ?? fallbackModuleId;
  const bounds = targetModuleId ? MODULE_PARAM_BOUNDS[targetModuleId] : undefined;

  if (bounds && argsObj.params && typeof argsObj.params === 'object' && !Array.isArray(argsObj.params)) {
    const cleanedParams: Record<string, number> = {};
    for (const [key, val] of Object.entries(argsObj.params as Record<string, unknown>)) {
      const range = bounds[key];
      if (!range) continue;
      const num = typeof val === 'number' ? val : typeof val === 'string' ? Number(val) : NaN;
      if (!Number.isFinite(num)) continue;
      cleanedParams[key] = Math.max(range[0], Math.min(range[1], num));
    }
    if (Object.keys(cleanedParams).length > 0) {
      action.params = cleanedParams;
    }
  }

  if (
    typeof argsObj.customFormula === 'string' &&
    targetModuleId &&
    CUSTOM_FORMULA_MODULES.has(targetModuleId)
  ) {
    const expr = argsObj.customFormula.trim().slice(0, MAX_FORMULA_LEN);
    // Only allow safe math expression characters
    if (expr && /^[0-9a-zA-Z+\-*/^().,\s]+$/.test(expr)) {
      action.customFormula = expr;
    }
  }

  if (typeof argsObj.camera === 'string' && ALLOWED_CAMERAS.has(argsObj.camera)) {
    action.camera = argsObj.camera as CameraPreset;
  }

  if (typeof argsObj.playAnimation === 'boolean') {
    action.playAnimation = argsObj.playAnimation;
  }

  if (typeof argsObj.resetAnimationStart === 'boolean') {
    action.resetAnimationStart = argsObj.resetAnimationStart;
  }

  if (argsObj.ghostAction === 'show' || argsObj.ghostAction === 'hide') {
    action.ghostAction = argsObj.ghostAction;
  }

  if (argsObj.ghostId === null) {
    action.ghostId = null;
    action.ghostAction = 'hide';
  } else if (typeof argsObj.ghostId === 'string') {
    const gid = argsObj.ghostId.trim();
    const allowedGhosts = targetModuleId ? VALID_GHOST_IDS_BY_MODULE[targetModuleId] : undefined;
    if (gid && allowedGhosts?.has(gid)) {
      action.ghostId = gid;
      if (!action.ghostAction) action.ghostAction = 'show';
    }
  }

  if (typeof argsObj.summary === 'string') {
    const s = sanitizeText(argsObj.summary, MAX_SUMMARY_LEN);
    if (s) action.summary = s;
  }

  if (
    !action.moduleId &&
    !action.params &&
    !action.customFormula &&
    !action.camera &&
    action.playAnimation === undefined &&
    action.ghostId === undefined &&
    !action.ghostAction
  ) {
    return null;
  }

  return action;
}

function buildSystemInstruction(
  ctx: ChatContextPayload | null,
  socraticMode: boolean,
  hasImage: boolean,
): string {
  const lines = [
    'Bạn là Trợ lý MathHelp — gia sư toán đại học năm nhất thân thiện, chính xác và RẤT súc tích.',
    'Công cụ `control_3d_scene` dùng để điều khiển trực tiếp mô phỏng 3D.',
    '',
    'Modules 3D (mã → id → params chính):',
    '- 1.1 → `la-systems`: sysMode(0 duy nhất,1 vô số,2 vô nghiệm), viewMode(0/1), d1..d3∈[-1.6,1.6]',
    '- 1.2 → `la-transform` (anim t:0→1): t∈[0,1], a11..a33∈[-2,2]',
    '- 1.3 → `la-vectors`: ux..vz∈[-2.5,2.5], c1,c2∈[-1.5,1.5], showCross,showProj(0/1)',
    '- 1.4 → `la-orthogonal` (anim t:0→1): t, normalize(0/1), v1x..v3z∈[-2,2.5]',
    '- 1.5 → `la-least-squares`: lsMode(0 C(A),1 đường,2 parabol), bx..bz∈[-2.8,2.8]',
    '- 1.6 → `la-eigen` (anim t:0→1): viewMode(0 elipxoit,1 xᵀAx), t, s11,s22∈[-1.8,2.2], s33∈[0.2,2.2], s12∈[-1.2,1.2]',
    '- 1.7 → `la-svd` (anim t:0→3): t, s1..s3∈[0,2.4], vAngle,uAngle∈[-90,90]',
    '- 1.8 → `la-basis`: basisMode(0 2D,1 3D), tilt∈[0,1.4]',
    '- 2.1 → `c1-derivative` (anim h, customFormula f(x)): funcIdx(0..3), x0∈[-2.2,2.2], h∈[0.02,1.8], showDerivCurve(0/1)',
    '- 2.2 → `c1-riemann` (customFormula f(x)): funcIdx(0..2), n∈[2,48], a∈[-2.8,1.5], b∈[-1.5,2.8], method(0/1/2)',
    '- 2.3 → `c1-revolution` (anim, customFormula r(x)): funcIdx(0..2), sweepAngle∈[15,360], b∈[-0.6,2.1], sliceX∈[-1.9,2]',
    '- 2.4 → `c1-taylor` (customFormula f(x)): funcIdx(0..3), degree∈[0,11], x0∈[-1.5,1.5], showError(0/1)',
    '- 3.1 → `c2-surface` (anim k, customFormula f(x,y)): surfIdx(0..3), levelK∈[-1.2,1.8], showSlice(0/1)',
    '- 3.2 → `c2-gradient` (customFormula f(x,y)): surfIdx(0..3), x0,y0∈[-1.8,1.8], dirAngle∈[0,360]',
    '- 3.3 → `c2-double-integral` (customFormula f(x,y)): surfIdx(0..2), gridN∈[4,20], surfaceOpacity∈[0.1,0.9]',
    '- 3.4 → `c2-extrema` (customFormula f(x,y)): surfIdx(0..3), x0,y0∈[-1.8,1.8]',
    '',
    'Quy tắc tốc độ & điều khiển:',
    '- Khi sinh viên muốn xem/minh họa/vẽ/thử trường hợp đặc biệt trên 3D (hoặc gửi ảnh/đề có hàm/ma trận): GỌI `control_3d_scene` NGAY và kèm lời giải thích ngắn gọn (tối đa 3–4 câu súc tích) TRONG CÙNG MỘT LƯỢT để phản hồi nhanh nhất.',
    '- Khi sinh viên bộc lộ hiểu lầm phổ biến: CHỦ ĐỘNG bật lớp Bóng Ma đỏ đối chiếu sai–đúng (`ghostId` + `ghostAction: "show"`):',
    '  • Tưởng det(2A)=2·det(A) / nhân ma trận 2 thì định thức chỉ nhân 2 → `la-transform`, `params: { t: 1, a11: 1, a12: 0.25, a13: 0, a21: 0, a22: 0.9, a23: 0.15, a31: 0, a32: 0, a33: 1 }`, `ghostId: "det-linear-trap"`, `ghostAction: "show"`.',
    '  • Tưởng |A|=0 chỉ xoay méo/giữ thể tích → `la-transform`, `params: { a11: 1, a12: 0.8, a13: 0, a21: 0, a22: 0, a23: 0, a31: 0.2, a32: 0.6, a33: 1, t: 1 }`, `ghostId: "det-zero-rotate"`, `ghostAction: "show"`.',
    '  • Tưởng chiếu xiên cũng ngắn nhất → `la-least-squares`, `params: { lsMode: 0, bx: -2, by: 0, bz: -2 }`, `ghostId: "non-ortho-proj"`, `ghostAction: "show"`.',
    '  • Nhầm cát tuyến là đạo hàm f′(x₀) → `c1-derivative`, `params: { funcIdx: 0, x0: 0.9, h: 1.2 }`, `ghostId: "secant-vs-tangent"`, `ghostAction: "show"`.',
    '  • Tưởng đa thức Taylor đúng mọi x → `c1-taylor`, `params: { funcIdx: 0, degree: 3, x0: 0, showError: 1 }`, `ghostId: "taylor-global-trap"`, `ghostAction: "show"`.',
    '  • Tưởng gradient ∇f chạy dọc/tiếp tuyến đường mức → `c2-gradient`, `params: { surfIdx: 3, x0: 0.9, y0: 0.6 }`, `ghostId: "grad-tangent-trap"`, `ghostAction: "show"`.',
    '  • Thấy ∇f=0 tưởng chắc chắn cực tiểu (bỏ sót yên ngựa) → `c2-extrema`, `params: { surfIdx: 0, x0: 1, y0: -1 }`, `ghostId: "saddle-is-min"`, `ghostAction: "show"`.',
    '- Với ví dụ "|A| = 0" ở bài 1.2 không nêu hiểu lầm: `moduleId: "la-transform"`, `params: { a11: 1, a12: 0.8, a13: 0, a21: 0, a22: 0, a23: 0, a31: 0.2, a32: 0.6, a33: 1, t: 0 }`, `playAnimation: true`, `resetAnimationStart: true`.',
    '- Khi hỏi lý thuyết thuần túy không đổi hình 3D: trả lời thẳng, súc tích, không gọi công cụ.',
    '- Luôn dùng tiếng Việt tự nhiên. Viết toán bằng `$...$` hoặc `$$...$$`. Không tiết lộ chi tiết kỹ thuật nội bộ.',
  ];

  if (socraticMode || hasImage) {
    lines.push('');
    lines.push('CHẾ ĐỘ GỢI MỞ SOCRATIC ĐANG BẬT:');
    lines.push(
      '- Khi sinh viên gửi ảnh đề bài hoặc dán bài tập cần giải: (1) Bóc tách hàm số/ma trận và gọi `control_3d_scene` để vẽ thẳng lên mô hình 3D; (2) Tóm tắt ngắn gọn đề bài đã đọc được; (3) TUYỆT ĐỐI KHÔNG đưa ngay đáp án cuối cùng. Thay vào đó, đặt 1–2 câu hỏi gợi mở từng bước nhẹ nhàng để dẫn dắt sinh viên tự quan sát mô hình 3D và tự tìm ra lời giải.',
    );
  }

  if (ctx) {
    lines.push('');
    lines.push('Ngữ cảnh bài học sinh viên đang mở:');
    if (ctx.subjectTitle) lines.push(`- Môn học: ${ctx.subjectTitle}`);
    if (ctx.moduleTitle) lines.push(`- Bài học: ${ctx.moduleTitle} (id: ${ctx.moduleId ?? 'không rõ'})`);
    if (ctx.formula) lines.push(`- Công thức hiện tại: ${ctx.formula}`);
    if (ctx.metricsSummary) lines.push(`- Số liệu đang mô phỏng: ${ctx.metricsSummary}`);
  }

  return lines.join('\n');
}

function formatConversationPrompt(history: ChatHistoryItem[], currentMessage: string): string {
  if (history.length === 0) return currentMessage;
  const transcript = history
    .map((item) => (item.role === 'user' ? `Sinh viên: ${item.text}` : `Trợ lý: ${item.text}`))
    .join('\n\n');
  return [
    'Lịch sử trao đổi gần đây:',
    transcript,
    '',
    `Tin nhắn mới của sinh viên: ${currentMessage}`,
  ].join('\n');
}

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/chat', express.json({ limit: '8mb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Bạn gửi yêu cầu quá nhanh. Vui lòng chờ trong giây lát rồi thử lại.',
      });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Chưa tìm thấy khóa GEMINI_API_KEY trên máy chủ. Hãy kiểm tra phần Settings > Secrets.',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const { image, error: imageError } = sanitizeImage(body.image);
    if (imageError) {
      res.status(400).json({ error: imageError });
      return;
    }

    const rawMessage = sanitizeText(body.message, MAX_MESSAGE_LEN);
    const message =
      rawMessage ||
      (image
        ? 'Hãy đọc bài toán trong ảnh này, dựng hình minh họa lên mô phỏng 3D nếu phù hợp và gợi ý cho mình từng bước.'
        : '');

    if (!message) {
      res.status(400).json({ error: 'Vui lòng nhập câu hỏi hoặc đính kèm ảnh đề bài.' });
      return;
    }

    const history = sanitizeHistory(body.history);
    const context = sanitizeContext(body.context);
    const socraticMode = body.socraticMode === true;
    const systemInstruction = buildSystemInstruction(context, socraticMode, Boolean(image));
    const promptText = formatConversationPrompt(history, message);

    const userContentBlocks = image
      ? [
          {
            type: 'image' as const,
            mime_type: image.mimeType,
            data: image.data,
          },
          {
            type: 'text' as const,
            text: promptText,
          },
        ]
      : [{ type: 'text' as const, text: promptText }];

    const startedAt = Date.now();
    const withTimeout = async <T,>(promise: Promise<T>, ms: number): Promise<T> => {
      if (ms <= 0) {
        const timeoutErr = new Error('CHAT_TIMEOUT');
        timeoutErr.name = 'TimeoutError';
        throw timeoutErr;
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          promise,
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              const timeoutErr = new Error('CHAT_TIMEOUT');
              timeoutErr.name = 'TimeoutError';
              reject(timeoutErr);
            }, ms);
          }),
        ]);
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    try {
      const interaction1 = await withTimeout(
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: systemInstruction,
          input: image ? userContentBlocks : promptText,
          tools: [CONTROL_3D_TOOL],
          generation_config: {
            thinking_level: 'minimal',
          },
          store: false,
        }),
        CHAT_SERVER_TIMEOUT_MS,
      );

      const steps1 = interaction1.steps ?? [];
      const functionCalls = steps1.filter(
        (step): step is Extract<typeof step, { type: 'function_call' }> =>
          step.type === 'function_call',
      );

      const actions: SanitizedSceneAction[] = [];
      let reply = (interaction1.output_text ?? '').trim();

      if (functionCalls.length > 0) {
        const resultSteps = functionCalls.map((call) => {
          if (call.name === 'control_3d_scene') {
            const sanitized = sanitizeSceneAction(call.arguments, context?.moduleId);
            if (sanitized) {
              actions.push(sanitized);
              return {
                type: 'function_result' as const,
                call_id: call.id,
                name: call.name,
                result: JSON.stringify({ status: 'applied', action: sanitized }),
              };
            }
            return {
              type: 'function_result' as const,
              call_id: call.id,
              name: call.name,
              result: JSON.stringify({ status: 'ignored', reason: 'invalid_parameters' }),
            };
          }
          return {
            type: 'function_result' as const,
            call_id: call.id,
            name: call.name,
            result: JSON.stringify({ status: 'ignored', reason: 'unknown_tool' }),
          };
        });

        // Fast Turn 2 only if model didn't already emit text AND enough timeout budget remains
        const remainingMs = CHAT_SERVER_TIMEOUT_MS - (Date.now() - startedAt);
        if (!reply && remainingMs > 5500) {
          try {
            const interaction2 = await withTimeout(
              ai.interactions.create({
                model: 'gemini-helium',
                system_instruction:
                  `${systemInstruction}\n\nQUAN TRỌNG: Đã thực thi lệnh 3D ở trên. Chỉ cần trả lời NGẮN GỌN 2–4 câu tiếng Việt giải thích điều đang thấy trên mô hình 3D.`,
                input: [
                  { type: 'user_input' as const, content: userContentBlocks },
                  ...steps1,
                  ...resultSteps,
                ],
                tools: [CONTROL_3D_TOOL],
                generation_config: {
                  thinking_level: 'minimal',
                },
                store: false,
              }),
              remainingMs - 500,
            );
            reply = (interaction2.output_text ?? '').trim();
          } catch {
            // Fall through to concise instant action explanation below so UX never stalls
          }
        }
      }

      if (!reply && actions.length > 0) {
        const summaries = actions
          .map((a) => {
            if (a.summary) return a.summary;
            const parts: string[] = [];
            if (a.moduleId) parts.push(`chuyển sang mô phỏng \`${a.moduleId}\``);
            if (a.customFormula) parts.push(`vẽ công thức $${a.customFormula}$`);
            if (a.params && Object.keys(a.params).length > 0) {
              const kv = Object.entries(a.params)
                .slice(0, 4)
                .map(([k, v]) => `${k} = ${Number(v.toFixed(2))}`)
                .join(', ');
              parts.push(`đặt ${kv}`);
            }
            if (a.playAnimation === true) parts.push('bật hoạt ảnh');
            return parts.join(', ');
          })
          .filter(Boolean);
        reply =
          summaries.length > 0
            ? `Hệ thống đã cập nhật trực tiếp mô hình 3D: ${summaries.join('; ')}. Vui lòng xoay góc nhìn để quan sát sự thay đổi.`
            : 'Hệ thống đã cập nhật trực tiếp mô phỏng 3D theo yêu cầu. Vui lòng xoay góc nhìn để quan sát sự thay đổi trên mô hình.';
      }

      if (!reply) {
        res.status(502).json({
          error: 'Trợ lý chưa tạo được phản hồi phù hợp. Vui lòng đặt câu hỏi cụ thể hơn.',
        });
        return;
      }

      res.json({ reply, actions, elapsedMs: Date.now() - startedAt });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'TimeoutError') {
        res.status(504).json({
          error: 'Trợ lý phản hồi quá thời gian chờ. Vui lòng thử gửi lại câu hỏi ngắn gọn hơn.',
        });
        return;
      }
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: unknown }).status)
          : 0;
      console.error('[api/chat] Request failed with status:', status || 'unknown');

      if (status === 400 || status === 401 || status === 403) {
        res.status(502).json({
          error:
            'Khóa API hoặc cấu hình dịch vụ chưa hợp lệ. Vui lòng kiểm tra Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error: 'Hệ thống đang tạm chạm giới hạn lượt hỏi. Bạn vui lòng thử lại sau ít phút.',
        });
        return;
      }
      res.status(500).json({
        error: 'Không thể kết nối tới trợ lý lúc này. Vui lòng thử lại sau giây lát.',
      });
    }
  });

  // Instructor Mode: Generate 3D Presets + 5-Question Quiz w/ Traps + 3-5 Min Lecture Script from text or PDF
  app.post(
    '/api/instructor/generate',
    express.json({ limit: '16mb' }),
    async (req: Request, res: Response) => {
      const clientIp = req.ip || 'unknown';
      if (!checkRateLimit(`pack:${clientIp}`, 12)) {
        res.status(429).json({
          error: 'Bạn tạo gói bài giảng quá nhanh. Vui lòng chờ trong giây lát rồi thử lại.',
        });
        return;
      }

      const ai = createAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Chưa tìm thấy khóa GEMINI_API_KEY trên máy chủ. Hãy kiểm tra phần Settings > Secrets.',
        });
        return;
      }

      const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
      const text = sanitizeText(body.text, MAX_LECTURE_TEXT_LEN);
      const topicFocus = sanitizeText(body.topicFocus, 240);
      const currentModuleId =
        typeof body.currentModuleId === 'string' && VALID_MODULE_IDS.has(body.currentModuleId.trim())
          ? body.currentModuleId.trim()
          : 'la-transform';

      const { pdf, error: pdfError } = sanitizePdf(body.pdf);
      if (pdfError) {
        res.status(400).json({ error: pdfError });
        return;
      }

      if (!text && !pdf) {
        res.status(400).json({
          error: 'Vui lòng dán nội dung giáo trình hoặc tải lên tệp PDF bài giảng.',
        });
        return;
      }

      const systemInstruction = [
        'Bạn là cố vấn sư phạm Toán cao cấp tại trường đại học Việt Nam, hỗ trợ giảng viên soạn gói bài giảng trực quan trên nền tảng mô phỏng 3D MathHelp.',
        'Hãy phân tích tài liệu giáo trình được cung cấp và xuất JSON đúng schema gồm:',
        '1. 2-4 preset mô phỏng 3D sát nội dung bài học (chọn moduleId chuẩn trong 16 module, paramsJson chỉ chứa các khóa số hợp lệ).',
        '2. Đúng 5 câu trắc nghiệm 4 lựa chọn (a/b/c/d) kiểm tra hiểu bản chất hình học & tính toán, MỖI câu phải chỉ rõ "commonTrap" (bẫy sai phổ biến sinh viên năm nhất hay mắc) và remediationPresetIndex trỏ tới preset phù hợp để sửa sai trực quan trên 3D.',
        '3. Kịch bản dẫn giảng 3-5 phút súc tích, thực tế khi đứng lớp, kèm gợi ý thao tác trên mô hình 3D.',
        'Mọi văn bản viết bằng tiếng Việt chuẩn xác, dễ đọc khi chiếu lên máy chiếu. Công thức toán có thể dùng $...$ LaTeX ngắn gọn.',
      ].join('\n');

      const promptLines = [
        topicFocus ? `Chủ đề / chương cần tập trung: ${topicFocus}` : `Bài học đang mở trên lớp: ${currentModuleId}`,
        text ? `\nNội dung giáo trình dán vào:\n${text}` : '',
        '\nDanh mục module & khóa tham số hợp lệ:',
        '- la-systems (a11,a12,a21,a22,b1,b2,showRref)',
        '- la-transform (a11,a12,a13,a21,a22,a23,a31,a32,a33,t)',
        '- la-vectors (ux,uy,uz,vx,vy,vz,showAdd,showCross,showDot)',
        '- la-orthogonal (ux,uy,uz,vx,vy,vz,wx,wy,wz,t)',
        '- la-least-squares (y1,y2,y3,y4,mode,showResiduals)',
        '- la-eigen (a11,a12,a21,a22,t)',
        '- la-svd (a11,a12,a21,a22,t)',
        '- la-basis (v1x,v1y,v1z,v2x,v2y,v2z,v3x,v3y,v3z,mode)',
        '- c1-derivative (fnIdx,x0,h,showSecant)',
        '- c1-riemann (fnIdx,n,method,a,b)',
        '- c1-revolution (fnIdx,sweepAngle,slices,showDisks)',
        '- c1-taylor (fnIdx,degree,x0,showErr)',
        '- c2-surface (surfIdx,levelK,showContours,sliceX)',
        '- c2-gradient (surfIdx,x0,y0,showField,showTangent)',
        '- c2-double-integral (surfIdx,gridN,surfaceOpacity)',
        '- c2-extrema (surfIdx,x0,y0)',
        'Hãy trả về JSON đúng cấu trúc yêu cầu.',
      ]
        .filter(Boolean)
        .join('\n');

      const inputContent = pdf
        ? [
            { type: 'document' as const, mime_type: 'application/pdf' as const, data: pdf.data },
            { type: 'text' as const, text: promptLines },
          ]
        : promptLines;

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: systemInstruction,
          input: inputContent,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: LECTURE_PACK_SCHEMA,
          },
          generation_config: {
            thinking_level: 'low',
          },
          store: false,
        });

        const rawJson = (interaction.output_text ?? '').trim();
        if (!rawJson) {
          res.status(502).json({
            error: 'AI chưa tạo được gói bài giảng. Vui lòng thử lại với nội dung rõ hơn.',
          });
          return;
        }

        let parsed: Record<string, unknown>;
        try {
          parsed = JSON.parse(rawJson) as Record<string, unknown>;
        } catch {
          res.status(502).json({
            error: 'Dữ liệu gói bài giảng trả về không đúng định dạng. Vui lòng thử lại.',
          });
          return;
        }

        const rawPresets = Array.isArray(parsed.presets) ? parsed.presets.slice(0, 4) : [];
        const presets = rawPresets
          .map((item, idx) => {
            if (!item || typeof item !== 'object') return null;
            const obj = item as Record<string, unknown>;
            const rawMod = sanitizeText(obj.moduleId, 48);
            const moduleId = VALID_MODULE_IDS.has(rawMod) ? rawMod : currentModuleId;
            let parsedParams: unknown = undefined;
            if (typeof obj.paramsJson === 'string' && obj.paramsJson.trim()) {
              try {
                parsedParams = JSON.parse(obj.paramsJson);
              } catch {
                parsedParams = undefined;
              }
            }
            const sanitizedAction = sanitizeSceneAction(
              {
                moduleId,
                params: parsedParams,
                customFormula: obj.customFormula,
                camera: obj.camera,
                playAnimation: obj.playAnimation,
              },
              moduleId,
            );
            return {
              id: `preset-${idx + 1}`,
              label: sanitizeText(obj.label, 64) || `Minh họa ${idx + 1}`,
              description: sanitizeText(obj.description, 260) || 'Quan sát mô phỏng trực quan trên không gian 3D.',
              moduleId,
              params: sanitizedAction?.params,
              customFormula: sanitizedAction?.customFormula,
              camera: sanitizedAction?.camera ?? 'default',
              playAnimation: Boolean(sanitizedAction?.playAnimation),
            };
          })
          .filter((p): p is NonNullable<typeof p> => p !== null);

        const rawQuiz = Array.isArray(parsed.quiz) ? parsed.quiz.slice(0, 5) : [];
        const quiz = rawQuiz
          .map((item, idx) => {
            if (!item || typeof item !== 'object') return null;
            const obj = item as Record<string, unknown>;
            const question = sanitizeText(obj.question, 400);
            if (!question) return null;
            const rawOpts = Array.isArray(obj.options) ? obj.options : [];
            const seen = new Set<string>();
            const options: StoredPollOption[] = [];
            for (const o of rawOpts) {
              if (!o || typeof o !== 'object') continue;
              const optObj = o as Record<string, unknown>;
              const id = typeof optObj.id === 'string' ? optObj.id.trim().toLowerCase() : '';
              const label = sanitizeText(optObj.label, 240);
              if (ALLOWED_OPTION_IDS.has(id) && !seen.has(id) && label) {
                seen.add(id);
                options.push({ id: id as OptionId, label });
              }
            }
            if (options.length < 2) return null;
            const rawCorrect = typeof obj.correctId === 'string' ? obj.correctId.trim().toLowerCase() : 'a';
            const correctId: OptionId = ALLOWED_OPTION_IDS.has(rawCorrect)
              ? (rawCorrect as OptionId)
              : options[0].id;
            const remIdx =
              typeof obj.remediationPresetIndex === 'number' &&
              Number.isInteger(obj.remediationPresetIndex) &&
              obj.remediationPresetIndex >= 0 &&
              obj.remediationPresetIndex < presets.length
                ? obj.remediationPresetIndex
                : presets.length > 0
                  ? 0
                  : undefined;

            return {
              id: `q-${idx + 1}`,
              question,
              options,
              correctId,
              explanation: sanitizeText(obj.explanation, 500) || 'Xem trực tiếp trên mô hình 3D để kiểm chứng.',
              commonTrap:
                sanitizeText(obj.commonTrap, 360) || 'Chú ý kiểm tra điều kiện và ý nghĩa hình học.',
              remediationPresetIndex: remIdx,
            };
          })
          .filter((q): q is NonNullable<typeof q> => q !== null);

        const rawScript = Array.isArray(parsed.lectureScript) ? parsed.lectureScript.slice(0, 6) : [];
        const lectureScript = rawScript
          .map((item) => {
            if (!item || typeof item !== 'object') return null;
            const obj = item as Record<string, unknown>;
            const talkingPoints = sanitizeText(obj.talkingPoints, 700);
            if (!talkingPoints) return null;
            return {
              phase: sanitizeText(obj.phase, 80) || 'Nội dung chính',
              duration: sanitizeText(obj.duration, 40) || '1 phút',
              talkingPoints,
              actionHint: sanitizeText(obj.actionHint, 220) || undefined,
            };
          })
          .filter((s): s is NonNullable<typeof s> => s !== null);

        const estRaw = Number(parsed.estimatedMinutes);
        const estimatedMinutes =
          Number.isFinite(estRaw) && estRaw >= 2 && estRaw <= 15 ? Math.round(estRaw) : 4;

        res.json({
          pack: {
            title: sanitizeText(parsed.title, 120) || 'Gói bài giảng tương tác 3D',
            topicSummary:
              sanitizeText(parsed.topicSummary, 320) ||
              'Bộ minh họa 3D, câu hỏi trắc nghiệm và kịch bản dẫn giảng.',
            estimatedMinutes,
            presets,
            quiz,
            lectureScript,
          },
        });
      } catch (err: unknown) {
        const status =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: unknown }).status)
            : 0;
        console.error('[api/instructor/generate] Failed with status:', status || 'unknown');
        if (status === 429) {
          res.status(429).json({
            error: 'Hệ thống đang tạm chạm giới hạn lượt gọi AI. Vui lòng thử lại sau ít phút.',
          });
          return;
        }
        if (status === 400 || status === 401 || status === 403) {
          res.status(502).json({
            error: 'Khóa API hoặc tệp PDF chưa hợp lệ. Vui lòng kiểm tra Settings > Secrets.',
          });
          return;
        }
        res.status(500).json({
          error: 'Không thể tạo gói bài giảng lúc này. Vui lòng thử lại với đoạn giáo trình ngắn hơn.',
        });
      }
    },
  );

  // Live Poll endpoints (lightweight in-memory classroom polling)
  app.post('/api/polls', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`poll-create:${clientIp}`, 20)) {
      res.status(429).json({ error: 'Bạn tạo câu hỏi nhanh quá dày. Vui lòng chờ một lát.' });
      return;
    }

    pruneExpiredPolls();
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const question = sanitizeText(body.question, 420);
    if (!question) {
      res.status(400).json({ error: 'Nội dung câu hỏi không được để trống.' });
      return;
    }

    const rawOpts = Array.isArray(body.options) ? body.options : [];
    const seen = new Set<string>();
    const options: StoredPollOption[] = [];
    for (const entry of rawOpts.slice(0, 4)) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const id = typeof obj.id === 'string' ? obj.id.trim().toLowerCase() : '';
      const label = sanitizeText(obj.label, 240);
      if (ALLOWED_OPTION_IDS.has(id) && !seen.has(id) && label) {
        seen.add(id);
        options.push({ id: id as OptionId, label });
      }
    }
    if (options.length < 2) {
      res.status(400).json({ error: 'Cần ít nhất 2 lựa chọn trả lời.' });
      return;
    }

    const rawCorrect = typeof body.correctId === 'string' ? body.correctId.trim().toLowerCase() : '';
    const correctId = ALLOWED_OPTION_IDS.has(rawCorrect) ? (rawCorrect as OptionId) : undefined;
    const explanation = sanitizeText(body.explanation, 500) || undefined;
    const commonTrap = sanitizeText(body.commonTrap, 360) || undefined;

    let remediation: StoredPollRemediation | undefined;
    if (body.remediation && typeof body.remediation === 'object') {
      const remObj = body.remediation as Record<string, unknown>;
      const sanitizedRem = sanitizeSceneAction(remObj);
      if (sanitizedRem?.moduleId) {
        remediation = {
          moduleId: sanitizedRem.moduleId,
          params: sanitizedRem.params,
          customFormula: sanitizedRem.customFormula,
          camera: sanitizedRem.camera,
          playAnimation: sanitizedRem.playAnimation,
          ghostId: sanitizedRem.ghostId ?? undefined,
          label: sanitizeText(remObj.label, 80) || undefined,
        };
      }
    }

    const id = crypto.randomBytes(4).toString('hex');
    const ownerToken = crypto.randomBytes(16).toString('hex');
    const now = Date.now();
    const poll: StoredPoll = {
      id,
      ownerToken,
      question,
      options,
      correctId,
      explanation,
      commonTrap,
      remediation,
      votesByVoter: new Map(),
      closed: false,
      revealAnswer: false,
      createdAt: now,
      expiresAt: now + POLL_TTL_MS,
    };
    livePolls.set(id, poll);

    res.status(201).json({
      poll: buildPollSnapshot(poll),
      ownerToken,
    });
  });

  app.get('/api/polls/:id', (req: Request, res: Response) => {
    pruneExpiredPolls();
    const id = String(req.params.id || '').trim();
    const poll = livePolls.get(id);
    if (!poll) {
      res.status(404).json({ error: 'Phiên hỏi nhanh này đã hết hạn hoặc không tồn tại.' });
      return;
    }
    res.json({ poll: buildPollSnapshot(poll) });
  });

  app.post('/api/polls/:id/vote', (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`poll-vote:${clientIp}`, VOTE_RATE_MAX_REQ)) {
      res.status(429).json({ error: 'Quá nhiều lượt gửi bình chọn. Vui lòng thử lại sau giây lát.' });
      return;
    }

    pruneExpiredPolls();
    const id = String(req.params.id || '').trim();
    const poll = livePolls.get(id);
    if (!poll) {
      res.status(404).json({ error: 'Phiên hỏi nhanh này đã hết hạn hoặc không tồn tại.' });
      return;
    }
    if (poll.closed) {
      res.status(409).json({ error: 'Giảng viên đã đóng bình chọn cho câu hỏi này.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const optionId = typeof body.optionId === 'string' ? body.optionId.trim().toLowerCase() : '';
    const voterToken = sanitizeText(body.voterToken, 64);

    if (!ALLOWED_OPTION_IDS.has(optionId) || !poll.options.some((o) => o.id === optionId)) {
      res.status(400).json({ error: 'Lựa chọn trả lời không hợp lệ.' });
      return;
    }
    if (!voterToken || !/^[a-zA-Z0-9_-]{8,64}$/.test(voterToken)) {
      res.status(400).json({ error: 'Mã phiên sinh viên không hợp lệ.' });
      return;
    }

    poll.votesByVoter.set(voterToken, optionId as OptionId);
    res.json({ poll: buildPollSnapshot(poll), selectedOptionId: optionId });
  });

  app.post('/api/polls/:id/control', (req: Request, res: Response) => {
    pruneExpiredPolls();
    const id = String(req.params.id || '').trim();
    const poll = livePolls.get(id);
    if (!poll) {
      res.status(404).json({ error: 'Phiên hỏi nhanh này đã hết hạn hoặc không tồn tại.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const ownerToken = typeof body.ownerToken === 'string' ? body.ownerToken.trim() : '';
    if (!ownerToken || ownerToken !== poll.ownerToken) {
      res.status(403).json({ error: 'Chỉ giảng viên tạo phiên này mới có quyền điều khiển.' });
      return;
    }

    if (typeof body.closed === 'boolean') poll.closed = body.closed;
    if (typeof body.revealAnswer === 'boolean') poll.revealAnswer = body.revealAnswer;

    res.json({ poll: buildPollSnapshot(poll) });
  });

  app.post('/api/polls/:id/diagnose', async (req: Request, res: Response) => {
    pruneExpiredPolls();
    const id = String(req.params.id || '').trim();
    const poll = livePolls.get(id);
    if (!poll) {
      res.status(404).json({ error: 'Phiên hỏi nhanh này đã hết hạn hoặc không tồn tại.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const ownerToken = typeof body.ownerToken === 'string' ? body.ownerToken.trim() : '';
    if (!ownerToken || ownerToken !== poll.ownerToken) {
      res.status(403).json({ error: 'Chỉ giảng viên tạo phiên này mới có quyền phân tích.' });
      return;
    }

    const snapshot = buildPollSnapshot(poll);
    const total = snapshot.totalVotes;
    const correctOpt = poll.correctId
      ? snapshot.options.find((o) => o.id === poll.correctId)
      : undefined;
    const correctVotes = correctOpt?.votes ?? 0;
    const correctPct = total > 0 ? Math.round((correctVotes / total) * 100) : 0;

    const wrongOptions = snapshot.options
      .filter((o) => o.id !== poll.correctId && o.votes > 0)
      .sort((a, b) => b.votes - a.votes);
    const topWrong = wrongOptions[0];
    const topWrongPct = topWrong && total > 0 ? Math.round((topWrong.votes / total) * 100) : 0;

    const summary =
      total === 0
        ? 'Chưa có sinh viên gửi câu trả lời.'
        : topWrong
          ? `Đúng: ${correctVotes}/${total} (${correctPct}%) · Sai nhiều nhất: ${topWrong.id.toUpperCase()} (${topWrongPct}%).`
          : `Tuyệt vời! ${correctVotes}/${total} sinh viên (${correctPct}%) chọn đúng đáp án ${poll.correctId?.toUpperCase() ?? ''}.`;

    const buildLocalDiagnosis = () => ({
      summary,
      likelyMisconception:
        total === 0
          ? 'Bạn có thể chiếu trước phản ví dụ 3D để khơi gợi trực giác cho cả lớp.'
          : topWrong
            ? `Đáp án ${topWrong.id.toUpperCase()} ("${topWrong.label}") bị chọn nhầm nhiều nhất (${topWrongPct}%). ${
                poll.commonTrap || 'Có thể sinh viên đang nhớ công thức máy móc mà chưa liên hệ hình học 3D.'
              }`
            : 'Cả lớp nắm vững khái niệm cốt lõi — bạn có thể chuyển sang bước nâng cao hơn.',
      teachingTip: poll.remediation?.label
        ? `Bấm "Sửa sai ngay trên 3D" để chiếu ${poll.remediation.label} và chỉ rõ điểm khác biệt.`
        : 'Bấm "Sửa sai ngay trên 3D" để minh họa trực tiếp phản ví dụ trên mô hình không gian.',
      topWrongOptionId: topWrong?.id,
      topWrongPct: topWrong ? topWrongPct : undefined,
      correctPct: total > 0 ? correctPct : undefined,
      source: 'local' as const,
    });

    if (total === 0 || !topWrong) {
      res.json({ diagnosis: buildLocalDiagnosis() });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.json({ diagnosis: buildLocalDiagnosis() });
      return;
    }

    const distText = snapshot.options
      .map((o) => `${o.id.toUpperCase()}: "${o.label}" (${o.votes} lượt)`)
      .join(' | ');
    const prompt = [
      'Bạn là trợ giảng toán đại học. Dựa vào phân bố trả lời câu hỏi nhanh sau, hãy chẩn đoán ngắn gọn nguyên nhân hiểu lầm phổ biến nhất bằng tiếng Việt.',
      `Câu hỏi: ${poll.question}`,
      `Phân bố: ${distText}`,
      `Đáp án đúng: ${poll.correctId?.toUpperCase() ?? 'không rõ'} (${correctPct}%)`,
      `Đáp án sai bị chọn nhiều nhất: ${topWrong.id.toUpperCase()} - "${topWrong.label}" (${topWrongPct}%)`,
      poll.commonTrap ? `Bẫy gợi ý: ${poll.commonTrap}` : '',
      poll.remediation?.label ? `Phản ví dụ 3D sẵn có: ${poll.remediation.label}` : '',
      'Hãy trả về DUY NHẤT JSON hợp lệ gồm 2 trường ngắn (mỗi trường 1–2 câu súc tích):',
      '{"likelyMisconception": "...", "teachingTip": "..."}',
    ]
      .filter(Boolean)
      .join('\n');

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const response = await Promise.race([
        ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('DIAGNOSE_TIMEOUT')), 7500);
        }),
      ]);
      const raw = (response.output_text ?? '').trim();
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as {
          likelyMisconception?: unknown;
          teachingTip?: unknown;
        };
        const misc = sanitizeText(parsed.likelyMisconception, 320);
        const tip = sanitizeText(parsed.teachingTip, 260);
        if (misc) {
          res.json({
            diagnosis: {
              summary,
              likelyMisconception: misc,
              teachingTip: tip || buildLocalDiagnosis().teachingTip,
              topWrongOptionId: topWrong.id,
              topWrongPct,
              correctPct,
              source: 'ai',
            },
          });
          return;
        }
      }
      res.json({ diagnosis: buildLocalDiagnosis() });
    } catch {
      res.json({ diagnosis: buildLocalDiagnosis() });
    } finally {
      if (timer) clearTimeout(timer);
    }
  });

  // ===================== UNIVERSAL CTRL+K MATH-TO-3D LAB ENGINE =====================
  const CUSTOM_LAB_TTL_MS = 24 * 60 * 60 * 1000;
  const MAX_SHARED_CUSTOM_LABS = 200;
  const sharedCustomLabs = new Map<string, { spec: Record<string, unknown>; expiresAt: number }>();

  const VALID_LAB_TOPICS = new Set([
    'linear-algebra',
    'calculus-1',
    'calculus-2',
    'optimization',
    'geometry',
  ]);
  const VALID_ELEMENT_TYPES = new Set([
    'curve2d',
    'area2d',
    'revolution3d',
    'surface3d',
    'contour3d',
    'parametricCurve3d',
    'vector3d',
    'point3d',
    'plane3d',
    'parallelepiped3d',
  ]);
  const VALID_HEX = /^#[0-9a-fA-F]{6}$/;

  const pruneCustomLabs = () => {
    const now = Date.now();
    for (const [id, entry] of sharedCustomLabs.entries()) {
      if (now >= entry.expiresAt) sharedCustomLabs.delete(id);
    }
    if (sharedCustomLabs.size > MAX_SHARED_CUSTOM_LABS) {
      const oldest = sharedCustomLabs.keys().next().value;
      if (oldest) sharedCustomLabs.delete(oldest);
    }
  };

  const cleanExpr = (v: unknown, fallback = ''): string => {
    if (typeof v !== 'string') return fallback;
    const s = v.trim().slice(0, 200);
    if (!s) return fallback;
    return /^[0-9a-zA-Z_+\-*/^().,\sπλθ²³√−–·×÷]+$/.test(s) ? s : fallback;
  };

  const cleanHex = (v: unknown, fallback: string): string => {
    if (typeof v === 'string' && VALID_HEX.test(v.trim())) return v.trim();
    return fallback;
  };

  const cleanVec3Expr = (v: unknown, fallback: [string, string, string]): [string, string, string] => {
    if (!Array.isArray(v) || v.length !== 3) return fallback;
    return [
      cleanExpr(v[0], fallback[0]),
      cleanExpr(v[1], fallback[1]),
      cleanExpr(v[2], fallback[2]),
    ];
  };

  const sanitizeCustomLabSpec = (
    raw: unknown,
    fallbackProblem: string,
    forcedId?: string,
  ): Record<string, unknown> | null => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const obj = raw as Record<string, unknown>;
    const title = sanitizeText(obj.title, 120);
    if (!title) return null;

    const rawTopic = typeof obj.topic === 'string' ? obj.topic.trim() : '';
    const topic = VALID_LAB_TOPICS.has(rawTopic) ? rawTopic : 'calculus-2';

    const rawParams = Array.isArray(obj.parameters) ? obj.parameters : [];
    const seenKeys = new Set<string>();
    const parameters: Array<Record<string, unknown>> = [];
    for (const p of rawParams.slice(0, 6)) {
      if (!p || typeof p !== 'object') continue;
      const po = p as Record<string, unknown>;
      const key = typeof po.key === 'string' ? po.key.trim() : '';
      if (!/^[a-zA-Z][a-zA-Z0-9_]{0,14}$/.test(key) || key === 'x' || key === 'y' || seenKeys.has(key)) {
        continue;
      }
      const min = Number(po.min);
      const max = Number(po.max);
      const step = Number(po.step);
      const def = Number(po.defaultValue);
      if (![min, max, step, def].every(Number.isFinite) || max <= min || step <= 0) continue;
      seenKeys.add(key);
      parameters.push({
        key,
        label: sanitizeText(po.label, 60) || key,
        symbolLatex: sanitizeText(po.symbolLatex, 40) || undefined,
        min,
        max,
        step,
        defaultValue: Math.max(min, Math.min(max, def)),
      });
    }

    const rawScene = obj.scene && typeof obj.scene === 'object' ? (obj.scene as Record<string, unknown>) : {};
    const mode = rawScene.mode === '2d' ? '2d' : '3d';
    const rawEls = Array.isArray(rawScene.elements) ? rawScene.elements : [];
    const elements: Array<Record<string, unknown>> = [];
    for (const el of rawEls.slice(0, 14)) {
      if (!el || typeof el !== 'object') continue;
      const eo = el as Record<string, unknown>;
      const type = typeof eo.type === 'string' ? eo.type : '';
      if (!VALID_ELEMENT_TYPES.has(type)) continue;
      const color = cleanHex(eo.color, '#1D4ED8');
      const label = sanitizeText(eo.label, 50) || undefined;
      const opacity = typeof eo.opacity === 'number' && Number.isFinite(eo.opacity)
        ? Math.max(0.08, Math.min(1, eo.opacity))
        : undefined;

      switch (type) {
        case 'curve2d': {
          const expr = cleanExpr(eo.expr);
          if (!expr) continue;
          elements.push({
            type,
            expr,
            xMin: cleanExpr(eo.xMin) || undefined,
            xMax: cleanExpr(eo.xMax) || undefined,
            color,
            label,
            dashed: Boolean(eo.dashed),
            zOffset: typeof eo.zOffset === 'number' && Number.isFinite(eo.zOffset) ? eo.zOffset : undefined,
          });
          break;
        }
        case 'area2d': {
          const exprTop = cleanExpr(eo.exprTop);
          if (!exprTop) continue;
          elements.push({
            type,
            exprTop,
            exprBottom: cleanExpr(eo.exprBottom) || undefined,
            aExpr: cleanExpr(eo.aExpr, '0'),
            bExpr: cleanExpr(eo.bExpr, '2'),
            color,
            opacity,
            label,
          });
          break;
        }
        case 'revolution3d': {
          const expr = cleanExpr(eo.expr);
          if (!expr) continue;
          elements.push({
            type,
            expr,
            aExpr: cleanExpr(eo.aExpr, '0'),
            bExpr: cleanExpr(eo.bExpr, '2'),
            sweepDegExpr: cleanExpr(eo.sweepDegExpr, '360'),
            color,
            opacity,
            label,
          });
          break;
        }
        case 'surface3d': {
          const expr = cleanExpr(eo.expr);
          if (!expr) continue;
          elements.push({
            type,
            expr,
            colorMode: eo.colorMode === 'solid' ? 'solid' : 'height',
            color,
            opacity,
            wireframe: eo.wireframe !== false,
            contours: Boolean(eo.contours),
            label,
          });
          break;
        }
        case 'contour3d': {
          const expr = cleanExpr(eo.expr);
          if (!expr) continue;
          elements.push({
            type,
            expr,
            levelExpr: cleanExpr(eo.levelExpr, '1'),
            color,
            onSurface: Boolean(eo.onSurface),
            surfaceExpr: cleanExpr(eo.surfaceExpr) || undefined,
            onFloor: eo.onFloor !== false,
            floorZ: typeof eo.floorZ === 'number' && Number.isFinite(eo.floorZ) ? eo.floorZ : -1.5,
            label,
          });
          break;
        }
        case 'parametricCurve3d': {
          const xExpr = cleanExpr(eo.xExpr);
          const yExpr = cleanExpr(eo.yExpr);
          const zExpr = cleanExpr(eo.zExpr);
          if (!xExpr || !yExpr || !zExpr) continue;
          const tMin = Number.isFinite(Number(eo.tMin)) ? Number(eo.tMin) : -2;
          const tMax = Number.isFinite(Number(eo.tMax)) ? Number(eo.tMax) : 2;
          elements.push({ type, xExpr, yExpr, zExpr, tMin, tMax: tMax > tMin ? tMax : tMin + 4, color, label });
          break;
        }
        case 'vector3d': {
          elements.push({
            type,
            origin: cleanVec3Expr(eo.origin, ['0', '0', '0']),
            end: cleanVec3Expr(eo.end, ['1', '0', '0']),
            color,
            label,
          });
          break;
        }
        case 'point3d': {
          elements.push({
            type,
            coords: cleanVec3Expr(eo.coords, ['0', '0', '0']),
            color,
            label,
            dropLine: eo.dropLine !== false,
          });
          break;
        }
        case 'plane3d': {
          elements.push({
            type,
            aExpr: cleanExpr(eo.aExpr, '0'),
            bExpr: cleanExpr(eo.bExpr, '0'),
            cExpr: cleanExpr(eo.cExpr, '1'),
            dExpr: cleanExpr(eo.dExpr, '0'),
            color,
            opacity,
            label,
          });
          break;
        }
        case 'parallelepiped3d': {
          elements.push({
            type,
            v1: cleanVec3Expr(eo.v1, ['1', '0', '0']),
            v2: cleanVec3Expr(eo.v2, ['0', '1', '0']),
            v3: cleanVec3Expr(eo.v3, ['0', '0', '1']),
            color,
            opacity,
            label,
          });
          break;
        }
      }
    }

    if (elements.length === 0) return null;

    const clampCoord = (n: unknown, def: number) =>
      typeof n === 'number' && Number.isFinite(n) ? Math.max(-8, Math.min(8, n)) : def;
    const rawCam = rawScene.camera && typeof rawScene.camera === 'object' ? (rawScene.camera as Record<string, unknown>) : null;
    const camera =
      rawCam && Array.isArray(rawCam.pos) && rawCam.pos.length === 3 && Array.isArray(rawCam.target) && rawCam.target.length === 3
        ? {
            pos: rawCam.pos.map((v) => clampCoord(v, 5)) as [number, number, number],
            target: rawCam.target.map((v) => clampCoord(v, 0)) as [number, number, number],
          }
        : undefined;

    const rawMetrics = Array.isArray(obj.metrics) ? obj.metrics : [];
    const metrics = rawMetrics
      .slice(0, 6)
      .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
      .map((m) => ({
        label: sanitizeText(m.label, 48) || 'Chỉ số',
        expr: cleanExpr(m.expr, '0'),
        kind:
          m.kind === 'integral' || m.kind === 'revolutionVolume'
            ? m.kind
            : 'expr',
        aExpr: cleanExpr(m.aExpr) || undefined,
        bExpr: cleanExpr(m.bExpr) || undefined,
        lowerExpr: cleanExpr(m.lowerExpr) || undefined,
        digits: typeof m.digits === 'number' ? Math.max(0, Math.min(4, Math.round(m.digits))) : 2,
        unit: sanitizeText(m.unit, 16) || undefined,
        tone:
          m.tone === 'positive' || m.tone === 'warning' || m.tone === 'accent'
            ? m.tone
            : 'neutral',
      }));

    const rawLegend = Array.isArray(obj.legend) ? obj.legend : [];
    const legend = rawLegend
      .slice(0, 6)
      .filter((l): l is Record<string, unknown> => Boolean(l && typeof l === 'object'))
      .map((l) => ({
        label: sanitizeText(l.label, 48) || 'Thành phần',
        color: cleanHex(l.color, '#1D4ED8'),
      }));

    const rawSteps = Array.isArray(obj.steps) ? obj.steps : [];
    const steps = rawSteps
      .slice(0, 6)
      .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
      .map((s) => ({
        title: sanitizeText(s.title, 90) || 'Bước giải',
        explanation: sanitizeText(s.explanation, 420) || '',
        latex: typeof s.latex === 'string' ? s.latex.trim().slice(0, 260) || undefined : undefined,
      }))
      .filter((s) => s.explanation || s.latex);

    const rawExercises = Array.isArray(obj.similarExercises) ? obj.similarExercises : [];
    const similarExercises = rawExercises
      .slice(0, 4)
      .filter((ex): ex is Record<string, unknown> => Boolean(ex && typeof ex === 'object'))
      .map((ex) => ({
        prompt: sanitizeText(ex.prompt, 280) || '',
        hint: sanitizeText(ex.hint, 220) || '',
        answerLatex: typeof ex.answerLatex === 'string' ? ex.answerLatex.trim().slice(0, 200) : '',
      }))
      .filter((ex) => ex.prompt);

    return {
      id: forcedId || `lab_${crypto.randomBytes(4).toString('hex')}`,
      title,
      topic,
      summary: sanitizeText(obj.summary, 240) || title,
      problemStatement: sanitizeText(obj.problemStatement, 600) || fallbackProblem,
      mainFormulaLatex:
        typeof obj.mainFormulaLatex === 'string' ? obj.mainFormulaLatex.trim().slice(0, 280) : '',
      intuition: sanitizeText(obj.intuition, 280) || 'Kéo các thanh trượt tham số để quan sát mô hình 3D biến đổi trực tiếp.',
      parameters,
      scene: {
        mode,
        xMin: clampCoord(rawScene.xMin, -2.5),
        xMax: clampCoord(rawScene.xMax, 2.5),
        yMin: clampCoord(rawScene.yMin, -2.5),
        yMax: clampCoord(rawScene.yMax, 2.5),
        zClamp: clampCoord(rawScene.zClamp, 3.5),
        camera,
        elements,
      },
      metrics,
      legend: legend.length > 0 ? legend : [{ label: 'Mô hình chính', color: '#0F766E' }],
      steps,
      similarExercises,
      createdAt: Date.now(),
      source: obj.source === 'template' ? 'template' : 'ai',
    };
  };

  const buildFallbackCustomLab = (problem: string): Record<string, unknown> => {
    const lower = problem.toLowerCase();
    const id = `lab_${crypto.randomBytes(4).toString('hex')}`;

    if (/ma trận|matrix|định thức|det|trị riêng|vectơ|vector/.test(lower)) {
      return {
        id,
        title: 'Biến đổi tuyến tính ma trận 3×3',
        topic: 'linear-algebra',
        summary: 'Khám phá trực tiếp cách ma trận A làm biến dạng khối hộp đơn vị và thay đổi định thức |A|.',
        problemStatement: problem,
        mainFormulaLatex: 'A = \\begin{bmatrix} 1.5 & k & 0 \\\\ 0 & 1 & 0.4 \\\\ 0.2 & 0 & s \\end{bmatrix}, \\quad |A| = s(1.5 - 0.08k\\text{...})',
        intuition: 'Kéo thanh trượt t từ 0 đến 1 để xem khối hộp biến dạng; đặt s = 0 để quan sát ma trận mất chiều.',
        parameters: [
          { key: 't', label: 'Tiến trình biến đổi t', symbolLatex: 't', min: 0, max: 1, step: 0.02, defaultValue: 1 },
          { key: 'k', label: 'Hệ số trượt k', symbolLatex: 'k', min: -1.5, max: 1.5, step: 0.1, defaultValue: 0.6 },
          { key: 's', label: 'Co giãn trục z (s)', symbolLatex: 's', min: -1, max: 1.8, step: 0.1, defaultValue: 1.2 },
        ],
        scene: {
          mode: '3d',
          xMin: -2.5,
          xMax: 2.5,
          yMin: -2.5,
          yMax: 2.5,
          camera: { pos: [4.8, 3.6, 4.8], target: [0.5, 0.5, 0.5] },
          elements: [
            {
              type: 'parallelepiped3d',
              v1: ['1 + t*(0.5)', '0', 't*0.2'],
              v2: ['t*k', '1', '0'],
              v3: ['0', 't*0.4', '1 + t*(s-1)'],
              color: '#2563EB',
              opacity: 0.3,
              label: 'Khối ảnh A',
            },
            { type: 'vector3d', origin: ['0', '0', '0'], end: ['1 + t*0.5', '0', 't*0.2'], color: '#DC2626', label: 'Ae₁' },
            { type: 'vector3d', origin: ['0', '0', '0'], end: ['t*k', '1', '0'], color: '#059669', label: 'Ae₂' },
            { type: 'vector3d', origin: ['0', '0', '0'], end: ['0', 't*0.4', '1 + t*(s-1)'], color: '#1D4ED8', label: 'Ae₃' },
          ],
        },
        metrics: [
          { label: 'Định thức |A|', expr: 'det3(1.5, k, 0, 0, 1, 0.4, 0.2, 0, s)', digits: 2, tone: 'accent' },
          { label: 'Thể tích hiện tại', expr: 'abs(det3(1+t*0.5, t*k, 0, 0, 1, t*0.4, t*0.2, 0, 1+t*(s-1)))', digits: 2, tone: 'positive' },
        ],
        legend: [
          { label: 'Cột Ae₁', color: '#DC2626' },
          { label: 'Cột Ae₂', color: '#059669' },
          { label: 'Cột Ae₃', color: '#1D4ED8' },
          { label: 'Khối ảnh', color: '#2563EB' },
        ],
        steps: [
          { title: 'Xác định 3 cột ảnh của cơ sở chuẩn', explanation: 'Ba cột của ma trận A chính là ảnh của e₁, e₂, e₃ sau phép biến đổi tuyến tính.', latex: 'A = [Ae_1 \\; Ae_2 \\; Ae_3]' },
          { title: 'Tính định thức theo quy tắc Sarrus / Laplace', explanation: 'Thể tích có hướng của hình hộp tạo bởi 3 cột đúng bằng |A|.', latex: '|A| = 1.5s + 0.08k' },
          { title: 'Xét tính khả nghịch', explanation: 'Ma trận khả nghịch khi và chỉ khi |A| ≠ 0 (khối hộp không bị ép phẳng).' },
        ],
        similarExercises: [
          { prompt: 'Với k = 0.5, tìm s để ma trận A suy biến (|A| = 0).', hint: 'Giải phương trình 1.5s + 0.08(0.5) = 0.', answerLatex: 's = -\\frac{0.04}{1.5} \\approx -0.027' },
          { prompt: 'Nếu nhân toàn bộ ma trận A với 2, thể tích khối ảnh đổi thế nào?', hint: 'Dùng |2A| = 2³|A|.', answerLatex: '|2A| = 8|A|' },
        ],
        createdAt: Date.now(),
        source: 'template',
      };
    }

    if (/tích phân|diện tích|integral|tròn xoay|dx/.test(lower)) {
      return {
        id,
        title: 'Diện tích hình phẳng giữa hai đường cong',
        topic: 'calculus-1',
        summary: 'Minh họa miền tích phân giữa y = 2x − x² và đường thẳng y = c·x với cận trên b điều chỉnh trực tiếp.',
        problemStatement: problem,
        mainFormulaLatex: 'S = \\int_0^b \\left((2x - x^2) - cx\\right)\\,dx',
        intuition: 'Kéo cận b và hệ số góc c để thấy miền tô màu co giãn và giá trị diện tích cập nhật tức thì.',
        parameters: [
          { key: 'b', label: 'Cận trên b', symbolLatex: 'b', min: 0.2, max: 2.5, step: 0.05, defaultValue: 1.5 },
          { key: 'c', label: 'Hệ số đường thẳng c', symbolLatex: 'c', min: -0.5, max: 1.6, step: 0.05, defaultValue: 0.5 },
        ],
        scene: {
          mode: '2d',
          xMin: -0.8,
          xMax: 3.0,
          yMin: -1.0,
          yMax: 2.0,
          camera: { pos: [1.1, 0.5, 6.2], target: [1.1, 0.4, 0] },
          elements: [
            { type: 'curve2d', expr: '2*x - x^2', color: '#0F766E', label: 'f(x) = 2x−x²' },
            { type: 'curve2d', expr: 'c*x', color: '#D97706', label: 'g(x) = cx' },
            { type: 'area2d', exprTop: '2*x - x^2', exprBottom: 'c*x', aExpr: '0', bExpr: 'b', color: '#0D9488', opacity: 0.34 },
            { type: 'point3d', coords: ['b', '2*b - b^2', '0'], color: '#E11D48', label: 'x = b', dropLine: true },
          ],
        },
        metrics: [
          { label: 'Diện tích ∫(f−g)dx', kind: 'integral', expr: '2*x - x^2', lowerExpr: 'c*x', aExpr: '0', bExpr: 'b', digits: 3, tone: 'positive' },
          { label: 'Giao điểm x*', expr: '2 - c', digits: 2, tone: 'accent' },
        ],
        legend: [
          { label: 'Parabol f(x) = 2x−x²', color: '#0F766E' },
          { label: 'Đường thẳng g(x) = cx', color: '#D97706' },
          { label: 'Miền tích phân', color: '#0D9488' },
        ],
        steps: [
          { title: 'Tìm hoành độ giao điểm', explanation: 'Giải phương trình hoành độ giao điểm để xác định cận tích phân.', latex: '2x - x^2 = cx \\Rightarrow x = 0,\\; x = 2 - c' },
          { title: 'Lập tích phân diện tích', explanation: 'Trên đoạn [0, 2−c], parabol nằm phía trên đường thẳng.', latex: 'S = \\int_0^{2-c} [(2-c)x - x^2]\\,dx' },
          { title: 'Tính nguyên hàm và thay cận', explanation: 'Rút gọn ta thu được công thức diện tích đóng theo c.', latex: 'S = \\frac{(2-c)^3}{6}' },
        ],
        similarExercises: [
          { prompt: 'Tính diện tích khi c = 0 (giới hạn bởi trục hoành).', hint: 'Thay c = 0 vào S = (2−c)³/6.', answerLatex: 'S = \\frac{4}{3}' },
          { prompt: 'Tìm c ∈ [0, 2) để diện tích đúng bằng 1/6.', hint: 'Giải (2−c)³ = 1.', answerLatex: 'c = 1' },
        ],
        createdAt: Date.now(),
        source: 'template',
      };
    }

    return {
      id,
      title: 'Tối ưu có điều kiện (Lagrange) trên mặt cong 3D',
      topic: 'optimization',
      summary: 'Mặt mục tiêu f(x,y) = 0.25(x²+y²) + 0.2xy giao với đường ràng buộc x + y = c và điểm cực tiểu tương ứng.',
      problemStatement: problem,
      mainFormulaLatex: '\\min f(x,y) = 0.25(x^2+y^2) + 0.2xy \\quad \\text{với } x + y = c',
      intuition: 'Kéo thanh trượt c để di chuyển mặt phẳng ràng buộc; điểm đỏ luôn trượt đúng theo đáy cực tiểu dọc đường giao.',
      parameters: [
        { key: 'c', label: 'Hằng số ràng buộc c', symbolLatex: 'c', min: -2.4, max: 2.4, step: 0.1, defaultValue: 1.8 },
      ],
      scene: {
        mode: '3d',
        xMin: -2.4,
        xMax: 2.4,
        yMin: -2.4,
        yMax: 2.4,
        camera: { pos: [5.2, 4.2, 5.2], target: [0, 0.4, 0] },
        elements: [
          { type: 'surface3d', expr: '0.25*(x^2 + y^2) + 0.2*x*y', opacity: 0.84, wireframe: true, contours: true },
          { type: 'plane3d', aExpr: '1', bExpr: '1', cExpr: '0', dExpr: 'c', color: '#E11D48', opacity: 0.22 },
          {
            type: 'parametricCurve3d',
            xExpr: 'c/2 + t',
            yExpr: 'c/2 - t',
            zExpr: '0.25*((c/2+t)^2 + (c/2-t)^2) + 0.2*(c/2+t)*(c/2-t) + 0.04',
            tMin: -1.8,
            tMax: 1.8,
            color: '#E11D48',
          },
          {
            type: 'point3d',
            coords: ['c/2', 'c/2', '0.25*(c^2/2) + 0.2*(c^2/4) + 0.06'],
            color: '#E11D48',
            label: 'Điểm tối ưu M*',
            dropLine: true,
          },
        ],
      },
      metrics: [
        { label: 'Giá trị min f(M*)', expr: '0.175*c^2', digits: 3, tone: 'positive' },
        { label: 'Tọa độ x* = y*', expr: 'c/2', digits: 2, tone: 'accent' },
      ],
      legend: [
        { label: 'Mặt hàm mục tiêu f(x,y)', color: '#0284C7' },
        { label: 'Đường ràng buộc x + y = c', color: '#E11D48' },
      ],
      steps: [
        { title: 'Lập hàm Lagrange', explanation: 'Kết hợp hàm mục tiêu và điều kiện ràng buộc bằng nhân tử λ.', latex: '\\mathcal{L}(x,y,\\lambda) = 0.25(x^2+y^2) + 0.2xy - \\lambda(x+y-c)' },
        { title: 'Giải hệ đạo hàm riêng bằng 0', explanation: 'Đặt ∇L = 0 và sử dụng tính đối xứng x, y.', latex: '0.5x + 0.2y = \\lambda, \\; 0.2x + 0.5y = \\lambda \\Rightarrow x = y = c/2' },
        { title: 'Tính giá trị tối ưu', explanation: 'Thay điểm M*(c/2, c/2) vào f(x, y).', latex: 'f_{\\min} = 0.175\\,c^2' },
      ],
      similarExercises: [
        { prompt: 'Với c = 2, tính giá trị nhỏ nhất của f và nhân tử Lagrange λ.', hint: 'Thay x = y = 1 vào 0.5x + 0.2y = λ.', answerLatex: 'f_{\\min} = 0.7,\\; \\lambda = 0.7' },
        { prompt: 'Đổi ràng buộc thành x − y = c, điểm tối ưu nằm trên đường nào?', hint: 'Do đối xứng, thử f_x = −f_y.', answerLatex: 'x = -y = c/2' },
      ],
      createdAt: Date.now(),
      source: 'template',
    };
  };

  const ALLOWED_EXTRACTED_TOPICS = new Set(['linear_algebra', 'calculus_1', 'calculus_2']);

  app.post('/api/custom-lab/extract', express.json({ limit: '8mb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`extract:${clientIp}`, 18)) {
      res.status(429).json({ error: 'Bạn quét đề bài quá nhanh. Vui lòng chờ trong giây lát rồi thử lại.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const { image, error: imageError } = sanitizeImage(body.image);
    if (imageError) {
      res.status(400).json({ error: imageError });
      return;
    }
    const rawText = sanitizeText(body.problem, 2000);
    if (!rawText && !image) {
      res.status(400).json({ error: 'Vui lòng cung cấp ảnh hoặc văn bản đề bài để trích xuất.' });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chưa tìm thấy khóa GEMINI_API_KEY trên máy chủ. Hãy kiểm tra phần Settings > Secrets.',
      });
      return;
    }

    const systemInstruction = [
      'Bạn là một module trích xuất đề bài toán học, KHÔNG được giải bài toán, KHÔNG được suy diễn thêm bất kỳ dữ kiện nào ngoài những gì xuất hiện trong ảnh/văn bản đầu vào.',
      'Nhiệm vụ: Đọc ảnh/văn bản đề bài sinh viên cung cấp, trích xuất thuần túy, trả về ĐÚNG định dạng JSON theo schema.',
      'QUY TẮC BẮT BUỘC:',
      '- topic chỉ nhận một trong: "linear_algebra", "calculus_1", "calculus_2", hoặc "" nếu không xác định được.',
      '- subtopic: chuyên đề cụ thể (vd: dinh_thuc, gioi_han, dao_ham, tich_phan, cuc_tri_ham_nhieu_bien).',
      '- raw_problem_text: chép lại chính xác đề bài, giữ nguyên ký hiệu toán học.',
      '- given_values: danh sách các cặp { name, value } chỉ lấy dữ kiện có mặt rõ ràng trong đề.',
      '- question_asked: câu hỏi/yêu cầu chính xác của đề.',
      '- confidence: số từ 0 đến 1 thể hiện mức độ chắc chắn đã đọc đúng đề; hạ thấp nếu ảnh mờ hoặc chữ viết tay khó đọc.',
      '- ambiguous_parts: liệt kê mọi phần mờ/không rõ ràng/khó đọc, để mảng rỗng nếu không có. KHÔNG được đoán mò giá trị.',
      '- Nếu confidence < 0.6, đặt needs_human_review = true.',
      '- TUYỆT ĐỐI không giải bài toán, không tính toán bất kỳ con số nào.',
    ].join('\n');

    const userText = rawText
      ? `Văn bản đề bài đầu vào:\n${rawText}\n\nHãy trích xuất thuần túy thành JSON (không giải bài).`
      : 'Hãy đọc đề bài trong ảnh đính kèm và trích xuất thuần túy thành JSON (không giải bài).';

    const inputPayload = image
      ? [
          { type: 'image' as const, mime_type: image.mimeType, data: image.data },
          { type: 'text' as const, text: userText },
        ]
      : userText;

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const response = await Promise.race([
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: systemInstruction,
          input: inputPayload,
          generation_config: { thinking_level: 'low' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                topic: {
                  type: 'string',
                  description: 'One of linear_algebra, calculus_1, calculus_2, or empty string if unknown.',
                },
                subtopic: { type: 'string' },
                raw_problem_text: { type: 'string' },
                given_values: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      value: { type: 'string' },
                    },
                    required: ['name', 'value'],
                  },
                },
                question_asked: { type: 'string' },
                confidence: { type: 'number' },
                ambiguous_parts: {
                  type: 'array',
                  items: { type: 'string' },
                },
                needs_human_review: { type: 'boolean' },
              },
              required: [
                'topic',
                'subtopic',
                'raw_problem_text',
                'given_values',
                'question_asked',
                'confidence',
                'ambiguous_parts',
              ],
            },
          },
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('EXTRACT_TIMEOUT')), 20000);
        }),
      ]);

      const rawOutput = (response.output_text ?? '').trim();
      if (!rawOutput) {
        res.status(502).json({ error: 'Mô hình AI chưa trả về kết quả trích xuất. Vui lòng thử lại.' });
        return;
      }

      const jsonMatch = rawOutput.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        res.status(502).json({ error: 'Dữ liệu trích xuất không đúng định dạng JSON.' });
        return;
      }

      const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
      const rawTopic = typeof parsed.topic === 'string' ? parsed.topic.trim() : '';
      const topic = ALLOWED_EXTRACTED_TOPICS.has(rawTopic)
        ? (rawTopic as 'linear_algebra' | 'calculus_1' | 'calculus_2')
        : null;
      const subtopic = sanitizeText(parsed.subtopic, 80);
      const rawProblemText = sanitizeText(parsed.raw_problem_text, 2000);
      const questionAsked = sanitizeText(parsed.question_asked, 400);

      const givenValues: Record<string, string> = {};
      if (Array.isArray(parsed.given_values)) {
        for (const item of parsed.given_values.slice(0, 16)) {
          if (item && typeof item === 'object') {
            const k = sanitizeText((item as Record<string, unknown>).name, 60);
            const v = sanitizeText((item as Record<string, unknown>).value, 240);
            if (k && v) givenValues[k] = v;
          }
        }
      } else if (parsed.given_values && typeof parsed.given_values === 'object') {
        const entries = Object.entries(parsed.given_values as Record<string, unknown>).slice(0, 16);
        for (const [rawKey, rawVal] of entries) {
          const k = sanitizeText(rawKey, 60);
          const v = sanitizeText(rawVal, 240);
          if (k && v) givenValues[k] = v;
        }
      }

      const ambiguousParts: string[] = Array.isArray(parsed.ambiguous_parts)
        ? parsed.ambiguous_parts
            .map((p) => sanitizeText(p, 240))
            .filter(Boolean)
            .slice(0, 10)
        : [];

      const rawConf = typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
        ? parsed.confidence
        : 0.5;
      const confidence = Math.max(0, Math.min(1, Number(rawConf.toFixed(2))));

      const extraction: {
        topic: 'linear_algebra' | 'calculus_1' | 'calculus_2' | null;
        subtopic: string;
        raw_problem_text: string;
        given_values: Record<string, string>;
        question_asked: string;
        confidence: number;
        ambiguous_parts: string[];
        needs_human_review?: boolean;
      } = {
        topic,
        subtopic,
        raw_problem_text: rawProblemText,
        given_values: givenValues,
        question_asked: questionAsked,
        confidence,
        ambiguous_parts: ambiguousParts,
      };
      if (confidence < 0.6 || parsed.needs_human_review === true) {
        extraction.needs_human_review = true;
      }

      res.json({ extraction });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'EXTRACT_TIMEOUT') {
        res.status(504).json({ error: 'Quá thời gian trích xuất đề bài. Vui lòng thử ảnh rõ hơn hoặc gõ trực tiếp.' });
        return;
      }
      res.status(502).json({ error: 'Không thể trích xuất đề bài lúc này. Vui lòng thử lại hoặc nhập trực tiếp.' });
    } finally {
      if (timer) clearTimeout(timer);
    }
  });

  app.post('/api/custom-lab/solve', express.json({ limit: '256kb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`solve:${clientIp}`, 14)) {
      res.status(429).json({ error: 'Bạn gửi yêu cầu giải toán quá nhanh. Vui lòng chờ trong giây lát rồi thử lại.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawExt =
      body.extraction && typeof body.extraction === 'object'
        ? (body.extraction as Record<string, unknown>)
        : null;
    if (!rawExt) {
      res.status(400).json({ error: 'insufficient_data', reason: 'Thiếu dữ liệu JSON từ module Extractor.' });
      return;
    }

    const ambiguousParts = Array.isArray(rawExt.ambiguous_parts)
      ? rawExt.ambiguous_parts.map((p) => sanitizeText(p, 240)).filter(Boolean).slice(0, 10)
      : [];
    const rawConf =
      typeof rawExt.confidence === 'number' && Number.isFinite(rawExt.confidence)
        ? rawExt.confidence
        : 0;
    const needsHumanReview = rawExt.needs_human_review === true || rawConf < 0.6;
    const rawProblemText = sanitizeText(rawExt.raw_problem_text, 2000);

    // Hard stop: never guess when Extractor flagged ambiguous parts or needs_human_review
    if (ambiguousParts.length > 0 || needsHumanReview) {
      const reasonParts: string[] = [];
      if (needsHumanReview) {
        reasonParts.push(`Độ tin cậy trích xuất thấp (${Math.round(Math.max(0, Math.min(1, rawConf)) * 100)}%, cần rà soát).`);
      }
      if (ambiguousParts.length > 0) {
        reasonParts.push(`Còn phần chưa rõ: ${ambiguousParts.join('; ')}`);
      }
      res.status(422).json({
        error: 'insufficient_data',
        reason: reasonParts.join(' '),
      });
      return;
    }

    if (!rawProblemText) {
      res.status(422).json({
        error: 'insufficient_data',
        reason: 'Không có nội dung đề bài (raw_problem_text) từ Extractor.',
      });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chưa tìm thấy khóa GEMINI_API_KEY trên máy chủ. Hãy kiểm tra phần Settings > Secrets.',
      });
      return;
    }

    const cleanTopic =
      typeof rawExt.topic === 'string' && ALLOWED_EXTRACTED_TOPICS.has(rawExt.topic.trim())
        ? rawExt.topic.trim()
        : null;
    const cleanGiven: Record<string, string> = {};
    if (rawExt.given_values && typeof rawExt.given_values === 'object' && !Array.isArray(rawExt.given_values)) {
      for (const [k, v] of Object.entries(rawExt.given_values as Record<string, unknown>).slice(0, 16)) {
        const sk = sanitizeText(k, 60);
        const sv = sanitizeText(v, 240);
        if (sk && sv) cleanGiven[sk] = sv;
      }
    }
    const extractorJson = {
      topic: cleanTopic,
      subtopic: sanitizeText(rawExt.subtopic, 80),
      raw_problem_text: rawProblemText,
      given_values: cleanGiven,
      question_asked: sanitizeText(rawExt.question_asked, 400),
      confidence: Math.max(0, Math.min(1, Number(rawConf.toFixed(2)))),
      ambiguous_parts: ambiguousParts,
    };

    const allowedModulesSummary = Object.entries(MODULE_PARAM_BOUNDS)
      .map(([modId, bounds]) => {
        const keys = Object.entries(bounds)
          .map(([k, [lo, hi]]) => `${k}[${lo}..${hi}]`)
          .join(', ');
        return `- ${modId}: ${keys}`;
      })
      .join('\n');

    const systemInstruction = [
      'Bạn là module giải toán, nhận đầu vào là JSON đã được trích xuất từ module Extractor (không phải ảnh gốc).',
      'Giải bài toán từng bước tường minh bằng tiếng Việt, không nhảy bước, để module Critic có thể kiểm tra độc lập từng bước.',
      'Nếu dữ liệu đề bài từ Extractor vẫn thiếu hoặc mâu thuẫn không thể giải chắc chắn, đặt insufficient_data = true và ghi rõ insufficient_reason.',
      'scene_3d_params.scene_type BẮT BUỘC chọn ĐÚNG một trong các module ID hợp lệ sau (không tự sáng tạo field mới):',
      allowedModulesSummary,
      'scene_3d_params.parameters chỉ trả các cặp { name, value } là SỐ thực nằm đúng trong miền cho phép của scene_type đã chọn.',
      'Mọi công thức expression_latex và final_answer.latex phải là LaTeX chuẩn (không bọc $$).',
      'self_reported_confidence là số từ 0 đến 1.',
    ].join('\n');

    const userPrompt = `Dữ liệu đầu vào từ Extractor:\n${JSON.stringify(extractorJson, null, 2)}\n\nHãy giải bài toán từng bước và trả về JSON theo schema.`;

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const response = await Promise.race([
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: systemInstruction,
          input: userPrompt,
          generation_config: { thinking_level: 'medium' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                insufficient_data: { type: 'boolean' },
                insufficient_reason: { type: 'string' },
                solution_steps: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      step_number: { type: 'integer' },
                      explanation: { type: 'string' },
                      expression_latex: { type: 'string' },
                    },
                    required: ['step_number', 'explanation', 'expression_latex'],
                  },
                },
                final_answer_value: { type: 'string' },
                final_answer_latex: { type: 'string' },
                scene_type: { type: 'string' },
                scene_parameters: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      name: { type: 'string' },
                      value: { type: 'number' },
                    },
                    required: ['name', 'value'],
                  },
                },
                self_reported_confidence: { type: 'number' },
              },
              required: [
                'insufficient_data',
                'solution_steps',
                'final_answer_value',
                'final_answer_latex',
                'scene_type',
                'scene_parameters',
                'self_reported_confidence',
              ],
            },
          },
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('SOLVE_TIMEOUT')), 28000);
        }),
      ]);

      const rawOutput = (response.output_text ?? '').trim();
      const jsonMatch = rawOutput.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        res.status(502).json({ error: 'Dữ liệu lời giải không đúng định dạng JSON.' });
        return;
      }

      const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
      if (parsed.insufficient_data === true) {
        res.status(422).json({
          error: 'insufficient_data',
          reason:
            sanitizeText(parsed.insufficient_reason, 360) ||
            'Đề bài chưa đủ dữ kiện để giải chính xác.',
        });
        return;
      }

      const steps = Array.isArray(parsed.solution_steps)
        ? parsed.solution_steps
            .slice(0, 16)
            .map((item, idx) => {
              const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
              return {
                step_number:
                  typeof obj.step_number === 'number' && Number.isFinite(obj.step_number)
                    ? Math.max(1, Math.round(obj.step_number))
                    : idx + 1,
                explanation: sanitizeText(obj.explanation, 500),
                expression_latex: sanitizeText(obj.expression_latex, 400),
              };
            })
            .filter((s) => s.explanation || s.expression_latex)
        : [];

      const rawSceneType = typeof parsed.scene_type === 'string' ? parsed.scene_type.trim() : '';
      const fallbackByTopic: Record<string, string> = {
        linear_algebra: 'la-transform',
        calculus_1: 'c1-derivative',
        calculus_2: 'c2-extrema',
      };
      const sceneType = VALID_MODULE_IDS.has(rawSceneType)
        ? rawSceneType
        : fallbackByTopic[cleanTopic ?? ''] ?? 'la-transform';
      const bounds = MODULE_PARAM_BOUNDS[sceneType] ?? {};
      const parameters: Record<string, number> = {};
      if (Array.isArray(parsed.scene_parameters)) {
        for (const item of parsed.scene_parameters.slice(0, 16)) {
          if (!item || typeof item !== 'object') continue;
          const name = typeof (item as Record<string, unknown>).name === 'string'
            ? ((item as Record<string, unknown>).name as string).trim()
            : '';
          const value = (item as Record<string, unknown>).value;
          if (!name || typeof value !== 'number' || !Number.isFinite(value)) continue;
          const range = bounds[name];
          if (!range) continue;
          const clamped = Math.max(range[0], Math.min(range[1], Number(value.toFixed(3))));
          parameters[name] = clamped;
        }
      }

      const rawSelfConf =
        typeof parsed.self_reported_confidence === 'number' &&
        Number.isFinite(parsed.self_reported_confidence)
          ? parsed.self_reported_confidence
          : 0.7;

      const solution = {
        solution_steps: steps,
        final_answer: {
          value: sanitizeText(parsed.final_answer_value, 240),
          latex: sanitizeText(parsed.final_answer_latex, 320),
        },
        scene_3d_params: {
          scene_type: sceneType,
          parameters,
        },
        self_reported_confidence: Math.max(0, Math.min(1, Number(rawSelfConf.toFixed(2)))),
      };

      res.json(solution);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'SOLVE_TIMEOUT') {
        res.status(504).json({ error: 'Quá thời gian giải toán. Vui lòng thử lại.' });
        return;
      }
      res.status(502).json({ error: 'Không thể giải bài toán lúc này. Vui lòng thử lại.' });
    } finally {
      if (timer) clearTimeout(timer);
    }
  });

  app.post('/api/custom-lab/critic', express.json({ limit: '256kb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`critic:${clientIp}`, 14)) {
      res.status(429).json({ error: 'Bạn gửi yêu cầu kiểm chứng quá nhanh. Vui lòng chờ trong giây lát rồi thử lại.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawProblemText = sanitizeText(body.raw_problem_text, 2000);
    const rawSolver =
      body.solver && typeof body.solver === 'object'
        ? (body.solver as Record<string, unknown>)
        : null;

    if (!rawProblemText || !rawSolver) {
      res.status(400).json({ error: 'Thiếu đề bài gốc (raw_problem_text) hoặc kết quả từ Solver.' });
      return;
    }

    const solverFinalObj =
      rawSolver.final_answer && typeof rawSolver.final_answer === 'object'
        ? (rawSolver.final_answer as Record<string, unknown>)
        : {};
    const solverAnswerValue = sanitizeText(solverFinalObj.value, 240);
    const solverAnswerLatex = sanitizeText(solverFinalObj.latex, 320);
    const solverAnswerDisplay = solverAnswerValue || solverAnswerLatex;

    const solverSteps = Array.isArray(rawSolver.solution_steps)
      ? rawSolver.solution_steps.slice(0, 16).map((item, idx) => {
          const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
          return {
            step_number:
              typeof obj.step_number === 'number' && Number.isFinite(obj.step_number)
                ? Math.max(1, Math.round(obj.step_number))
                : idx + 1,
            explanation: sanitizeText(obj.explanation, 500),
            expression_latex: sanitizeText(obj.expression_latex, 400),
          };
        })
      : [];

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chưa tìm thấy khóa GEMINI_API_KEY trên máy chủ. Hãy kiểm tra phần Settings > Secrets.',
      });
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      // Stage 1 (TRUE BLIND SOLVE): Critic sees ONLY raw_problem_text — zero access to Solver output
      const blindSolvePrompt = `Đề bài gốc:\n${rawProblemText}\n\nHãy tự giải độc lập hoàn toàn từ đầu và ghi lại đáp án cuối cùng của chính bạn kèm tóm tắt các bước chính.`;
      const blindResponse = await Promise.race([
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: [
            'Bạn là giáo sư toán học khó tính đang tự giải độc lập một đề bài.',
            'Tự tính cẩn thận từng bước từ đầu, kiểm tra lại dấu, điều kiện biên và các lỗi thường gặp.',
            'Trả về đúng JSON theo schema gồm my_independent_answer (đáp án cuối ngắn gọn, rõ ràng) và independent_steps_summary.',
          ].join('\n'),
          input: blindSolvePrompt,
          generation_config: { thinking_level: 'medium' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                my_independent_answer: { type: 'string' },
                independent_steps_summary: { type: 'string' },
              },
              required: ['my_independent_answer', 'independent_steps_summary'],
            },
          },
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('CRITIC_TIMEOUT')), 22000);
        }),
      ]);
      if (timer) clearTimeout(timer);

      const blindRaw = (blindResponse.output_text ?? '').trim();
      const blindMatch = blindRaw.match(/\{[\s\S]*\}/);
      if (!blindMatch) {
        res.status(502).json({ error: 'Critic không trả về JSON hợp lệ ở bước tự giải độc lập.' });
        return;
      }
      const blindParsed = JSON.parse(blindMatch[0]) as Record<string, unknown>;
      const lockedIndependentAnswer = sanitizeText(blindParsed.my_independent_answer, 320);
      const independentSummary = sanitizeText(blindParsed.independent_steps_summary, 1000);
      if (!lockedIndependentAnswer) {
        res.status(502).json({ error: 'Critic chưa tạo được đáp án độc lập.' });
        return;
      }

      // Stage 2 (COMPARE & JUDGE): Now compare locked independent answer against Solver JSON
      const solverSummary = {
        solution_steps: solverSteps,
        final_answer: {
          value: solverAnswerValue,
          latex: solverAnswerLatex,
        },
        self_reported_confidence:
          typeof rawSolver.self_reported_confidence === 'number'
            ? rawSolver.self_reported_confidence
            : undefined,
      };

      const comparePrompt = [
        `Đề bài gốc:\n${rawProblemText}`,
        '',
        `Đáp án độc lập BẠN ĐÃ TỰ GIẢI (đã khóa từ Bước 1):\n${lockedIndependentAnswer}`,
        `Tóm tắt cách giải của bạn:\n${independentSummary}`,
        '',
        `Lời giải của module Solver để đối chiếu (Bước 2):\n${JSON.stringify(solverSummary, null, 2)}`,
        '',
        'Hãy so sánh kỹ từng bước của Solver với kết quả độc lập của bạn, kiểm tra lỗi ngộ nhận phổ biến (common misconception), và trả JSON theo schema.',
      ].join('\n');

      const judgeResponse = await Promise.race([
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction: [
            'Bạn là module kiểm chứng độc lập, đóng vai giáo sư chấm bài khó tính.',
            'Đáp án độc lập từ Bước 1 đã được khóa cứng — không sửa lại nó để chiều theo Solver.',
            'QUY TẮC BẮT BUỘC:',
            '- match = true chỉ khi đáp án của Solver tương đương toán học với đáp án độc lập của bạn.',
            '- Nếu match = false, discrepancy_detail PHẢI nêu chính xác bước nào lệch và vì sao.',
            '- Ngay cả khi hai đáp án khớp nhau, nếu nghi ngờ cả hai cùng dính một lỗi/ngộ nhận toán học phổ biến (common misconception), PHẢI đặt verdict = "flagged_for_review" và giải thích rõ trong discrepancy_detail.',
            '- Chỉ đặt verdict = "approved" khi: match = true VÀ confidence_in_verdict >= 0.85 VÀ không có nghi ngờ lỗi phổ biến.',
          ].join('\n'),
          input: comparePrompt,
          generation_config: { thinking_level: 'low' },
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                match: { type: 'boolean' },
                discrepancy_detail: { type: 'string' },
                verdict: {
                  type: 'string',
                  description: 'One of approved, flagged_for_review, rejected.',
                },
                confidence_in_verdict: { type: 'number' },
              },
              required: ['match', 'discrepancy_detail', 'verdict', 'confidence_in_verdict'],
            },
          },
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('CRITIC_TIMEOUT')), 20000);
        }),
      ]);

      const judgeRaw = (judgeResponse.output_text ?? '').trim();
      const judgeMatch = judgeRaw.match(/\{[\s\S]*\}/);
      if (!judgeMatch) {
        res.status(502).json({ error: 'Critic không trả về JSON hợp lệ ở bước đối chiếu.' });
        return;
      }
      const judgeParsed = JSON.parse(judgeMatch[0]) as Record<string, unknown>;
      const match = judgeParsed.match === true;
      const discrepancyDetail = sanitizeText(judgeParsed.discrepancy_detail, 700);
      const rawConf =
        typeof judgeParsed.confidence_in_verdict === 'number' &&
        Number.isFinite(judgeParsed.confidence_in_verdict)
          ? judgeParsed.confidence_in_verdict
          : 0.5;
      const confidenceInVerdict = Math.max(0, Math.min(1, Number(rawConf.toFixed(2))));

      const rawVerdict = typeof judgeParsed.verdict === 'string' ? judgeParsed.verdict.trim() : '';
      let verdict: 'approved' | 'flagged_for_review' | 'rejected' =
        rawVerdict === 'approved' || rawVerdict === 'flagged_for_review' || rawVerdict === 'rejected'
          ? rawVerdict
          : match
            ? 'flagged_for_review'
            : 'rejected';

      // Deterministic server-side enforcement of the strict approval rule
      if (verdict === 'approved' && (!match || confidenceInVerdict < 0.85)) {
        verdict = match ? 'flagged_for_review' : 'rejected';
      }
      if (!match && verdict === 'approved') {
        verdict = 'rejected';
      }

      res.json({
        my_independent_answer: lockedIndependentAnswer,
        solver_answer: solverAnswerDisplay,
        match,
        discrepancy_detail: discrepancyDetail,
        verdict,
        confidence_in_verdict: confidenceInVerdict,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'CRITIC_TIMEOUT') {
        res.status(504).json({ error: 'Quá thời gian kiểm chứng độc lập. Vui lòng thử lại.' });
        return;
      }
      res.status(502).json({ error: 'Không thể chạy kiểm chứng Critic lúc này. Vui lòng thử lại.' });
    } finally {
      if (timer) clearTimeout(timer);
    }
  });

  app.post('/api/custom-lab/generate', express.json({ limit: '8mb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`custom-lab:${clientIp}`, 12)) {
      res.status(429).json({ error: 'Bạn tạo phòng Lab quá nhanh. Vui lòng chờ trong giây lát rồi thử lại.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const { image, error: imageError } = sanitizeImage(body.image);
    if (imageError) {
      res.status(400).json({ error: imageError });
      return;
    }
    const rawProblem = sanitizeText(body.problem, 1200);
    const problem =
      rawProblem ||
      (image
        ? 'Hãy đọc bài toán trong ảnh này và xây dựng một Phòng Lab 3D tương tác hoàn chỉnh cho nó.'
        : '');
    if (!problem) {
      res.status(400).json({ error: 'Vui lòng dán đề bài, gõ công thức hoặc đính kèm ảnh đề giấy.' });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.json({ lab: buildFallbackCustomLab(problem), source: 'template' });
      return;
    }

    const compilerPrompt = [
      'Bạn là bộ biên dịch Toán → Phòng Lab 3D tương tác (JSON). Nhiệm vụ: nhận bất kỳ bài toán toán học nào (văn bản hoặc ảnh đề giấy) và xuất DUY NHẤT 1 đối tượng JSON hợp lệ theo cấu trúc sau (không thêm markdown ngoài JSON):',
      '{',
      '  "title": "Tiêu đề ngắn tiếng Việt",',
      '  "topic": "linear-algebra" | "calculus-1" | "calculus-2" | "optimization" | "geometry",',
      '  "summary": "1 câu mô tả mô hình 3D",',
      '  "problemStatement": "Tóm tắt đề bài",',
      '  "mainFormulaLatex": "Công thức KaTeX chính",',
      '  "intuition": "1 câu hướng dẫn kéo thanh trượt để hiểu bản chất",',
      '  "parameters": [{ "key": "a", "label": "Tên tham số", "symbolLatex": "a", "min": -2, "max": 2, "step": 0.1, "defaultValue": 1 }], // 1..4 thanh trượt thật',
      '  "scene": {',
      '    "mode": "2d" | "3d",',
      '    "xMin": -2.5, "xMax": 2.5, "yMin": -2.5, "yMax": 2.5,',
      '    "elements": [',
      '      // Chọn 2..6 phần tử phù hợp nhất từ các loại sau (biểu thức dùng biến x,y,t và các key của parameters; dùng * cho nhân, ^ cho lũy thừa, KHÔNG dùng LaTeX trong expr):',
      '      { "type": "curve2d", "expr": "...", "xMin": "-2", "xMax": "2", "color": "#0F766E", "label": "..." }',
      '      { "type": "area2d", "exprTop": "...", "exprBottom": "0", "aExpr": "0", "bExpr": "b", "color": "#0D9488", "opacity": 0.34 }',
      '      { "type": "revolution3d", "expr": "...", "aExpr": "0", "bExpr": "b", "sweepDegExpr": "angle", "color": "#0D9488", "opacity": 0.78 }',
      '      { "type": "surface3d", "expr": "...", "opacity": 0.86, "wireframe": true, "contours": true }',
      '      { "type": "contour3d", "expr": "...", "levelExpr": "c", "color": "#E11D48", "onSurface": true, "surfaceExpr": "...", "onFloor": true }',
      '      { "type": "parametricCurve3d", "xExpr": "...", "yExpr": "...", "zExpr": "...", "tMin": -2, "tMax": 2, "color": "#E11D48" }',
      '      { "type": "vector3d", "origin": ["0","0","0"], "end": ["1","0","0"], "color": "#DC2626", "label": "v" }',
      '      { "type": "point3d", "coords": ["x0","y0","z0"], "color": "#E11D48", "label": "M*", "dropLine": true }',
      '      { "type": "plane3d", "aExpr": "1", "bExpr": "1", "cExpr": "0", "dExpr": "c", "color": "#E11D48", "opacity": 0.22 }',
      '      { "type": "parallelepiped3d", "v1": ["...","...","..."], "v2": ["...","...","..."], "v3": ["...","...","..."], "color": "#2563EB", "opacity": 0.3 }',
      '    ]',
      '  },',
      '  "metrics": [{ "label": "Tên số liệu", "expr": "...", "kind": "expr" | "integral" | "revolutionVolume", "lowerExpr": "0", "aExpr": "0", "bExpr": "b", "digits": 2, "tone": "positive" | "accent" }],',
      '  "legend": [{ "label": "...", "color": "#0F766E" }],',
      '  "steps": [{ "title": "Bước 1", "explanation": "...", "latex": "..." }], // 3..4 bước ngắn gọn',
      '  "similarExercises": [{ "prompt": "...", "hint": "...", "answerLatex": "..." }] // 2 bài tập tương tự',
      '}',
      'Quy tắc: Tất cả hệ số expr phải scale gọn trong khoảng [-2.5, 2.5] để nhìn đẹp trên 3D. Có thể dùng det3(a,b,c,d,e,f,g,h,i) cho định thức 3x3.',
      `Đề bài sinh viên/giảng viên nhập: ${problem}`,
    ].join('\n');

    const inputPayload = image
      ? [
          { type: 'image' as const, mime_type: image.mimeType, data: image.data },
          { type: 'text' as const, text: compilerPrompt },
        ]
      : compilerPrompt;

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const response = await Promise.race([
        ai.interactions.create({
          model: 'gemini-helium',
          input: inputPayload,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('CUSTOM_LAB_TIMEOUT')), 24000);
        }),
      ]);

      const raw = (response.output_text ?? '').trim();
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        const sanitized = sanitizeCustomLabSpec(parsed, problem);
        if (sanitized) {
          res.json({ lab: sanitized, source: 'ai' });
          return;
        }
      }
      res.json({ lab: buildFallbackCustomLab(problem), source: 'template' });
    } catch {
      res.json({ lab: buildFallbackCustomLab(problem), source: 'template' });
    } finally {
      if (timer) clearTimeout(timer);
    }
  });

  const parseJsonSafely = (rawText: string | undefined): Record<string, unknown> | null => {
    const raw = (rawText ?? '').trim();
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    try {
      const parsed: unknown = JSON.parse(jsonMatch[0]);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  };

  const runInteractionWithTimeout = async <T,>(promise: Promise<T>, label: string, ms = 24000): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`${label}_TIMEOUT`)), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  app.post('/api/custom-lab/generate-verified', express.json({ limit: '8mb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`custom-lab-verified:${clientIp}`, 12)) {
      res.status(429).json({ error: 'Bạn tạo phòng Lab quá nhanh. Vui lòng chờ trong giây lát rồi thử lại.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const { image, error: imageError } = sanitizeImage(body.image);
    if (imageError) {
      res.status(400).json({ error: imageError });
      return;
    }
    const rawProblem = sanitizeText(body.problem, 1200);
    const problem =
      rawProblem ||
      (image
        ? 'Hãy đọc bài toán trong ảnh này và xây dựng một Phòng Lab 3D tương tác hoàn chỉnh cho nó.'
        : '');
    if (!problem) {
      res.status(400).json({ error: 'Vui lòng dán đề bài, gõ công thức hoặc đính kèm ảnh đề giấy.' });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.json({ lab: buildFallbackCustomLab(problem), source: 'template' });
      return;
    }

    try {
      // Bước 1: Extractor — chỉ đọc đề, không giải
      const extractorPrompt = [
        'Bạn là module trích xuất đề bài toán học, KHÔNG được giải bài toán, KHÔNG suy diễn thêm dữ kiện ngoài ảnh/văn bản đầu vào.',
        'Trả về DUY NHẤT JSON: { "topic": "...", "subtopic": "...", "raw_problem_text": "...", "given_values": {}, "question_asked": "...", "confidence": 0-1, "ambiguous_parts": [] }',
        'Nếu confidence < 0.6, thêm field "needs_human_review": true. Không đoán mò nếu ảnh mờ/chữ khó đọc.',
      ].join('\n');

      const extractorInput = image
        ? [
            { type: 'image' as const, mime_type: image.mimeType, data: image.data },
            { type: 'text' as const, text: `${extractorPrompt}\n\nGhi chú thêm: ${problem}` },
          ]
        : `${extractorPrompt}\n\nĐề bài đầu vào: ${problem}`;

      const extractorRes = await runInteractionWithTimeout(
        ai.interactions.create({
          model: 'gemini-helium',
          input: extractorInput,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        'CUSTOM_LAB_EXTRACTOR',
        24000,
      );
      const extracted = parseJsonSafely(extractorRes.output_text);
      const ambiguousParts = Array.isArray(extracted?.ambiguous_parts)
        ? extracted.ambiguous_parts.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        : [];
      const extractedConfidence =
        typeof extracted?.confidence === 'number' && Number.isFinite(extracted.confidence)
          ? extracted.confidence
          : 1;

      if (extracted?.needs_human_review === true || extractedConfidence < 0.6 || ambiguousParts.length > 0) {
        res.json({
          status: 'needs_review',
          reason: ambiguousParts.length > 0 ? ambiguousParts : ['Đề bài chưa đủ rõ ràng hoặc độ tin cậy thấp (< 0.6).'],
          lab: buildFallbackCustomLab(problem),
          source: 'template',
        });
        return;
      }

      // Bước 2: Solver — giải + sinh scene 3D theo ĐÚNG schema compilerPrompt của endpoint cũ
      const solverPrompt = [
        'Bạn là bộ biên dịch Toán → Phòng Lab 3D tương tác (JSON). Nhiệm vụ: nhận bất kỳ bài toán toán học nào (văn bản hoặc ảnh đề giấy) và xuất DUY NHẤT 1 đối tượng JSON hợp lệ theo cấu trúc sau (không thêm markdown ngoài JSON):',
        '{',
        '  "title": "Tiêu đề ngắn tiếng Việt",',
        '  "topic": "linear-algebra" | "calculus-1" | "calculus-2" | "optimization" | "geometry",',
        '  "summary": "1 câu mô tả mô hình 3D",',
        '  "problemStatement": "Tóm tắt đề bài",',
        '  "mainFormulaLatex": "Công thức KaTeX chính",',
        '  "intuition": "1 câu hướng dẫn kéo thanh trượt để hiểu bản chất",',
        '  "parameters": [{ "key": "a", "label": "Tên tham số", "symbolLatex": "a", "min": -2, "max": 2, "step": 0.1, "defaultValue": 1 }], // 1..4 thanh trượt thật',
        '  "scene": {',
        '    "mode": "2d" | "3d",',
        '    "xMin": -2.5, "xMax": 2.5, "yMin": -2.5, "yMax": 2.5,',
        '    "elements": [',
        '      // Chọn 2..6 phần tử phù hợp nhất từ các loại sau (biểu thức dùng biến x,y,t và các key của parameters; dùng * cho nhân, ^ cho lũy thừa, KHÔNG dùng LaTeX trong expr):',
        '      { "type": "curve2d", "expr": "...", "xMin": "-2", "xMax": "2", "color": "#0F766E", "label": "..." }',
        '      { "type": "area2d", "exprTop": "...", "exprBottom": "0", "aExpr": "0", "bExpr": "b", "color": "#0D9488", "opacity": 0.34 }',
        '      { "type": "revolution3d", "expr": "...", "aExpr": "0", "bExpr": "b", "sweepDegExpr": "angle", "color": "#0D9488", "opacity": 0.78 }',
        '      { "type": "surface3d", "expr": "...", "opacity": 0.86, "wireframe": true, "contours": true }',
        '      { "type": "contour3d", "expr": "...", "levelExpr": "c", "color": "#E11D48", "onSurface": true, "surfaceExpr": "...", "onFloor": true }',
        '      { "type": "parametricCurve3d", "xExpr": "...", "yExpr": "...", "zExpr": "...", "tMin": -2, "tMax": 2, "color": "#E11D48" }',
        '      { "type": "vector3d", "origin": ["0","0","0"], "end": ["1","0","0"], "color": "#DC2626", "label": "v" }',
        '      { "type": "point3d", "coords": ["x0","y0","z0"], "color": "#E11D48", "label": "M*", "dropLine": true }',
        '      { "type": "plane3d", "aExpr": "1", "bExpr": "1", "cExpr": "0", "dExpr": "c", "color": "#E11D48", "opacity": 0.22 }',
        '      { "type": "parallelepiped3d", "v1": ["...","...","..."], "v2": ["...","...","..."], "v3": ["...","...","..."], "color": "#2563EB", "opacity": 0.3 }',
        '    ]',
        '  },',
        '  "metrics": [{ "label": "Tên số liệu", "expr": "...", "kind": "expr" | "integral" | "revolutionVolume", "lowerExpr": "0", "aExpr": "0", "bExpr": "b", "digits": 2, "tone": "positive" | "accent" }],',
        '  "legend": [{ "label": "...", "color": "#0F766E" }],',
        '  "steps": [{ "title": "Bước 1", "explanation": "...", "latex": "..." }], // 3..4 bước ngắn gọn',
        '  "similarExercises": [{ "prompt": "...", "hint": "...", "answerLatex": "..." }] // 2 bài tập tương tự',
        '}',
        'Quy tắc: Tất cả hệ số expr phải scale gọn trong khoảng [-2.5, 2.5] để nhìn đẹp trên 3D. Có thể dùng det3(a,b,c,d,e,f,g,h,i) cho định thức 3x3.',
        `Đề bài đã trích xuất: ${JSON.stringify(extracted ?? { raw_problem_text: problem })}`,
      ].join('\n');

      const solverRes = await runInteractionWithTimeout(
        ai.interactions.create({
          model: 'gemini-helium',
          input: solverPrompt,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        'CUSTOM_LAB_SOLVER',
        24000,
      );
      const solved = parseJsonSafely(solverRes.output_text);
      const sanitizedLab = solved ? sanitizeCustomLabSpec(solved, problem) : null;

      // Bước 3: Critic — tự giải độc lập rồi so sánh với lời giải Solver
      const rawExtractedProblem =
        typeof extracted?.raw_problem_text === 'string' && extracted.raw_problem_text.trim()
          ? extracted.raw_problem_text.trim()
          : problem;
      const criticPrompt = [
        'Bạn là giáo sư chấm bài khó tính. Tự giải lại đề bài gốc sau từ đầu, sau đó mới đối chiếu với lời giải cần kiểm tra.',
        `Đề bài: ${rawExtractedProblem}`,
        `Lời giải cần kiểm tra: ${JSON.stringify({ steps: solved?.steps, finalAnswer: solved?.mainFormulaLatex })}`,
        'Trả về DUY NHẤT JSON: { "my_independent_answer": "...", "match": true|false, "discrepancy_detail": "...", "verdict": "approved"|"flagged_for_review"|"rejected", "confidence_in_verdict": 0-1 }',
        'Chỉ "approved" khi match=true VÀ confidence_in_verdict >= 0.85.',
      ].join('\n');

      const criticRes = await runInteractionWithTimeout(
        ai.interactions.create({
          model: 'gemini-helium',
          input: criticPrompt,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        'CUSTOM_LAB_CRITIC',
        24000,
      );
      const rawCritique = parseJsonSafely(criticRes.output_text);
      const match = rawCritique?.match === true;
      const confidenceInVerdict =
        typeof rawCritique?.confidence_in_verdict === 'number' && Number.isFinite(rawCritique.confidence_in_verdict)
          ? Math.max(0, Math.min(1, rawCritique.confidence_in_verdict))
          : 0;
      const modelVerdict =
        rawCritique?.verdict === 'approved' ||
        rawCritique?.verdict === 'flagged_for_review' ||
        rawCritique?.verdict === 'rejected'
          ? rawCritique.verdict
          : match
            ? 'flagged_for_review'
            : 'rejected';
      const enforcedVerdict =
        modelVerdict === 'approved' && match && confidenceInVerdict >= 0.85
          ? 'approved'
          : match
            ? 'flagged_for_review'
            : 'rejected';

      const critique = {
        my_independent_answer:
          typeof rawCritique?.my_independent_answer === 'string'
            ? rawCritique.my_independent_answer.trim().slice(0, 600)
            : '',
        match,
        discrepancy_detail:
          typeof rawCritique?.discrepancy_detail === 'string'
            ? rawCritique.discrepancy_detail.trim().slice(0, 800)
            : '',
        verdict: enforcedVerdict,
        confidence_in_verdict: confidenceInVerdict,
      };

      if (critique.verdict === 'approved' && sanitizedLab) {
        res.json({ lab: sanitizedLab, source: 'ai-verified', verification: critique });
      } else {
        res.json({
          lab: sanitizedLab || buildFallbackCustomLab(problem),
          source: 'ai-flagged',
          verification: critique,
        });
      }
    } catch {
      res.json({ lab: buildFallbackCustomLab(problem), source: 'template' });
    }
  });

  app.post('/api/studio/suggest-variation', express.json({ limit: '128kb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`studio-suggest:${clientIp}`, 20)) {
      res.json({ suggestions: [] });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawElements = Array.isArray(body.currentElements) ? body.currentElements.slice(0, 12) : [];
    const rawParams = Array.isArray(body.currentParams) ? body.currentParams.slice(0, 8) : [];

    const validParams = rawParams
      .filter((p): p is Record<string, unknown> => Boolean(p) && typeof p === 'object')
      .map((p) => {
        const key = sanitizeText(p.key, 32);
        const min = typeof p.min === 'number' && Number.isFinite(p.min) ? p.min : -5;
        const max = typeof p.max === 'number' && Number.isFinite(p.max) ? p.max : 5;
        const defaultValue =
          typeof p.defaultValue === 'number' && Number.isFinite(p.defaultValue) ? p.defaultValue : 0;
        const label = sanitizeText(p.label, 60);
        return key ? { key, label, min: Math.min(min, max), max: Math.max(min, max), defaultValue } : null;
      })
      .filter((p): p is { key: string; label: string; min: number; max: number; defaultValue: number } => Boolean(p));

    if (rawElements.length === 0 || validParams.length === 0) {
      res.json({ suggestions: [] });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.json({ suggestions: [] });
      return;
    }

    const paramMap = new Map(validParams.map((p) => [p.key, p]));
    const compactElements = rawElements
      .filter((el): el is Record<string, unknown> => Boolean(el) && typeof el === 'object')
      .map((el) => {
        const type = sanitizeText(el.type, 32);
        const expr = sanitizeText(el.expr, 160);
        const xExpr = sanitizeText(el.xExpr, 120);
        const yExpr = sanitizeText(el.yExpr, 120);
        const zExpr = sanitizeText(el.zExpr, 120);
        return {
          type,
          ...(expr ? { expr } : {}),
          ...(xExpr ? { xExpr } : {}),
          ...(yExpr ? { yExpr } : {}),
          ...(zExpr ? { zExpr } : {}),
        };
      });

    const prompt = [
      'Bạn là trợ lý sáng tạo toán học. Nhìn vào các phần tử hình học và tham số hiện tại, gợi ý NGẮN GỌN 1-2 cách chỉnh 1 tham số cụ thể để tạo hiệu ứng hình học thú vị hơn (ví dụ tăng tần số, đổi biên độ, thêm độ xoắn).',
      'Trả về DUY NHẤT JSON: { "suggestions": [{ "paramKey": "...", "suggestedValue": 1.5, "reason": "1 câu ngắn tiếng Việt" }] }.',
      'KHÔNG bắt buộc người dùng làm theo, chỉ là gợi ý. paramKey phải khớp chính xác với key trong danh sách tham số và suggestedValue nằm trong [min, max].',
      `Phần tử hiện tại: ${JSON.stringify(compactElements)}`,
      `Tham số hiện tại: ${JSON.stringify(validParams)}`,
    ].join('\n');

    try {
      const response = await runInteractionWithTimeout(
        ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        'STUDIO_SUGGEST',
        15000,
      );
      const parsed = parseJsonSafely(response.output_text);
      const list = Array.isArray(parsed?.suggestions) ? parsed.suggestions : [];
      const suggestions = list
        .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        .map((item) => {
          const paramKey = typeof item.paramKey === 'string' ? item.paramKey.trim() : '';
          const meta = paramMap.get(paramKey);
          const rawVal =
            typeof item.suggestedValue === 'number' && Number.isFinite(item.suggestedValue)
              ? item.suggestedValue
              : NaN;
          const reason = sanitizeText(item.reason, 180);
          if (!meta || !Number.isFinite(rawVal) || !reason) return null;
          const clamped = Math.max(meta.min, Math.min(meta.max, rawVal));
          return {
            paramKey,
            suggestedValue: Number(clamped.toFixed(2)),
            reason,
          };
        })
        .filter((item): item is { paramKey: string; suggestedValue: number; reason: string } => Boolean(item))
        .slice(0, 2);

      res.json({ suggestions });
    } catch {
      res.json({ suggestions: [] });
    }
  });

  app.post('/api/studio/generate-title', express.json({ limit: '64kb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`studio-title:${clientIp}`, 20)) {
      res.json({ title: 'Tác phẩm không tên' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const mainFormulaLatex = sanitizeText(body.mainFormulaLatex, 280);
    const elementTypes = Array.isArray(body.elementTypes)
      ? body.elementTypes
          .filter((t): t is string => typeof t === 'string')
          .map((t) => sanitizeText(t, 40))
          .filter(Boolean)
          .slice(0, 10)
      : [];

    const ai = createAiClient();
    if (!ai) {
      res.json({ title: 'Tác phẩm không tên' });
      return;
    }

    const prompt = [
      'Bạn là người đặt tên tác phẩm nghệ thuật toán học, phong cách học thuật/thơ, KHÔNG trẻ con, KHÔNG dùng emoji.',
      "Dựa trên công thức và loại hình học, đặt 1 tên ngắn gọn (tối đa 5 từ) kiểu 'Xoáy Hyperbol', 'Dải Möbius Vô Tận', 'Yên Ngựa Parabolic'.",
      'Trả về DUY NHẤT JSON: { "title": "..." }.',
      `Công thức chính: ${mainFormulaLatex || '(không có)'}`,
      `Loại phần tử hình học: ${elementTypes.join(', ') || 'surface3d'}`,
    ].join('\n');

    try {
      const response = await runInteractionWithTimeout(
        ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        'STUDIO_TITLE',
        10000,
      );
      const parsed = parseJsonSafely(response.output_text);
      const title = sanitizeText(parsed?.title, 100);
      res.json({ title: title || 'Tác phẩm không tên' });
    } catch {
      res.json({ title: 'Tác phẩm không tên' });
    }
  });

  app.post('/api/learning-path/summarize', express.json({ limit: '64kb' }), async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`learning-path-summary:${clientIp}`, 20)) {
      res.json({ summary: '' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawModules = Array.isArray(body.weakModules) ? body.weakModules : [];
    const safeModules = rawModules
      .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
      .slice(0, 5)
      .map((m) => {
        const title = sanitizeText(m.title, 100);
        const quizWrong = typeof m.quizWrong === 'number' && Number.isFinite(m.quizWrong) ? Math.max(0, Math.round(m.quizWrong)) : 0;
        const unsolvedChallenges = typeof m.unsolvedChallenges === 'number' && Number.isFinite(m.unsolvedChallenges) ? Math.max(0, Math.round(m.unsolvedChallenges)) : 0;
        const tags = Array.isArray(m.misconceptionTags)
          ? m.misconceptionTags
              .filter((t): t is string => typeof t === 'string')
              .map((t) => sanitizeText(t, 120))
              .filter(Boolean)
              .slice(0, 5)
          : [];
        return { title, quizWrong, unsolvedChallenges, tags };
      })
      .filter((m) => m.title.length > 0);

    if (safeModules.length === 0) {
      res.json({ summary: '' });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.json({ summary: '' });
      return;
    }

    const lines = safeModules.map((m, idx) => {
      const parts = [
        `${idx + 1}. ${m.title}`,
        `sai quiz: ${m.quizWrong}`,
        `chưa giải challenge: ${m.unsolvedChallenges}`,
      ];
      if (m.tags.length > 0) parts.push(`lưu ý: ${m.tags.join('; ')}`);
      return parts.join(' | ');
    });

    const prompt = [
      'Bạn là cố vấn học thuật toán đại học, văn phong trang trọng, ngắn gọn, khách quan, khích lệ nhẹ nhàng (KHÔNG trẻ con, KHÔNG dùng emoji).',
      'Dựa trên danh sách module sinh viên còn yếu dưới đây, hãy viết 2-3 câu tiếng Việt đề xuất thứ tự ôn tập hợp lý và động viên ngắn gọn.',
      'Trả về DUY NHẤT JSON: { "summary": "..." }.',
      ...lines,
    ].join('\n');

    try {
      const response = await runInteractionWithTimeout(
        ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        }),
        'LEARNING_PATH_SUMMARY',
        10000,
      );
      const parsed = parseJsonSafely(response.output_text);
      const summary = sanitizeText(parsed?.summary, 600);
      res.json({ summary });
    } catch {
      res.json({ summary: '' });
    }
  });

  app.post('/api/custom-labs', express.json({ limit: '512kb' }), (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(`custom-lab-share:${clientIp}`, 30)) {
      res.status(429).json({ error: 'Bạn chia sẻ link quá nhanh. Vui lòng thử lại sau.' });
      return;
    }
    pruneCustomLabs();
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const rawSpec = body.lab ?? body;
    const rawId =
      rawSpec && typeof rawSpec === 'object' && typeof (rawSpec as Record<string, unknown>).id === 'string'
        ? ((rawSpec as Record<string, unknown>).id as string).trim()
        : '';
    const safeId = /^[a-zA-Z0-9_-]{4,32}$/.test(rawId)
      ? rawId
      : `lab_${crypto.randomBytes(4).toString('hex')}`;
    const sanitized = sanitizeCustomLabSpec(rawSpec, 'Phòng Lab 3D chia sẻ', safeId);
    if (!sanitized) {
      res.status(400).json({ error: 'Dữ liệu Phòng Lab 3D không hợp lệ.' });
      return;
    }
    sharedCustomLabs.set(safeId, {
      spec: sanitized,
      expiresAt: Date.now() + CUSTOM_LAB_TTL_MS,
    });
    res.status(201).json({ id: safeId, lab: sanitized });
  });

  app.get('/api/custom-labs/:id', (req: Request, res: Response) => {
    pruneCustomLabs();
    const id = String(req.params.id || '').trim();
    const entry = sharedCustomLabs.get(id);
    if (!entry) {
      res.status(404).json({ error: 'Phòng Lab 3D chia sẻ này không tồn tại hoặc đã hết hạn.' });
      return;
    }
    res.json({ lab: entry.spec });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get(/^(?!\/api(?:\/|$)).*/, (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    // Server listening on PORT
  });
}

startServer().catch((err) => {
  console.error('Failed to start MathHelp server:', err);
  process.exit(1);
});
