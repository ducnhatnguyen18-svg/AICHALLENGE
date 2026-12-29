import { Suspense, lazy, useMemo } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Camera,
  CheckCircle2,
  Ghost,
  GraduationCap,
  Play,
  Presentation,
  Search,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import { MODULE_MAP, MODULES, SUBJECTS, getModulesBySubject } from '../data/curriculum';
import { GHOST_QUICK_DEMO, QUICK_AI_DEMOS, type QuickDemoPreset } from '../data/remediations';
import { OMNIBOX_SAMPLE_PROMPTS } from '../lib/customLabLibrary';
import type { WeakModuleEntry } from '../lib/studyStats';
import { ModuleId, SubjectId } from '../types/math';
import { AnimatedNumber } from './AnimatedNumber';
import { InteractiveTiltCard } from './InteractiveTiltCard';
import { MathFormula } from './MathFormula';

const HeroScene3D = lazy(() => import('./HeroScene3D'));

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface OverviewPageProps {
  completedIds: ModuleId[];
  weakModules: WeakModuleEntry[];
  savedLabsCount: number;
  onOpenSubject: (subjectId: SubjectId) => void;
  onOpenModule: (moduleId: ModuleId) => void;
  onStartStudentFlow: () => void;
  onStartInstructorFlow: () => void;
  onRunQuickDemo: (demo: QuickDemoPreset) => void;
  onPracticeWeakModule: (moduleId: ModuleId) => void;
  onOpenOmnibox: (initialPrompt?: string) => void;
  onOpenLibrary: () => void;
}

export function OverviewPage({
  completedIds,
  weakModules,
  savedLabsCount,
  onOpenSubject,
  onOpenModule,
  onStartStudentFlow,
  onStartInstructorFlow,
  onRunQuickDemo,
  onPracticeWeakModule,
  onOpenOmnibox,
  onOpenLibrary,
}: OverviewPageProps) {
  const totalCount = MODULES.length;
  const doneCount = completedIds.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const ambientFormulas = useMemo(() => {
    const subjectIds: SubjectId[] = ['linear-algebra', 'calculus-1', 'calculus-2', 'probability-stats'];
    const picked: string[] = [];
    for (const sid of subjectIds) {
      const pool = getModulesBySubject(sid)
        .map((m) => m.mainFormulaLatex.split('\\qquad')[0]?.trim())
        .filter((f): f is string => Boolean(f));
      if (pool.length > 0) {
        const idx = Math.floor(Math.random() * pool.length);
        picked.push(pool[idx]);
      }
    }
    const extraPool = MODULES.map((m) => m.mainFormulaLatex.split('\\qquad')[0]?.trim())
      .filter((f): f is string => Boolean(f) && !picked.includes(f));
    while (picked.length < 5 && extraPool.length > 0) {
      const idx = Math.floor(Math.random() * extraPool.length);
      picked.push(extraPool.splice(idx, 1)[0]);
    }
    return picked;
  }, []);

  const ambientPositions = [
    'top-[6%] left-[3%] -rotate-6 text-[1.05rem] sm:text-[1.25rem]',
    'top-[10%] right-[4%] rotate-3 text-[0.95rem] sm:text-[1.15rem]',
    'top-[46%] left-[1%] rotate-2 text-[0.9rem] sm:text-[1.05rem]',
    'bottom-[18%] left-[18%] -rotate-3 text-[1rem] sm:text-[1.2rem]',
    'bottom-[12%] right-[6%] -rotate-2 text-[1.05rem] sm:text-[1.25rem]',
  ];

  return (
    <div className="relative overflow-x-clip">
      {/* Subtle Ambient Hero Surface */}
      <div className="studio-ambient relative">
        <div
          aria-hidden="true"
          className="drafting-grid-bg pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,#000_25%,transparent_80%)]"
        />

        {/* Subtle academic LaTeX formula backdrop sourced dynamically from curriculum */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden select-none"
        >
          {ambientFormulas.map((latex, idx) => (
            <div
              key={`${idx}-${latex.slice(0, 12)}`}
              className={`absolute hidden text-slate-900 opacity-[0.05] dark:text-slate-100 dark:opacity-[0.065] md:block ${ambientPositions[idx] ?? ''}`}
            >
              <MathFormula latex={latex} />
            </div>
          ))}
        </div>

        <div className="relative mx-auto w-full max-w-[1200px] px-6 pb-10 pt-10 lg:px-8 lg:pb-12 lg:pt-14">
          {/* Editorial Hero Split */}
          <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex flex-col justify-between lg:col-span-6 lg:py-2">
              <div>
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
                  className="text-xs font-medium text-slate-500"
                >
                  MathHelp · Toán cao cấp năm nhất · Đại học &amp; Kỹ thuật
                </motion.p>
                <motion.h1
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.06, ease: EASE_OUT_EXPO }}
                  className="mt-4 font-serif-display text-[clamp(2.25rem,4.1vw,3.5rem)] font-semibold leading-[1.1] tracking-[-0.015em] text-slate-900"
                  style={{ textWrap: 'balance' }}
                >
                  Hiểu bản chất Đại số &amp; Giải tích qua{' '}
                  <span className="math-gradient-text font-semibold">mô phỏng 3D</span>
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.14, ease: EASE_OUT_EXPO }}
                  className="mt-5 max-w-[54ch] text-[15px] leading-[1.7] text-slate-600"
                >
                  Biến những công thức trừu tượng thành mô hình không gian tương tác trực quan.
                  Điều chỉnh ma trận, mặt cong, tiếp diện và tích phân theo thời gian thực để
                  học sâu hơn trước mỗi kỳ thi.
                </motion.p>

                {/* Formula preview strip */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.22, ease: EASE_OUT_EXPO }}
                  className="mt-7 border-y border-slate-200/90 py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 text-slate-800">
                    <MathFormula latex="A\vec{v} = \lambda\vec{v}" />
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <MathFormula latex="\int_a^b f(x)\,dx" />
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <MathFormula latex="\nabla f = (f_x, f_y)" />
                  </div>
                </motion.div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3, ease: EASE_OUT_EXPO }}
                className="mt-8 flex flex-wrap items-center gap-6"
              >
                <button
                  type="button"
                  onClick={() => onOpenModule('la-transform')}
                  className="group inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:bg-slate-800 hover:shadow active:scale-[0.98] whitespace-nowrap shrink-0"
                >
                  <span>Bắt đầu thực hành 3D</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSubject('calculus-2')}
                  className="border-b border-slate-300 pb-0.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-900 whitespace-nowrap shrink-0"
                >
                  Khám phá Giải tích 2
                </button>
              </motion.div>
            </div>

            {/* Interactive 3D Hero Stage */}
            <motion.div
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.12, ease: EASE_OUT_EXPO }}
              className="relative min-h-[320px] overflow-hidden rounded-xl border border-slate-200/90 bg-[#EEF2F6] shadow-xs lg:col-span-6 lg:min-h-[390px]"
            >
              <div className="relative h-[320px] w-full sm:h-[360px] lg:h-full lg:min-h-[390px]">
                <Suspense
                  fallback={
                    <img
                      src="/src/assets/images/hero_math_3d_studio_1797752533227.jpg"
                      alt="Minh họa đẳng cự 3D mặt yên ngựa, lưới tọa độ và các vectơ không gian"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  }
                >
                  <HeroScene3D />
                </Suspense>
              </div>
            </motion.div>
          </section>

          {/* Centered Universal Omnibox Spotlight Bar */}
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.28, ease: EASE_OUT_EXPO }}
            className="spotlight-card mt-8 rounded-2xl border border-slate-200/95 bg-white p-2.5 shadow-sm sm:p-3"
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => onOpenOmnibox()}
                className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-left transition-all hover:border-blue-300 hover:bg-white"
              >
                <Search className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-blue-700" />
                <span className="min-w-0 flex-1 truncate text-sm text-slate-500">
                  Dán đề thi, gõ bất kỳ bài toán, hoặc chụp tờ đề giấy…
                </span>
                <span className="hidden items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 md:inline-flex">
                  Ctrl K
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenOmnibox()}
                  title="Chụp hoặc tải ảnh tờ đề giấy"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5 text-slate-500" />
                  <span className="hidden lg:inline">Ảnh đề</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLibrary}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  <Bookmark className="h-3.5 w-3.5 text-slate-500" />
                  <span>Thư viện</span>
                  {savedLabsCount > 0 && (
                    <span className="rounded-full bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-blue-700 tabular-nums">
                      {savedLabsCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenOmnibox()}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] sm:flex-initial whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                  <span>Tạo Lab 3D</span>
                </button>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2 px-1">
              <span className="text-[11px] font-medium text-slate-400">Gợi ý nhanh:</span>
              {OMNIBOX_SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onOpenOmnibox(sample.prompt)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-800"
                >
                  <span>{sample.label}</span>
                  <span className="hidden font-mono text-[10px] text-slate-400 sm:inline">
                    {sample.shortDesc}
                  </span>
                </button>
              ))}
            </div>
          </motion.section>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1200px] px-6 pb-12 lg:px-8 lg:pb-16">
        {/* 2-Role Entry + 1-Tap AI↔3D Demo Strip */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
          className="mb-8 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <button
              type="button"
              onClick={onStartStudentFlow}
              className="spotlight-card group flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 text-left transition-all hover:border-slate-300 hover:shadow-sm"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-blue-700">
                  <GraduationCap className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-slate-900">
                    Dành cho Sinh viên
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    Vào thẳng Thực hành 3D &amp; gia sư AI gợi mở Socratic từng bước.
                  </p>
                </div>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-900" />
            </button>

            <button
              type="button"
              onClick={onStartInstructorFlow}
              className="spotlight-card group flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 text-left transition-all hover:border-slate-300 hover:shadow-sm"
            >
              <div className="flex min-w-0 items-start gap-3.5">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                  <Presentation className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-semibold text-slate-900">
                    Dành cho Giảng viên
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    Mở nhanh Soạn bài AI từ PDF/giáo trình, Trình chiếu &amp; Live Poll QR.
                  </p>
                </div>
              </div>
              <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-900" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/80 px-4 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <Sparkles className="h-4 w-4 shrink-0 text-blue-700" />
              <span>Thử nhanh AI điều khiển 3D trong 1 chạm:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {QUICK_AI_DEMOS.map((demo) => (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => onRunQuickDemo(demo)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-900 hover:text-white active:scale-[0.98]"
                >
                  <Play className="h-3 w-3 shrink-0" />
                  <span>{demo.label}</span>
                  <span className="hidden text-[10px] font-normal opacity-70 sm:inline">
                    ({demo.shortDesc})
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => onRunQuickDemo(GHOST_QUICK_DEMO)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 shadow-2xs transition-colors hover:border-rose-600 hover:bg-rose-600 hover:text-white active:scale-[0.98]"
              >
                <Ghost className="h-3.5 w-3.5 shrink-0" />
                <span>{GHOST_QUICK_DEMO.label}</span>
              </button>
            </div>
          </div>
        </motion.section>

        {/* Full-Width Key Numbers Strip */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
          className="grid grid-cols-2 gap-6 border-y border-slate-200 py-6 sm:grid-cols-4"
        >
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
              <AnimatedNumber value={4} padZero={2} />
            </p>
            <p className="mt-1 text-xs text-slate-500">Học phần chính quy</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
              <AnimatedNumber value={totalCount} />
            </p>
            <p className="mt-1 text-xs text-slate-500">Mô phỏng 3D tương tác</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
              <AnimatedNumber value={80} suffix="+" />
            </p>
            <p className="mt-1 text-xs text-slate-500">Công thức số hóa KaTeX</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
              <AnimatedNumber value={doneCount} />/{totalCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Tiến độ của bạn ({progressPct}%)</p>
          </div>
        </motion.section>

        {/* Compact Student Weak Topics Section (shown only when data exists) */}
        {weakModules.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
            className="spotlight-card mt-8 rounded-xl border border-amber-200/80 bg-amber-50/45 p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-700" />
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Phần cần ôn lại
                </h2>
              </div>
              <p className="text-[11px] text-slate-600">
                Tổng hợp từ câu trắc nghiệm sai và thử thách 3D chưa đạt
              </p>
            </div>
            <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {weakModules.map(({ moduleId, stat }) => {
                const m = MODULE_MAP[moduleId];
                if (!m) return null;
                const unsolved = Math.max(0, stat.challengeAttempts - stat.challengeSolved);
                return (
                  <div
                    key={moduleId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-amber-200/70 bg-white px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        <span className="mr-1.5 font-mono text-amber-700">{m.code}</span>
                        {m.shortTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {stat.quizWrong > 0 ? `Sai TN: ${stat.quizWrong} lần` : ''}
                        {stat.quizWrong > 0 && unsolved > 0 ? ' · ' : ''}
                        {unsolved > 0 ? `Thử thách chưa đạt: ${unsolved}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPracticeWeakModule(moduleId)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#0F172A] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                    >
                      <Sparkles className="h-3 w-3 text-sky-300" />
                      <span>AI luyện lại</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* 3 Main Subject Categories */}
        <section className="mt-14">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
            className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end"
          >
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
                Lộ trình theo từng học phần
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Mỗi hạng mục chia thành các chuyên đề độc lập kèm mô hình 3D, lý thuyết ngắn gọn và bài tập kiểm tra.
              </p>
            </div>
          </motion.div>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {SUBJECTS.map((subject, idx) => {
              const subModules = getModulesBySubject(subject.id);
              const subDone = subModules.filter((m) => completedIds.includes(m.id)).length;

              return (
                <motion.div
                  key={subject.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE_OUT_EXPO }}
                  className="flex"
                >
                  <InteractiveTiltCard
                    accentColor={subject.accentHex}
                    className="flex w-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow duration-300 hover:shadow-md"
                  >
                    <article className="flex flex-1 flex-col">
                      <button
                        type="button"
                        onClick={() => onOpenSubject(subject.id)}
                        className="group relative block aspect-[4/3] w-full overflow-hidden bg-[#F1F5F9] text-left"
                      >
                        <img
                          src={subject.imageUrl}
                          alt={subject.imageAlt}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        />
                      </button>

                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span
                            className="font-mono font-medium tabular-nums"
                            style={{ color: subject.accentHex }}
                          >
                            Học phần {subject.indexLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            Hoàn thành {subDone}/{subModules.length}
                          </span>
                        </div>

                        <h3 className="mt-2 font-display text-xl font-semibold text-slate-900">
                          <button
                            type="button"
                            onClick={() => onOpenSubject(subject.id)}
                            className="text-left underline-offset-4 transition-colors hover:underline"
                          >
                            {subject.title}
                          </button>
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {subject.description}
                        </p>

                        {/* Sub-modules list with hairline dividers */}
                        <ul className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
                          {subModules.map((mod) => {
                            const isDone = completedIds.includes(mod.id);
                            return (
                              <li key={mod.id}>
                                <button
                                  type="button"
                                  onClick={() => onOpenModule(mod.id)}
                                  className="group/row flex w-full items-center justify-between gap-3 py-2.5 text-left text-sm transition-colors hover:text-slate-900"
                                >
                                  <span className="flex min-w-0 items-center gap-2.5">
                                    <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
                                      {mod.code}
                                    </span>
                                    <span className="truncate font-medium text-slate-700 transition-colors group-hover/row:text-slate-900">
                                      {mod.shortTitle}
                                    </span>
                                  </span>
                                  {isDone ? (
                                    <CheckCircle2
                                      className="animate-check-pop h-4 w-4 shrink-0 text-teal-600"
                                      aria-label="Đã hoàn thành"
                                    />
                                  ) : (
                                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition-transform duration-200 group-hover/row:translate-x-0.5 group-hover/row:text-slate-600" />
                                  )}
                                </button>
                              </li>
                            );
                          })}
                        </ul>

                        <div className="mt-auto pt-4">
                          <button
                            type="button"
                            onClick={() => onOpenSubject(subject.id)}
                            className="group/cta inline-flex items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-80"
                            style={{ color: subject.accentHex }}
                          >
                            <span>Xem toàn bộ chuyên đề</span>
                            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/cta:translate-x-0.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  </InteractiveTiltCard>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* Learning method section — clean asymmetric editorial band */}
        <section className="mt-16 border-t border-slate-200 pt-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {[
              {
                num: '01.',
                title: 'Số hóa công thức chuẩn xác',
                body: 'Toàn bộ ma trận, định thức, đạo hàm và tích phân được trình bày bằng KaTeX sắc nét và cập nhật giá trị ngay khi bạn kéo thanh trượt.',
              },
              {
                num: '02.',
                title: 'Mô phỏng không gian 3D thời gian thực',
                body: 'Tự do xoay, thu phóng, đổi góc nhìn phối cảnh và chạy hoạt ảnh để hình dung rõ đường mức, mặt phẳng tiếp xúc hay vật thể tròn xoay.',
              },
              {
                num: '03.',
                title: 'Ôn tập nhanh kèm lời giải chi tiết',
                body: 'Mỗi phần tích hợp mẹo làm bài thi, trực giác hình học và câu hỏi trắc nghiệm nhanh giúp tự động lưu lại tiến độ học trên trình duyệt.',
              },
            ].map((step, idx) => (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08, ease: EASE_OUT_EXPO }}
              >
                <p className="font-mono text-xs tabular-nums text-slate-400">{step.num}</p>
                <h3 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.body}</p>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
