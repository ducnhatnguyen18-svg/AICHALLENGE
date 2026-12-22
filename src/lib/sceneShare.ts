import { MODULE_MAP } from '../data/curriculum';
import { parseMathFormula } from './formulaParser';
import type { ModuleId, ParamValues } from '../types/math';
import type { CameraPose, SharedSceneState } from '../types/instructor';
import type { CameraPreset } from '../types/sceneActions';

const QR_BASE_URL_KEY = 'mathhelp_qr_base_url_v1';

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function isPrivateDevHost(urlOrHref?: string): boolean {
  try {
    const raw = urlOrHref || window.location.href;
    const host = new URL(raw).hostname;
    return host.startsWith('ais-dev-') || host === 'localhost' || host === '127.0.0.1';
  } catch {
    return false;
  }
}

export function normalizeBaseOrigin(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    // Strip query/hash so QR paths remain clean
    u.search = '';
    u.hash = '';
    return u.toString().replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function getSavedQrBaseOrigin(): string {
  try {
    const saved = window.localStorage.getItem(QR_BASE_URL_KEY) || '';
    return normalizeBaseOrigin(saved) ?? '';
  } catch {
    return '';
  }
}

export function saveQrBaseOrigin(raw: string): string {
  const normalized = normalizeBaseOrigin(raw) ?? '';
  try {
    if (normalized) {
      window.localStorage.setItem(QR_BASE_URL_KEY, normalized);
    } else {
      window.localStorage.removeItem(QR_BASE_URL_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
  return normalized;
}

function getEffectiveBaseUrl(overrideOrigin?: string): string {
  const normalizedOverride = overrideOrigin ? normalizeBaseOrigin(overrideOrigin) : null;
  if (normalizedOverride) return normalizedOverride;

  const saved = getSavedQrBaseOrigin();
  if (saved) return saved;

  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  return url.toString().replace(/\/+$/, '');
}

/**
 * Encodes only non-default numeric parameters in ultra-compact ASCII (`a22:0~t:1`)
 * so QR matrices stay low-density, crisp, and fast to scan on mobile cameras.
 */
function encodeParamsDiff(moduleId: ModuleId, params: ParamValues): string {
  const defaults = MODULE_MAP[moduleId]?.defaultParams ?? {};
  const parts: string[] = [];
  for (const [key, val] of Object.entries(params)) {
    if (typeof val !== 'number' || !Number.isFinite(val)) continue;
    if (!/^[a-zA-Z0-9_]+$/.test(key)) continue;
    const defVal = defaults[key];
    const rVal = round2(val);
    if (typeof defVal === 'number' && Math.abs(rVal - round2(defVal)) < 0.005) {
      continue;
    }
    parts.push(`${key}:${rVal}`);
  }
  return parts.join('~');
}

function parseCompactParams(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Backward-compatible support for legacy JSON-encoded ?p={...}
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return null;
    } catch {
      return null;
    }
  }

  // New compact format: key:num~key2:num2
  const out: Record<string, unknown> = {};
  for (const pair of trimmed.split('~')) {
    const idx = pair.indexOf(':');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const num = Number(pair.slice(idx + 1).trim());
    if (!/^[a-zA-Z0-9_]+$/.test(key) || !Number.isFinite(num)) continue;
    out[key] = num;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function parseCameraPose(raw: string | null): CameraPose | undefined {
  if (!raw) return undefined;
  const nums = raw.split(',').map((s) => Number(s.trim()));
  const clampCoord = (v: number) => Math.max(-40, Math.min(40, v));
  if (nums.length === 3 && nums.every((n) => Number.isFinite(n))) {
    return {
      pos: [clampCoord(nums[0]), clampCoord(nums[1]), clampCoord(nums[2])],
      target: [0, 0, 0],
    };
  }
  if (nums.length === 6 && nums.every((n) => Number.isFinite(n))) {
    return {
      pos: [clampCoord(nums[0]), clampCoord(nums[1]), clampCoord(nums[2])],
      target: [clampCoord(nums[3]), clampCoord(nums[4]), clampCoord(nums[5])],
    };
  }
  return undefined;
}

function compactFormula(raw: string): string {
  return raw.trim().replace(/\s+/g, '').slice(0, 200);
}

/**
 * Encodes an exact 3D scene scenario into a short, QR-friendly, backend-free URL.
 * Example: https://.../ ?m=la-transform&p=a22:0~t:1&cam=4.2,3.4,4.8
 */
export function buildShareSceneUrl(state: SharedSceneState, overrideOrigin?: string): string {
  const base = getEffectiveBaseUrl(overrideOrigin);
  const queryParts: string[] = [`m=${encodeURIComponent(state.moduleId)}`];

  if (state.params && Object.keys(state.params).length > 0) {
    const compact = encodeParamsDiff(state.moduleId, state.params);
    if (compact) {
      // Keep ASCII separators (: ~ - .) unencoded for much shorter QR codes
      queryParts.push(`p=${compact}`);
    }
  }

  if (state.customFormula && state.customFormula.trim()) {
    queryParts.push(`f=${encodeURIComponent(compactFormula(state.customFormula))}`);
  }

  if (state.cameraPose) {
    const { pos, target } = state.cameraPose;
    const tx = round1(target[0]);
    const ty = round1(target[1]);
    const tz = round1(target[2]);
    const coords =
      Math.abs(tx) <= 0.05 && Math.abs(ty) <= 0.05 && Math.abs(tz) <= 0.05
        ? [round1(pos[0]), round1(pos[1]), round1(pos[2])]
        : [round1(pos[0]), round1(pos[1]), round1(pos[2]), tx, ty, tz];
    // Keep commas unencoded — valid in RFC 3986 query strings and far shorter in QR
    queryParts.push(`cam=${coords.join(',')}`);
  } else if (state.cameraPreset) {
    queryParts.push(`cv=${encodeURIComponent(state.cameraPreset)}`);
  }

  if (state.ghostId && state.ghostId.trim()) {
    queryParts.push(`ghost=${encodeURIComponent(state.ghostId.trim())}`);
  }

  return `${base}/?${queryParts.join('&')}`;
}

export function buildLivePollUrl(pollId: string, overrideOrigin?: string): string {
  const base = getEffectiveBaseUrl(overrideOrigin);
  return `${base}/?poll=${encodeURIComponent(pollId)}`;
}

export function parsePollIdFromSearch(search: string): string | null {
  const params = new URLSearchParams(search);
  const poll = params.get('poll')?.trim();
  if (!poll || !/^[a-zA-Z0-9_-]{4,24}$/.test(poll)) return null;
  return poll;
}

/**
 * Safely decodes and validates a shared 3D scene from window.location.search.
 * Supports both compact (`a22:0~t:1`) and legacy JSON (`{"a22":0}`) params.
 */
export function decodeSharedSceneFromSearch(search: string): SharedSceneState | null {
  const sp = new URLSearchParams(search);
  const rawModuleId = sp.get('m')?.trim() as ModuleId | undefined;
  if (!rawModuleId || !(rawModuleId in MODULE_MAP)) return null;

  const mod = MODULE_MAP[rawModuleId];
  const decoded: SharedSceneState = { moduleId: rawModuleId };

  const rawParams = sp.get('p');
  if (rawParams && rawParams.length <= 1500) {
    const parsed = parseCompactParams(rawParams);
    if (parsed) {
      const cleanParams: ParamValues = {};
      const controlBounds = new Map<string, { min: number; max: number }>();
      for (const c of mod.controls) {
        if (c.kind === 'slider') {
          controlBounds.set(c.key, {
            min: Math.min(c.min, mod.subjectId === 'linear-algebra' && c.key !== 't' ? -12 : c.min),
            max: Math.max(c.max, mod.subjectId === 'linear-algebra' && c.key !== 't' ? 12 : c.max),
          });
        } else if (c.kind === 'choice') {
          const vals = c.options.map((o) => o.value);
          controlBounds.set(c.key, { min: Math.min(...vals), max: Math.max(...vals) });
        } else {
          controlBounds.set(c.key, { min: 0, max: 1 });
        }
      }
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v !== 'number' || !Number.isFinite(v)) continue;
        const b = controlBounds.get(k);
        if (!b) continue;
        cleanParams[k] = Math.max(b.min, Math.min(b.max, v));
      }
      if (Object.keys(cleanParams).length > 0) {
        decoded.params = cleanParams;
      }
    }
  }

  const rawFormula = sp.get('f')?.trim();
  if (
    rawFormula &&
    rawFormula.length <= 200 &&
    (mod.subjectId === 'calculus-1' || mod.subjectId === 'calculus-2')
  ) {
    const isC2 = mod.subjectId === 'calculus-2';
    const check = parseMathFormula(rawFormula, isC2);
    if (check.ok) {
      decoded.customFormula = rawFormula;
    }
  }

  const pose = parseCameraPose(sp.get('cam'));
  if (pose) {
    decoded.cameraPose = pose;
  } else {
    const preset = sp.get('cv');
    if (preset === 'default' || preset === 'top' || preset === 'front') {
      decoded.cameraPreset = preset;
    }
  }

  const rawGhost = sp.get('ghost')?.trim();
  if (rawGhost && mod.misconceptions?.some((m) => m.id === rawGhost)) {
    decoded.ghostId = rawGhost;
  }

  return decoded;
}
