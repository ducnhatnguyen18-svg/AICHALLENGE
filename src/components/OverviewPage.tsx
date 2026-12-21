import { Suspense, lazy } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { MODULES, SUBJECTS, getModulesBySubject } from '../data/curriculum';
import { ModuleId, SubjectId } from '../types/math';
import { AnimatedNumber } from './AnimatedNumber';
import { InteractiveTiltCard } from './InteractiveTiltCard';
import { MathFormula } from './MathFormula';

const HeroScene3D = lazy(() => import('./HeroScene3D'));

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface OverviewPageProps {
  completedIds: ModuleId[];
  onOpenSubject: (subjectId: SubjectId) => void;
  onOpenModule: (moduleId: ModuleId) => void;
}

export function OverviewPage({
  completedIds,
  onOpenSubject,
  onOpenModule,
}: OverviewPageProps) {
  const totalCount = MODULES.length;
  const doneCount = completedIds.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="relative overflow-x-clip">
      {/* Subtle Ambient Hero Surface */}
      <div className="studio-ambient relative">
        <div
          aria-hidden="true"
          className="drafting-grid-bg pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_75%_65%_at_50%_35%,#000_25%,transparent_80%)]"
        />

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
                  className="mt-4 font-display text-[clamp(2.15rem,4vw,3.35rem)] font-bold leading-[1.12] tracking-tight text-slate-900"
                  style={{ textWrap: 'balance' }}
                >
                  Hiểu bản chất Đại số &amp; Giải tích qua{' '}
                  <span className="math-gradient-text">mô phỏng 3D</span>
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
              className="relative min-h-[300px] overflow-hidden rounded-xl border border-slate-200/90 bg-[#EEF2F6] shadow-xs lg:col-span-6 lg:min-h-[390px]"
            >
              <div className="aspect-[16/10] w-full min-h-[300px] lg:aspect-auto lg:h-full">
                <Suspense
                  fallback={
                    <img
                      src="/src/assets/images/hero_math_3d_studio_1797752533227.jpg"
                      alt="Minh họa đẳng cự 3D mặt yên ngựa, lưới tọa độ và các vectơ không gian"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  }
                >
                  <HeroScene3D />
                </Suspense>
              </div>
            </motion.div>
          </section>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1200px] px-6 pb-12 lg:px-8 lg:pb-16">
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
              <AnimatedNumber value={3} padZero={2} />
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
              <AnimatedNumber value={50} suffix="+" />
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

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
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
                                      className="animate-check-pop h-4 w-4 shrink-0 text-emerald-600"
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
