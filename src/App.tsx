import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { LabWorkspace, type LabChatContext } from './components/LabWorkspace';
import { MathChatbot } from './components/MathChatbot';
import { OverviewPage } from './components/OverviewPage';
import { SubjectPage } from './components/SubjectPage';
import { MODULE_MAP } from './data/curriculum';
import { ModuleId, SubjectId } from './types/math';

const STORAGE_KEY = 'toan3d_completed_modules_v1';

type ViewState =
  | { kind: 'overview' }
  | { kind: 'subject'; subjectId: SubjectId }
  | { kind: 'lab'; moduleId: ModuleId };

export default function App() {
  const [view, setView] = useState<ViewState>({ kind: 'overview' });
  const [lastModuleId, setLastModuleId] = useState<ModuleId>('la-transform');
  const [chatContext, setChatContext] = useState<LabChatContext | null>(null);
  const [chatOpenSignal, setChatOpenSignal] = useState<{ id: number; prompt?: string } | null>(null);
  const [completedIds, setCompletedIds] = useState<ModuleId[]>(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(completedIds));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts
    }
  }, [completedIds]);

  const handleOpenModule = useCallback((moduleId: ModuleId) => {
    setLastModuleId(moduleId);
    setView({ kind: 'lab', moduleId });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleOpenSubject = useCallback((subjectId: SubjectId) => {
    setView({ kind: 'subject', subjectId });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleToggleCompleted = useCallback((moduleId: ModuleId) => {
    setCompletedIds((prev) =>
      prev.includes(moduleId) ? prev.filter((id) => id !== moduleId) : [...prev, moduleId],
    );
  }, []);

  const handleAskAI = useCallback((prompt: string) => {
    setChatOpenSignal({ id: Date.now(), prompt });
  }, []);

  const activeSubjectId: SubjectId | null =
    view.kind === 'subject'
      ? view.subjectId
      : view.kind === 'lab'
        ? MODULE_MAP[view.moduleId].subjectId
        : null;

  const viewKey =
    view.kind === 'overview'
      ? 'overview'
      : view.kind === 'subject'
        ? `subject-${view.subjectId}`
        : 'lab';

  const navItems: Array<{
    id: 'overview' | SubjectId;
    label: string;
    active: boolean;
    color: string;
    onClick: () => void;
  }> = [
    {
      id: 'overview',
      label: 'Tổng quan',
      active: view.kind === 'overview',
      color: '#0F172A',
      onClick: () => {
        setView({ kind: 'overview' });
        window.scrollTo({ top: 0, behavior: 'auto' });
      },
    },
    {
      id: 'linear-algebra',
      label: 'Đại số tuyến tính',
      active: activeSubjectId === 'linear-algebra',
      color: '#1D4ED8',
      onClick: () => handleOpenSubject('linear-algebra'),
    },
    {
      id: 'calculus-1',
      label: 'Giải tích 1',
      active: activeSubjectId === 'calculus-1',
      color: '#0F766E',
      onClick: () => handleOpenSubject('calculus-1'),
    },
    {
      id: 'calculus-2',
      label: 'Giải tích 2',
      active: activeSubjectId === 'calculus-2',
      color: '#B45309',
      onClick: () => handleOpenSubject('calculus-2'),
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
        {/* Strict 3-zone Top Bar Contract */}
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-8 border-b border-slate-200/90 bg-white/95 px-6 backdrop-blur-md lg:px-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setView({ kind: 'overview' });
              window.scrollTo({ top: 0, behavior: 'auto' });
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 transition-opacity hover:opacity-80 whitespace-nowrap shrink-0"
          >
            MathHelp
          </button>

          {/* Zone 2: 4 concise single-line text nav links with spring sliding indicator */}
          <nav className="hidden h-full items-center gap-6 md:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`relative flex h-full items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  item.active ? '' : 'text-slate-600 hover:text-slate-900'
                }`}
                style={item.active ? { color: item.color } : undefined}
              >
                <span>{item.label}</span>
                {item.active && (
                  <motion.span
                    layoutId="nav-active-bar"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                )}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => handleOpenModule(lastModuleId)}
            className="rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white transition-all hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            Phòng thí nghiệm
          </button>
        </header>

        {/* Main Content */}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={viewKey}
              initial={view.kind === 'lab' ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={view.kind === 'lab' ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={view.kind === 'lab' ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              {view.kind === 'overview' && (
                <OverviewPage
                  completedIds={completedIds}
                  onOpenSubject={handleOpenSubject}
                  onOpenModule={handleOpenModule}
                />
              )}

              {view.kind === 'subject' && (
                <SubjectPage
                  subjectId={view.subjectId}
                  completedIds={completedIds}
                  onBack={() => setView({ kind: 'overview' })}
                  onOpenModule={handleOpenModule}
                />
              )}

              {view.kind === 'lab' && (
                <LabWorkspace
                  activeModuleId={view.moduleId}
                  completedIds={completedIds}
                  onSelectModule={handleOpenModule}
                  onToggleCompleted={handleToggleCompleted}
                  onContextChange={setChatContext}
                  onAskAI={handleAskAI}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Clean quiet footer on non-lab pages */}
        {view.kind !== 'lab' && (
          <footer className="border-t border-slate-200 bg-white">
            <div className="mx-auto flex w-full max-w-[1200px] flex-col items-start justify-between gap-4 px-6 py-6 text-xs text-slate-500 sm:flex-row sm:items-center lg:px-8">
              <p>© 2026 MathHelp · Học liệu tương tác cho sinh viên năm nhất đại học.</p>
              <div className="flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => handleOpenSubject('linear-algebra')}
                  className="transition-colors hover:text-slate-900"
                >
                  Đại số tuyến tính
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenSubject('calculus-1')}
                  className="transition-colors hover:text-slate-900"
                >
                  Giải tích 1
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenSubject('calculus-2')}
                  className="transition-colors hover:text-slate-900"
                >
                  Giải tích 2
                </button>
              </div>
            </div>
          </footer>
        )}
        {/* Global AI Math Tutor Drawer */}
        <MathChatbot
          isLabView={view.kind === 'lab'}
          context={view.kind === 'lab' ? chatContext : null}
          openSignal={chatOpenSignal}
        />
      </div>
    </MotionConfig>
  );
}
