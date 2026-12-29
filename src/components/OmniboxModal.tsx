import { useEffect, useMemo, useRef, useState, type ClipboardEvent, type ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Calculator,
  Camera,
  Check,
  Code2,
  Image as ImageIcon,
  Loader2,
  QrCode,
  ScanText,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  OMNIBOX_SAMPLE_PROMPTS,
  buildCustomLabShareUrl,
  getTopicBadgeClass,
  getTopicLabel,
} from '../lib/customLabLibrary';
import { getSavedQrBaseOrigin } from '../lib/sceneShare';
import { parseXstkPrompt } from '../lib/xstkPromptParser';
import type {
  CriticResult,
  CustomLabSpec,
  CustomLabVerification,
  ExtractedProblem,
  ExtractedTopic,
  SolverResult,
  SolverScene3DParams,
} from '../types/customLab';
import type { ModuleId, ParamValues } from '../types/math';
import { MathFormula } from './MathFormula';

interface OmniboxModalProps {
  open: boolean;
  initialTab?: 'create' | 'library';
  initialPrompt?: string;
  savedLabs: CustomLabSpec[];
  onClose: () => void;
  onOpenCustomLab: (lab: CustomLabSpec, autoSave?: boolean) => void;
  onOpenSolvedScene?: (scene: SolverScene3DParams) => void;
  onJumpToModule?: (moduleId: ModuleId, params: Partial<ParamValues>) => void;
  onDeleteLab: (id: string) => void;
}

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);

function formatRelativeDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function getExtractedTopicLabel(topic: ExtractedTopic | null): string {
  if (topic === 'linear_algebra') return 'Đại số tuyến tính';
  if (topic === 'calculus_1') return 'Giải tích 1';
  if (topic === 'calculus_2') return 'Giải tích 2';
  return 'Chưa rõ học phần';
}

export function OmniboxModal({
  open,
  initialTab = 'create',
  initialPrompt = '',
  savedLabs,
  onClose,
  onOpenCustomLab,
  onOpenSolvedScene,
  onJumpToModule,
  onDeleteLab,
}: OmniboxModalProps) {
  const [tab, setTab] = useState<'create' | 'library'>(initialTab);
  const [prompt, setPrompt] = useState(initialPrompt);
  const xstkMatch = useMemo(
    () => (prompt.trim() ? parseXstkPrompt(prompt) : null),
    [prompt],
  );
  const [attachedImage, setAttachedImage] = useState<{
    data: string;
    mimeType: string;
    previewUrl: string;
    name: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [solving, setSolving] = useState(false);
  const [critiquing, setCritiquing] = useState(false);
  const [extraction, setExtraction] = useState<ExtractedProblem | null>(null);
  const [solution, setSolution] = useState<SolverResult | null>(null);
  const [critic, setCritic] = useState<CriticResult | null>(null);
  const [solverBlocked, setSolverBlocked] = useState<{ error: string; reason: string } | null>(null);
  const [editedRawText, setEditedRawText] = useState('');
  const [showRawJson, setShowRawJson] = useState(false);
  const [showSolverJson, setShowSolverJson] = useState(false);
  const [showCriticJson, setShowCriticJson] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doubleVerify, setDoubleVerify] = useState(false);
  const [needsReview, setNeedsReview] = useState<{ reasons: string[]; lab: CustomLabSpec } | null>(null);
  const [copiedLabId, setCopiedLabId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      abortRef.current = null;
      setLoading(false);
      setExtracting(false);
      setSolving(false);
      setCritiquing(false);
      setExtraction(null);
      setSolution(null);
      setCritic(null);
      setSolverBlocked(null);
      setEditedRawText('');
      setShowRawJson(false);
      setShowSolverJson(false);
      setShowCriticJson(false);
      setNeedsReview(null);
      return;
    }
    setTab(initialTab);
    if (initialPrompt) {
      setPrompt(initialPrompt);
      setExtraction(null);
      setSolution(null);
      setCritic(null);
      setSolverBlocked(null);
      setEditedRawText('');
    }
    setError(null);
    const id = window.setTimeout(() => {
      if (initialTab === 'create') {
        textareaRef.current?.focus();
      }
    }, 60);
    return () => window.clearTimeout(id);
  }, [open, initialTab, initialPrompt]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const readImageFile = (file: File) => {
    setError(null);
    if (!ALLOWED_MIME.has(file.type)) {
      setError('Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Ảnh quá lớn (tối đa 4 MB). Vui lòng chọn ảnh rõ gọn hơn.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (commaIdx < 0) {
        setError('Không thể đọc dữ liệu ảnh này.');
        return;
      }
      setAttachedImage({
        data: result.slice(commaIdx + 1),
        mimeType: file.type,
        previewUrl: result,
        name: file.name || 'anh-de-bai.png',
      });
      setExtraction(null);
      setEditedRawText('');
      setShowRawJson(false);
    };
    reader.onerror = () => setError('Không thể đọc tệp ảnh đã chọn.');
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readImageFile(file);
    e.target.value = '';
  };

  const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.kind === 'file' && ALLOWED_MIME.has(item.type)) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          readImageFile(file);
          return;
        }
      }
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setLoading(false);
    setExtracting(false);
    setSolving(false);
    setCritiquing(false);
    setError(null);
  };

  const handleCritic = async () => {
    if (!extraction || !solution) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    setCritiquing(true);
    setCritic(null);
    setShowCriticJson(false);
    setError(null);

    try {
      const res = await fetch('/api/custom-lab/critic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          raw_problem_text: editedRawText.trim() || extraction.raw_problem_text,
          solver: solution,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as Partial<CriticResult> & {
        error?: string;
      };

      if (!res.ok || typeof payload.match !== 'boolean' || !payload.verdict) {
        setError(payload.error || 'Chưa thể kiểm chứng độc lập. Vui lòng thử lại.');
        return;
      }

      setCritic({
        my_independent_answer: payload.my_independent_answer ?? '',
        solver_answer: payload.solver_answer ?? solution.final_answer.value,
        match: payload.match,
        discrepancy_detail: payload.discrepancy_detail ?? '',
        verdict: payload.verdict,
        confidence_in_verdict:
          typeof payload.confidence_in_verdict === 'number' ? payload.confidence_in_verdict : 0.5,
      });
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setError('Đã hủy kiểm chứng hoặc phản hồi quá lâu.');
      } else {
        setError('Mất kết nối máy chủ khi gọi Critic. Vui lòng thử lại.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setCritiquing(false);
    }
  };

  const handleSolve = async () => {
    if (!extraction) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 32000);

    setSolving(true);
    setError(null);
    setSolution(null);
    setCritic(null);
    setSolverBlocked(null);
    setShowSolverJson(false);
    setShowCriticJson(false);

    try {
      const payloadExtraction: ExtractedProblem = {
        ...extraction,
        raw_problem_text: editedRawText.trim() || extraction.raw_problem_text,
      };
      const res = await fetch('/api/custom-lab/solve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ extraction: payloadExtraction }),
      });

      const payload = (await res.json().catch(() => ({}))) as Partial<SolverResult> & {
        error?: string;
        reason?: string;
      };

      if (res.status === 422 && payload.error === 'insufficient_data') {
        setSolverBlocked({
          error: 'insufficient_data',
          reason:
            payload.reason ||
            'Đề bài còn phần mờ hoặc cần rà soát lại nên Solver đã dừng giải để tránh đoán mò.',
        });
        return;
      }

      if (!res.ok || !Array.isArray(payload.solution_steps) || !payload.final_answer || !payload.scene_3d_params) {
        setError(payload.error || 'Chưa thể giải bài toán từng bước. Vui lòng thử lại.');
        return;
      }

      setSolution({
        solution_steps: payload.solution_steps,
        final_answer: payload.final_answer,
        scene_3d_params: payload.scene_3d_params,
        self_reported_confidence:
          typeof payload.self_reported_confidence === 'number' ? payload.self_reported_confidence : 0.7,
      });
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setError('Đã hủy giải toán hoặc phản hồi quá lâu.');
      } else {
        setError('Mất kết nối máy chủ khi gọi Solver. Vui lòng thử lại.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setSolving(false);
    }
  };

  const handleExtract = async (): Promise<ExtractedProblem | null> => {
    const text = prompt.trim();
    if (!text && !attachedImage) {
      setError('Hãy nhập một bài toán, dán đề thi hoặc tải ảnh tờ đề giấy để trích xuất.');
      textareaRef.current?.focus();
      return null;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 24000);

    setExtracting(true);
    setError(null);
    setSolution(null);
    setSolverBlocked(null);
    setShowRawJson(false);
    setShowSolverJson(false);

    try {
      const res = await fetch('/api/custom-lab/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          problem: text,
          image: attachedImage
            ? {
                data: attachedImage.data,
                mimeType: attachedImage.mimeType,
              }
            : undefined,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        extraction?: ExtractedProblem;
        error?: string;
      };

      if (!res.ok || !payload.extraction) {
        setError(payload.error || 'Chưa thể trích xuất đề bài. Vui lòng thử lại hoặc gõ trực tiếp.');
        return null;
      }

      setExtraction(payload.extraction);
      setEditedRawText(payload.extraction.raw_problem_text || text);
      return payload.extraction;
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setError('Đã hủy trích xuất hoặc phản hồi quá lâu. Vui lòng thử ảnh rõ hơn.');
      } else {
        setError('Mất kết nối máy chủ khi trích xuất đề bài. Vui lòng thử lại.');
      }
      return null;
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setExtracting(false);
    }
  };

  const handleGenerate = async (overridePrompt?: string, skipExtract = false) => {
    const text = (overridePrompt ?? prompt).trim();
    if (!text && !attachedImage && !editedRawText.trim()) {
      setError('Hãy nhập một bài toán, dán đề thi hoặc tải ảnh tờ đề giấy.');
      textareaRef.current?.focus();
      return;
    }
    if (overridePrompt) {
      setPrompt(overridePrompt);
      setExtraction(null);
      setEditedRawText('');
    }

    // For image inputs when double-verify is OFF, keep existing extraction review step first
    if (!doubleVerify && !overridePrompt && !skipExtract && attachedImage && !extraction) {
      await handleExtract();
      return;
    }

    const finalProblemText = (() => {
      if (extraction && !overridePrompt) {
        const base = editedRawText.trim() || extraction.raw_problem_text || text;
        const extras: string[] = [];
        const entries = Object.entries(extraction.given_values ?? {});
        if (entries.length > 0) {
          extras.push(`Dữ kiện: ${entries.map(([k, v]) => `${k} = ${v}`).join(', ')}`);
        }
        if (extraction.question_asked) {
          extras.push(`Yêu cầu: ${extraction.question_asked}`);
        }
        return [base, ...extras].filter(Boolean).join('\n');
      }
      return text;
    })();

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), doubleVerify ? 80000 : 32000);

    setLoading(true);
    setError(null);
    setNeedsReview(null);

    try {
      const endpoint = doubleVerify ? '/api/custom-lab/generate-verified' : '/api/custom-lab/generate';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          problem: finalProblemText,
          image:
            attachedImage && (!extraction || doubleVerify)
              ? {
                  data: attachedImage.data,
                  mimeType: attachedImage.mimeType,
                }
              : undefined,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as {
        status?: string;
        reason?: string[];
        lab?: CustomLabSpec;
        source?: 'ai' | 'template' | 'ai-verified' | 'ai-flagged';
        verification?: CustomLabVerification;
        error?: string;
      };

      if (!res.ok || !payload.lab) {
        setError(payload.error || 'Chưa thể dựng phòng Lab 3D cho bài toán này. Vui lòng thử lại.');
        return;
      }

      const generatedLab: CustomLabSpec = {
        ...payload.lab,
        source: payload.source ?? payload.lab.source ?? 'ai',
        ...(payload.verification ? { verification: payload.verification } : {}),
      };

      if (payload.status === 'needs_review') {
        setNeedsReview({
          reasons: Array.isArray(payload.reason) && payload.reason.length > 0
            ? payload.reason
            : ['Đề bài có phần mờ hoặc chưa rõ ràng, vui lòng kiểm tra lại trước khi dựng 3D.'],
          lab: generatedLab,
        });
        return;
      }

      setPrompt('');
      setAttachedImage(null);
      setExtraction(null);
      setEditedRawText('');
      setShowRawJson(false);
      setNeedsReview(null);
      onOpenCustomLab(generatedLab, true);
      onClose();
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setError('Yêu cầu đã hủy hoặc phản hồi quá lâu. Bạn có thể thử lại ngắn gọn hơn.');
      } else {
        setError('Mất kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setLoading(false);
    }
  };

  const handleCopyShareLink = async (lab: CustomLabSpec) => {
    try {
      let shareId = lab.id;
      const res = await fetch('/api/custom-labs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lab }),
      });
      if (res.ok) {
        const data = (await res.json()) as { id?: string };
        if (data.id) shareId = data.id;
      }
      const url = buildCustomLabShareUrl(shareId, getSavedQrBaseOrigin() || undefined);
      await navigator.clipboard.writeText(url);
      setCopiedLabId(lab.id);
      window.setTimeout(() => {
        setCopiedLabId((prev) => (prev === lab.id ? null : prev));
      }, 2200);
    } catch {
      setError('Không thể sao chép liên kết chia sẻ lúc này.');
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/45 px-4 pt-12 pb-6 backdrop-blur-[2px] sm:pt-20"
          role="dialog"
          aria-modal="true"
          aria-label="Omnibox Biến Mọi Bài Toán Thành Phòng Lab 3D"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !loading && !extracting) {
              onClose();
            }
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex max-h-[84vh] w-full max-w-[680px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Header + Tabs */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-4 py-3 sm:px-5">
              <div className="flex min-w-0 items-center gap-1 rounded-lg bg-slate-200/70 p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('create');
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    tab === 'create'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                  <span>Tạo Lab 3D mới</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('library');
                    setError(null);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    tab === 'library'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5 text-slate-600" />
                  <span>Thư viện của tôi</span>
                  <span className="rounded-full bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-slate-700">
                    {savedLabs.length}
                  </span>
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500 sm:inline">
                  ESC
                </kbd>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng hộp thoại"
                  className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {tab === 'create' ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-3 transition-colors focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100">
                    <div className="flex items-start gap-2.5">
                      <Search className="mt-1 h-4 w-4 shrink-0 text-slate-400" />
                      <textarea
                        ref={textareaRef}
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onPaste={handlePaste}
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !loading) {
                            e.preventDefault();
                            void handleGenerate();
                          }
                        }}
                        rows={4}
                        disabled={loading || extracting}
                        placeholder="Dán đề thi, gõ bất kỳ bài toán, hoặc Ctrl+V dán ảnh tờ đề giấy…&#10;Ví dụ: Tìm cực tiểu f(x,y) = x² + y² với ràng buộc x + y = c, hoặc cho ma trận A 3×3 bất kỳ."
                        className="w-full resize-none bg-transparent text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
                      />
                    </div>

                    {attachedImage && (
                      <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <img
                            src={attachedImage.previewUrl}
                            alt="Ảnh đề bài đã đính kèm"
                            className="h-12 w-12 shrink-0 rounded-md border border-slate-200 object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-800">
                              {attachedImage.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              Bước 1: AI chỉ đọc &amp; trích xuất đề (không giải), để bạn kiểm tra trước khi dựng 3D
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAttachedImage(null);
                            setExtraction(null);
                            setEditedRawText('');
                          }}
                          disabled={loading || extracting}
                          aria-label="Gỡ ảnh"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={loading || extracting}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <Camera className="h-3.5 w-3.5 text-slate-500" />
                          <span>Chụp / Tải ảnh đề</span>
                        </button>
                        <button
                          type="button"
                          disabled={loading || extracting || (!prompt.trim() && !attachedImage)}
                          onClick={() => void handleExtract()}
                          title="Trích xuất thuần túy sang JSON (không giải bài) để rà soát độ chính xác"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-800 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          <ScanText className="h-3.5 w-3.5 text-blue-600" />
                          <span>Đọc &amp; kiểm tra đề</span>
                        </button>
                        <span className="hidden items-center gap-1 text-[11px] text-slate-400 md:inline-flex">
                          <ImageIcon className="h-3 w-3" />
                          <span>Ctrl+V dán ảnh</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {loading || extracting ? (
                          <button
                            type="button"
                            onClick={handleCancel}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Hủy
                          </button>
                        ) : (
                          <span className="hidden text-[11px] text-slate-400 sm:inline">
                            Ctrl+Enter
                          </span>
                        )}
                        <button
                          type="button"
                          disabled={loading || extracting}
                          onClick={() => void handleGenerate()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-75 whitespace-nowrap"
                        >
                          {extracting ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              <span>Đang đọc đề...</span>
                            </>
                          ) : loading ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              <span>Đang dựng Lab 3D...</span>
                            </>
                          ) : attachedImage && !extraction ? (
                            <>
                              <ScanText className="h-3.5 w-3.5 text-sky-300" />
                              <span>Đọc đề trước khi dựng</span>
                            </>
                          ) : (
                            <>
                              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                              <span>Biến thành Lab 3D</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
                      <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 select-none">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={doubleVerify}
                          disabled={loading || extracting}
                          onClick={() => setDoubleVerify((v) => !v)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
                            doubleVerify ? 'bg-teal-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                              doubleVerify ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                        <ShieldCheck
                          className={`h-3.5 w-3.5 shrink-0 ${doubleVerify ? 'text-teal-600' : 'text-slate-400'}`}
                        />
                        <span className={doubleVerify ? 'font-medium text-teal-900' : 'text-slate-600'}>
                          Xác thực kép bằng AI (chậm hơn ~10s, chính xác hơn)
                        </span>
                      </label>
                    </div>
                  </div>

                  {xstkMatch && !loading && !extracting && (
                    <div className="space-y-2.5 rounded-xl border border-violet-200 bg-violet-50/55 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="shrink-0 rounded bg-[#7C3AED] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                            {xstkMatch.moduleCode}
                          </span>
                          <span className="truncate text-xs font-semibold text-slate-900">
                            {xstkMatch.title}
                          </span>
                        </div>
                        {onJumpToModule && (
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToModule(xstkMatch.moduleId, xstkMatch.params);
                              onClose();
                            }}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-violet-700"
                          >
                            <span>Mở mô phỏng 3D</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <ol className="space-y-1 text-xs leading-relaxed text-slate-700">
                        {xstkMatch.steps.map((step, idx) => (
                          <li key={idx} className="flex gap-1.5">
                            <span className="shrink-0 font-mono text-[11px] font-semibold text-[#7C3AED]">
                              {idx + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                      <div className="rounded-lg border border-violet-200/80 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900">
                        {xstkMatch.finalAnswer}
                      </div>
                    </div>
                  )}

                  {extracting && (
                    <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3.5" role="status" aria-label="Đang trích xuất đề bài">
                      <div className="flex items-center gap-2 text-xs font-medium text-blue-900">
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-700" />
                        <span>
                          Đang trích xuất đề bài thuần túy (không giải, không suy diễn) và kiểm tra phần mờ/chữ khó đọc…
                        </span>
                      </div>
                      <div className="animate-pulse space-y-2">
                        <div className="flex gap-2">
                          <div className="h-4 w-24 rounded bg-blue-200/60" />
                          <div className="h-4 w-16 rounded bg-blue-100/80" />
                        </div>
                        <div className="h-14 w-full rounded-lg bg-white/80" />
                        <div className="h-3 w-2/3 rounded bg-blue-200/50" />
                      </div>
                    </div>
                  )}

                  {loading && (
                    <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3.5" role="status" aria-label="Đang dựng phòng Lab 3D">
                      <div className="flex items-center gap-2 text-xs font-medium text-blue-900">
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-700" />
                        <span>
                          {doubleVerify
                            ? 'Đang chạy kiểm chứng 3 bước: Extractor (đọc đề) → Solver (giải & dựng 3D) → Critic (tự giải độc lập & đối chiếu)…'
                            : 'Đang đọc đề toán, thiết kế thanh trượt tham số, dựng hình 3D và lời giải KaTeX từng bước…'}
                        </span>
                      </div>
                      <div className="animate-pulse space-y-2">
                        <div className="h-4 w-1/2 rounded bg-blue-200/60" />
                        <div className="h-24 w-full rounded-lg bg-white/80" />
                        <div className="grid grid-cols-2 gap-2">
                          <div className="h-7 rounded bg-blue-100/80" />
                          <div className="h-7 rounded bg-blue-100/80" />
                        </div>
                      </div>
                    </div>
                  )}

                  {needsReview && !loading && !extracting && (
                    <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3.5 py-3 text-xs text-amber-900">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                        <span>Đề bài cần rà soát lại trước khi AI tự giải</span>
                      </p>
                      <ul className="list-disc space-y-0.5 pl-5 text-[11px] text-amber-800">
                        {needsReview.reasons.map((item, idx) => (
                          <li key={`${idx}-${item}`}>{item}</li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setNeedsReview(null)}
                          className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100/60"
                        >
                          Sửa lại đề
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const fallbackLab = needsReview.lab;
                            setNeedsReview(null);
                            onOpenCustomLab(fallbackLab, true);
                            onClose();
                          }}
                          className="rounded-lg bg-amber-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-800"
                        >
                          Mở mẫu tham khảo
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Step 1 Extraction Review Card */}
                  {extraction && !loading && !extracting && (
                    <div
                      className={`space-y-3 rounded-xl border p-3.5 ${
                        extraction.needs_human_review || extraction.confidence < 0.6
                          ? 'border-rose-200 bg-rose-50/50'
                          : extraction.ambiguous_parts.length > 0
                            ? 'border-amber-200 bg-amber-50/50'
                            : 'border-teal-200 bg-teal-50/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                            {getExtractedTopicLabel(extraction.topic)}
                          </span>
                          {extraction.subtopic && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700">
                              {extraction.subtopic}
                            </span>
                          )}
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                              extraction.confidence >= 0.8
                                ? 'bg-teal-100 text-teal-800'
                                : extraction.confidence >= 0.6
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            Độ tin cậy: {Math.round(extraction.confidence * 100)}%
                          </span>
                          {(extraction.needs_human_review || extraction.confidence < 0.6) && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                              <AlertTriangle className="h-3 w-3" />
                              <span>Cần rà soát lại</span>
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowRawJson((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Code2 className="h-3 w-3" />
                          <span>{showRawJson ? 'Ẩn JSON' : 'Xem JSON'}</span>
                        </button>
                      </div>

                      {(extraction.needs_human_review ||
                        extraction.confidence < 0.6 ||
                        extraction.ambiguous_parts.length > 0) && (
                        <div className="rounded-lg border border-amber-200 bg-white/90 px-3 py-2 text-xs text-slate-800">
                          <p className="flex items-center gap-1.5 font-semibold text-amber-800">
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                            <span>
                              {extraction.confidence < 0.6
                                ? 'Độ tin cậy thấp (< 60%) — vui lòng đối chiếu lại đề bài trước khi dựng 3D:'
                                : 'Một số phần trong đề chưa thật rõ ràng:'}
                            </span>
                          </p>
                          {extraction.ambiguous_parts.length > 0 && (
                            <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[11px] text-slate-700">
                              {extraction.ambiguous_parts.map((part, idx) => (
                                <li key={`${idx}-${part}`}>{part}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                          Đề bài đã trích xuất (bạn có thể sửa trực tiếp nếu đọc nhầm):
                        </label>
                        <textarea
                          value={editedRawText}
                          onChange={(e) => setEditedRawText(e.target.value)}
                          rows={3}
                          className="w-full resize-y rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs leading-relaxed text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
                        />
                      </div>

                      {Object.keys(extraction.given_values).length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-slate-600">Dữ kiện:</span>
                          {Object.entries(extraction.given_values).map(([k, v]) => (
                            <span
                              key={k}
                              className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-800"
                            >
                              {k} = {v}
                            </span>
                          ))}
                        </div>
                      )}

                      {extraction.question_asked && (
                        <p className="text-xs text-slate-700">
                          <span className="font-semibold text-slate-800">Yêu cầu: </span>
                          {extraction.question_asked}
                        </p>
                      )}

                      {showRawJson && (
                        <pre className="max-h-48 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                          {JSON.stringify(
                            {
                              ...extraction,
                              raw_problem_text: editedRawText,
                            },
                            null,
                            2,
                          )}
                        </pre>
                      )}

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setExtraction(null);
                            setSolution(null);
                            setSolverBlocked(null);
                            setEditedRawText('');
                            setShowRawJson(false);
                            setShowSolverJson(false);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                        >
                          Bỏ qua / Quét lại
                        </button>
                        <button
                          type="button"
                          disabled={solving || loading}
                          onClick={() => void handleSolve()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 disabled:opacity-60"
                        >
                          {solving ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              <span>Đang giải...</span>
                            </>
                          ) : (
                            <>
                              <Calculator className="h-3.5 w-3.5" />
                              <span>Giải từng bước (Solver)</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={solving || loading}
                          onClick={() => void handleGenerate(undefined, true)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                          <span>Xác nhận &amp; Dựng Lab 3D</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {solving && (
                    <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/50 p-3.5" role="status" aria-label="Đang giải bài toán từng bước">
                      <div className="flex items-center gap-2 text-xs font-medium text-blue-900">
                        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-700" />
                        <span>
                          Solver đang giải từng bước tường minh từ dữ liệu trích xuất và ánh xạ tham số cảnh 3D…
                        </span>
                      </div>
                      <div className="animate-pulse space-y-2">
                        <div className="h-12 w-full rounded-lg bg-white/80" />
                        <div className="h-12 w-full rounded-lg bg-white/80" />
                        <div className="h-9 w-2/3 rounded-lg bg-blue-100/80" />
                      </div>
                    </div>
                  )}

                  {solverBlocked && !solving && (
                    <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-900">
                      <p className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                        <span>Solver đã dừng giải (`insufficient_data`) để tránh đoán mò</span>
                      </p>
                      <p className="text-[11px] leading-relaxed text-rose-800">
                        {solverBlocked.reason}
                      </p>
                      <pre className="overflow-auto rounded-lg border border-rose-200/80 bg-white/80 p-2 font-mono text-[10px] text-rose-900">
                        {JSON.stringify(solverBlocked, null, 2)}
                      </pre>
                    </div>
                  )}

                  {solution && !solving && (
                    <div className="space-y-3 rounded-xl border border-blue-200 bg-white p-3.5 shadow-2xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
                            <Calculator className="h-3 w-3" />
                            <span>Lời giải từng bước (Solver)</span>
                          </span>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700">
                            {solution.scene_3d_params.scene_type}
                          </span>
                          <span className="rounded-md bg-teal-50 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-teal-800">
                            Tự tin: {Math.round(solution.self_reported_confidence * 100)}%
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowSolverJson((v) => !v)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                        >
                          <Code2 className="h-3 w-3" />
                          <span>{showSolverJson ? 'Ẩn JSON' : 'Xem JSON'}</span>
                        </button>
                      </div>

                      <ol className="space-y-2">
                        {solution.solution_steps.map((step) => (
                          <li
                            key={step.step_number}
                            className="rounded-lg border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs"
                          >
                            <p className="font-medium text-slate-800">
                              <span className="mr-1.5 font-mono text-[11px] font-semibold text-blue-700">
                                Bước {step.step_number}:
                              </span>
                              {step.explanation}
                            </p>
                            {step.expression_latex && (
                              <div className="mt-1.5 overflow-x-auto text-slate-900">
                                <MathFormula latex={step.expression_latex} display />
                              </div>
                            )}
                          </li>
                        ))}
                      </ol>

                      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-teal-200 bg-teal-50/60 px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-teal-800">
                            Kết quả cuối
                          </p>
                          <div className="mt-0.5 text-sm font-semibold text-slate-900">
                            {solution.final_answer.latex ? (
                              <MathFormula latex={solution.final_answer.latex} />
                            ) : (
                              solution.final_answer.value
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={critiquing}
                            onClick={() => void handleCritic()}
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-800 transition-colors hover:bg-violet-100 disabled:opacity-60"
                          >
                            {critiquing ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                <span>Đang kiểm chứng mù...</span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>Kiểm chứng độc lập (Critic)</span>
                              </>
                            )}
                          </button>
                          {onOpenSolvedScene && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenSolvedScene(solution.scene_3d_params);
                                onClose();
                              }}
                              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                            >
                              <span>Mở cảnh 3D ({solution.scene_3d_params.scene_type})</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {showSolverJson && (
                        <pre className="max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                          {JSON.stringify(solution, null, 2)}
                        </pre>
                      )}

                      {critiquing && (
                        <div className="space-y-2.5 rounded-lg border border-blue-200 bg-blue-50/50 p-3" role="status" aria-label="Đang kiểm chứng độc lập">
                          <div className="flex items-center gap-2 text-xs font-medium text-blue-900">
                            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-700" />
                            <span>
                              Bước 1: Critic đang tự giải độc lập từ đề bài gốc trước khi đối chiếu với lời giải Solver…
                            </span>
                          </div>
                          <div className="animate-pulse grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="h-12 rounded-lg bg-white/80" />
                            <div className="h-12 rounded-lg bg-white/80" />
                          </div>
                        </div>
                      )}

                      {critic && !critiquing && (
                        <div
                          className={`space-y-2.5 rounded-xl border p-3 ${
                            critic.verdict === 'approved'
                              ? 'border-teal-200 bg-teal-50/55'
                              : critic.verdict === 'flagged_for_review'
                                ? 'border-amber-200 bg-amber-50/60'
                                : 'border-rose-200 bg-rose-50/60'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {critic.verdict === 'approved' ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-teal-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                  <ShieldCheck className="h-3 w-3" />
                                  <span>Đã duyệt (approved)</span>
                                </span>
                              ) : critic.verdict === 'flagged_for_review' ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                  <ShieldAlert className="h-3 w-3" />
                                  <span>Cần rà soát (flagged_for_review)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                  <ShieldX className="h-3 w-3" />
                                  <span>Lệch đáp án (rejected)</span>
                                </span>
                              )}
                              <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-700 border border-slate-200">
                                {critic.match ? 'Khớp kết quả' : 'Không khớp'}
                              </span>
                              <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-slate-700 border border-slate-200">
                                Tin cậy: {Math.round(critic.confidence_in_verdict * 100)}%
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setShowCriticJson((v) => !v)}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                            >
                              <Code2 className="h-3 w-3" />
                              <span>{showCriticJson ? 'Ẩn JSON' : 'Xem JSON'}</span>
                            </button>
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs">
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                Critic tự giải mù (Bước 1)
                              </p>
                              <p className="mt-1 font-mono text-xs font-semibold text-slate-900 break-words">
                                {critic.my_independent_answer}
                              </p>
                            </div>
                            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs">
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                Đáp án Solver (Bước 2)
                              </p>
                              <p className="mt-1 font-mono text-xs font-semibold text-slate-900 break-words">
                                {critic.solver_answer}
                              </p>
                            </div>
                          </div>

                          {critic.discrepancy_detail && (
                            <p className="text-xs leading-relaxed text-slate-700">
                              <span className="font-semibold text-slate-900">Nhận xét chấm bài: </span>
                              {critic.discrepancy_detail}
                            </p>
                          )}

                          {showCriticJson && (
                            <pre className="max-h-48 overflow-auto rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                              {JSON.stringify(critic, null, 2)}
                            </pre>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {error && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Quick sample chips */}
                  <div>
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      Thử nhanh một bài toán bất kỳ
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {OMNIBOX_SAMPLE_PROMPTS.map((sample) => (
                        <button
                          key={sample.id}
                          type="button"
                          disabled={loading || extracting}
                          onClick={() => void handleGenerate(sample.prompt)}
                          className="group flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition-all hover:border-blue-300 hover:bg-blue-50/40 disabled:opacity-50"
                        >
                          <span className="text-xs font-semibold text-slate-900 group-hover:text-blue-800">
                            {sample.label}
                          </span>
                          <span className="mt-0.5 font-mono text-[11px] text-slate-500">
                            {sample.shortDesc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {error && (
                    <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>{error}</span>
                    </div>
                  )}

                  {savedLabs.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
                      <Bookmark className="h-8 w-8 text-slate-300" />
                      <h3 className="mt-3 font-display text-sm font-semibold text-slate-900">
                        Thư viện của bạn chưa có Lab 3D tự tạo
                      </h3>
                      <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                        Dán bất kỳ bài tập nào ở tab Tạo Lab 3D mới — mỗi mô hình bạn tạo sẽ tự lưu lại tại đây để mở lại hoặc tạo link/QR phát cho cả lớp.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab('create')}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                        <span>Tạo Lab đầu tiên</span>
                      </button>
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {savedLabs.map((lab) => (
                        <li
                          key={lab.id}
                          className="rounded-xl border border-slate-200 bg-white p-3.5 transition-colors hover:border-slate-300"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${getTopicBadgeClass(lab.topic)}`}
                                >
                                  {getTopicLabel(lab.topic)}
                                </span>
                                {lab.createdAt > 0 && (
                                  <span className="text-[11px] text-slate-400">
                                    {formatRelativeDate(lab.createdAt)}
                                  </span>
                                )}
                              </div>
                              <h4 className="mt-1.5 truncate font-display text-sm font-semibold text-slate-900">
                                {lab.title}
                              </h4>
                              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                                {lab.summary}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                onOpenCustomLab(lab, false);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                            >
                              <span>Mở Lab 3D</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleCopyShareLink(lab)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                              >
                                {copiedLabId === lab.id ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-teal-600" />
                                    <span className="text-teal-700">Đã copy</span>
                                  </>
                                ) : (
                                  <>
                                    <QrCode className="h-3.5 w-3.5 text-slate-500" />
                                    <span>Copy link</span>
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteLab(lab.id)}
                                aria-label={`Xóa ${lab.title}`}
                                className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
