import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Compass,
  ImagePlus,
  MessageSquareText,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { LabChatContext } from './LabWorkspace';
import { MathFormula } from './MathFormula';
import { MODULE_MAP } from '../data/curriculum';
import type { SceneActionPayload } from '../types/sceneActions';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
type AllowedImageMime = (typeof ALLOWED_IMAGE_TYPES)[number];
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

interface PendingImage {
  mimeType: AllowedImageMime;
  data: string;
  previewUrl: string;
  name: string;
}

interface FailedChatPayload {
  text: string;
  image: PendingImage | null;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imagePreview?: string;
  actions?: SceneActionPayload[];
}

interface MathChatbotProps {
  isLabView: boolean;
  context: LabChatContext | null;
  openSignal: { id: number; prompt?: string } | null;
  onSceneActions?: (actions: SceneActionPayload[]) => void;
}

function getActionChipLabels(action: SceneActionPayload): string[] {
  if (action.summary && action.summary.trim()) {
    return [action.summary.trim()];
  }
  const labels: string[] = [];
  if (action.moduleId && MODULE_MAP[action.moduleId]) {
    labels.push(`Chuyển tới ${MODULE_MAP[action.moduleId].code}`);
  }
  if (action.customFormula) {
    labels.push(`Vẽ f = ${action.customFormula}`);
  }
  if (action.params && Object.keys(action.params).length > 0) {
    const entries = Object.entries(action.params)
      .slice(0, 3)
      .map(([k, v]) => `${k}=${Number(v.toFixed(2))}`);
    labels.push(`Cập nhật ${entries.join(', ')}`);
  }
  if (action.camera) {
    const camName =
      action.camera === 'top'
        ? 'Trên xuống'
        : action.camera === 'front'
          ? 'Chính diện'
          : 'Mặc định';
    labels.push(`Góc nhìn: ${camName}`);
  }
  if (typeof action.playAnimation === 'boolean') {
    labels.push(action.playAnimation ? 'Bật hoạt ảnh' : 'Tạm dừng hoạt ảnh');
  }
  return labels;
}

function renderInlineSegments(text: string, keyPrefix: string) {
  // Split inline $...$, **bold**, and `code` safely into React elements
  const parts = text.split(/(\$[^$\n]+\$|\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;
    if (part.startsWith('$') && part.endsWith('$') && part.length > 2) {
      return <MathFormula key={key} latex={part.slice(1, -1).trim()} className="mx-0.5" />;
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
}

function RichMathText({ text }: { text: string }) {
  // Split display math $$...$$ blocks first so multi-line LaTeX renders cleanly
  const blocks = text.split(/(\$\$[\s\S]*?\$\$)/g);
  return (
    <div className="space-y-2 text-[13px] leading-[1.62] text-slate-700">
      {blocks.map((block, bIdx) => {
        if (!block) return null;
        if (block.startsWith('$$') && block.endsWith('$$') && block.length > 4) {
          return (
            <div
              key={`disp-${bIdx}`}
              className="overflow-x-auto rounded-lg border border-slate-200/80 bg-slate-50 px-3 py-2 text-slate-900"
            >
              <MathFormula latex={block.slice(2, -2).trim()} display />
            </div>
          );
        }

        const lines = block.split('\n');
        return (
          <div key={`txt-${bIdx}`} className="space-y-1.5">
            {lines.map((line, lIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return null;

              // Simple headings
              if (/^#{1,3}\s+/.test(trimmed)) {
                const heading = trimmed.replace(/^#{1,3}\s+/, '');
                return (
                  <p key={`h-${bIdx}-${lIdx}`} className="pt-1 font-semibold text-slate-900">
                    {renderInlineSegments(heading, `hi-${bIdx}-${lIdx}`)}
                  </p>
                );
              }

              // Bullet list item
              if (/^[-*•]\s+/.test(trimmed)) {
                const content = trimmed.replace(/^[-*•]\s+/, '');
                return (
                  <div key={`li-${bIdx}-${lIdx}`} className="flex gap-2 pl-1">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                    <p className="min-w-0 flex-1">
                      {renderInlineSegments(content, `lii-${bIdx}-${lIdx}`)}
                    </p>
                  </div>
                );
              }

              // Numbered item
              const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
              if (numMatch) {
                return (
                  <div key={`ol-${bIdx}-${lIdx}`} className="flex gap-2 pl-0.5">
                    <span className="font-mono text-[11px] font-semibold text-slate-500 mt-0.5 shrink-0">
                      {numMatch[1]}.
                    </span>
                    <p className="min-w-0 flex-1">
                      {renderInlineSegments(numMatch[2], `oli-${bIdx}-${lIdx}`)}
                    </p>
                  </div>
                );
              }

              return (
                <p key={`p-${bIdx}-${lIdx}`}>
                  {renderInlineSegments(trimmed, `pi-${bIdx}-${lIdx}`)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function MathChatbot({
  isLabView,
  context,
  openSignal,
  onSceneActions,
}: MathChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [socraticMode, setSocraticMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPayload, setLastFailedPayload] = useState<FailedChatPayload | null>(null);

  const listEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastSignalRef = useRef<number>(0);

  const handleImageSelect = useCallback((file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    if (!ALLOWED_IMAGE_TYPES.includes(file.type as AllowedImageMime)) {
      setError('Chỉ hỗ trợ ảnh định dạng PNG, JPEG hoặc WEBP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError('Kích thước ảnh vượt quá 4 MB. Vui lòng chọn ảnh nhẹ hơn.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      if (!result || commaIdx < 0) {
        setError('Không thể đọc tệp ảnh. Vui lòng thử ảnh khác.');
        return;
      }
      setPendingImage({
        mimeType: file.type as AllowedImageMime,
        data: result.slice(commaIdx + 1),
        previewUrl: result,
        name: file.name,
      });
    };
    reader.onerror = () => {
      setError('Không thể đọc tệp ảnh. Vui lòng thử lại.');
    };
    reader.readAsDataURL(file);
  }, []);

  const sendMessage = useCallback(
    async (rawText: string, overrideImage?: PendingImage | null) => {
      if (isLoading) return;
      const imageToSend = overrideImage !== undefined ? overrideImage : pendingImage;
      const trimmed = rawText.trim();
      if (!trimmed && !imageToSend) return;

      const text =
        trimmed ||
        'Hãy đọc đề bài trong ảnh, dựng mô hình 3D phù hợp và gợi ý cho mình theo hướng Socratic từng bước nhé.';

      setError(null);
      setLastFailedPayload(null);
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'user',
        text,
        imagePreview: imageToSend?.previewUrl,
      };
      const priorHistory = messages.slice(-12).map((m) => ({ role: m.role, text: m.text }));
      setMessages((prev) => [...prev, userMsg]);
      setDraft('');
      setPendingImage(null);
      setIsLoading(true);

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            history: priorHistory,
            socraticMode: socraticMode || Boolean(imageToSend),
            image: imageToSend
              ? {
                  mimeType: imageToSend.mimeType,
                  data: imageToSend.data,
                }
              : undefined,
            context: context
              ? {
                  moduleId: context.moduleId,
                  moduleTitle: context.moduleTitle,
                  subjectTitle: context.subjectTitle,
                  formula: context.formula,
                  metricsSummary: context.metricsSummary,
                }
              : undefined,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          actions?: SceneActionPayload[];
          error?: string;
        };
        if (!res.ok || !data.reply) {
          setError(data.error || 'Không thể nhận phản hồi từ trợ lý. Vui lòng thử lại.');
          setLastFailedPayload({ text, image: imageToSend });
          return;
        }

        const appliedActions = Array.isArray(data.actions) ? data.actions : [];
        if (appliedActions.length > 0) {
          onSceneActions?.(appliedActions);
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            role: 'assistant',
            text: data.reply!,
            actions: appliedActions.length > 0 ? appliedActions : undefined,
          },
        ]);
      } catch {
        setError('Mất kết nối mạng tới máy chủ. Vui lòng kiểm tra và thử lại.');
        setLastFailedPayload({ text, image: imageToSend });
      } finally {
        setIsLoading(false);
      }
    },
    [context, isLoading, messages, onSceneActions, pendingImage, socraticMode],
  );

  // Open drawer (and optionally send a prompt) when requested from LabWorkspace
  useEffect(() => {
    if (!openSignal || openSignal.id === lastSignalRef.current) return;
    lastSignalRef.current = openSignal.id;
    setIsOpen(true);
    if (openSignal.prompt && openSignal.prompt.trim()) {
      void sendMessage(openSignal.prompt, null);
    }
  }, [openSignal, sendMessage]);

  useEffect(() => {
    if (isOpen) {
      listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen, error]);

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => inputRef.current?.focus(), 180);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  const starterPrompts = context
    ? [
        'Cho mình xem khi định thức |A| = 0 thì không gian bị ép phẳng thế nào',
        `Giải thích trực quan ${context.moduleTitle} và chỉnh góc nhìn dễ quan sát`,
        'Vẽ giúp mình mặt yên ngựa z = x^2 - y^2 trên mô hình 3D',
      ]
    : [
        'Cho mình xem khi định thức |A| = 0 thì không gian bị ép phẳng thế nào',
        'Vẽ giúp mình mặt yên ngựa z = x^2 - y^2 trên mô hình 3D',
        'Làm sao hiểu nhanh tích phân Riemann bằng mô phỏng 3D?',
      ];

  return (
    <>
      {/* Floating launcher button */}
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            key="chat-launcher"
            type="button"
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={() => setIsOpen(true)}
            aria-label="Mở Trợ lý MathHelp"
            className={`fixed z-40 inline-flex items-center gap-2 rounded-full bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-slate-900/20 transition-colors hover:bg-slate-800 active:scale-[0.97] ${
              isLabView ? 'bottom-14 right-4' : 'bottom-6 right-6'
            }`}
          >
            <MessageSquareText className="h-4 w-4 text-sky-300" />
            <span>Hỏi trợ lý</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Slide-over drawer (solid white surface, no backdrop-blur over WebGL) */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.button
              type="button"
              aria-label="Đóng cửa sổ trợ lý"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setIsOpen(false)}
              className="flex-1 bg-slate-900/25"
            />

            <motion.aside
              role="dialog"
              aria-label="Trợ lý MathHelp"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="flex h-full w-full max-w-[420px] flex-col border-l border-slate-200 bg-white shadow-2xl"
            >
              {/* Header */}
              <div className="border-b border-slate-200 px-5 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-900 text-sky-300">
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                      <h2 className="font-display text-sm font-bold text-slate-900">
                        Trợ lý MathHelp
                      </h2>
                    </div>
                    {context ? (
                      <p className="mt-1 truncate text-[11px] text-slate-500" title={context.moduleTitle}>
                        Đang hỗ trợ: <span className="font-medium text-slate-700">{context.moduleTitle}</span>
                      </p>
                    ) : (
                      <p className="mt-1 text-[11px] text-slate-500">
                        Điều khiển 3D · Đọc ảnh đề bài · Hỏi đáp trực tiếp
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {messages.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setMessages([]);
                          setError(null);
                          setLastFailedPayload(null);
                          setPendingImage(null);
                        }}
                        title="Xóa cuộc trò chuyện"
                        aria-label="Xóa cuộc trò chuyện"
                        className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsOpen(false)}
                      aria-label="Đóng"
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Compact Socratic toggle bar */}
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5">
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                    <Compass className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                    <span>Gợi mở Socratic (không lộ đáp án ngay)</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={socraticMode}
                    onClick={() => setSocraticMode((prev) => !prev)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                      socraticMode ? 'bg-blue-700' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                        socraticMode ? 'translate-x-[18px]' : 'translate-x-[3px]'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Message area */}
              <div className="studio-scroll flex-1 overflow-y-auto px-5 py-4 space-y-4">
                {messages.length === 0 ? (
                  <div className="flex h-full flex-col justify-center py-4">
                    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                      <p className="font-display text-sm font-semibold text-slate-900">
                        Chào bạn! Cần mô phỏng phần nào hôm nay?
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                        Trợ lý có thể <strong className="font-medium text-slate-800">tự điều khiển khung 3D</strong>,
                        đổi tham số/công thức hoặc <strong className="font-medium text-slate-800">đọc ảnh đề bài</strong> trên vở
                        để vẽ hình và gợi ý từng bước.
                      </p>
                    </div>

                    <div className="mt-4 space-y-2">
                      <p className="text-[11px] font-medium text-slate-500">Thử nhanh lệnh điều khiển 3D</p>
                      {starterPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => void sendMessage(prompt, null)}
                          className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      {msg.role === 'user' ? (
                        <div className="max-w-[85%] space-y-2 rounded-2xl rounded-br-md bg-[#0F172A] px-3.5 py-2.5 text-[13px] leading-relaxed text-white">
                          {msg.imagePreview && (
                            <img
                              src={msg.imagePreview}
                              alt="Ảnh đề bài đính kèm"
                              className="max-h-44 w-full rounded-lg border border-white/15 object-contain bg-slate-800/60"
                            />
                          )}
                          <p className="whitespace-pre-wrap">{msg.text}</p>
                        </div>
                      ) : (
                        <div className="max-w-[94%] space-y-2">
                          {msg.actions && msg.actions.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {msg.actions.flatMap((action, aIdx) =>
                                getActionChipLabels(action).map((label, lIdx) => (
                                  <span
                                    key={`act-${msg.id}-${aIdx}-${lIdx}`}
                                    className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-800"
                                  >
                                    <SlidersHorizontal className="h-3 w-3 shrink-0" />
                                    <span>{label}</span>
                                  </span>
                                )),
                              )}
                            </div>
                          )}
                          <div className="rounded-2xl rounded-bl-md border border-slate-200 bg-white px-4 py-3 shadow-2xs">
                            <RichMathText text={msg.text} />
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                      <span className="flex gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
                      </span>
                      <span>Đang phân tích & điều khiển 3D...</span>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <div className="min-w-0 flex-1">
                        <p className="leading-relaxed">{error}</p>
                        {lastFailedPayload && (
                          <button
                            type="button"
                            onClick={() =>
                              void sendMessage(lastFailedPayload.text, lastFailedPayload.image)
                            }
                            className="mt-2 inline-flex items-center gap-1 rounded border border-rose-300 bg-white px-2 py-1 text-[11px] font-medium text-rose-800 hover:bg-rose-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Thử lại</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div ref={listEndRef} />
              </div>

              {/* Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendMessage(draft);
                }}
                className="border-t border-slate-200 bg-slate-50/70 p-3.5"
              >
                {pendingImage && (
                  <div className="mb-2 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-2">
                    <img
                      src={pendingImage.previewUrl}
                      alt={pendingImage.name}
                      className="h-11 w-11 shrink-0 rounded object-cover border border-slate-200"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-slate-800">
                        {pendingImage.name}
                      </p>
                      <p className="text-[10px] text-blue-700">
                        Tự bật gợi mở Socratic & trích xuất dựng 3D
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingImage(null)}
                      aria-label="Xóa ảnh đính kèm"
                      className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <div className="flex items-end gap-2 rounded-xl border border-slate-200 bg-white p-2 focus-within:border-slate-400">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      handleImageSelect(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isLoading}
                    title="Đính kèm ảnh đề bài (PNG, JPEG, WEBP ≤ 4 MB)"
                    aria-label="Đính kèm ảnh đề bài"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                  >
                    <ImagePlus className="h-4 w-4" />
                  </button>
                  <textarea
                    ref={inputRef}
                    rows={1}
                    maxLength={2000}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void sendMessage(draft);
                      }
                    }}
                    placeholder={
                      pendingImage
                        ? 'Thêm ghi chú về bài tập trong ảnh (không bắt buộc)...'
                        : 'Hỏi toán hoặc ra lệnh điều khiển 3D...'
                    }
                    className="max-h-28 min-h-[36px] flex-1 resize-none bg-transparent px-1 py-1.5 text-[13px] text-slate-900 outline-none placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={isLoading || (!draft.trim() && !pendingImage)}
                    aria-label="Gửi câu hỏi"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-white transition-all hover:bg-slate-800 active:scale-[0.96] disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1.5 text-center text-[10px] text-slate-400">
                  Enter để gửi · Đính kèm ảnh PNG/JPEG/WEBP (≤ 4 MB)
                </p>
              </form>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
