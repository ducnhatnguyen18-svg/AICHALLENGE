import { CSSProperties, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Menu,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MODULE_MAP, SUBJECTS, SUBJECT_MAP, getModulesBySubject } from '../data/curriculum';
import { parseMathFormula } from '../lib/formulaParser';
import { getLiveMetrics } from '../lib/mathEngine';
import { ControlDef, ModuleId, ParamValues } from '../types/math';
import { MathFormula } from './MathFormula';
import { MathViewport3D } from './MathViewport3D';

export interface LabChatContext {
  moduleId: ModuleId;
  moduleTitle: string;
  subjectTitle: string;
  formula: string;
  metricsSummary: string;
}

interface LabWorkspaceProps {
  activeModuleId: ModuleId;
  completedIds: ModuleId[];
  onSelectModule: (id: ModuleId) => void;
  onToggleCompleted: (id: ModuleId) => void;
  onContextChange?: (ctx: LabChatContext) => void;
  onAskAI?: (prompt: string) => void;
}

type DeckTab = 'controls' | 'theory' | 'quiz';

const C1_EXAMPLES: Partial<Record<ModuleId, string[]>> = {
  'c1-derivative': ['x^3/3 - x', 'sin(2x)*exp(-0.2x^2)', '0.25x^4 - x^2'],
  'c1-riemann': ['1 + 0.35x^2', '1.8 + sin(1.5x)', '2.5*exp(-0.3x^2)'],
  'c1-revolution': ['1.1 + 0.45*sin(1.4x)', '0.7*sqrt(x + 2.4)', '1.5 - 0.18x^2'],
  'c1-taylor': ['sin(x)', 'exp(0.6x)', 'cos(1.3x)'],
};

const C2_EXAMPLES: Partial<Record<ModuleId, string[]>> = {
  'c2-surface': ['sin(x)*cos(y)', '0.3*(x^2 - y^2)', '1.8*exp(-0.35*(x^2+y^2))'],
  'c2-gradient': ['0.25*(x^2 + y^2)', 'sin(x)*cos(y)', '0.3*(x^2 - y^2)'],
  'c2-double-integral': ['1.4 + 0.5*sin(x)*cos(y)', '0.5 + 0.2*(x^2+y^2)', '2*exp(-0.3*(x^2+y^2))'],
  'c2-extrema': ['0.2*(x^3 - 3x + y^3 - 3y)', '0.3*(x^2 - y^2)', '1.5 - 0.25*(x^2+y^2)'],
};

export function LabWorkspace({
  activeModuleId,
  completedIds,
  onSelectModule,
  onToggleCompleted,
  onContextChange,
  onAskAI,
}: LabWorkspaceProps) {
  const mod = MODULE_MAP[activeModuleId];
  const subject = SUBJECT_MAP[mod.subjectId];
  const isCalculus1 = mod.subjectId === 'calculus-1';
  const isCalculus2 = mod.subjectId === 'calculus-2';
  const supportsCustomFormula = isCalculus1 || isCalculus2;

  const [params, setParams] = useState<ParamValues>(() => ({ ...mod.defaultParams }));
  const [deckTab, setDeckTab] = useState<DeckTab>('controls');
  const [isPlaying, setIsPlaying] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState('');
  const [customFormula, setCustomFormula] = useState('');
  const [formulaError, setFormulaError] = useState<string | null>(null);

  // Quiz local state per module
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);

  // Reset parameters & state when changing module
  useEffect(() => {
    setParams({ ...mod.defaultParams });
    setIsPlaying(false);
    setSelectedOpt(null);
    setCustomDraft('');
    setCustomFormula('');
    setFormulaError(null);
  }, [mod.id, mod.defaultParams]);

  // Smooth parameter animation loop when user hits Play
  useEffect(() => {
    if (!isPlaying || !mod.hasAnimation) return;
    let raf = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setParams((prev) => {
        if (mod.id === 'la-transform' || mod.id === 'la-eigen' || mod.id === 'la-orthogonal') {
          const next = (prev.t ?? 0) + dt * 0.45;
          return { ...prev, t: next > 1 ? 0 : next };
        }
        if (mod.id === 'la-svd') {
          const next = (prev.t ?? 0) + dt * 0.7;
          return { ...prev, t: next > 3 ? 0 : next };
        }
        if (mod.id === 'c1-derivative') {
          const next = (prev.h ?? 1.2) - dt * 0.48;
          return { ...prev, h: next < 0.02 ? 1.5 : next };
        }
        if (mod.id === 'c1-revolution') {
          const next = (prev.sweepAngle ?? 15) + dt * 75;
          return { ...prev, sweepAngle: next > 360 ? 20 : next };
        }
        if (mod.id === 'c2-surface') {
          const next = (prev.levelK ?? -1.0) + dt * 0.7;
          return { ...prev, levelK: next > 1.5 ? -1.0 : next };
        }
        return prev;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, mod.id, mod.hasAnimation]);

  const { metrics, liveLatex } = useMemo(
    () => getLiveMetrics(mod.id, params, supportsCustomFormula ? customFormula : undefined),
    [mod.id, params, supportsCustomFormula, customFormula],
  );

  // Keep AI chatbot aware of the currently viewed module and live formula/metrics
  useEffect(() => {
    if (!onContextChange || isPlaying) return;
    const metricsSummary = metrics.map((m) => `${m.label}: ${m.value}`).join(' | ');
    onContextChange({
      moduleId: mod.id,
      moduleTitle: `Bài ${mod.code}: ${mod.title}`,
      subjectTitle: subject.shortTitle,
      formula: customFormula
        ? `Công thức tùy chỉnh: ${isCalculus2 ? 'f(x,y)' : mod.id === 'c1-revolution' ? 'r(x)' : 'f(x)'} = ${customFormula}`
        : liveLatex,
      metricsSummary,
    });
  }, [onContextChange, isPlaying, mod.id, mod.code, mod.title, subject.shortTitle, customFormula, liveLatex, metrics]);

  const applyCustomFormula = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      setCustomFormula('');
      setFormulaError(null);
      return;
    }
    const parsed = parseMathFormula(trimmed, isCalculus2);
    if (!parsed.ok) {
      setFormulaError(parsed.error);
      return;
    }
    setFormulaError(null);
    setCustomFormula(trimmed);
  };

  const clearCustomFormula = () => {
    setCustomDraft('');
    setCustomFormula('');
    setFormulaError(null);
  };

  const exampleChips = isCalculus2
    ? C2_EXAMPLES[mod.id] ?? []
    : isCalculus1
      ? C1_EXAMPLES[mod.id] ?? []
      : [];

  // Group controls cleanly for readable scanning
  const groupedControls = useMemo(() => {
    const map = new Map<string, ControlDef[]>();
    mod.controls.forEach((ctrl) => {
      const g = ctrl.group || 'Tham số';
      const arr = map.get(g) ?? [];
      arr.push(ctrl);
      map.set(g, arr);
    });
    return Array.from(map.entries());
  }, [mod.controls]);

  const allModuleIds = useMemo(
    () => SUBJECTS.flatMap((s) => getModulesBySubject(s.id).map((m) => m.id)),
    [],
  );
  const currentIdx = allModuleIds.indexOf(mod.id);
  const prevId = currentIdx > 0 ? allModuleIds[currentIdx - 1] : null;
  const nextId = currentIdx < allModuleIds.length - 1 ? allModuleIds[currentIdx + 1] : null;

  const isCompleted = completedIds.includes(mod.id);

  const handleSelectQuiz = (optId: string) => {
    setSelectedOpt(optId);
    if (optId === mod.quiz.correctId && !isCompleted) {
      onToggleCompleted(mod.id);
    }
  };

  return (
    <div className="relative flex h-[calc(100vh-61px)] min-h-[600px] w-full flex-col overflow-hidden bg-[#F8FAFC] lg:flex-row">
      {/* Mobile Sidebar Toggle Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2 lg:hidden">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800"
        >
          <Menu className="h-4 w-4" />
          <span>Mục lục bài học ({mod.code})</span>
        </button>
        <div className="flex items-center gap-1">
          {prevId && (
            <button
              type="button"
              onClick={() => onSelectModule(prevId)}
              className="rounded p-1 text-slate-600 hover:bg-slate-100"
              aria-label="Bài trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          {nextId && (
            <button
              type="button"
              onClick={() => onSelectModule(nextId)}
              className="rounded p-1 text-slate-600 hover:bg-slate-100"
              aria-label="Bài tiếp theo"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Left Module Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'fixed inset-y-0 left-0 z-50 flex shadow-xl' : 'hidden'
        } studio-scroll w-[256px] shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white lg:static lg:flex lg:shadow-none`}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 lg:hidden">
          <span className="font-display text-sm font-semibold text-slate-900">
            Danh mục bài học
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded p-1 text-slate-500 hover:bg-slate-100"
            aria-label="Đóng mục lục"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 divide-y divide-slate-100 py-2">
          {SUBJECTS.map((subj) => {
            const subMods = getModulesBySubject(subj.id);
            return (
              <div key={subj.id} className="px-3 py-3">
                <p className="px-2 text-[11px] font-semibold tracking-wide text-slate-500">
                  <span className="font-mono tabular-nums" style={{ color: subj.accentHex }}>
                    {subj.indexLabel}.
                  </span>{' '}
                  {subj.shortTitle}
                </p>
                <ul className="mt-1.5 space-y-0.5">
                  {subMods.map((item) => {
                    const active = item.id === mod.id;
                    const done = completedIds.includes(item.id);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectModule(item.id);
                            setSidebarOpen(false);
                          }}
                          className={`relative flex w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-xs transition-colors active:scale-[0.99] ${
                            active
                              ? 'font-semibold text-slate-900'
                              : 'font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="sidebar-active"
                              transition={{ type: 'spring', stiffness: 450, damping: 36 }}
                              className="absolute inset-0 rounded-lg bg-slate-100"
                            />
                          )}
                          <span className="relative flex min-w-0 items-center gap-2">
                            <span
                              className="font-mono text-[11px] tabular-nums shrink-0"
                              style={{ color: active ? subj.accentHex : '#94A3B8' }}
                            >
                              {item.code}
                            </span>
                            <span className="truncate">{item.shortTitle}</span>
                          </span>
                          {done && (
                            <CheckCircle2
                              className="animate-check-pop relative h-3.5 w-3.5 shrink-0 text-emerald-600"
                              aria-label="Đã hoàn thành"
                            />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Completion footer inside sidebar */}
        <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <span>Tiến độ học tập</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {completedIds.length}/{allModuleIds.length}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${(completedIds.length / allModuleIds.length) * 100}%`,
                backgroundColor: subject.accentHex,
              }}
            />
          </div>
        </div>
      </aside>

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
          aria-label="Đóng nền"
        />
      )}

      {/* Center 3D Interactive Stage */}
      <div className="relative h-[52vh] min-h-[340px] flex-1 lg:h-full">
        <MathViewport3D
          module={mod}
          params={params}
          customFormula={supportsCustomFormula ? customFormula : undefined}
          isPlaying={isPlaying}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onResetParams={() => {
            setIsPlaying(false);
            setParams({ ...mod.defaultParams });
            clearCustomFormula();
          }}
        />
      </div>

      {/* Right Control & Concept Deck */}
      <aside className="flex h-[48vh] w-full shrink-0 flex-col border-t border-slate-200 bg-white lg:h-full lg:w-[376px] lg:border-t-0 lg:border-l">
        {/* Module Header */}
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              <span className="font-mono font-semibold tabular-nums" style={{ color: subject.accentHex }}>
                Bài {mod.code}
              </span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              <span>{subject.shortTitle}</span>
            </span>
            <button
              type="button"
              onClick={() => onToggleCompleted(mod.id)}
              className={`inline-flex items-center gap-1 text-xs font-medium transition-colors ${
                isCompleted ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{isCompleted ? 'Đã nắm' : 'Đánh dấu'}</span>
            </button>
          </div>
          <h2 className="mt-1 font-display text-base font-semibold leading-snug text-slate-900">
            {mod.title}
          </h2>
        </div>

        {/* 3 Clean Functional Tabs with sliding spring pill */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-[#F8FAFC] p-1">
          {(
            [
              { id: 'controls', label: 'Điều khiển', Icon: Sliders },
              { id: 'theory', label: 'Lý thuyết', Icon: BookOpen },
              { id: 'quiz', label: 'Bài tập', Icon: HelpCircle },
            ] as const
          ).map(({ id, label, Icon }) => {
            const active = deckTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setDeckTab(id)}
                className={`relative inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="deck-tab-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                    className="absolute inset-0 rounded-md bg-white shadow-xs"
                  />
                )}
                <Icon className="relative h-3.5 w-3.5" />
                <span className="relative">{label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="studio-scroll flex-1 overflow-y-auto px-5 py-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${mod.id}-${deckTab}`}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {deckTab === 'controls' && (
            <div className="space-y-5">
              {/* Live KaTeX formula card */}
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] font-medium text-slate-500">Biểu thức hiện tại</p>
                <div className="mt-1.5 text-slate-900">
                  <MathFormula latex={liveLatex} display />
                </div>
              </div>

              {/* Live numeric readouts */}
              <div className="grid grid-cols-3 gap-2">
                {metrics.map((m) => (
                  <div
                    key={m.label}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2"
                  >
                    <p className="text-[10px] leading-tight text-slate-500">{m.label}</p>
                    <p
                      className={`mt-1 font-mono text-xs font-semibold tabular-nums truncate ${
                        m.tone === 'positive'
                          ? 'text-emerald-700'
                          : m.tone === 'warning'
                            ? 'text-rose-700'
                            : m.tone === 'accent'
                              ? 'text-[#1D4ED8]'
                              : 'text-slate-900'
                      }`}
                      title={m.value}
                    >
                      {m.value}
                    </p>
                  </div>
                ))}
              </div>

              {/* Custom Formula Input for Calculus 1 & 2 */}
              {supportsCustomFormula && (
                <div className="rounded-lg border border-slate-200 bg-white p-3.5 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="custom-formula-input"
                      className="text-xs font-semibold text-slate-900"
                    >
                      Nhập công thức riêng{' '}
                      <span className="font-mono font-normal text-slate-500">
                        ({isCalculus2 ? 'f(x, y)' : mod.id === 'c1-revolution' ? 'r(x)' : 'f(x)'})
                      </span>
                    </label>
                    {customFormula && (
                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                        Đang vẽ
                      </span>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      applyCustomFormula(customDraft);
                    }}
                    className="mt-2 flex gap-1.5"
                  >
                    <input
                      id="custom-formula-input"
                      type="text"
                      value={customDraft}
                      onChange={(e) => {
                        setCustomDraft(e.target.value);
                        if (formulaError) setFormulaError(null);
                      }}
                      placeholder={
                        isCalculus2
                          ? 'VD: sin(x)*cos(y) hoặc 0.3(x^2-y^2)'
                          : 'VD: sin(2x)*exp(-0.2x^2)'
                      }
                      maxLength={200}
                      autoComplete="off"
                      spellCheck={false}
                      className={`min-w-0 flex-1 rounded-md border px-2.5 py-1.5 font-mono text-xs text-slate-900 outline-none transition-colors ${
                        formulaError
                          ? 'border-rose-300 bg-rose-50/40 focus:border-rose-500'
                          : 'border-slate-200 bg-slate-50/70 focus:border-slate-400 focus:bg-white'
                      }`}
                    />
                    <button
                      type="submit"
                      className="shrink-0 rounded-md bg-[#0F172A] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-slate-800 active:scale-[0.98]"
                    >
                      Vẽ
                    </button>
                    {(customFormula || customDraft) && (
                      <button
                        type="button"
                        onClick={clearCustomFormula}
                        title="Quay về hàm mẫu"
                        className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </form>

                  {formulaError ? (
                    <p className="mt-1.5 flex items-start gap-1 text-[11px] leading-snug text-rose-700">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{formulaError}</span>
                    </p>
                  ) : (
                    <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">
                      Hỗ trợ: <span className="font-mono">+ - * / ^</span>,{' '}
                      <span className="font-mono">sin, cos, tan, exp, ln, log, sqrt, abs, pi, e</span>
                    </p>
                  )}

                  {exampleChips.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {exampleChips.map((expr) => (
                        <button
                          key={expr}
                          type="button"
                          onClick={() => {
                            setCustomDraft(expr);
                            applyCustomFormula(expr);
                          }}
                          className={`rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors ${
                            customFormula === expr
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:text-slate-900'
                          }`}
                        >
                          {expr}
                        </button>
                      ))}
                    </div>
                  )}

                  {customFormula && onAskAI && (
                    <button
                      type="button"
                      onClick={() =>
                        onAskAI(
                          `Hãy phân tích và giải thích trực quan hàm số ${
                            isCalculus2
                              ? `f(x, y) = ${customFormula}`
                              : mod.id === 'c1-revolution'
                                ? `r(x) = ${customFormula}`
                                : `f(x) = ${customFormula}`
                          } trong bài "${mod.title}".`,
                        )
                      }
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Sparkles className="h-3.5 w-3.5" style={{ color: subject.accentHex }} />
                      <span>Hỏi trợ lý về công thức này</span>
                    </button>
                  )}
                </div>
              )}

              {/* Quick Presets */}
              {mod.presets.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-600">Trường hợp mẫu</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {mod.presets.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          setParams((prev) => {
                            const next: ParamValues = { ...prev };
                            for (const [k, v] of Object.entries(preset.params)) {
                              if (typeof v === 'number') next[k] = v;
                            }
                            return next;
                          });
                        }}
                        className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-all hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Grouped Interactive Parameter Controls */}
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {groupedControls.map(([groupName, ctrls]) => (
                  <div key={groupName} className="space-y-3 py-3.5">
                    <p className="text-[11px] font-semibold text-slate-500">{groupName}</p>
                    {ctrls.map((ctrl) => {
                      if (ctrl.kind === 'slider') {
                        const val = params[ctrl.key] ?? 0;
                        const digits = ctrl.step < 0.05 ? 2 : ctrl.step < 1 ? 1 : 0;
                        const pct =
                          ctrl.max > ctrl.min
                            ? Math.min(100, Math.max(0, ((val - ctrl.min) / (ctrl.max - ctrl.min)) * 100))
                            : 0;
                        const showDirectInput = mod.subjectId === 'linear-algebra' && ctrl.key !== 't';
                        return (
                          <div key={ctrl.key}>
                            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                              <label htmlFor={`ctrl-${ctrl.key}`} className="font-medium text-slate-700 truncate">
                                {ctrl.label}
                              </label>
                              {showDirectInput ? (
                                <div className="flex items-center gap-1 shrink-0">
                                  <input
                                    type="number"
                                    aria-label={`Nhập trực tiếp ${ctrl.label}`}
                                    step={ctrl.step}
                                    min={-12}
                                    max={12}
                                    value={Number(val.toFixed(digits))}
                                    onChange={(e) => {
                                      const parsed = parseFloat(e.target.value);
                                      if (!Number.isFinite(parsed)) return;
                                      const clamped = Math.max(-12, Math.min(12, parsed));
                                      setIsPlaying(false);
                                      setParams((prev) => ({
                                        ...prev,
                                        [ctrl.key]: clamped,
                                      }));
                                    }}
                                    className="w-16 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-right font-mono text-[11px] font-semibold tabular-nums text-slate-900 outline-none focus:border-slate-400 focus:bg-white"
                                  />
                                  {ctrl.unit && (
                                    <span className="font-mono text-[10px] text-slate-500">
                                      {ctrl.unit}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="font-mono font-semibold tabular-nums text-slate-900 shrink-0">
                                  {val.toFixed(digits)}
                                  {ctrl.unit ? ctrl.unit : ''}
                                </span>
                              )}
                            </div>
                            <input
                              id={`ctrl-${ctrl.key}`}
                              type="range"
                              min={ctrl.min}
                              max={ctrl.max}
                              step={ctrl.step}
                              value={Math.max(ctrl.min, Math.min(ctrl.max, val))}
                              style={
                                {
                                  '--slider-accent': subject.accentHex,
                                  '--slider-pct': `${pct.toFixed(1)}%`,
                                } as CSSProperties
                              }
                              onChange={(e) => {
                                setIsPlaying(false);
                                setParams((prev) => ({
                                  ...prev,
                                  [ctrl.key]: parseFloat(e.target.value),
                                }));
                              }}
                              className="math-slider"
                            />
                          </div>
                        );
                      }

                      if (ctrl.kind === 'choice') {
                        const activeVal = Math.round(params[ctrl.key] ?? 0);
                        return (
                          <div key={ctrl.key}>
                            <p className="mb-1.5 text-xs font-medium text-slate-700">{ctrl.label}</p>
                            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
                              {ctrl.options.map((opt) => (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    setParams((prev) => ({ ...prev, [ctrl.key]: opt.value }))
                                  }
                                  className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                                    activeVal === opt.value
                                      ? 'bg-white text-slate-900 shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      }

                      // Toggle control
                      const checked = (params[ctrl.key] ?? 0) > 0.5;
                      return (
                        <label
                          key={ctrl.key}
                          className="flex cursor-pointer items-center justify-between gap-3 py-0.5 text-xs font-medium text-slate-700"
                        >
                          <span>{ctrl.label}</span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setParams((prev) => ({
                                ...prev,
                                [ctrl.key]: e.target.checked ? 1 : 0,
                              }))
                            }
                            className="h-4 w-4 rounded border-slate-300 accent-slate-900"
                          />
                        </label>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}

          {deckTab === 'theory' && (
            <div className="space-y-5">
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4">
                <p className="text-xs font-medium text-slate-500">Công thức trọng tâm</p>
                <div className="mt-2 text-slate-900">
                  <MathFormula latex={mod.mainFormulaLatex} display />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  {mod.formulaCaption}
                </p>
              </div>

              {mod.theory.map((block) => (
                <div key={block.heading} className="space-y-2">
                  <h3 className="font-display text-sm font-semibold text-slate-900">
                    {block.heading}
                  </h3>
                  <p className="text-[13px] leading-[1.68] text-slate-600">{block.body}</p>
                  {block.latex && (
                    <div className="rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2 text-slate-800">
                      <MathFormula latex={block.latex} display />
                    </div>
                  )}
                </div>
              ))}

              <div className="space-y-3 border-t border-slate-200 pt-4">
                <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-200/80">
                  <p className="text-xs font-semibold text-slate-900">Gợi ý quan sát 3D</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{mod.intuition}</p>
                </div>
                <div className="rounded-lg bg-amber-50/60 p-3.5 border border-amber-200/70">
                  <p className="text-xs font-semibold text-amber-900">Mẹo làm bài thi</p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-900/90">{mod.examTip}</p>
                </div>
              </div>
            </div>
          )}

          {deckTab === 'quiz' && (
            <div className="space-y-4">
              <p className="text-xs font-medium text-slate-500">
                Kiểm tra nhanh kiến thức bài {mod.code}
              </p>
              <p className="text-sm font-medium leading-relaxed text-slate-900">
                {mod.quiz.question}
              </p>
              {mod.quiz.questionLatex && (
                <div className="rounded-lg bg-[#F8FAFC] p-3 border border-slate-200">
                  <MathFormula latex={mod.quiz.questionLatex} display />
                </div>
              )}

              <div className="space-y-2">
                {mod.quiz.options.map((opt) => {
                  const chosen = selectedOpt === opt.id;
                  const isCorrect = opt.id === mod.quiz.correctId;
                  let classes =
                    'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50';
                  if (selectedOpt) {
                    if (isCorrect) {
                      classes = 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium';
                    } else if (chosen) {
                      classes = 'border-rose-300 bg-rose-50 text-rose-900';
                    }
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectQuiz(opt.id)}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors ${classes}`}
                    >
                      <span>
                        <span className="mr-2 font-mono font-semibold uppercase">{opt.id}.</span>
                        {opt.label}
                      </span>
                      {selectedOpt && isCorrect && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      )}
                      {selectedOpt && chosen && !isCorrect && (
                        <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedOpt && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  className={`rounded-lg border p-3.5 text-xs leading-relaxed ${
                    selectedOpt === mod.quiz.correctId
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                      : 'border-rose-200 bg-rose-50/70 text-rose-950'
                  }`}
                >
                  <p className="font-semibold">
                    {selectedOpt === mod.quiz.correctId
                      ? 'Chính xác! Đã lưu hoàn thành bài học.'
                      : 'Chưa đúng — hãy xem giải thích bên dưới.'}
                  </p>
                  <p className="mt-1.5">{mod.quiz.explanation}</p>
                </motion.div>
              )}
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Bottom Prev/Next Navigation */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-[#F8FAFC] px-4 py-2.5">
          {prevId ? (
            <button
              type="button"
              onClick={() => onSelectModule(prevId)}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-600 transition-all hover:bg-slate-200/70 hover:text-slate-900 active:scale-[0.98] whitespace-nowrap"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Bài trước</span>
            </button>
          ) : (
            <span />
          )}

          {nextId ? (
            <button
              type="button"
              onClick={() => onSelectModule(nextId)}
              className="inline-flex items-center gap-1 rounded-md bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-white transition-all hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap"
            >
              <span>Bài tiếp theo</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <span className="text-xs font-medium text-emerald-700">Đã hết chương trình</span>
          )}
        </div>
      </aside>
    </div>
  );
}
