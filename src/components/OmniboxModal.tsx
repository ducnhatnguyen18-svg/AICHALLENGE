import { useEffect, useRef, useState, type ClipboardEvent, type ChangeEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Camera,
  Check,
  Image as ImageIcon,
  Loader2,
  QrCode,
  Search,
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
import type { CustomLabSpec } from '../types/customLab';

interface OmniboxModalProps {
  open: boolean;
  initialTab?: 'create' | 'library';
  initialPrompt?: string;
  savedLabs: CustomLabSpec[];
  onClose: () => void;
  onOpenCustomLab: (lab: CustomLabSpec, autoSave?: boolean) => void;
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

export function OmniboxModal({
  open,
  initialTab = 'create',
  initialPrompt = '',
  savedLabs,
  onClose,
  onOpenCustomLab,
  onDeleteLab,
}: OmniboxModalProps) {
  const [tab, setTab] = useState<'create' | 'library'>(initialTab);
  const [prompt, setPrompt] = useState(initialPrompt);
  const [attachedImage, setAttachedImage] = useState<{
    data: string;
    mimeType: string;
    previewUrl: string;
    name: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedLabId, setCopiedLabId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!open) {
      abortRef.current?.abort();
      abortRef.current = null;
      setLoading(false);
      return;
    }
    setTab(initialTab);
    if (initialPrompt) {
      setPrompt(initialPrompt);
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
    setError(null);
  };

  const handleGenerate = async (overridePrompt?: string) => {
    const text = (overridePrompt ?? prompt).trim();
    if (!text && !attachedImage) {
      setError('Hãy nhập một bài toán, dán đề thi hoặc tải ảnh tờ đề giấy.');
      textareaRef.current?.focus();
      return;
    }
    if (overridePrompt) setPrompt(overridePrompt);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 32000);

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/custom-lab/generate', {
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
        lab?: CustomLabSpec;
        source?: 'ai' | 'template';
        error?: string;
      };

      if (!res.ok || !payload.lab) {
        setError(payload.error || 'Chưa thể dựng phòng Lab 3D cho bài toán này. Vui lòng thử lại.');
        return;
      }

      const generatedLab: CustomLabSpec = {
        ...payload.lab,
        source: payload.source ?? payload.lab.source ?? 'ai',
      };

      setPrompt('');
      setAttachedImage(null);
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
            if (e.target === e.currentTarget && !loading) {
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
                        disabled={loading}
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
                              AI sẽ đọc đề bài trong ảnh và dựng mô hình 3D tương ứng
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAttachedImage(null)}
                          disabled={loading}
                          aria-label="Gỡ ảnh"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <Camera className="h-3.5 w-3.5 text-slate-500" />
                          <span>Chụp / Tải ảnh đề</span>
                        </button>
                        <span className="hidden items-center gap-1 text-[11px] text-slate-400 sm:inline-flex">
                          <ImageIcon className="h-3 w-3" />
                          <span>Hỗ trợ Ctrl+V dán ảnh</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {loading ? (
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
                          disabled={loading}
                          onClick={() => void handleGenerate()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-1.5 text-xs font-semibold text-white transition-all hover:bg-slate-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-75 whitespace-nowrap"
                        >
                          {loading ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              <span>Đang dựng Lab 3D...</span>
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
                  </div>

                  {loading && (
                    <div className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-blue-900">
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-blue-700" />
                      <span>
                        Đang đọc đề toán, thiết kế thanh trượt tham số, dựng hình 3D và lời giải KaTeX từng bước…
                      </span>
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
                          disabled={loading}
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
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    <span className="text-emerald-700">Đã copy</span>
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
