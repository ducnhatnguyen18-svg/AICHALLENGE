import { CSSProperties, Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  Ghost,
  HelpCircle,
  Lightbulb,
  Loader2,
  Menu,
  MessageSquareText,
  PenLine,
  Presentation,
  QrCode,
  Radio,
  Sliders,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CHALLENGES_BY_MODULE, type ManipulativeChallenge } from '../data/challenges';
import { MODULE_MAP, SUBJECTS, SUBJECT_MAP, getModulesBySubject } from '../data/curriculum';
import { MODULE_REMEDIATIONS } from '../data/remediations';
import { getSlideButtonLabel, getSlidesForModule } from '../data/xstkSlides';
import { parseMathFormula } from '../lib/formulaParser';
import { getLiveMetrics } from '../lib/mathEngine';
import type {
  CameraPose,
  InstructorLecturePack,
  InstructorPreset,
  InstructorQuizItem,
  LivePollSnapshot,
  SharedSceneState,
  StoryboardStep,
} from '../types/instructor';
import { ControlDef, ModuleId, ParamValues } from '../types/math';
import type {
  CameraPreset,
  SceneActionCommand,
  SceneActionPayload,
  SceneSnapshot,
} from '../types/sceneActions';
import { useAppPreferences } from '../contexts/AppContext';
import { AnnotationOverlay } from './AnnotationOverlay';
import { ErrorBoundary } from './ErrorBoundary';
import { MathFormula } from './MathFormula';
import { MathViewport3D, type MathViewport3DHandle } from './MathViewport3D';
import { ShareQrModal } from './ShareQrModal';
import { StatTablePopover } from './StatTablePopover';
import { TheoryModal } from './TheoryModal';
import { XstkPdfDrawer } from './XstkPdfDrawer';

const InstructorPackModal = lazy(() =>
  import('./InstructorPackModal').then((m) => ({ default: m.InstructorPackModal })),
);
const LivePollModal = lazy(() =>
  import('./LivePollModal').then((m) => ({ default: m.LivePollModal })),
);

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
  sceneCommand?: SceneActionCommand | null;
  initialCameraPose?: { id: number; pose: CameraPose } | null;
  presenterMode?: boolean;
  openPackSignal?: number;
  initialAiPdf?: { url: string; name: string; topicFocus?: string } | null;
  onConsumeInitialAiPdf?: () => void;
  onTogglePresenterMode?: () => void;
  onApplySceneActions?: (actions: SceneActionPayload[]) => void;
  onSelectModule: (id: ModuleId) => void;
  onToggleCompleted: (id: ModuleId) => void;
  onContextChange?: (ctx: LabChatContext) => void;
  onSnapshotChange?: (snapshot: SceneSnapshot) => void;
  onRecordQuizAttempt?: (moduleId: ModuleId, isCorrect: boolean) => void;
  onRecordChallengeAttempt?: (moduleId: ModuleId, solved: boolean) => void;
  onAskAI?: (prompt: string) => void;
  onOpenChat?: () => void;
}

type DeckTab = 'controls' | 'quiz';
type PracticeMode = 'challenge' | 'mcq';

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
  sceneCommand,
  initialCameraPose,
  presenterMode = false,
  openPackSignal = 0,
  initialAiPdf = null,
  onConsumeInitialAiPdf,
  onTogglePresenterMode,
  onApplySceneActions,
  onSelectModule,
  onToggleCompleted,
  onContextChange,
  onSnapshotChange,
  onRecordQuizAttempt,
  onRecordChallengeAttempt,
  onAskAI,
  onOpenChat,
}: LabWorkspaceProps) {
  const mod = MODULE_MAP[activeModuleId];
  const subject = SUBJECT_MAP[mod.subjectId];
  const isCalculus1 = mod.subjectId === 'calculus-1';
  const isCalculus2 = mod.subjectId === 'calculus-2';
  const supportsCustomFormula = isCalculus1 || isCalculus2;

  const moduleChallenges = useMemo(
    () => CHALLENGES_BY_MODULE[mod.id] ?? [],
    [mod.id],
  );

  // Scope params synchronously to moduleId so switching modules NEVER renders a stale frame
  const [paramState, setParamState] = useState<{ moduleId: ModuleId; values: ParamValues }>(() => ({
    moduleId: mod.id,
    values: { ...mod.defaultParams },
  }));
  const params = useMemo(
    () =>
      paramState.moduleId === mod.id
        ? { ...mod.defaultParams, ...paramState.values }
        : { ...mod.defaultParams },
    [paramState, mod.id, mod.defaultParams],
  );
  const setParams = useCallback(
    (updater: ParamValues | ((prev: ParamValues) => ParamValues)) => {
      setParamState((prev) => {
        const base =
          prev.moduleId === mod.id
            ? { ...mod.defaultParams, ...prev.values }
            : { ...mod.defaultParams };
        const nextValues = typeof updater === 'function' ? updater(base) : updater;
        return { moduleId: mod.id, values: nextValues };
      });
    },
    [mod.id, mod.defaultParams],
  );

  const { settings } = useAppPreferences();
  const [deckTab, setDeckTab] = useState<DeckTab>('controls');
  const [theoryModalOpen, setTheoryModalOpen] = useState(false);
  const [statTableOpen, setStatTableOpen] = useState(false);
  const [xstkPdfOpen, setXstkPdfOpen] = useState(false);
  const [localAiPdf, setLocalAiPdf] = useState<{
    url: string;
    name: string;
    topicFocus?: string;
  } | null>(null);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>(
    moduleChallenges.length > 0 ? 'challenge' : 'mcq',
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [customDraft, setCustomDraft] = useState('');
  const [customFormula, setCustomFormula] = useState('');
  const [formulaError, setFormulaError] = useState<string | null>(null);
  const [cameraSignal, setCameraSignal] = useState<{ id: number; preset: CameraPreset } | null>(null);

  // Active hands-on 3D challenge state
  const [activeChallengeId, setActiveChallengeId] = useState<string | null>(null);
  const [solvedChallengeIds, setSolvedChallengeIds] = useState<string[]>([]);
  const [showChallengeHint, setShowChallengeHint] = useState(false);

  // Quiz local state per module
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);

  // Instructor Mode state
  const viewportRef = useRef<MathViewport3DHandle | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareSceneState, setShareSceneState] = useState<SharedSceneState>({ moduleId: mod.id });
  const [shareHasPose, setShareHasPose] = useState(false);
  const [packOpen, setPackOpen] = useState(false);
  const [lecturePack, setLecturePack] = useState<InstructorLecturePack | null>(null);
  const [activePoll, setActivePoll] = useState<LivePollSnapshot | null>(null);
  const [pollOwnerToken, setPollOwnerToken] = useState<string | null>(null);
  const [pollOpen, setPollOpen] = useState(false);
  const [pollLaunching, setPollLaunching] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const [annotateOn, setAnnotateOn] = useState(false);
  const [storyboard, setStoryboard] = useState<StoryboardStep[]>([]);
  const [storyboardIdx, setStoryboardIdx] = useState(0);

  // Misconception Ghost Overlay state
  const [activeGhostId, setActiveGhostId] = useState<string | null>(null);
  const [ghostOpacity, setGhostOpacity] = useState(0.85);
  const [ghostOnly, setGhostOnly] = useState(false);

  const lastAppliedCmdIdRef = useRef<number>(0);
  const lastPackSignalRef = useRef<number>(0);
  const recordedSolvedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!presenterMode) {
      setAnnotateOn(false);
    }
  }, [presenterMode]);

  useEffect(() => {
    if (!openPackSignal || openPackSignal === lastPackSignalRef.current) return;
    lastPackSignalRef.current = openPackSignal;
    setPackOpen(true);
  }, [openPackSignal]);

  useEffect(() => {
    if (initialAiPdf) {
      setPackOpen(true);
    }
  }, [initialAiPdf]);

  const mappedSlides = useMemo(() => getSlidesForModule(mod.id), [mod.id]);
  const slideButtonLabel = useMemo(() => getSlideButtonLabel(mod.id), [mod.id]);
  const showStatTable =
    mod.id === 'prob-distributions' ||
    mod.id === 'prob-sampling' ||
    mod.id === 'prob-estimation' ||
    mod.id === 'prob-hypothesis';

  const applyCommandOntoState = useCallback(
    (baseParams: ParamValues, cmd: SceneActionCommand, targetModId: ModuleId) => {
      const targetMod = MODULE_MAP[targetModId];
      const nextParams: ParamValues = { ...baseParams };
      if (cmd.params) {
        for (const [k, v] of Object.entries(cmd.params)) {
          if (typeof v === 'number' && Number.isFinite(v)) {
            nextParams[k] = v;
          }
        }
      }
      if (cmd.resetAnimationStart) {
        if (
          targetModId === 'la-transform' ||
          targetModId === 'la-eigen' ||
          targetModId === 'la-orthogonal' ||
          targetModId === 'la-svd'
        ) {
          nextParams.t = 0;
        } else if (targetModId === 'c1-derivative') {
          nextParams.h = 1.6;
        } else if (targetModId === 'c1-revolution') {
          nextParams.sweepAngle = 20;
        } else if (targetModId === 'c2-surface') {
          nextParams.levelK = -1.0;
        }
      }

      setParamState({ moduleId: targetModId, values: nextParams });

      if (
        typeof cmd.customFormula === 'string' &&
        (targetMod.subjectId === 'calculus-1' || targetMod.subjectId === 'calculus-2')
      ) {
        const trimmed = cmd.customFormula.trim();
        if (!trimmed) {
          setCustomDraft('');
          setCustomFormula('');
          setFormulaError(null);
        } else {
          const isC2 = targetMod.subjectId === 'calculus-2';
          const parsed = parseMathFormula(trimmed, isC2);
          setCustomDraft(trimmed);
          if (parsed.ok) {
            setCustomFormula(trimmed);
            setFormulaError(null);
          } else {
            setFormulaError(parsed.error);
          }
        }
      }

      if (cmd.camera) {
        setCameraSignal({ id: cmd.id, preset: cmd.camera });
      }

      if (cmd.playAnimation !== undefined && targetMod.hasAnimation) {
        setIsPlaying(cmd.playAnimation);
      } else if (cmd.params && cmd.playAnimation === undefined) {
        setIsPlaying(false);
      }

      if (cmd.ghostAction === 'hide') {
        setActiveGhostId(null);
        setGhostOnly(false);
      } else if (typeof cmd.ghostId === 'string' && cmd.ghostId.trim()) {
        const gid = cmd.ghostId.trim();
        if (targetMod.misconceptions?.some((m) => m.id === gid)) {
          setActiveGhostId(gid);
          setGhostOnly(false);
        }
      } else if (cmd.ghostId === null) {
        setActiveGhostId(null);
        setGhostOnly(false);
      }

      if (cmd.params || cmd.customFormula) {
        setDeckTab('controls');
      }
    },
    [],
  );

  // Reset parameters & state when changing module, then overlay any pending AI sceneCommand
  useEffect(() => {
    const freshParams = { ...mod.defaultParams };
    setSelectedOpt(null);
    setCustomDraft('');
    setCustomFormula('');
    setFormulaError(null);
    setIsPlaying(false);
    setActiveChallengeId(null);
    setShowChallengeHint(false);
    setActiveGhostId(null);
    setGhostOnly(false);
    setPracticeMode((CHALLENGES_BY_MODULE[mod.id] ?? []).length > 0 ? 'challenge' : 'mcq');

    if (
      sceneCommand &&
      sceneCommand.id !== lastAppliedCmdIdRef.current &&
      (!sceneCommand.moduleId || sceneCommand.moduleId === mod.id)
    ) {
      lastAppliedCmdIdRef.current = sceneCommand.id;
      applyCommandOntoState(freshParams, sceneCommand, mod.id);
    } else {
      setParams(freshParams);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mod.id, mod.defaultParams]);

  // Apply subsequent AI sceneCommands targeting the already-active module
  useEffect(() => {
    if (!sceneCommand || sceneCommand.id === lastAppliedCmdIdRef.current) return;
    if (sceneCommand.moduleId && sceneCommand.moduleId !== mod.id) return;
    lastAppliedCmdIdRef.current = sceneCommand.id;
    setParams((prev) => {
      const next: ParamValues = { ...prev };
      if (sceneCommand.params) {
        for (const [k, v] of Object.entries(sceneCommand.params)) {
          if (typeof v === 'number' && Number.isFinite(v)) next[k] = v;
        }
      }
      if (sceneCommand.resetAnimationStart) {
        if (
          mod.id === 'la-transform' ||
          mod.id === 'la-eigen' ||
          mod.id === 'la-orthogonal' ||
          mod.id === 'la-svd'
        ) {
          next.t = 0;
        } else if (mod.id === 'c1-derivative') {
          next.h = 1.6;
        } else if (mod.id === 'c1-revolution') {
          next.sweepAngle = 20;
        } else if (mod.id === 'c2-surface') {
          next.levelK = -1.0;
        }
      }
      return next;
    });
    if (typeof sceneCommand.customFormula === 'string' && supportsCustomFormula) {
      const trimmed = sceneCommand.customFormula.trim();
      if (!trimmed) {
        setCustomDraft('');
        setCustomFormula('');
        setFormulaError(null);
      } else {
        const parsed = parseMathFormula(trimmed, isCalculus2);
        setCustomDraft(trimmed);
        if (parsed.ok) {
          setCustomFormula(trimmed);
          setFormulaError(null);
        } else {
          setFormulaError(parsed.error);
        }
      }
    }
    if (sceneCommand.camera) {
      setCameraSignal({ id: sceneCommand.id, preset: sceneCommand.camera });
    }
    if (sceneCommand.playAnimation !== undefined && mod.hasAnimation) {
      setIsPlaying(sceneCommand.playAnimation);
    } else if (sceneCommand.params && sceneCommand.playAnimation === undefined) {
      setIsPlaying(false);
    }
    if (sceneCommand.ghostAction === 'hide') {
      setActiveGhostId(null);
      setGhostOnly(false);
    } else if (typeof sceneCommand.ghostId === 'string' && sceneCommand.ghostId.trim()) {
      const gid = sceneCommand.ghostId.trim();
      if (mod.misconceptions?.some((m) => m.id === gid)) {
        setActiveGhostId(gid);
        setGhostOnly(false);
      }
    } else if (sceneCommand.ghostId === null) {
      setActiveGhostId(null);
      setGhostOnly(false);
    }
    if (sceneCommand.params || sceneCommand.customFormula) {
      setDeckTab('controls');
    }
  }, [sceneCommand, mod.id, mod.hasAnimation, mod.misconceptions, supportsCustomFormula, isCalculus2]);

  // Smooth parameter animation loop when user hits Play
  useEffect(() => {
    if (!isPlaying || !mod.hasAnimation) return;
    let raf = 0;
    let last = performance.now();
    let acc = 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000) * settings.animationSpeed;
      last = now;
      acc += dt;

      let stepElapsed = 0;
      if (
        mod.id === 'prob-events' ||
        mod.id === 'prob-sampling' ||
        mod.id === 'prob-estimation'
      ) {
        const threshold =
          mod.id === 'prob-estimation' ? 0.55 : mod.id === 'prob-sampling' ? 0.16 : 0.08;
        if (acc < threshold) {
          raf = requestAnimationFrame(step);
          return;
        }
        stepElapsed = acc;
        acc = 0;
      }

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
        if (mod.id === 'prob-events') {
          const inc = Math.max(1, Math.round(stepElapsed * 40));
          const next = (prev.trials ?? 120) + inc;
          return { ...prev, trials: next > 600 ? 20 : next };
        }
        if (mod.id === 'prob-distributions') {
          const next = (prev.animPhase ?? 0) + dt * 0.45;
          return { ...prev, animPhase: next > 1 ? 0 : next };
        }
        if (mod.id === 'prob-sampling') {
          if ((prev.mode ?? 0) === 0) {
            const next = (prev.n ?? 12) + 1;
            return { ...prev, n: next > 60 ? 2 : next };
          }
          const next = (prev.df ?? 5) + 1;
          return { ...prev, df: next > 35 ? 1 : next };
        }
        if (mod.id === 'prob-estimation') {
          const next = (prev.seed ?? 1) + 1;
          return { ...prev, seed: next > 20 ? 1 : next };
        }
        return prev;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [isPlaying, mod.id, mod.hasAnimation, settings.animationSpeed]);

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

  // Report live snapshot for AI 3D action undo support
  useEffect(() => {
    if (!onSnapshotChange) return;
    onSnapshotChange({
      moduleId: mod.id,
      params: { ...params },
      customFormula: supportsCustomFormula ? customFormula : undefined,
      ghostId: activeGhostId,
    });
  }, [onSnapshotChange, mod.id, params, supportsCustomFormula, customFormula, activeGhostId]);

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

  const activeChallenge: ManipulativeChallenge | null = useMemo(
    () => moduleChallenges.find((c) => c.id === activeChallengeId) ?? null,
    [moduleChallenges, activeChallengeId],
  );

  const activeChallengeStatus = useMemo(() => {
    if (!activeChallenge) return null;
    return activeChallenge.check(params, supportsCustomFormula ? customFormula : undefined);
  }, [activeChallenge, params, supportsCustomFormula, customFormula]);

  // Mark challenge solved and mark module completed when student nails the 3D goal
  useEffect(() => {
    if (!activeChallenge || !activeChallengeStatus?.passed) return;
    setSolvedChallengeIds((prev) =>
      prev.includes(activeChallenge.id) ? prev : [...prev, activeChallenge.id],
    );
    if (!recordedSolvedRef.current.has(activeChallenge.id)) {
      recordedSolvedRef.current.add(activeChallenge.id);
      onRecordChallengeAttempt?.(mod.id, true);
    }
    if (!isCompleted) {
      onToggleCompleted(mod.id);
    }
  }, [
    activeChallenge,
    activeChallengeStatus?.passed,
    isCompleted,
    mod.id,
    onToggleCompleted,
    onRecordChallengeAttempt,
  ]);

  const startChallenge = (challenge: ManipulativeChallenge) => {
    setIsPlaying(false);
    setShowChallengeHint(false);
    setActiveChallengeId(challenge.id);
    recordedSolvedRef.current.delete(challenge.id);
    onRecordChallengeAttempt?.(mod.id, false);
    if (challenge.clearCustomFormula) {
      clearCustomFormula();
    }
    if (challenge.startingParams) {
      setParams((prev) => {
        const next: ParamValues = { ...prev };
        for (const [k, v] of Object.entries(challenge.startingParams!)) {
          if (typeof v === 'number') next[k] = v;
        }
        return next;
      });
    }
    setDeckTab('controls');
  };

  const handleSelectQuiz = (optId: string) => {
    const isCorrect = optId === mod.quiz.correctId;
    setSelectedOpt(optId);
    onRecordQuizAttempt?.(mod.id, isCorrect);
    if (isCorrect && !isCompleted) {
      onToggleCompleted(mod.id);
    }
  };

  const handleOpenShareQr = useCallback(() => {
    const pose = viewportRef.current?.getCameraPose() ?? null;
    setShareSceneState({
      moduleId: mod.id,
      params,
      customFormula: supportsCustomFormula && customFormula ? customFormula : undefined,
      cameraPose: pose ?? undefined,
      ghostId: activeGhostId ?? undefined,
    });
    setShareHasPose(Boolean(pose));
    setShareOpen(true);
  }, [mod.id, params, supportsCustomFormula, customFormula, activeGhostId]);

  const handleApplyInstructorPreset = useCallback(
    (preset: InstructorPreset) => {
      const action: SceneActionPayload = {
        moduleId: preset.moduleId,
        params: preset.params,
        customFormula: preset.customFormula,
        camera: preset.camera,
        playAnimation: preset.playAnimation,
      };
      if (onApplySceneActions) {
        onApplySceneActions([action]);
      } else {
        if (preset.moduleId !== mod.id) onSelectModule(preset.moduleId);
        if (preset.params) {
          setParams((prev) => ({ ...prev, ...preset.params }));
        }
        if (preset.customFormula && supportsCustomFormula) {
          setCustomDraft(preset.customFormula);
          setCustomFormula(preset.customFormula);
        }
      }
    },
    [onApplySceneActions, mod.id, onSelectModule, supportsCustomFormula],
  );

  const handleLaunchPoll = useCallback(
    async (payload: {
      question: string;
      options: Array<{ id: 'a' | 'b' | 'c' | 'd'; label: string }>;
      correctId: 'a' | 'b' | 'c' | 'd';
      explanation: string;
      commonTrap: string;
      remediation?: {
        moduleId: ModuleId;
        params?: ParamValues;
        customFormula?: string;
        camera?: CameraPreset;
        playAnimation?: boolean;
        ghostId?: string;
        label?: string;
      };
    }) => {
      if (pollLaunching) return;
      setPollError(null);
      setPollLaunching(true);
      try {
        const res = await fetch('/api/polls', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          poll?: LivePollSnapshot;
          ownerToken?: string;
          error?: string;
        };
        if (!res.ok || !data.poll || !data.ownerToken) {
          setPollError(data.error || 'Không thể mở phiên câu hỏi nhanh.');
          return;
        }
        setActivePoll(data.poll);
        setPollOwnerToken(data.ownerToken);
        setPackOpen(false);
        setPollOpen(true);
      } catch {
        setPollError('Mất kết nối máy chủ khi tạo câu hỏi nhanh.');
      } finally {
        setPollLaunching(false);
      }
    },
    [pollLaunching],
  );

  const handleLaunchPollFromPack = useCallback(
    (quizItem: InstructorQuizItem, remediationPreset?: InstructorPreset) => {
      const fallbackRem = MODULE_REMEDIATIONS[remediationPreset?.moduleId ?? mod.id];
      void handleLaunchPoll({
        question: quizItem.question,
        options: quizItem.options,
        correctId: quizItem.correctId,
        explanation: quizItem.explanation,
        commonTrap: quizItem.commonTrap,
        remediation: remediationPreset
          ? {
              moduleId: remediationPreset.moduleId,
              params: remediationPreset.params ?? fallbackRem?.params,
              customFormula: remediationPreset.customFormula,
              camera: remediationPreset.camera ?? fallbackRem?.camera,
              playAnimation: remediationPreset.playAnimation ?? fallbackRem?.playAnimation,
              ghostId: fallbackRem?.ghostId,
              label: remediationPreset.label,
            }
          : {
              moduleId: fallbackRem.moduleId,
              params: fallbackRem.params,
              customFormula: fallbackRem.customFormula,
              camera: fallbackRem.camera,
              playAnimation: fallbackRem.playAnimation,
              ghostId: fallbackRem.ghostId,
              label: fallbackRem.label,
            },
      });
    },
    [handleLaunchPoll, mod.id],
  );

  const handleLaunchPollFromModule = useCallback(() => {
    const validCorrect: 'a' | 'b' | 'c' | 'd' =
      mod.quiz.correctId === 'a' ||
      mod.quiz.correctId === 'b' ||
      mod.quiz.correctId === 'c' ||
      mod.quiz.correctId === 'd'
        ? mod.quiz.correctId
        : 'a';
    const options = mod.quiz.options
      .filter(
        (o): o is { id: 'a' | 'b' | 'c' | 'd'; label: string } =>
          o.id === 'a' || o.id === 'b' || o.id === 'c' || o.id === 'd',
      )
      .slice(0, 4);
    if (options.length < 2) return;
    const rem = MODULE_REMEDIATIONS[mod.id];
    void handleLaunchPoll({
      question: mod.quiz.question,
      options,
      correctId: validCorrect,
      explanation: mod.quiz.explanation,
      commonTrap: mod.examTip,
      remediation: {
        moduleId: rem.moduleId,
        params: rem.params,
        customFormula: rem.customFormula,
        camera: rem.camera,
        playAnimation: rem.playAnimation,
        ghostId: rem.ghostId,
        label: rem.label,
      },
    });
  }, [handleLaunchPoll, mod]);

  const handleApplyStoryboardStep = useCallback(
    (step: StoryboardStep) => {
      const action: SceneActionPayload = {
        moduleId: step.moduleId,
        params: step.params,
        customFormula: step.customFormula ?? '',
        camera: step.camera,
        playAnimation: step.playAnimation,
      };
      if (onApplySceneActions) {
        onApplySceneActions([action]);
      } else {
        if (step.moduleId !== mod.id) onSelectModule(step.moduleId);
        if (step.params) setParams((prev) => ({ ...prev, ...step.params }));
      }
    },
    [onApplySceneActions, mod.id, onSelectModule, setParams],
  );

  const handlePinStoryboard = useCallback(
    (steps: StoryboardStep[]) => {
      if (steps.length === 0) return;
      setStoryboard(steps);
      setStoryboardIdx(0);
      handleApplyStoryboardStep(steps[0]);
      if (!presenterMode) {
        onTogglePresenterMode?.();
      }
    },
    [handleApplyStoryboardStep, presenterMode, onTogglePresenterMode],
  );

  const goStoryboardStep = useCallback(
    (nextIndex: number) => {
      if (storyboard.length === 0) return;
      const clamped = Math.max(0, Math.min(storyboard.length - 1, nextIndex));
      setStoryboardIdx(clamped);
      handleApplyStoryboardStep(storyboard[clamped]);
    },
    [storyboard, handleApplyStoryboardStep],
  );

  // Keyboard arrow navigation for Presenter Mode Storyboard slides
  useEffect(() => {
    if (!presenterMode || storyboard.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight') {
        goStoryboardStep(storyboardIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        goStoryboardStep(storyboardIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [presenterMode, storyboard.length, storyboardIdx, goStoryboardStep]);

  const handlePollUpdate = useCallback((updated: LivePollSnapshot) => {
    setActivePoll(updated);
  }, []);

  const handleApplyRemediation = useCallback(
    (rem: {
      moduleId: ModuleId;
      params?: ParamValues;
      customFormula?: string;
      camera?: CameraPreset;
      playAnimation?: boolean;
      ghostId?: string;
    }) => {
      if (onApplySceneActions) {
        onApplySceneActions([
          {
            moduleId: rem.moduleId,
            params: rem.params,
            customFormula: rem.customFormula,
            camera: rem.camera,
            playAnimation: rem.playAnimation,
            ghostId: rem.ghostId,
            ghostAction: rem.ghostId ? 'show' : undefined,
          },
        ]);
      } else {
        onSelectModule(rem.moduleId);
        if (rem.ghostId) setActiveGhostId(rem.ghostId);
      }
    },
    [onApplySceneActions, onSelectModule],
  );

  return (
    <div
      className={`relative flex w-full flex-col overflow-hidden bg-[#F8FAFC] lg:flex-row ${
        presenterMode ? 'h-screen' : 'h-[calc(100vh-61px)] min-h-[600px]'
      }`}
    >
      {/* Mobile Sidebar Toggle Bar */}
      {!presenterMode && (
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
      )}

      {/* Left Module Sidebar */}
      {!presenterMode && (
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
          {(() => {
            const subj = SUBJECTS.find((s) => s.id === mod.subjectId);
            if (!subj) {
              return (
                <div className="px-4 py-6 text-xs text-slate-500">
                  Không tìm thấy danh mục môn học hiện tại.
                </div>
              );
            }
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
                              className="animate-check-pop relative h-3.5 w-3.5 shrink-0 text-teal-600"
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
          })()}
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
      )}

      {/* Mobile backdrop */}
      {!presenterMode && sidebarOpen && (
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/30 lg:hidden"
          aria-label="Đóng nền"
        />
      )}

      {/* Center 3D Interactive Stage */}
      <div
        className={`relative flex-1 ${
          presenterMode ? 'h-full w-full' : 'h-[52vh] min-h-[340px] lg:h-full'
        }`}
      >
        <ErrorBoundary
          compact
          resetKey={mod.id}
          title="Không thể hiển thị mô hình 3D"
          description="Mô phỏng vừa gặp sự cố cục bộ. Nhấn Đặt lại mô phỏng để khôi phục góc nhìn và tham số mặc định."
          onReset={() => {
            setIsPlaying(false);
            setParams({ ...mod.defaultParams });
            clearCustomFormula();
          }}
        >
          <MathViewport3D
            ref={viewportRef}
            module={mod}
            params={params}
            customFormula={supportsCustomFormula ? customFormula : undefined}
            isPlaying={isPlaying}
            presenterMode={presenterMode}
            cameraSignal={cameraSignal}
            cameraPoseSignal={initialCameraPose}
            activeGhostId={activeGhostId}
            ghostOpacity={ghostOpacity}
            ghostOnly={ghostOnly}
            onSelectGhost={(gid) => {
              setActiveGhostId(gid);
              if (!gid) setGhostOnly(false);
            }}
            onChangeGhostOpacity={setGhostOpacity}
            onToggleGhostOnly={() => setGhostOnly((prev) => !prev)}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onResetParams={() => {
              setIsPlaying(false);
              setParams({ ...mod.defaultParams });
              setActiveGhostId(null);
              setGhostOnly(false);
              clearCustomFormula();
            }}
          />
        </ErrorBoundary>

        {/* Presenter Mode Drawing Annotation Canvas */}
        <AnnotationOverlay active={Boolean(presenterMode && annotateOn)} />

        {/* Presenter Mode Top-Center Compact Control Bar */}
        {presenterMode && (
          <div className="absolute top-3 left-1/2 z-30 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white/95 p-1.5 shadow-lg sm:top-4">
            <button
              type="button"
              onClick={() => setAnnotateOn((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                annotateOn
                  ? 'bg-rose-600 text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              <span>{annotateOn ? 'Đang bật bút' : 'Bút chú thích'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenShareQr}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
            >
              <QrCode className="h-3.5 w-3.5 text-blue-700" />
              <span className="hidden sm:inline">Chia sẻ QR</span>
            </button>

            <button
              type="button"
              onClick={() => setPackOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              <span className="hidden sm:inline">Gói bài AI</span>
            </button>

            <span className="mx-0.5 h-5 w-px bg-slate-200" aria-hidden="true" />

            <button
              type="button"
              onClick={() => onTogglePresenterMode?.()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" />
              <span>Thoát trình chiếu</span>
            </button>
          </div>
        )}

        {/* Presenter Mode Enlarged KaTeX Projector Formula Card */}
        {presenterMode && (
          <div className="pointer-events-none absolute bottom-24 left-4 z-20 max-w-[min(460px,calc(100vw-2rem))] rounded-2xl border border-slate-300 bg-white/95 px-5 py-4 shadow-xl md:bottom-20">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              <span className="font-mono font-bold" style={{ color: subject.accentHex }}>
                Bài {mod.code}
              </span>
              <span>·</span>
              <span className="truncate text-slate-900">{mod.title}</span>
            </div>
            <div className="mt-2 origin-left scale-105 text-base text-slate-950 sm:text-lg">
              <MathFormula latex={liveLatex} display />
            </div>
            <div className="mt-3 flex flex-wrap gap-3 border-t border-slate-200 pt-2.5">
              {metrics.slice(0, 3).map((m) => (
                <div key={m.label} className="min-w-0">
                  <p className="text-[10px] font-medium text-slate-500">{m.label}</p>
                  <p className="font-mono text-sm font-bold tabular-nums text-slate-900">
                    {m.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Presenter Mode Interactive Storyboard Slide Card */}
        {presenterMode && storyboard.length > 0 && storyboard[storyboardIdx] && (
          <div className="pointer-events-auto absolute right-4 bottom-24 z-20 hidden w-[340px] max-w-[calc(100vw-2rem)] flex-col rounded-2xl border border-slate-300 bg-white/95 p-4 shadow-xl md:bottom-20 sm:flex">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-bold text-amber-700">
                  Kịch bản {storyboardIdx + 1}/{storyboard.length}
                </span>
                <h3 className="mt-0.5 truncate font-display text-sm font-bold text-slate-900">
                  {storyboard[storyboardIdx].title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setStoryboard([])}
                title="Đóng kịch bản trình chiếu"
                aria-label="Đóng kịch bản trình chiếu"
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {storyboard[storyboardIdx].note && (
              <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                {storyboard[storyboardIdx].note}
              </p>
            )}
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-2.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={storyboardIdx <= 0}
                  onClick={() => goStoryboardStep(storyboardIdx - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Trước</span>
                </button>
                <button
                  type="button"
                  disabled={storyboardIdx >= storyboard.length - 1}
                  onClick={() => goStoryboardStep(storyboardIdx + 1)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-40"
                >
                  <span>Bước tiếp</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
              {storyboard[storyboardIdx].pollQuiz && (
                <button
                  type="button"
                  disabled={pollLaunching}
                  onClick={() => {
                    const step = storyboard[storyboardIdx];
                    if (!step.pollQuiz) return;
                    handleLaunchPollFromPack(step.pollQuiz, {
                      id: step.id,
                      label: step.title,
                      description: step.note,
                      moduleId: step.moduleId,
                      params: step.params,
                      customFormula: step.customFormula,
                      camera: step.camera,
                      playAnimation: step.playAnimation,
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800 transition-colors hover:bg-blue-100 whitespace-nowrap"
                >
                  <Radio className="h-3 w-3" />
                  <span>Poll QR</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Right Control & Concept Deck */}
      {!presenterMode && (
      <aside className="flex h-[48vh] w-full shrink-0 flex-col border-t border-slate-200 bg-white lg:h-full lg:w-[376px] lg:border-t-0 lg:border-l">
        {/* Module Header */}
        <div className="border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
            <span className="truncate">
              <span className="font-mono font-semibold tabular-nums" style={{ color: subject.accentHex }}>
                Bài {mod.code}
              </span>
              <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
              <span>{subject.shortTitle}</span>
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleCompleted(mod.id)}
                className={`inline-flex items-center gap-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  isCompleted ? 'text-teal-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{isCompleted ? 'Đã nắm' : 'Đánh dấu'}</span>
              </button>
              {onOpenChat && (
                <button
                  type="button"
                  onClick={onOpenChat}
                  title="Mở Trợ lý MathHelp (hỏi đáp & điều khiển 3D)"
                  className="inline-flex items-center gap-1 rounded-md bg-[#0F172A] px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                >
                  <MessageSquareText className="h-3.5 w-3.5 text-sky-300" />
                  <span>Hỏi trợ lý</span>
                </button>
              )}
            </div>
          </div>
          <h2 className="mt-1.5 font-display text-base font-semibold leading-snug text-slate-900">
            {mod.title}
          </h2>

          {/* Instructor Mode Toolbar */}
          <div className="mt-3 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleOpenShareQr}
              title="Mã hóa mô hình & góc nhìn hiện tại thành Link / Mã QR"
              className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900 whitespace-nowrap"
            >
              <QrCode className="h-3.5 w-3.5 shrink-0 text-blue-700" />
              <span>Chia sẻ QR</span>
            </button>

            <button
              type="button"
              onClick={() => onTogglePresenterMode?.()}
              title="Phóng to khung 3D, tăng cỡ công thức cho máy chiếu và bật bút chú thích"
              className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900 whitespace-nowrap"
            >
              <Presentation className="h-3.5 w-3.5 shrink-0 text-slate-800" />
              <span>Trình chiếu</span>
            </button>

            <button
              type="button"
              onClick={() => setPackOpen(true)}
              title="Tạo preset 3D, quiz 5 câu và kịch bản dẫn giảng từ giáo trình / PDF"
              className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900 whitespace-nowrap"
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>Soạn bài AI</span>
            </button>

            <button
              type="button"
              onClick={() => setTheoryModalOpen(true)}
              title="Mở khung Lý thuyết trọng tâm & Bài tập ví dụ từng bước"
              className="inline-flex items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900 whitespace-nowrap"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-teal-700" />
              <span>Lý thuyết &amp; Ví dụ</span>
            </button>
          </div>
          {(slideButtonLabel || showStatTable) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {slideButtonLabel && (
                <button
                  type="button"
                  onClick={() => setXstkPdfOpen(true)}
                  title="Mở slide bài giảng PDF gốc ĐH Thủy lợi tương ứng bài này"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-violet-200 bg-violet-50/70 px-2 py-1 text-[11px] font-medium text-[#7C3AED] transition-colors hover:border-violet-300 hover:bg-violet-50 whitespace-nowrap"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0" />
                  <span>{slideButtonLabel}</span>
                </button>
              )}
              {showStatTable && (
                <button
                  type="button"
                  onClick={() => setStatTableOpen(true)}
                  title="Tra nhanh giá trị tới hạn phân phối chuẩn Z, Student-t và Chi-bình phương"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-violet-300 hover:text-[#7C3AED] whitespace-nowrap"
                >
                  <Calculator className="h-3.5 w-3.5 shrink-0 text-[#7C3AED]" />
                  <span>Tra bảng Z/t/χ²</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* 2 Clean Functional Tabs with sliding spring pill */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-[#F8FAFC] p-1">
          {(
            [
              { id: 'controls', label: 'Điều khiển', Icon: Sliders },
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
              {/* Live Manipulative Challenge Tracker Banner */}
              {activeChallenge && activeChallengeStatus && (
                <div
                  className={`rounded-lg border p-3.5 transition-colors ${
                    activeChallengeStatus.passed
                      ? 'border-teal-300 bg-teal-50/90'
                      : 'border-sky-200 bg-sky-50/75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {activeChallengeStatus.passed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                      ) : (
                        <Target className="h-4 w-4 shrink-0 text-sky-700" />
                      )}
                      <p
                        className={`text-xs font-semibold ${
                          activeChallengeStatus.passed ? 'text-teal-900' : 'text-sky-950'
                        }`}
                      >
                        {activeChallenge.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveChallengeId(null)}
                      title="Đóng thử thách"
                      aria-label="Đóng thử thách"
                      className="rounded p-0.5 text-slate-500 hover:bg-white/70 hover:text-slate-900"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="mt-1.5 text-[11px] leading-relaxed text-slate-700">
                    {activeChallenge.instruction}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-md border border-white/80 bg-white/85 px-2.5 py-1.5 text-[11px]">
                    <span className="font-mono font-semibold text-slate-900">
                      {activeChallengeStatus.progressLabel}
                    </span>
                    <span
                      className={`font-mono font-medium ${
                        activeChallengeStatus.passed ? 'text-teal-700' : 'text-slate-500'
                      }`}
                    >
                      Mục tiêu: {activeChallengeStatus.targetLabel}
                    </span>
                  </div>

                  <p
                    className={`mt-2 text-[11px] font-medium leading-snug ${
                      activeChallengeStatus.passed ? 'text-teal-800' : 'text-slate-600'
                    }`}
                  >
                    {activeChallengeStatus.detail}
                  </p>

                  {!activeChallengeStatus.passed && (
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowChallengeHint((h) => !h)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-800 hover:underline"
                      >
                        <Lightbulb className="h-3 w-3" />
                        <span>{showChallengeHint ? 'Ẩn gợi ý' : 'Xem gợi ý'}</span>
                      </button>
                    </div>
                  )}

                  {showChallengeHint && !activeChallengeStatus.passed && (
                    <p className="mt-1.5 rounded bg-white/80 px-2.5 py-1.5 text-[11px] leading-relaxed text-slate-700">
                      {activeChallenge.hint}
                    </p>
                  )}
                </div>
              )}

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
                          ? 'text-teal-700'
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
                      <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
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

          {deckTab === 'quiz' && (
            <div className="space-y-4">
              {moduleChallenges.length > 0 && (
                <div className="grid grid-cols-2 rounded-lg bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setPracticeMode('challenge')}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      practiceMode === 'challenge'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Thực hành 3D ({moduleChallenges.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPracticeMode('mcq')}
                    className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                      practiceMode === 'mcq'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Trắc nghiệm
                  </button>
                </div>
              )}

              {practiceMode === 'challenge' && moduleChallenges.length > 0 ? (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-slate-500">
                    Kéo trực tiếp các tham số trên mô hình 3D để đạt mục tiêu toán học — hệ thống tự chấm theo thời gian thực.
                  </p>
                  {moduleChallenges.map((ch) => {
                    const liveCheck = ch.check(
                      params,
                      supportsCustomFormula ? customFormula : undefined,
                    );
                    const solved = solvedChallengeIds.includes(ch.id) || liveCheck.passed;
                    const isActive = activeChallengeId === ch.id;
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-lg border p-3.5 transition-colors ${
                          solved
                            ? 'border-teal-200 bg-teal-50/55'
                            : isActive
                              ? 'border-sky-300 bg-sky-50/45'
                              : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-xs font-semibold text-slate-900">
                            {ch.title}
                          </h3>
                          {solved ? (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                              <CheckCircle2 className="h-3 w-3" />
                              Đạt
                            </span>
                          ) : (
                            <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                              {ch.targetLabel}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                          {ch.instruction}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-md bg-slate-50 px-2.5 py-1.5 text-[11px]">
                          <span className="text-slate-500">Hiện tại:</span>
                          <span className="font-mono font-semibold text-slate-900">
                            {liveCheck.progressLabel}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => startChallenge(ch)}
                          className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors ${
                            solved
                              ? 'border border-teal-300 bg-white text-teal-800 hover:bg-teal-50'
                              : 'bg-[#0F172A] text-white hover:bg-slate-800'
                          }`}
                        >
                          <Target className="h-3.5 w-3.5" />
                          <span>{solved ? 'Thực hiện lại trên 3D' : 'Bắt đầu thử thách trên 3D'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <>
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
                          classes = 'border-teal-300 bg-teal-50 text-teal-900 font-medium';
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
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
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
                          ? 'border-teal-200 bg-teal-50/70 text-teal-950'
                          : 'border-rose-200 bg-rose-50/70 text-rose-950'
                      }`}
                    >
                      <p className="font-semibold">
                        {selectedOpt === mod.quiz.correctId
                          ? 'Chính xác! Đã lưu hoàn thành bài học.'
                          : 'Chưa đúng — hãy xem giải thích bên dưới.'}
                      </p>
                      <p className="mt-1.5">{mod.quiz.explanation}</p>
                      {selectedOpt !== mod.quiz.correctId && mod.misconceptions && mod.misconceptions.length > 0 && (() => {
                        const matched =
                          mod.misconceptions.find((m) => m.wrongOptionIds?.includes(selectedOpt)) ??
                          mod.misconceptions[0];
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setIsPlaying(false);
                              if (matched.recommendedParams) {
                                setParams((prev) => ({ ...prev, ...matched.recommendedParams }));
                              }
                              if (matched.recommendedCamera) {
                                setCameraSignal({ id: Date.now(), preset: matched.recommendedCamera });
                              }
                              setActiveGhostId(matched.id);
                              setGhostOnly(false);
                            }}
                            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 active:scale-[0.98]"
                          >
                            <Ghost className="h-3.5 w-3.5 shrink-0" />
                            <span>Xem vì sao sai trên 3D (Bóng ma)</span>
                          </button>
                        );
                      })()}
                    </motion.div>
                  )}

                  {/* Quick Live Poll launcher from built-in module quiz */}
                  <div className="border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      disabled={pollLaunching}
                      onClick={handleLaunchPollFromModule}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100/80 disabled:opacity-50"
                    >
                      <Radio className="h-3.5 w-3.5" />
                      <span>
                        {pollLaunching ? 'Đang tạo mã QR...' : 'Phát Live Poll (QR) cho cả lớp'}
                      </span>
                    </button>
                    {pollError && (
                      <p className="mt-1.5 text-[11px] font-medium text-rose-700">{pollError}</p>
                    )}
                  </div>
                </>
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
            <span className="text-xs font-medium text-teal-700">Đã hết chương trình</span>
          )}
        </div>
      </aside>
      )}

      {/* Theory & Worked Examples Modal */}
      <TheoryModal
        module={mod}
        open={theoryModalOpen}
        onClose={() => setTheoryModalOpen(false)}
      />

      {/* Instructor Mode Modals */}
      <ShareQrModal
        open={shareOpen}
        sceneState={shareSceneState}
        module={mod}
        hasExactPose={shareHasPose}
        onClose={() => setShareOpen(false)}
      />

      {packOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-700 shadow-lg">
                <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
                <span>Đang tải...</span>
              </div>
            </div>
          }
        >
          <InstructorPackModal
            open={packOpen}
            currentModuleId={mod.id}
            pack={lecturePack}
            initialPdf={localAiPdf ?? initialAiPdf ?? null}
            onConsumeInitialPdf={() => {
              setLocalAiPdf(null);
              onConsumeInitialAiPdf?.();
            }}
            onPackGenerated={setLecturePack}
            onApplyPreset={handleApplyInstructorPreset}
            onLaunchLivePoll={handleLaunchPollFromPack}
            onPinStoryboard={handlePinStoryboard}
            onClose={() => setPackOpen(false)}
          />
        </Suspense>
      )}

      <StatTablePopover open={statTableOpen} onClose={() => setStatTableOpen(false)} />

      <XstkPdfDrawer
        open={xstkPdfOpen}
        initialSlideId={mappedSlides[0]?.id ?? null}
        onClose={() => setXstkPdfOpen(false)}
        onSendToAiLab={(payload) => {
          setXstkPdfOpen(false);
          setLocalAiPdf(payload);
          setPackOpen(true);
        }}
      />

      {pollOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]">
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-700 shadow-lg">
                <Loader2 className="h-4 w-4 animate-spin text-blue-700" />
                <span>Đang tải...</span>
              </div>
            </div>
          }
        >
          <LivePollModal
            open={pollOpen}
            poll={activePoll}
            ownerToken={pollOwnerToken}
            onPollUpdate={handlePollUpdate}
            onApplyRemediation={handleApplyRemediation}
            onClose={() => setPollOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
