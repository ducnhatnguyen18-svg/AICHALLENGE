import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Loader2, LogIn, Moon, Search, Settings, Sun } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import type { AuthModalTab } from './components/AuthModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { LabChatContext } from './components/LabWorkspace';
import { OverviewPage } from './components/OverviewPage';
import type { SettingsTab } from './components/SettingsModal';
import { StudentPollPage } from './components/StudentPollPage';
import { SubjectPage } from './components/SubjectPage';
import { useAppPreferences } from './contexts/AppContext';
import { MODULE_MAP } from './data/curriculum';
import { XSTK_SLIDES } from './data/xstkSlides';

const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal })),
);
const CustomLabWorkspace = lazy(() =>
  import('./components/CustomLabWorkspace').then((m) => ({ default: m.CustomLabWorkspace })),
);
const LabWorkspace = lazy(() =>
  import('./components/LabWorkspace').then((m) => ({ default: m.LabWorkspace })),
);
const MathChatbot = lazy(() =>
  import('./components/MathChatbot').then((m) => ({ default: m.MathChatbot })),
);
const OmniboxModal = lazy(() =>
  import('./components/OmniboxModal').then((m) => ({ default: m.OmniboxModal })),
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })),
);
const StudioGallery = lazy(() =>
  import('./components/StudioGallery').then((m) => ({ default: m.StudioGallery })),
);
const StudioPlayground = lazy(() =>
  import('./components/StudioPlayground').then((m) => ({ default: m.StudioPlayground })),
);
const MyLearningPath = lazy(() =>
  import('./components/MyLearningPath').then((m) => ({ default: m.MyLearningPath })),
);

function WorkspaceLoadingFallback({ label = 'Đang tải không gian 3D...' }: { label?: string }) {
  return (
    <div className="flex min-h-[360px] w-full items-center justify-center bg-[#F8FAFC] p-6">
      <div className="flex w-full max-w-xs flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
        <p className="mt-3 text-xs font-medium text-slate-600">{label}</p>
      </div>
    </div>
  );
}

function ModalLoadingFallback() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
      <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-700 shadow-lg">
        <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
        <span>Đang tải...</span>
      </div>
    </div>
  );
}
import type { CounterexampleRemediation, QuickDemoPreset } from './data/remediations';
import {
  deleteCustomLabFromStorage,
  loadCustomLabs,
  parseCustomLabIdFromSearch,
  saveCustomLabToStorage,
} from './lib/customLabLibrary';
import { decodeSharedSceneFromSearch, parsePollIdFromSearch } from './lib/sceneShare';
import {
  getWeakModules,
  loadStudyStats,
  loadStudyStatsFromCloud,
  mergeStudyStats,
  recordChallengeAttempt,
  recordQuizAttempt,
  saveStudyStats,
  syncStudyStatToCloud,
  type StudyStatsMap,
} from './lib/studyStats';
import type { GalleryCreation } from './lib/studioGallery';
import type { CustomLabSpec } from './types/customLab';
import type { CameraPose } from './types/instructor';
import { ModuleId, SubjectId } from './types/math';
import type {
  SceneActionCommand,
  SceneActionPayload,
  SceneSnapshot,
} from './types/sceneActions';

const STORAGE_KEY = 'toan3d_completed_modules_v1';

type ViewState =
  | { kind: 'overview' }
  | { kind: 'subject'; subjectId: SubjectId }
  | { kind: 'lab'; moduleId: ModuleId }
  | { kind: 'custom-lab'; lab: CustomLabSpec }
  | { kind: 'studio'; mode: 'gallery' | 'playground'; remixOf?: GalleryCreation | null }
  | { kind: 'learning-path' };

function isSameView(a: ViewState, b: ViewState): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'subject' && b.kind === 'subject') return a.subjectId === b.subjectId;
  if (a.kind === 'lab' && b.kind === 'lab') return a.moduleId === b.moduleId;
  if (a.kind === 'custom-lab' && b.kind === 'custom-lab') return a.lab.id === b.lab.id;
  if (a.kind === 'studio' && b.kind === 'studio') {
    return a.mode === b.mode && (a.remixOf?.id ?? null) === (b.remixOf?.id ?? null);
  }
  return true;
}

function getViewLabel(v: ViewState): string {
  switch (v.kind) {
    case 'overview':
      return 'Tổng quan';
    case 'subject':
      return v.subjectId === 'linear-algebra'
        ? 'Đại số tuyến tính'
        : v.subjectId === 'calculus-1'
          ? 'Giải tích 1'
          : v.subjectId === 'calculus-2'
            ? 'Giải tích 2'
            : 'Xác suất & Thống kê';
    case 'lab':
      return MODULE_MAP[v.moduleId]?.title ?? 'Phòng thí nghiệm';
    case 'custom-lab':
      return v.lab.title || 'Lab 3D tự tạo';
    case 'studio':
      return v.mode === 'gallery' ? 'Studio Sáng Tạo' : 'Bàn sáng tạo 3D';
    case 'learning-path':
      return 'Lộ trình của tôi';
  }
}

export default function App() {
  const {
    user,
    profileDisplayName,
    profilePhotoURL,
    settings,
    effectiveTheme,
    updateSettings,
    syncCompletedIdsToCloud,
    onCloudCompletedMerge,
  } = useAppPreferences();

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('login');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance');

  const [activePollId, setActivePollId] = useState<string | null>(() => {
    try {
      return parsePollIdFromSearch(window.location.search);
    } catch {
      return null;
    }
  });

  const [initialShared] = useState(() => {
    try {
      if (parsePollIdFromSearch(window.location.search)) return null;
      return decodeSharedSceneFromSearch(window.location.search);
    } catch {
      return null;
    }
  });

  const [view, setView] = useState<ViewState>(() =>
    initialShared ? { kind: 'lab', moduleId: initialShared.moduleId } : { kind: 'overview' },
  );
  const [lastModuleId, setLastModuleId] = useState<ModuleId>(
    initialShared?.moduleId ?? 'la-transform',
  );
  const [presenterMode, setPresenterMode] = useState(false);
  const [openPackSignal, setOpenPackSignal] = useState(0);
  const [pendingAiPdf, setPendingAiPdf] = useState<{
    url: string;
    name: string;
    topicFocus?: string;
  } | null>(null);
  const [chatContext, setChatContext] = useState<LabChatContext | null>(null);
  const [chatOpenSignal, setChatOpenSignal] = useState<{
    id: number;
    prompt?: string;
    socratic?: boolean;
  } | null>(null);
  const [sceneCommand, setSceneCommand] = useState<SceneActionCommand | null>(() =>
    initialShared
      ? {
          id: 1,
          moduleId: initialShared.moduleId,
          params: initialShared.params,
          customFormula: initialShared.customFormula,
          camera: initialShared.cameraPreset,
          ghostId: initialShared.ghostId,
          ghostAction: initialShared.ghostId ? 'show' : undefined,
        }
      : null,
  );
  const [sharedCameraPose, setSharedCameraPose] = useState<{ id: number; pose: CameraPose } | null>(
    () =>
      initialShared?.cameraPose
        ? { id: 1, pose: initialShared.cameraPose }
        : null,
  );
  const cmdSeqRef = useRef(initialShared ? 1 : 0);
  const currentSnapshotRef = useRef<SceneSnapshot | null>(null);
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

  const [studyStats, setStudyStats] = useState<StudyStatsMap>(() => loadStudyStats());
  const studyStatsRef = useRef<StudyStatsMap>(studyStats);
  const weakModules = useMemo(() => getWeakModules(studyStats, 4), [studyStats]);
  const [savedLabs, setSavedLabs] = useState<CustomLabSpec[]>(() => loadCustomLabs());
  const [omniboxOpen, setOmniboxOpen] = useState(false);
  const [omniboxTab, setOmniboxTab] = useState<'create' | 'library'>('create');
  const [omniboxInitialPrompt, setOmniboxInitialPrompt] = useState('');
  const [sharedLabNotice, setSharedLabNotice] = useState<string | null>(null);
  const [galleryRefreshSignal, setGalleryRefreshSignal] = useState(0);
  const [viewHistory, setViewHistory] = useState<ViewState[]>([]);
  const viewHistoryRef = useRef<ViewState[]>([]);
  const prevViewRef = useRef<ViewState>(view);
  const goingBackRef = useRef(false);

  useEffect(() => {
    const prev = prevViewRef.current;
    if (goingBackRef.current) {
      goingBackRef.current = false;
      prevViewRef.current = view;
      return;
    }
    if (!isSameView(prev, view)) {
      const nextStack = [...viewHistoryRef.current.slice(-29), prev];
      viewHistoryRef.current = nextStack;
      setViewHistory(nextStack);
      prevViewRef.current = view;
    }
  }, [view]);

  const handleGoBack = useCallback(() => {
    const stack = viewHistoryRef.current;
    if (stack.length === 0) return;
    const target = stack[stack.length - 1];
    const nextStack = stack.slice(0, -1);
    viewHistoryRef.current = nextStack;
    goingBackRef.current = true;
    setViewHistory(nextStack);
    if (target.kind === 'lab') {
      setLastModuleId(target.moduleId);
    }
    setView(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(completedIds));
    } catch {
      // Ignore storage quota errors in restricted browsing contexts
    }
    syncCompletedIdsToCloud(completedIds);
  }, [completedIds, syncCompletedIdsToCloud]);

  useEffect(() => {
    return onCloudCompletedMerge((merged) => {
      setCompletedIds((prev) => {
        const union = Array.from(new Set([...prev, ...merged])).slice(0, 30);
        return union.length === prev.length && union.every((id) => prev.includes(id))
          ? prev
          : union;
      });
    });
  }, [onCloudCompletedMerge]);

  useEffect(() => {
    studyStatsRef.current = studyStats;
    saveStudyStats(studyStats);
  }, [studyStats]);

  useEffect(() => {
    const uid = user?.uid;
    if (!uid) return;
    let cancelled = false;
    loadStudyStatsFromCloud(uid)
      .then((cloud) => {
        if (cancelled) return;
        const merged = mergeStudyStats(studyStatsRef.current, cloud);
        studyStatsRef.current = merged;
        saveStudyStats(merged);
        setStudyStats(merged);
      })
      .catch(() => {
        // Ignore cloud sync errors so local study flow stays uninterrupted
      });
    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  useEffect(() => {
    if (!presenterMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPresenterMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [presenterMode]);

  useEffect(() => {
    if (view.kind !== 'lab' && presenterMode) {
      setPresenterMode(false);
    }
  }, [view.kind, presenterMode]);

  // Global Ctrl+K / Cmd+K shortcut for Universal Omnibox
  useEffect(() => {
    if (activePollId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOmniboxTab('create');
        setOmniboxInitialPrompt('');
        setOmniboxOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activePollId]);

  // Load shared Custom Lab from ?lab=<id> URL parameter on mount
  useEffect(() => {
    if (activePollId) return;
    const labId = parseCustomLabIdFromSearch(window.location.search);
    if (!labId) return;
    const local = loadCustomLabs().find((item) => item.id === labId);
    if (local) {
      setView({ kind: 'custom-lab', lab: local });
      return;
    }
    let cancelled = false;
    fetch(`/api/custom-labs/${encodeURIComponent(labId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('not-found');
        return (await res.json()) as { lab?: CustomLabSpec };
      })
      .then((data) => {
        if (cancelled) return;
        if (data.lab) {
          setView({ kind: 'custom-lab', lab: data.lab });
        } else {
          setSharedLabNotice('Liên kết Lab 3D này đã hết hạn hoặc không tồn tại.');
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSharedLabNotice('Liên kết Lab 3D này đã hết hạn (sau 24 giờ) hoặc không còn trên máy chủ.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [activePollId]);

  const handleOpenOmnibox = useCallback((initialPrompt?: string) => {
    setOmniboxTab('create');
    setOmniboxInitialPrompt(typeof initialPrompt === 'string' ? initialPrompt : '');
    setOmniboxOpen(true);
  }, []);

  const handleOpenLibrary = useCallback(() => {
    setOmniboxTab('library');
    setOmniboxInitialPrompt('');
    setOmniboxOpen(true);
  }, []);

  const handleOpenCustomLab = useCallback(
    (lab: CustomLabSpec, autoSave = false) => {
      if (autoSave && settings.autoSaveCustomLabs) {
        setSavedLabs(saveCustomLabToStorage(lab));
      }
      setSharedLabNotice(null);
      setView({ kind: 'custom-lab', lab });
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [settings.autoSaveCustomLabs],
  );

  const handleToggleSaveCustomLab = useCallback((lab: CustomLabSpec) => {
    setSavedLabs((prev) => {
      const exists = prev.some((item) => item.id === lab.id);
      return exists ? deleteCustomLabFromStorage(lab.id) : saveCustomLabToStorage(lab);
    });
  }, []);

  const handleDeleteCustomLab = useCallback((id: string) => {
    setSavedLabs(deleteCustomLabFromStorage(id));
  }, []);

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

  const handleSnapshotChange = useCallback((snapshot: SceneSnapshot) => {
    currentSnapshotRef.current = snapshot;
  }, []);

  const handleOpenChat = useCallback(() => {
    setChatOpenSignal({ id: Date.now(), socratic: settings.socraticByDefault || undefined });
  }, [settings.socraticByDefault]);

  const handleRecordQuizAttempt = useCallback(
    (moduleId: ModuleId, isCorrect: boolean) => {
      const next = recordQuizAttempt(studyStatsRef.current, moduleId, isCorrect);
      studyStatsRef.current = next;
      setStudyStats(next);
      const updatedStat = next[moduleId];
      if (user?.uid && updatedStat) {
        try {
          void syncStudyStatToCloud(user.uid, moduleId, updatedStat).catch(() => {});
        } catch {
          // Ignore sync errors so quiz UI is never disrupted
        }
      }
    },
    [user?.uid],
  );

  const handleRecordChallengeAttempt = useCallback(
    (moduleId: ModuleId, solved: boolean) => {
      const next = recordChallengeAttempt(studyStatsRef.current, moduleId, solved);
      studyStatsRef.current = next;
      setStudyStats(next);
      const updatedStat = next[moduleId];
      if (user?.uid && updatedStat) {
        try {
          void syncStudyStatToCloud(user.uid, moduleId, updatedStat).catch(() => {});
        } catch {
          // Ignore sync errors so challenge UI is never disrupted
        }
      }
    },
    [user?.uid],
  );

  const handleStartStudentFlow = useCallback(() => {
    const targetId = weakModules[0]?.moduleId ?? lastModuleId;
    setLastModuleId(targetId);
    setView({ kind: 'lab', moduleId: targetId });
    setChatOpenSignal({ id: Date.now(), socratic: true });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [weakModules, lastModuleId]);

  const handleStartInstructorFlow = useCallback(() => {
    setView({ kind: 'lab', moduleId: lastModuleId });
    setOpenPackSignal((n) => n + 1);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [lastModuleId]);

  const handlePracticeWeakModule = useCallback((moduleId: ModuleId) => {
    const m = MODULE_MAP[moduleId];
    setLastModuleId(moduleId);
    setView({ kind: 'lab', moduleId });
    window.scrollTo({ top: 0, behavior: 'auto' });
    setChatOpenSignal({
      id: Date.now(),
      socratic: true,
      prompt: `Tôi đang gặp vướng mắc ở bài ${m.code} (${m.title}). Xin hãy hướng dẫn gợi mở từng bước (Socratic) để tôi hiểu lại bản chất trên mô hình 3D này.`,
    });
  }, []);

  const handleSceneActions = useCallback(
    (actions: SceneActionPayload[]): SceneSnapshot | null => {
      if (!actions || actions.length === 0) return null;

      const prevSnapshot: SceneSnapshot | null = currentSnapshotRef.current
        ? {
            moduleId: currentSnapshotRef.current.moduleId,
            params: { ...currentSnapshotRef.current.params },
            customFormula: currentSnapshotRef.current.customFormula,
            ghostId: currentSnapshotRef.current.ghostId ?? null,
          }
        : {
            moduleId: lastModuleId,
            params: { ...MODULE_MAP[lastModuleId].defaultParams },
            customFormula: '',
            ghostId: null,
          };

      const merged: SceneActionPayload = {};
      for (const action of actions) {
        if (action.moduleId) merged.moduleId = action.moduleId;
        if (action.params) {
          merged.params = { ...(merged.params ?? {}), ...action.params };
        }
        if (typeof action.customFormula === 'string') {
          merged.customFormula = action.customFormula;
        }
        if (action.camera) merged.camera = action.camera;
        if (typeof action.playAnimation === 'boolean') {
          merged.playAnimation = action.playAnimation;
        }
        if (typeof action.resetAnimationStart === 'boolean') {
          merged.resetAnimationStart = action.resetAnimationStart;
        }
        if (action.ghostId !== undefined) {
          merged.ghostId = action.ghostId;
        }
        if (action.ghostAction) {
          merged.ghostAction = action.ghostAction;
        }
        if (action.summary) merged.summary = action.summary;
      }

      cmdSeqRef.current += 1;
      const command: SceneActionCommand = {
        ...merged,
        id: cmdSeqRef.current,
      };
      setSceneCommand(command);
      setSharedCameraPose(null);

      const targetModuleId = merged.moduleId ?? lastModuleId;
      if (merged.moduleId) {
        setLastModuleId(merged.moduleId);
        setView({ kind: 'lab', moduleId: merged.moduleId });
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        setView((prev) => (prev.kind === 'lab' ? prev : { kind: 'lab', moduleId: targetModuleId }));
      }

      return prevSnapshot;
    },
    [lastModuleId],
  );

  const handleRestoreSnapshot = useCallback((snapshot: SceneSnapshot) => {
    cmdSeqRef.current += 1;
    const command: SceneActionCommand = {
      id: cmdSeqRef.current,
      moduleId: snapshot.moduleId,
      params: { ...snapshot.params },
      customFormula: snapshot.customFormula ?? '',
      playAnimation: false,
      camera: 'default',
      ghostId: snapshot.ghostId ?? null,
      ghostAction: snapshot.ghostId ? 'show' : 'hide',
    };
    setSceneCommand(command);
    setSharedCameraPose(null);
    setLastModuleId(snapshot.moduleId);
    setView({ kind: 'lab', moduleId: snapshot.moduleId });
  }, []);

  const handleRunQuickDemo = useCallback(
    (demo: QuickDemoPreset) => {
      handleSceneActions([
        {
          moduleId: demo.remediation.moduleId,
          params: demo.remediation.params,
          customFormula: demo.remediation.customFormula ?? '',
          camera: demo.remediation.camera,
          playAnimation: demo.remediation.playAnimation,
          ghostId: demo.remediation.ghostId,
          ghostAction: demo.remediation.ghostId ? 'show' : undefined,
          summary: demo.label,
        },
      ]);
      setChatOpenSignal({ id: Date.now(), prompt: demo.aiPrompt });
    },
    [handleSceneActions],
  );

  const handleOpenRemediation = useCallback(
    (remediation: CounterexampleRemediation) => {
      handleSceneActions([
        {
          moduleId: remediation.moduleId,
          params: remediation.params,
          customFormula: remediation.customFormula ?? '',
          camera: remediation.camera,
          playAnimation: remediation.playAnimation,
          ghostId: remediation.ghostId,
          ghostAction: remediation.ghostId ? 'show' : undefined,
          summary: remediation.label,
        },
      ]);
    },
    [handleSceneActions],
  );

  const handleLeaveStudentPoll = useCallback(
    (scene?: {
      moduleId: ModuleId;
      params?: Record<string, number>;
      customFormula?: string;
      camera?: 'default' | 'top' | 'front';
    }) => {
      try {
        const url = new URL(window.location.href);
        url.searchParams.delete('poll');
        window.history.replaceState({}, '', url.toString());
      } catch {
        // Ignore restricted history API contexts
      }
      setActivePollId(null);
      if (scene) {
        handleSceneActions([
          {
            moduleId: scene.moduleId,
            params: scene.params,
            customFormula: scene.customFormula,
            camera: scene.camera,
          },
        ]);
      } else {
        setView({ kind: 'lab', moduleId: lastModuleId });
      }
    },
    [handleSceneActions, lastModuleId],
  );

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
        : view.kind === 'custom-lab'
          ? `custom-lab-${view.lab.id}`
          : view.kind === 'studio'
            ? view.mode === 'gallery'
              ? 'studio-gallery'
              : `studio-playground-${view.remixOf?.id ?? 'new'}`
            : view.kind === 'learning-path'
              ? 'learning-path'
              : 'lab';

  const navItems: Array<{
    id: 'overview' | 'studio' | 'learning-path' | SubjectId;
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
    {
      id: 'probability-stats',
      label: 'Xác suất & TK',
      active: activeSubjectId === 'probability-stats',
      color: '#7C3AED',
      onClick: () => handleOpenSubject('probability-stats'),
    },
    {
      id: 'studio',
      label: 'Studio Sáng Tạo',
      active: view.kind === 'studio',
      color: '#0F766E',
      onClick: () => {
        setView({ kind: 'studio', mode: 'gallery' });
        window.scrollTo({ top: 0, behavior: 'auto' });
      },
    },
    {
      id: 'learning-path',
      label: 'Lộ trình của tôi',
      active: view.kind === 'learning-path',
      color: '#1D4ED8',
      onClick: () => {
        setView({ kind: 'learning-path' });
        window.scrollTo({ top: 0, behavior: 'auto' });
      },
    },
  ];

  const handleOpenAuth = useCallback((tab: AuthModalTab = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const handleOpenSettings = useCallback((tab: SettingsTab = 'appearance') => {
    setSettingsTab(tab);
    setSettingsOpen(true);
  }, []);

  const handleQuickCycleTheme = useCallback(() => {
    const next =
      settings.themeMode === 'light'
        ? 'dark'
        : settings.themeMode === 'dark'
          ? 'auto'
          : 'light';
    updateSettings({ themeMode: next });
  }, [settings.themeMode, updateSettings]);

  const hideTopChrome = view.kind === 'lab' && presenterMode;
  const previousView = viewHistory.length > 0 ? viewHistory[viewHistory.length - 1] : null;

  if (activePollId) {
    return (
      <MotionConfig reducedMotion={settings.reducedMotion ? 'always' : 'user'}>
        <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
          <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-slate-200/90 bg-white/95 px-6">
            <button
              type="button"
              onClick={() => handleLeaveStudentPoll()}
              className="font-display text-lg font-bold tracking-tight text-slate-900"
            >
              MathHelp
            </button>
            <span className="text-xs font-medium text-slate-500">Hỏi nhanh trực tiếp</span>
          </header>
          <main className="flex-1">
            <StudentPollPage pollId={activePollId} onOpenLab={handleLeaveStudentPoll} />
          </main>
        </div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion={settings.reducedMotion ? 'always' : 'user'}>
      <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
        {/* Strict 3-zone Top Bar Contract (hidden in Presenter Mode) */}
        {!hideTopChrome && (
        <header className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-2 border-b border-slate-200/90 bg-white/95 px-3 backdrop-blur-md sm:gap-6 sm:px-6 lg:gap-8 lg:px-8">
          {/* Zone 1: Back button (when history exists) + wordmark */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {previousView && (
              <button
                type="button"
                onClick={handleGoBack}
                title={`Quay lại: ${getViewLabel(previousView)}`}
                aria-label={`Quay lại ${getViewLabel(previousView)}`}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Quay lại</span>
              </button>
            )}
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
          </div>

          {/* Zone 2: concise single-line text nav links with spring sliding indicator */}
          <nav className="hidden h-full items-center gap-3 lg:gap-5 md:flex">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`relative flex h-full items-center text-xs font-medium transition-colors whitespace-nowrap shrink-0 xl:text-sm ${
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

          {/* Zone 3: Omnibox, Theme, Settings, Auth & primary Lab CTA */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => handleOpenOmnibox()}
              title="Dán đề toán hoặc mở Thư viện Lab 3D (Ctrl+K)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900 whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5 text-slate-500" />
              <span className="hidden sm:inline">Dán đề</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1 py-0.5 font-mono text-[10px] font-medium text-slate-500 xl:inline">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={handleQuickCycleTheme}
              title={`Chế độ hiển thị: ${settings.themeMode === 'auto' ? 'Tự động theo giờ' : settings.themeMode === 'dark' ? 'Tối' : 'Sáng'} (bấm để đổi)`}
              aria-label="Đổi chế độ Sáng / Tối / Tự động"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              {effectiveTheme === 'dark' ? (
                <Moon className="h-3.5 w-3.5 text-blue-400" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-amber-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleOpenSettings('appearance')}
              title="Cài đặt"
              aria-label="Mở Cài đặt"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => handleOpenSettings('account')}
                title={profileDisplayName || user.email || 'Tài khoản'}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 shrink-0"
              >
                {profilePhotoURL ? (
                  <img
                    src={profilePhotoURL}
                    alt={profileDisplayName}
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                    {(profileDisplayName || user.email || 'U').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-[90px] truncate xl:inline">
                  {profileDisplayName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleOpenAuth('login')}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-2.5 sm:text-xs"
              >
                <LogIn className="h-3.5 w-3.5 text-blue-600" />
                <span>Đăng nhập</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => handleOpenModule(lastModuleId)}
              className="hidden rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-medium text-white transition-all hover:bg-slate-800 active:scale-[0.98] whitespace-nowrap shrink-0 md:inline-flex"
            >
              Phòng thí nghiệm
            </button>
          </div>
        </header>
        )}

        {/* Main Content */}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={viewKey}
              initial={
                view.kind === 'lab' || (view.kind === 'studio' && view.mode === 'playground')
                  ? { opacity: 0 }
                  : { opacity: 0, y: 10 }
              }
              animate={
                view.kind === 'lab' || (view.kind === 'studio' && view.mode === 'playground')
                  ? { opacity: 1 }
                  : { opacity: 1, y: 0 }
              }
              exit={
                view.kind === 'lab' || (view.kind === 'studio' && view.mode === 'playground')
                  ? { opacity: 0 }
                  : { opacity: 0, y: -6 }
              }
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full"
            >
              {view.kind === 'overview' && (
                <OverviewPage
                  completedIds={completedIds}
                  weakModules={weakModules}
                  savedLabsCount={savedLabs.length}
                  onOpenSubject={handleOpenSubject}
                  onOpenModule={handleOpenModule}
                  onStartStudentFlow={handleStartStudentFlow}
                  onStartInstructorFlow={handleStartInstructorFlow}
                  onRunQuickDemo={handleRunQuickDemo}
                  onPracticeWeakModule={handlePracticeWeakModule}
                  onOpenOmnibox={handleOpenOmnibox}
                  onOpenLibrary={handleOpenLibrary}
                />
              )}

              {view.kind === 'subject' && (
                <SubjectPage
                  subjectId={view.subjectId}
                  completedIds={completedIds}
                  onBack={() => setView({ kind: 'overview' })}
                  onOpenModule={handleOpenModule}
                  onSendPdfToAiLab={(payload) => {
                    const slide = XSTK_SLIDES.find((s) => s.pdfUrl === payload.url);
                    setPendingAiPdf(payload);
                    handleOpenModule(slide?.mappedModuleId ?? 'prob-events');
                  }}
                />
              )}

              {view.kind === 'lab' && (
                <ErrorBoundary
                  resetKey={view.moduleId}
                  title="Không thể tải bài mô phỏng này"
                  description="Đã xảy ra lỗi cục bộ khi mở bài học. Nhấn Đặt lại mô phỏng hoặc chọn bài học khác để tiếp tục."
                  onReset={() => {
                    setSceneCommand(null);
                    setSharedCameraPose(null);
                    setView({ kind: 'lab', moduleId: view.moduleId });
                  }}
                >
                  <Suspense fallback={<WorkspaceLoadingFallback label="Đang tải phòng thí nghiệm 3D..." />}>
                    <LabWorkspace
                      activeModuleId={view.moduleId}
                      completedIds={completedIds}
                      initialCameraPose={sharedCameraPose}
                      presenterMode={presenterMode}
                      openPackSignal={openPackSignal}
                      initialAiPdf={pendingAiPdf}
                      onConsumeInitialAiPdf={() => setPendingAiPdf(null)}
                      onTogglePresenterMode={() => setPresenterMode((p) => !p)}
                      onApplySceneActions={handleSceneActions}
                      onSelectModule={handleOpenModule}
                      onToggleCompleted={handleToggleCompleted}
                      onContextChange={setChatContext}
                      onSnapshotChange={handleSnapshotChange}
                      onRecordQuizAttempt={handleRecordQuizAttempt}
                      onRecordChallengeAttempt={handleRecordChallengeAttempt}
                      onAskAI={handleAskAI}
                      onOpenChat={handleOpenChat}
                      sceneCommand={sceneCommand}
                    />
                  </Suspense>
                </ErrorBoundary>
              )}
              {view.kind === 'custom-lab' && (
                <ErrorBoundary
                  resetKey={view.lab.id}
                  title="Không thể tải Lab 3D tự tạo"
                  description="Đã xảy ra lỗi khi hiển thị mô hình bài toán này. Bạn có thể quay lại hoặc mở bài toán khác."
                  onReset={() => setView({ kind: 'overview' })}
                >
                  <Suspense fallback={<WorkspaceLoadingFallback label="Đang tải Lab 3D tự tạo..." />}>
                    <CustomLabWorkspace
                      lab={view.lab}
                      isSaved={savedLabs.some((item) => item.id === view.lab.id)}
                      onBack={() => setView({ kind: 'overview' })}
                      onToggleSave={handleToggleSaveCustomLab}
                      onOpenOmnibox={() => handleOpenOmnibox()}
                      onOpenLibrary={handleOpenLibrary}
                      onMisconceptionRecorded={setStudyStats}
                    />
                  </Suspense>
                </ErrorBoundary>
              )}

              {view.kind === 'studio' && view.mode === 'gallery' && (
                <ErrorBoundary
                  resetKey="studio-gallery"
                  title="Không thể tải Phòng trưng bày Studio"
                  description="Đã xảy ra lỗi khi mở Studio Sáng Tạo. Nhấn Đặt lại để thử tải lại trang."
                  onReset={() => setView({ kind: 'studio', mode: 'gallery' })}
                >
                  <Suspense fallback={<WorkspaceLoadingFallback label="Đang tải Studio Sáng Tạo..." />}>
                    <StudioGallery
                      refreshSignal={galleryRefreshSignal}
                      onRequestLogin={() => handleOpenAuth('login')}
                      onOpenPlayground={(remixOf) => {
                        setView({
                          kind: 'studio',
                          mode: 'playground',
                          remixOf: remixOf ?? null,
                        });
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                    />
                  </Suspense>
                </ErrorBoundary>
              )}

              {view.kind === 'studio' && view.mode === 'playground' && (
                <ErrorBoundary
                  resetKey={`studio-playground-${view.remixOf?.id ?? 'new'}`}
                  title="Không thể tải không gian sáng tạo 3D"
                  description="Đã xảy ra lỗi khi khởi tạo mô hình 3D. Bạn có thể quay lại phòng trưng bày."
                  onReset={() => setView({ kind: 'studio', mode: 'gallery' })}
                >
                  <Suspense fallback={<WorkspaceLoadingFallback label="Đang tải không gian sáng tạo 3D..." />}>
                    <StudioPlayground
                      remixSource={view.remixOf ?? null}
                      onRequestLogin={() => handleOpenAuth('login')}
                      onBackToGallery={() => {
                        setView({ kind: 'studio', mode: 'gallery' });
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                      onSaved={() => {
                        setGalleryRefreshSignal((n) => n + 1);
                      }}
                    />
                  </Suspense>
                </ErrorBoundary>
              )}

              {view.kind === 'learning-path' && (
                <ErrorBoundary
                  resetKey="learning-path"
                  title="Không thể tải Lộ trình của tôi"
                  description="Đã xảy ra lỗi khi hiển thị lộ trình ôn tập. Nhấn Đặt lại để thử tải lại trang."
                  onReset={() => setView({ kind: 'learning-path' })}
                >
                  <Suspense fallback={<WorkspaceLoadingFallback label="Đang tải lộ trình ôn tập..." />}>
                    <MyLearningPath
                      studyStats={studyStats}
                      onOpenRemediation={handleOpenRemediation}
                      onOpenModule={handleOpenModule}
                      onRequestLogin={() => handleOpenAuth('login')}
                    />
                  </Suspense>
                </ErrorBoundary>
              )}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Clean quiet footer on non-lab pages with safe bottom space for floating chat button */}
        {view.kind !== 'lab' &&
          view.kind !== 'custom-lab' &&
          !(view.kind === 'studio' && view.mode === 'playground') && (
          <footer className="border-t border-slate-200 bg-white">
            <div className="mx-auto flex w-full max-w-[1200px] flex-col items-start justify-between gap-4 px-6 pt-6 pb-20 text-xs text-slate-500 sm:flex-row sm:items-center sm:pb-20 lg:px-8">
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
                <button
                  type="button"
                  onClick={() => handleOpenSubject('probability-stats')}
                  className="transition-colors hover:text-slate-900"
                >
                  Xác suất &amp; TK
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView({ kind: 'studio', mode: 'gallery' });
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  className="transition-colors hover:text-slate-900"
                >
                  Studio Sáng Tạo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setView({ kind: 'learning-path' });
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  className="transition-colors hover:text-slate-900"
                >
                  Lộ trình của tôi
                </button>
              </div>
            </div>
          </footer>
        )}
        {/* Global AI Math Tutor Drawer (hidden in Presenter Mode) */}
        {!hideTopChrome && (
          <Suspense fallback={null}>
            <MathChatbot
              isLabView={
                view.kind === 'lab' ||
                view.kind === 'custom-lab' ||
                (view.kind === 'studio' && view.mode === 'playground')
              }
              context={view.kind === 'lab' ? chatContext : null}
              openSignal={chatOpenSignal}
              onSceneActions={handleSceneActions}
              onRestoreSnapshot={handleRestoreSnapshot}
            />
          </Suspense>
        )}

        {/* Expired/invalid shared custom lab toast */}
        {sharedLabNotice && (
          <div className="fixed bottom-4 left-1/2 z-50 flex max-w-md -translate-x-1/2 items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 shadow-lg">
            <span>{sharedLabNotice}</span>
            <button
              type="button"
              onClick={() => setSharedLabNotice(null)}
              className="shrink-0 font-semibold text-amber-800 underline"
            >
              Đóng
            </button>
          </div>
        )}

        {/* Global Ctrl+K Omnibox Modal */}
        {omniboxOpen && (
          <Suspense fallback={<ModalLoadingFallback />}>
            <OmniboxModal
              open={omniboxOpen}
              initialTab={omniboxTab}
              initialPrompt={omniboxInitialPrompt}
              savedLabs={savedLabs}
              onClose={() => setOmniboxOpen(false)}
              onOpenCustomLab={handleOpenCustomLab}
              onOpenSolvedScene={(scene) => {
                handleSceneActions([
                  {
                    moduleId: scene.scene_type,
                    params: scene.parameters,
                  },
                ]);
              }}
              onJumpToModule={(moduleId, params) => {
                const cleanParams: Record<string, number> = {};
                for (const [k, v] of Object.entries(params)) {
                  if (typeof v === 'number' && Number.isFinite(v)) {
                    cleanParams[k] = v;
                  }
                }
                handleSceneActions([
                  {
                    moduleId,
                    params: cleanParams,
                  },
                ]);
              }}
              onDeleteLab={handleDeleteCustomLab}
            />
          </Suspense>
        )}

        {/* Global Auth Modal (Login / Register / Password Reset) */}
        {authModalOpen && (
          <Suspense fallback={<ModalLoadingFallback />}>
            <AuthModal
              open={authModalOpen}
              initialTab={authModalTab}
              onClose={() => setAuthModalOpen(false)}
            />
          </Suspense>
        )}

        {/* Global Settings Modal (Theme / 3D Lab / AI / Account) */}
        {settingsOpen && (
          <Suspense fallback={<ModalLoadingFallback />}>
            <SettingsModal
              open={settingsOpen}
              initialTab={settingsTab}
              completedIds={completedIds}
              savedLabsCount={savedLabs.length}
              onClose={() => setSettingsOpen(false)}
              onOpenAuth={handleOpenAuth}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}
