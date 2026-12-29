import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, FileText } from 'lucide-react';
import { motion } from 'motion/react';
import { SUBJECT_MAP, getModulesBySubject } from '../data/curriculum';
import { ModuleId, SubjectId } from '../types/math';
import { InteractiveTiltCard } from './InteractiveTiltCard';
import { MathFormula } from './MathFormula';
import { XstkPdfDrawer } from './XstkPdfDrawer';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface SubjectPageProps {
  subjectId: SubjectId;
  completedIds: ModuleId[];
  onBack: () => void;
  onOpenModule: (moduleId: ModuleId) => void;
  onSendPdfToAiLab?: (payload: { url: string; name: string; topicFocus?: string }) => void;
}

export function SubjectPage({
  subjectId,
  completedIds,
  onBack,
  onOpenModule,
  onSendPdfToAiLab,
}: SubjectPageProps) {
  const [pdfDrawerOpen, setPdfDrawerOpen] = useState(false);
  const subject = SUBJECT_MAP[subjectId];
  const modules = getModulesBySubject(subjectId);
  const doneCount = modules.filter((m) => completedIds.includes(m.id)).length;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-6 py-10 lg:px-8 lg:py-12">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Quay lại tổng quan</span>
      </button>

      {/* Subject Header Split */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: EASE_OUT_EXPO }}
        className="mt-6 grid grid-cols-1 items-stretch gap-8 border-b border-slate-200 pb-10 lg:grid-cols-12"
      >
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-slate-500">
              <span className="font-mono tabular-nums" style={{ color: subject.accentHex }}>
                Học phần {subject.indexLabel}
              </span>
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              <span>{subject.englishTitle}</span>
              <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
              <span className="tabular-nums">Đã nắm {doneCount}/{modules.length} phần</span>
            </p>
            <h1
              className="mt-3 font-display text-[clamp(2rem,3.5vw,2.75rem)] font-bold leading-tight tracking-tight text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              {subject.title}
            </h1>
            <p className="mt-4 max-w-[60ch] text-[15px] leading-[1.7] text-slate-600">
              {subject.description}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenModule(modules[0].id)}
              className="group inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.98] whitespace-nowrap"
              style={{ backgroundColor: subject.accentHex }}
            >
              <span>Mở bài {modules[0].code}: {modules[0].shortTitle}</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </button>
            {subjectId === 'linear-algebra' && (
              <a
                href="/assets/aistudio/D9244_c73909d1.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.98] whitespace-nowrap"
              >
                <FileText className="h-4 w-4 text-slate-500" />
                <span>Xem slide bài giảng gốc (PDF)</span>
              </a>
            )}
            {subjectId === 'probability-stats' && (
              <button
                type="button"
                onClick={() => setPdfDrawerOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-violet-200 bg-violet-50 px-4 py-2.5 text-sm font-medium text-[#7C3AED] transition-all hover:border-violet-300 hover:bg-violet-100 active:scale-[0.98] whitespace-nowrap"
              >
                <FileText className="h-4 w-4" />
                <span>Kho 14 bài giảng gốc (PDF)</span>
              </button>
            )}
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.08, ease: EASE_OUT_EXPO }}
          className="overflow-hidden rounded-xl border border-slate-200 bg-[#F1F5F9] shadow-xs lg:col-span-5"
        >
          <div className="aspect-[4/3] w-full lg:aspect-auto lg:h-full">
            <img
              src={subject.imageUrl}
              alt={subject.imageAlt}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
            />
          </div>
        </motion.div>
      </motion.section>

      {/* Sub-module cards grid */}
      <section className="mt-10">
        <h2 className="font-display text-lg font-semibold text-slate-900">
          Các nội dung trong học phần
        </h2>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          {modules.map((mod, idx) => {
            const isDone = completedIds.includes(mod.id);
            const isCapstone = mod.id === 'prob-regression';
            return (
              <motion.div
                key={mod.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ duration: 0.45, delay: (idx % 2) * 0.06, ease: EASE_OUT_EXPO }}
                className={`flex ${isCapstone ? 'md:col-span-2' : ''}`}
              >
                <InteractiveTiltCard
                  accentColor={subject.accentHex}
                  maxTiltDeg={3.5}
                  className="flex w-full flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-shadow duration-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
                      <span>
                        <span className="font-mono font-semibold tabular-nums" style={{ color: subject.accentHex }}>
                          Bài {mod.code}
                        </span>
                        <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
                        <span className="tabular-nums">{mod.estimatedMinutes} phút học</span>
                      </span>
                      {isDone && (
                        <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                          <CheckCircle2 className="animate-check-pop h-3.5 w-3.5" />
                          <span>Đã hoàn thành</span>
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2.5 font-display text-lg font-semibold text-slate-900">
                      {mod.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {mod.summary}
                    </p>

                    <div className="mt-4 rounded-lg border border-slate-100 bg-[#F8FAFC] px-4 py-3 text-slate-900">
                      <MathFormula latex={mod.mainFormulaLatex} display />
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between pt-2">
                    <span className="text-xs text-slate-500">
                      {mod.presets.length} mẫu có sẵn · {mod.hasAnimation ? 'Có hoạt ảnh 3D' : 'Tương tác trực tiếp'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenModule(mod.id)}
                      className="group/btn inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap shrink-0"
                    >
                      <span>Vào mô phỏng 3D</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
                    </button>
                  </div>
                </InteractiveTiltCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {subjectId === 'probability-stats' && (
        <XstkPdfDrawer
          open={pdfDrawerOpen}
          onClose={() => setPdfDrawerOpen(false)}
          onSendToAiLab={onSendPdfToAiLab}
        />
      )}
    </div>
  );
}
