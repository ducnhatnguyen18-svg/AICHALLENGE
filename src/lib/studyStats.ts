import type { ModuleId } from '../types/math';

export const STUDY_STATS_STORAGE_KEY = 'mathhelp_study_stats_v1';

export interface ModuleStudyStat {
  quizAttempts: number;
  quizWrong: number;
  challengeAttempts: number;
  challengeSolved: number;
  lastAttemptAt: number;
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
