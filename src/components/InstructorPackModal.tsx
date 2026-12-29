import { Fragment, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  FileUp,
  Layers,
  Loader2,
  Play,
  Presentation,
  Radio,
  Sparkles,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MODULE_MAP } from '../data/curriculum';
import { MathFormula } from './MathFormula';
import type {
  InstructorLecturePack,
  InstructorPreset,
  InstructorQuizItem,
  StoryboardStep,
} from '../types/instructor';
import type { ModuleId } from '../types/math';

interface InstructorPackModalProps {
  open: boolean;
  currentModuleId: ModuleId;
  pack: InstructorLecturePack | null;
  onPackGenerated: (pack: InstructorLecturePack) => void;
  onApplyPreset: (preset: InstructorPreset) => void;
  onLaunchLivePoll: (quizItem: InstructorQuizItem, remediationPreset?: InstructorPreset) => void;
  onPinStoryboard?: (steps: StoryboardStep[]) => void;
  initialPdf?: { url: string; name: string; topicFocus?: string } | null;
  onConsumeInitialPdf?: () => void;
  onClose: () => void;
}

type PackTab = 'presets' | 'quiz' | 'script';

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const SAMPLE_PDF_URL = '/assets/aistudio/D9244_c73909d1.pdf';

function renderMathText(text: string) {
  const parts = text.split(/(\$[^$\n]+\$|\*\*[^*\n]+\*\*)/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      return <MathFormula key={idx} latex={part.slice(1, -1).trim()} className="mx-0.5" />;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function InstructorPackModal({
  open,
  currentModuleId,
  pack,
  onPackGenerated,
  onApplyPreset,
  onLaunchLivePoll,
  onPinStoryboard,
  initialPdf,
  onConsumeInitialPdf,
  onClose,
}: InstructorPackModalProps) {
  const [text, setText] = useState('');
  const [topicFocus, setTopicFocus] = useState('');
  const [pdfMeta, setPdfMeta] = useState<{
    name: string;
    sizeLabel: string;
    data: string;
  } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isLoadingSample, setIsLoadingSample] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PackTab>('presets');
  const [revealedQuizIds, setRevealedQuizIds] = useState<string[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Chỉ hỗ trợ tệp slide / giáo trình định dạng PDF.');
      return;
    }
    if (file.size > MAX_PDF_BYTES) {
      setError('Dung lượng tệp PDF vượt quá 10 MB. Vui lòng chọn tệp nhẹ hơn.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (!(reader.result instanceof ArrayBuffer)) {
        setError('Không thể đọc tệp PDF. Vui lòng thử lại.');
        return;
      }
      const data = arrayBufferToBase64(reader.result);
      setPdfMeta({
        name: file.name,
        sizeLabel: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        data,
      });
    };
    reader.onerror = () => setError('Không thể đọc tệp PDF.');
    reader.readAsArrayBuffer(file);
  };

  const handleLoadSamplePdf = async () => {
    setError(null);
    setIsLoadingSample(true);
    try {
      const res = await fetch(SAMPLE_PDF_URL);
      if (!res.ok) {
        setError('Không tìm thấy tệp PDF mẫu trong hệ thống.');
        return;
      }
      const buf = await res.arrayBuffer();
      setPdfMeta({
        name: 'Giáo trình Đại số tuyến tính (ĐH Thủy lợi).pdf',
        sizeLabel: `${(buf.byteLength / (1024 * 1024)).toFixed(1)} MB`,
        data: arrayBufferToBase64(buf),
      });
      if (!topicFocus.trim()) {
        setTopicFocus('Bài 3: Định thức và ý nghĩa hình học không gian');
      }
    } catch {
      setError('Lỗi khi tải giáo trình PDF mẫu.');
    } finally {
      setIsLoadingSample(false);
    }
  };

  useEffect(() => {
    if (!open || !initialPdf) return;
    let cancelled = false;
    setError(null);
    setIsLoadingSample(true);
    fetch(initialPdf.url)
      .then((res) => {
        if (!res.ok) throw new Error('not found');
        return res.arrayBuffer();
      })
      .then((buf) => {
        if (cancelled) return;
        setPdfMeta({
          name: initialPdf.name,
          sizeLabel: `${(buf.byteLength / (1024 * 1024)).toFixed(1)} MB`,
          data: arrayBufferToBase64(buf),
        });
        if (initialPdf.topicFocus) setTopicFocus(initialPdf.topicFocus);
        onConsumeInitialPdf?.();
      })
      .catch(() => {
        if (!cancelled) setError('Không thể tải slide PDF gốc vào Soạn bài AI.');
      })
      .finally(() => {
        if (!cancelled) setIsLoadingSample(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, initialPdf, onConsumeInitialPdf]);

  const handleGenerate = async () => {
    if (isGenerating) return;
    if (!text.trim() && !pdfMeta) {
      setError('Hãy dán đoạn giáo trình hoặc tải tệp PDF trước khi tạo gói bài giảng.');
      return;
    }
    setError(null);
    setIsGenerating(true);
    try {
      const res = await fetch('/api/instructor/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.trim(),
          topicFocus: topicFocus.trim(),
          currentModuleId,
          pdf: pdfMeta
            ? { mimeType: 'application/pdf', data: pdfMeta.data, name: pdfMeta.name }
            : undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        pack?: InstructorLecturePack;
        error?: string;
      };
      if (!res.ok || !data.pack) {
        setError(data.error || 'Không thể tạo gói bài giảng. Vui lòng thử lại.');
        return;
      }
      onPackGenerated(data.pack);
      setRevealedQuizIds([]);
      setActiveTab('presets');
    } catch {
      setError('Mất kết nối tới máy chủ. Vui lòng kiểm tra và thử lại.');
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleReveal = (id: string) => {
    setRevealedQuizIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.button
            type="button"
            aria-label="Đóng trình soạn gói bài giảng"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Gói bài giảng & Quiz từ giáo trình bằng AI"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-sky-300">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Trợ lý soạn bài giảng & Quiz từ giáo trình
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Dán đoạn giáo trình hoặc tải PDF slide → xuất ngay Preset 3D, 5 câu trắc nghiệm kèm bẫy sai và kịch bản dẫn giảng 3–5 phút.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[360px_1fr]">
              {/* Left Input Panel */}
              <div className="studio-scroll flex flex-col gap-4 overflow-y-auto border-b border-slate-200 bg-slate-50/70 p-5 lg:border-r lg:border-b-0">
                <div>
                  <label
                    htmlFor="instructor-topic-focus"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    Trọng tâm bài giảng (tùy chọn)
                  </label>
                  <input
                    id="instructor-topic-focus"
                    type="text"
                    value={topicFocus}
                    onChange={(e) => setTopicFocus(e.target.value)}
                    placeholder="VD: Bài 3 Định thức, Bài 10 Giá trị riêng..."
                    maxLength={240}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800">Tệp slide / PDF giáo trình</span>
                    <button
                      type="button"
                      disabled={isLoadingSample || isGenerating}
                      onClick={() => void handleLoadSamplePdf()}
                      className="text-[11px] font-semibold text-blue-700 hover:underline disabled:opacity-50"
                    >
                      {isLoadingSample ? 'Đang nạp...' : 'Dùng PDF ĐH Thủy lợi'}
                    </button>
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      handleFileChange(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />

                  {pdfMeta ? (
                    <div className="mt-1.5 flex items-center gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 p-2.5">
                      <FileText className="h-5 w-5 shrink-0 text-blue-700" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {pdfMeta.name}
                        </p>
                        <p className="text-[10px] text-blue-700">{pdfMeta.sizeLabel} · Sẵn sàng phân tích</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPdfMeta(null)}
                        aria-label="Xóa tệp PDF"
                        className="rounded p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-1.5 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-3 text-xs font-medium text-slate-600 transition-colors hover:border-slate-400 hover:text-slate-900"
                    >
                      <FileUp className="h-4 w-4 text-slate-400" />
                      <span>Tải tệp PDF bài giảng (≤ 10 MB)</span>
                    </button>
                  )}
                </div>

                <div className="flex flex-1 flex-col">
                  <label
                    htmlFor="instructor-syllabus-text"
                    className="block text-xs font-semibold text-slate-800"
                  >
                    Hoặc dán đoạn nội dung giáo trình
                  </label>
                  <textarea
                    id="instructor-syllabus-text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Dán định nghĩa, định lý, ví dụ hoặc dàn ý chương bạn sắp giảng..."
                    maxLength={16000}
                    className="mt-1.5 min-h-[140px] flex-1 resize-none rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-900 outline-none focus:border-slate-400"
                  />
                </div>

                {error && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isGenerating || (!text.trim() && !pdfMeta)}
                  onClick={() => void handleGenerate()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-3 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Đang phân tích giáo trình...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-sky-300" />
                      <span>Tạo gói bài giảng & Quiz 3D</span>
                    </>
                  )}
                </button>
              </div>

              {/* Right Generated Pack Panel */}
              <div className="flex min-h-0 flex-col bg-white">
                {isGenerating && !pack ? (
                  <div className="flex-1 animate-pulse space-y-5 p-6" role="status" aria-label="Đang tạo gói bài giảng">
                    <div className="space-y-2 border-b border-slate-100 pb-4">
                      <div className="h-5 w-2/3 rounded bg-slate-200/80" />
                      <div className="h-3.5 w-11/12 rounded bg-slate-200/60" />
                    </div>
                    <div className="space-y-2.5">
                      <div className="h-3 w-32 rounded bg-slate-200/70" />
                      <div className="h-16 w-full rounded-xl bg-slate-100" />
                      <div className="h-16 w-full rounded-xl bg-slate-100" />
                    </div>
                    <div className="space-y-2.5">
                      <div className="h-3 w-40 rounded bg-slate-200/70" />
                      <div className="h-24 w-full rounded-xl bg-slate-100" />
                    </div>
                    <p className="text-center text-xs text-slate-500">
                      Đang phân tích giáo trình để xây dựng kịch bản 3D và câu hỏi kiểm tra…
                    </p>
                  </div>
                ) : !pack ? (
                  <div className="flex flex-1 flex-col items-center justify-center p-10 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 font-display text-sm font-bold text-slate-900">
                      Chưa có gói bài giảng nào
                    </h3>
                    <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-slate-500">
                      Chọn <strong>&ldquo;Dùng PDF ĐH Thủy lợi&rdquo;</strong> hoặc dán đoạn giáo trình ở cột bên trái để tạo kịch bản, preset 3D và 5 câu trắc nghiệm kèm phân tích bẫy sai.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="border-b border-slate-200 px-6 py-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {pack.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-600">{pack.topicSummary}</p>
                        </div>
                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">
                            <Clock className="h-3.5 w-3.5" />
                            <span>~{pack.estimatedMinutes} phút</span>
                          </span>
                          {onPinStoryboard && pack.presets.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                const steps: StoryboardStep[] = pack.presets
                                  .slice(0, 4)
                                  .map((preset, idx) => {
                                    const scriptSec = pack.lectureScript[idx];
                                    const linkedQuiz =
                                      pack.quiz.find((q) => q.remediationPresetIndex === idx) ??
                                      pack.quiz[idx];
                                    return {
                                      id: `sb-${preset.id}-${idx}`,
                                      title: preset.label,
                                      note:
                                        scriptSec?.talkingPoints ||
                                        preset.description ||
                                        '',
                                      moduleId: preset.moduleId,
                                      params: preset.params,
                                      customFormula: preset.customFormula,
                                      camera: preset.camera,
                                      playAnimation: preset.playAnimation,
                                      pollQuiz: linkedQuiz,
                                    };
                                  });
                                onPinStoryboard(steps);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                            >
                              <Presentation className="h-3.5 w-3.5 text-amber-300" />
                              <span>
                                Ghim vào Trình chiếu ({Math.min(4, pack.presets.length)} bước)
                              </span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 grid grid-cols-3 rounded-lg bg-slate-100 p-1">
                        {(
                          [
                            { id: 'presets', label: `Minh họa 3D (${pack.presets.length})`, Icon: Layers },
                            { id: 'quiz', label: `Trắc nghiệm (${pack.quiz.length})`, Icon: Radio },
                            { id: 'script', label: 'Kịch bản dẫn giảng', Icon: BookOpen },
                          ] as const
                        ).map(({ id, label, Icon }) => {
                          const active = activeTab === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setActiveTab(id)}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="studio-scroll flex-1 overflow-y-auto p-6">
                      {activeTab === 'presets' && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {pack.presets.map((preset) => {
                            const targetMod = MODULE_MAP[preset.moduleId];
                            return (
                              <div
                                key={preset.id}
                                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                              >
                                <div>
                                  <span className="font-mono text-[10px] font-semibold text-blue-700">
                                    Bài {targetMod?.code ?? preset.moduleId}
                                  </span>
                                  <h4 className="mt-1 font-display text-sm font-bold text-slate-900">
                                    {preset.label}
                                  </h4>
                                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                                    {renderMathText(preset.description)}
                                  </p>
                                  {preset.customFormula && (
                                    <p className="mt-2 rounded bg-white px-2 py-1 font-mono text-[11px] text-slate-800 border border-slate-200">
                                      f = {preset.customFormula}
                                    </p>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() => {
                                    onApplyPreset(preset);
                                    onClose();
                                  }}
                                  className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                                >
                                  <Play className="h-3.5 w-3.5" />
                                  <span>Chiếu minh họa 3D</span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {activeTab === 'quiz' && (
                        <div className="space-y-4">
                          {pack.quiz.map((q, idx) => {
                            const revealed = revealedQuizIds.includes(q.id);
                            const remPreset =
                              q.remediationPresetIndex !== undefined
                                ? pack.presets[q.remediationPresetIndex]
                                : undefined;
                            return (
                              <div
                                key={q.id}
                                className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <p className="text-sm font-semibold leading-snug text-slate-900">
                                    <span className="mr-2 font-mono text-xs text-blue-700">
                                      Câu {idx + 1}.
                                    </span>
                                    {renderMathText(q.question)}
                                  </p>
                                </div>

                                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                  {q.options.map((opt) => {
                                    const isCorrect = revealed && opt.id === q.correctId;
                                    return (
                                      <div
                                        key={opt.id}
                                        className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                                          isCorrect
                                            ? 'border-teal-300 bg-teal-50 font-medium text-teal-950'
                                            : 'border-slate-200 bg-slate-50/70 text-slate-700'
                                        }`}
                                      >
                                        <span className="font-mono font-bold uppercase text-slate-500">
                                          {opt.id}.
                                        </span>
                                        <span className="flex-1">{renderMathText(opt.label)}</span>
                                        {isCorrect && (
                                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>

                                <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-950">
                                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                                  <span>
                                    <strong>Bẫy sai phổ biến:</strong> {renderMathText(q.commonTrap)}
                                  </span>
                                </div>

                                {revealed && (
                                  <p className="mt-2 rounded-lg bg-teal-50/60 px-3 py-2 text-xs leading-relaxed text-teal-950 border border-teal-200/70">
                                    <strong>Giải thích:</strong> {renderMathText(q.explanation)}
                                  </p>
                                )}

                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onLaunchLivePoll(q, remPreset)}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800"
                                  >
                                    <Radio className="h-3.5 w-3.5" />
                                    <span>Phát Live Poll (QR)</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => toggleReveal(q.id)}
                                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                                  >
                                    {revealed ? 'Ẩn đáp án' : 'Xem đáp án'}
                                  </button>

                                  {remPreset && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onApplyPreset(remPreset);
                                        onClose();
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                    >
                                      <Play className="h-3 w-3" />
                                      <span>3D: {remPreset.label}</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {activeTab === 'script' && (
                        <div className="space-y-3">
                          {pack.lectureScript.map((sec, idx) => (
                            <div
                              key={`${sec.phase}-${idx}`}
                              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-display text-sm font-bold text-slate-900">
                                  {idx + 1}. {sec.phase}
                                </span>
                                <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 border border-slate-200">
                                  {sec.duration}
                                </span>
                              </div>
                              <p className="mt-2 text-[13px] leading-relaxed text-slate-700">
                                {renderMathText(sec.talkingPoints)}
                              </p>
                              {sec.actionHint && (
                                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-blue-700">
                                  <Play className="h-3 w-3 shrink-0" />
                                  <span>Thao tác gợi ý: {sec.actionHint}</span>
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
