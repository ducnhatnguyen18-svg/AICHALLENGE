import { collection, doc, getDocs, setDoc } from 'firebase/firestore';
import { db } from './firebase';
import type { ModuleId } from '../types/math';

export const STUDY_STATS_STORAGE_KEY = 'mathhelp_study_stats_v1';

export interface ModuleStudyStat {
  quizAttempts: number;
  quizWrong: number;
  challengeAttempts: number;
  challengeSolved: number;
  lastAttemptAt: number;
  misconceptionTags?: string[];
}

export type StudyStatsMap = Partial<Record<ModuleId, ModuleStudyStat>>;

export interface WeakModuleEntry {
  moduleId: ModuleId;
  stat: ModuleStudyStat;
  weaknessScore: number;
}

export function loadStudyStats(): StudyStatsMap {
  try {
    const raw = window.localStorage.getItem(STUDY_STATS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as StudyStatsMap;
  } catch {
    return {};
  }
}

export function saveStudyStats(stats: StudyStatsMap): void {
  try {
    window.localStorage.setItem(STUDY_STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota errors in restricted contexts
  }
}

export function recordQuizAttempt(
  stats: StudyStatsMap,
  moduleId: ModuleId,
  isCorrect: boolean,
): StudyStatsMap {
  const prev = stats[moduleId] ?? {
    quizAttempts: 0,
    quizWrong: 0,
    challengeAttempts: 0,
    challengeSolved: 0,
    lastAttemptAt: 0,
  };
  return {
    ...stats,
    [moduleId]: {
      ...prev,
      quizAttempts: prev.quizAttempts + 1,
      quizWrong: prev.quizWrong + (isCorrect ? 0 : 1),
      lastAttemptAt: Date.now(),
    },
  };
}

export function recordChallengeAttempt(
  stats: StudyStatsMap,
  moduleId: ModuleId,
  solved: boolean,
): StudyStatsMap {
  const prev = stats[moduleId] ?? {
    quizAttempts: 0,
    quizWrong: 0,
    challengeAttempts: 0,
    challengeSolved: 0,
    lastAttemptAt: 0,
  };
  return {
    ...stats,
    [moduleId]: {
      ...prev,
      challengeAttempts: prev.challengeAttempts + (solved ? 0 : 1),
      challengeSolved: prev.challengeSolved + (solved ? 1 : 0),
      lastAttemptAt: Date.now(),
    },
  };
}

export function getWeakModules(
  stats: StudyStatsMap,
  limit = 4,
): WeakModuleEntry[] {
  const entries: WeakModuleEntry[] = [];
  for (const [id, stat] of Object.entries(stats) as Array<[ModuleId, ModuleStudyStat | undefined]>) {
    if (!stat) continue;
    const unsolvedChallenges = Math.max(0, stat.challengeAttempts - stat.challengeSolved);
    const weaknessScore = stat.quizWrong * 2 + unsolvedChallenges;
    if (weaknessScore <= 0) continue;
    entries.push({ moduleId: id, stat, weaknessScore });
  }
  entries.sort((a, b) => {
    if (b.weaknessScore !== a.weaknessScore) return b.weaknessScore - a.weaknessScore;
    return b.stat.lastAttemptAt - a.stat.lastAttemptAt;
  });
  return entries.slice(0, limit);
}

const VALID_MODULE_IDS = new Set<ModuleId>([
  'la-systems',
  'la-transform',
  'la-vectors',
  'la-orthogonal',
  'la-least-squares',
  'la-eigen',
  'la-svd',
  'la-basis',
  'c1-derivative',
  'c1-riemann',
  'c1-revolution',
  'c1-taylor',
  'c2-surface',
  'c2-gradient',
  'c2-double-integral',
  'c2-extrema',
  'prob-events',
  'prob-bayes',
  'prob-rv1d',
  'prob-rv2d',
  'prob-distributions',
  'prob-sampling',
  'prob-estimation',
  'prob-hypothesis',
  'prob-regression',
]);

const MAX_MISCONCEPTION_TAGS = 10;

function toNonNegInt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : 0;
}

function sanitizeTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return [];
  const cleaned: string[] = [];
  for (const item of tags) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, 140);
    if (!trimmed || cleaned.includes(trimmed)) continue;
    cleaned.push(trimmed);
  }
  return cleaned.slice(-MAX_MISCONCEPTION_TAGS);
}

export async function syncStudyStatToCloud(
  uid: string,
  moduleId: ModuleId,
  stat: ModuleStudyStat,
): Promise<void> {
  if (!uid || !VALID_MODULE_IDS.has(moduleId)) return;
  const payload: {
    quizAttempts: number;
    quizWrong: number;
    challengeAttempts: number;
    challengeSolved: number;
    lastAttemptAt: number;
    misconceptionTags?: string[];
  } = {
    quizAttempts: toNonNegInt(stat.quizAttempts),
    quizWrong: toNonNegInt(stat.quizWrong),
    challengeAttempts: toNonNegInt(stat.challengeAttempts),
    challengeSolved: toNonNegInt(stat.challengeSolved),
    lastAttemptAt: toNonNegInt(stat.lastAttemptAt),
  };
  const tags = sanitizeTags(stat.misconceptionTags);
  if (tags.length > 0) {
    payload.misconceptionTags = tags;
  }
  await setDoc(doc(db, 'users', uid, 'studyStats', moduleId), payload, { merge: true });
}

export async function loadStudyStatsFromCloud(uid: string): Promise<StudyStatsMap> {
  if (!uid) return {};
  const snap = await getDocs(collection(db, 'users', uid, 'studyStats'));
  const result: StudyStatsMap = {};
  snap.forEach((docSnap) => {
    const id = docSnap.id as ModuleId;
    if (!VALID_MODULE_IDS.has(id)) return;
    const data = docSnap.data();
    if (!data || typeof data !== 'object') return;
    const tags = sanitizeTags(data.misconceptionTags);
    const stat: ModuleStudyStat = {
      quizAttempts: toNonNegInt(data.quizAttempts),
      quizWrong: toNonNegInt(data.quizWrong),
      challengeAttempts: toNonNegInt(data.challengeAttempts),
      challengeSolved: toNonNegInt(data.challengeSolved),
      lastAttemptAt: toNonNegInt(data.lastAttemptAt),
      ...(tags.length > 0 ? { misconceptionTags: tags } : {}),
    };
    result[id] = stat;
  });
  return result;
}

export function mergeStudyStats(
  local: StudyStatsMap,
  cloud: StudyStatsMap,
): StudyStatsMap {
  const merged: StudyStatsMap = {};
  const keys = new Set<string>([...Object.keys(local), ...Object.keys(cloud)]);
  for (const key of keys) {
    const id = key as ModuleId;
    const l = local[id];
    const c = cloud[id];
    if (!l && !c) continue;
    if (l && !c) {
      merged[id] = { ...l };
      continue;
    }
    if (!l && c) {
      merged[id] = { ...c };
      continue;
    }
    const localStat = l!;
    const cloudStat = c!;
    const newer = localStat.lastAttemptAt >= cloudStat.lastAttemptAt ? localStat : cloudStat;
    const older = newer === localStat ? cloudStat : localStat;
    const mergedTags = sanitizeTags([
      ...(older.misconceptionTags ?? []),
      ...(newer.misconceptionTags ?? []),
    ]);
    merged[id] = {
      quizAttempts: Math.max(toNonNegInt(localStat.quizAttempts), toNonNegInt(cloudStat.quizAttempts)),
      quizWrong: Math.max(toNonNegInt(localStat.quizWrong), toNonNegInt(cloudStat.quizWrong)),
      challengeAttempts: Math.max(
        toNonNegInt(localStat.challengeAttempts),
        toNonNegInt(cloudStat.challengeAttempts),
      ),
      challengeSolved: Math.max(
        toNonNegInt(localStat.challengeSolved),
        toNonNegInt(cloudStat.challengeSolved),
      ),
      lastAttemptAt: Math.max(toNonNegInt(localStat.lastAttemptAt), toNonNegInt(cloudStat.lastAttemptAt)),
      ...(mergedTags.length > 0 ? { misconceptionTags: mergedTags } : {}),
    };
  }
  return merged;
}

export function addMisconceptionTag(
  stats: StudyStatsMap,
  moduleId: ModuleId,
  tag: string,
): StudyStatsMap {
  const cleaned = tag.trim().slice(0, 140);
  if (!cleaned) return stats;
  const prev = stats[moduleId] ?? {
    quizAttempts: 0,
    quizWrong: 0,
    challengeAttempts: 0,
    challengeSolved: 0,
    lastAttemptAt: 0,
  };
  const existingTags = sanitizeTags(prev.misconceptionTags).filter((t) => t !== cleaned);
  const nextTags = [...existingTags, cleaned].slice(-MAX_MISCONCEPTION_TAGS);
  return {
    ...stats,
    [moduleId]: {
      ...prev,
      misconceptionTags: nextTags,
      lastAttemptAt: Date.now(),
    },
  };
}

