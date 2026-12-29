import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, LogIn } from 'lucide-react';
import { useAppPreferences } from '../contexts/AppContext';
import { MODULE_MAP } from '../data/curriculum';
import { MODULE_REMEDIATIONS, type CounterexampleRemediation } from '../data/remediations';
import { getWeakModules, type ModuleStudyStat, type StudyStatsMap } from '../lib/studyStats';
import type { ModuleId } from '../types/math';

interface MyLearningPathProps {
  studyStats: StudyStatsMap;
  onOpenRemediation: (remediation: CounterexampleRemediation) => void;
  onOpenModule: (moduleId: ModuleId) => void;
  onRequestLogin: () => void;
}

export function MyLearningPath({
  studyStats,
  onOpenRemediation,
  onOpenModule,
  onRequestLogin,
}: MyLearningPathProps) {
  const { user } = useAppPreferences();
  const weakModules = useMemo(() => getWeakModules(studyStats, 5), [studyStats]);

  const flaggedOnlyEntries = useMemo(() => {
    const weakSet = new Set(weakModules.map((w) => w.moduleId));
    const extras: Array<{ moduleId: ModuleId; stat: ModuleStudyStat }> = [];
    for (const [id, stat] of Object.entries(studyStats) as Array<[ModuleId, ModuleStudyStat | undefined]>) {
      if (!stat || weakSet.has(id)) continue;
      if (stat.misconceptionTags && stat.misconceptionTags.length > 0) {
        extras.push({ moduleId: id, stat });
      }
    }
    extras.sort((a, b) => b.stat.lastAttemptAt - a.stat.lastAttemptAt);
    return extras.slice(0, 4);
  }, [studyStats, weakModules]);

  const [aiSummary, setAiSummary] = useState<string>('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  const summarySignature = useMemo(() => {
    return weakModules
      .map((entry) => {
        const unsolved = Math.max(0, entry.stat.challengeAttempts - entry.stat.challengeSolved);
        return `${entry.moduleId}:${entry.stat.quizWrong}:${unsolved}:${(entry.stat.misconceptionTags ?? []).length}`;
      })
      .join('|');
  }, [weakModules]);

  useEffect(() => {
    if (!user || weakModules.length === 0) {
      setAiSummary('');
      setSummaryLoading(false);
      return;
    }

    let cancelled = false;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);

    setSummaryLoading(true);
    fetch('/api/learning-path/summarize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        weakModules: weakModules.map((entry) => ({
          title: `${MODULE_MAP[entry.moduleId].code} · ${MODULE_MAP[entry.moduleId].title}`,
          quizWrong: entry.stat.quizWrong,
          unsolvedChallenges: Math.max(0, entry.stat.challengeAttempts - entry.stat.challengeSolved),
          misconceptionTags: entry.stat.misconceptionTags ?? [],
        })),
      }),
    })
      .then(async (res) => {
        if (!res.ok) return '';
        const data = (await res.json()) as { summary?: string };
        return typeof data.summary === 'string' ? data.summary.trim() : '';
      })
      .then((text) => {
        if (!cancelled) setAiSummary(text);
      })
      .catch(() => {
        if (!cancelled) setAiSummary('');
      })
      .finally(() => {
        window.clearTimeout(timer);
        if (!cancelled) setSummaryLoading(false);
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [user, summarySignature, weakModules]);

  return (
    <div className="min-h-[calc(100vh-61px)] bg-[#F8FAFC]">
      {/* Editorial Header */}
      <div className="studio-ambient relative border-b border-slate-200">
        <div
          aria-hidden="true"
          className="drafting-grid-bg pointer-events-none absolute inset-0 opacity-50"
        />
        <div className="relative mx-auto w-full max-w-[1200px] px-6 py-10 lg:px-8">
          <p className="text-xs font-medium text-slate-500">
            MathHelp · Ôn tập cá nhân hóa theo dữ liệu thực hành
          </p>
          <h1 className="mt-2 font-serif-display text-[clamp(1.85rem,3vw,2.6rem)] font-semibold tracking-tight text-slate-900">
            Lộ trình của tôi
          </h1>
          <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-slate-600">
            Tổng hợp các chuyên đề cần củng cố dựa trên kết quả câu hỏi trắc nghiệm, thử thách tương tác và các điểm cần kiểm chứng lại từ bài toán 3D.
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto w-full max-w-[1200px] px-6 py-8 lg:px-8 lg:py-10">
        {!user ? (
          <div className="spotlight-card mx-auto flex max-w-xl flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Đăng nhập để đồng bộ lộ trình ôn tập
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              Lưu tiến độ xuyên thiết bị, xem các chuyên đề cần ôn lại và mở thẳng phản ví dụ 3D phù hợp. Bạn vẫn có thể sử dụng toàn bộ bài mô phỏng mà không cần đăng nhập.
            </p>
            <button
              type="button"
              onClick={onRequestLogin}
              className="mt-6 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
            >
              <LogIn className="h-4 w-4" />
              <span>Đăng nhập</span>
            </button>
          </div>
        ) : weakModules.length === 0 && flaggedOnlyEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Chưa ghi nhận chuyên đề nào cần củng cố
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              Hãy làm câu hỏi kiểm tra hoặc thử thách trong một bài mô phỏng 3D. Hệ thống sẽ tự động gợi ý các phần nên ôn tập tại đây.
            </p>
            <button
              type="button"
              onClick={() => onOpenModule('la-transform')}
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
            >
              <span>Mở phòng thí nghiệm 3D</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Optional AI Summary (silently hidden on failure) */}
            {(summaryLoading || aiSummary) && (
              <section className="rounded-xl border border-blue-200/80 bg-blue-50/50 px-5 py-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-800">
                  Gợi ý thứ tự ôn tập
                </p>
                {summaryLoading ? (
                  <div className="mt-2.5 space-y-2 animate-pulse" aria-label="Đang tổng hợp gợi ý ôn tập">
                    <div className="h-3.5 w-5/6 rounded bg-blue-200/60" />
                    <div className="h-3.5 w-2/3 rounded bg-blue-200/50" />
                  </div>
                ) : (
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{aiSummary}</p>
                )}
              </section>
            )}

            {/* Top 5 Weak Modules */}
            {weakModules.length > 0 && (
              <section>
                <div className="mb-4 flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    Chuyên đề ưu tiên ôn tập ({weakModules.length})
                  </h2>
                  <span className="text-xs text-slate-500">Sắp xếp theo mức độ cần củng cố</span>
                </div>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {weakModules.map((entry, idx) => {
                    const mod = MODULE_MAP[entry.moduleId];
                    const rem = MODULE_REMEDIATIONS[entry.moduleId];
                    const unsolved = Math.max(
                      0,
                      entry.stat.challengeAttempts - entry.stat.challengeSolved,
                    );
                    const tags = entry.stat.misconceptionTags ?? [];
                    return (
                      <article
                        key={entry.moduleId}
                        className="spotlight-card flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-shadow duration-200 hover:shadow-md"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-medium text-slate-500">
                              Ưu tiên {idx + 1} · {mod.code}
                            </p>
                            <h3 className="mt-1 font-display text-[15px] font-semibold text-slate-900">
                              {mod.title}
                            </h3>
                          </div>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2 text-xs tabular-nums">
                          {entry.stat.quizWrong > 0 && (
                            <span className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 font-medium text-rose-800">
                              Sai quiz: {entry.stat.quizWrong} câu
                            </span>
                          )}
                          {unsolved > 0 && (
                            <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-medium text-amber-800">
                              Thử thách chưa giải: {unsolved}
                            </span>
                          )}
                        </div>

                        {tags.length > 0 && (
                          <div className="mt-3 border-t border-slate-100 pt-3">
                            <p className="text-[11px] font-medium text-slate-500">
                              Điểm cần lưu ý
                            </p>
                            <ul className="mt-1.5 space-y-1 text-xs leading-relaxed text-slate-700">
                              {tags.slice(-3).map((tag, i) => (
                                <li key={`${entry.moduleId}-tag-${i}`} className="truncate">
                                  · {tag}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                          <button
                            type="button"
                            onClick={() => onOpenRemediation(rem)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
                          >
                            <span>Xem phản ví dụ 3D</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenModule(entry.moduleId)}
                            className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900"
                          >
                            Mở bài học
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Additional modules with only AI verification misconception tags */}
            {flaggedOnlyEntries.length > 0 && (
              <section>
                <h2 className="mb-4 font-display text-base font-semibold text-slate-900">
                  Cần kiểm chứng lại từ bài toán 3D
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {flaggedOnlyEntries.map(({ moduleId, stat }) => {
                    const mod = MODULE_MAP[moduleId];
                    const rem = MODULE_REMEDIATIONS[moduleId];
                    return (
                      <article
                        key={moduleId}
                        className="spotlight-card flex flex-col rounded-xl border border-amber-200/80 bg-white p-5"
                      >
                        <p className="font-mono text-xs font-medium text-amber-800">
                          {mod.code}
                        </p>
                        <h3 className="mt-1 font-display text-[15px] font-semibold text-slate-900">
                          {mod.title}
                        </h3>
                        <ul className="mt-2.5 space-y-1 text-xs leading-relaxed text-slate-700">
                          {(stat.misconceptionTags ?? []).slice(-3).map((tag, i) => (
                            <li key={`${moduleId}-flag-${i}`} className="truncate">
                              · {tag}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-4">
                          <button
                            type="button"
                            onClick={() => onOpenRemediation(rem)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100"
                          >
                            <span>Xem phản ví dụ 3D</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
