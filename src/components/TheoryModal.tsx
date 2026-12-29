import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BookOpen, CheckCircle2, ChevronRight, FileText, Lightbulb, RotateCcw, X } from 'lucide-react';
import { getSlidesForModule } from '../data/xstkSlides';
import type { ModuleDef, WorkedExample } from '../types/math';
import { MathFormula } from './MathFormula';

interface TheoryModalProps {
  module: ModuleDef;
  open: boolean;
  onClose: () => void;
}

function WorkedExampleCard({ example, index }: { example: WorkedExample; index: number }) {
  const [revealedCount, setRevealedCount] = useState(0);
  const totalSteps = example.steps.length;
  const allRevealed = totalSteps > 0 && revealedCount >= totalSteps;

  useEffect(() => {
    setRevealedCount(0);
  }, [example.id]);

  return (
    <div className="spotlight-card rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-800">
          Ví dụ {index + 1}
        </span>
        {revealedCount > 0 && (
          <button
            type="button"
            onClick={() => setRevealedCount(0)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Thu gọn</span>
          </button>
        )}
      </div>

      <p className="mt-2.5 text-[13px] font-medium leading-[1.6] text-slate-900">
        {example.problemStatement}
      </p>

      {revealedCount > 0 && (
        <div className="mt-3.5 space-y-2.5 border-t border-slate-100 pt-3">
          {example.steps.slice(0, revealedCount).map((step, stepIdx) => (
            <motion.div
              key={`${example.id}-step-${stepIdx}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-lg border border-slate-200/80 bg-[#F8FAFC] p-3"
            >
              <p className="text-xs font-semibold text-slate-800">{step.label}</p>
              <p className="mt-1 text-[12.5px] leading-[1.6] text-slate-600">{step.content}</p>
              {step.latex && (
                <div className="mt-2 overflow-x-auto rounded-md border border-slate-200/70 bg-white px-3 py-2 text-slate-800">
                  <MathFormula latex={step.latex} display />
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {allRevealed ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3.5 rounded-lg border border-teal-200 bg-teal-50/70 p-3"
        >
          <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-900">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-700" />
            <span>Kết luận</span>
          </div>
          <p className="mt-1 text-[12.5px] leading-relaxed text-teal-900/95">
            {example.finalAnswer}
          </p>
        </motion.div>
      ) : (
        totalSteps > 0 && (
          <div className="mt-3.5 flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              {revealedCount === 0
                ? `${totalSteps} bước gợi ý · Tự nháp trước khi xem`
                : `Đã mở ${revealedCount}/${totalSteps} bước`}
            </span>
            <button
              type="button"
              onClick={() => setRevealedCount((prev) => Math.min(totalSteps, prev + 1))}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <span>{revealedCount === 0 ? 'Xem bước 1' : 'Bước tiếp theo'}</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      )}
    </div>
  );
}

export function TheoryModal({ module: mod, open, onClose }: TheoryModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const examples = mod.workedExamples ?? [];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Lý thuyết và ví dụ: ${mod.title}`}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Header matching SettingsModal */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-800">
                    <BookOpen className="h-3 w-3" />
                    <span>{mod.code}</span>
                  </span>
                  <h2 className="truncate font-display text-base font-semibold text-slate-900">
                    {mod.title}
                  </h2>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Lý thuyết trọng tâm &amp; bài tập ví dụ giải từng bước
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {getSlidesForModule(mod.id).map((sl) => (
                  <a
                    key={sl.id}
                    href={sl.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={`Mở ${sl.label}: ${sl.title} (PDF)`}
                    className="inline-flex items-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[11px] font-semibold text-[#7C3AED] transition-colors hover:bg-violet-100 whitespace-nowrap"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Slide gốc ({sl.label})</span>
                  </a>
                ))}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng lý thuyết và ví dụ"
                  className="shrink-0 rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body: 2 columns on desktop, stacked on mobile */}
            <div className="studio-scroll flex-1 overflow-y-auto p-5">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Left Column: Lý thuyết */}
                <section aria-label="Lý thuyết" className="min-w-0 space-y-5">
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                    <BookOpen className="h-4 w-4 text-blue-700" />
                    <h3 className="font-display text-sm font-semibold text-slate-900">Lý thuyết</h3>
                  </div>

                  <div className="spotlight-card rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
                    <p className="text-xs font-medium text-slate-500">Công thức trọng tâm</p>
                    <div className="mt-2 overflow-x-auto text-slate-900">
                      <MathFormula latex={mod.mainFormulaLatex} display />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {mod.formulaCaption}
                    </p>
                  </div>

                  {mod.theory.map((block) => (
                    <div
                      key={block.heading}
                      className="spotlight-card space-y-2 rounded-xl border border-slate-200/80 bg-white p-4"
                    >
                      <h4 className="font-display text-sm font-semibold text-slate-900">
                        {block.heading}
                      </h4>
                      <p className="text-[13px] leading-[1.68] text-slate-600">{block.body}</p>
                      {block.latex && (
                        <div className="overflow-x-auto rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2 text-slate-800">
                          <MathFormula latex={block.latex} display />
                        </div>
                      )}
                    </div>
                  ))}

                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-3.5">
                      <p className="text-xs font-semibold text-slate-900">Gợi ý quan sát 3D</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">{mod.intuition}</p>
                    </div>
                    <div className="rounded-lg border border-amber-200/70 bg-amber-50/60 p-3.5">
                      <p className="text-xs font-semibold text-amber-900">Mẹo làm bài thi</p>
                      <p className="mt-1 text-xs leading-relaxed text-amber-900/90">
                        {mod.examTip}
                      </p>
                    </div>
                  </div>
                </section>

                {/* Right Column: Bài tập ví dụ */}
                <section aria-label="Bài tập ví dụ" className="min-w-0 space-y-4">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2">
                    <div className="flex items-center gap-2">
                      <Lightbulb className="h-4 w-4 text-amber-600" />
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        Bài tập ví dụ
                      </h3>
                    </div>
                    {examples.length > 0 && (
                      <span className="font-mono text-[11px] text-slate-500">
                        {examples.length} ví dụ
                      </span>
                    )}
                  </div>

                  {examples.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center">
                      <p className="text-xs text-slate-500">
                        Bài tập ví dụ đang được bổ sung cho bài này
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {examples.map((ex, idx) => (
                        <WorkedExampleCard key={ex.id} example={ex} index={idx} />
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
