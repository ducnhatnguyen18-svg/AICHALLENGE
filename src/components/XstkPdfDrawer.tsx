import React, { useEffect, useState } from 'react';
import { ExternalLink, FileText, Sparkles, X } from 'lucide-react';
import { XSTK_SLIDES, type XstkSlideItem } from '../data/xstkSlides';

interface XstkPdfDrawerProps {
  open: boolean;
  onClose: () => void;
  initialSlideId?: string | null;
  onSendToAiLab?: (payload: { url: string; name: string; topicFocus?: string }) => void;
}

export const XstkPdfDrawer: React.FC<XstkPdfDrawerProps> = ({
  open,
  onClose,
  initialSlideId,
  onSendToAiLab,
}) => {
  const [selected, setSelected] = useState<XstkSlideItem>(XSTK_SLIDES[0]);

  useEffect(() => {
    if (!open) return;
    if (initialSlideId) {
      const found = XSTK_SLIDES.find((s) => s.id === initialSlideId);
      if (found) setSelected(found);
    }
  }, [open, initialSlideId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex h-[88vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-[#7C3AED]">
              <FileText className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">
                Kho 14 bài giảng gốc Xác suất &amp; Thống kê (PDF)
              </h2>
              <p className="text-[11px] text-slate-500">
                Bộ môn Toán – Trường ĐH Thủy lợi · Vũ Mạnh Tới
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: 2-column layout */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[290px_1fr]">
          {/* Slide list */}
          <div className="overflow-y-auto border-b border-slate-200 bg-slate-50/70 p-2.5 md:border-b-0 md:border-r">
            <div className="space-y-1">
              {XSTK_SLIDES.map((s) => {
                const active = s.id === selected.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelected(s)}
                    className={`w-full rounded-xl border px-3 py-2 text-left transition-colors ${
                      active
                        ? 'border-violet-300 bg-violet-50 text-slate-900'
                        : 'border-transparent bg-transparent text-slate-700 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`font-mono text-[11px] font-semibold ${
                          active ? 'text-[#7C3AED]' : 'text-slate-500'
                        }`}
                      >
                        {s.label} · Lab {s.mappedModuleCode}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {s.pages} tr.
                      </span>
                    </div>
                    <div className="mt-0.5 line-clamp-1 text-xs font-medium text-slate-800">
                      {s.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Inline PDF preview */}
          <div className="flex min-h-0 flex-col bg-slate-100">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5">
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-900">
                  {selected.label}: {selected.title}
                </div>
                <div className="truncate text-[11px] text-slate-500">
                  {selected.summary}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {onSendToAiLab && (
                  <button
                    type="button"
                    onClick={() => {
                      onSendToAiLab({
                        url: selected.pdfUrl,
                        name: `${selected.label} - ${selected.title}.pdf`,
                        topicFocus: `${selected.label}: ${selected.title}`,
                      });
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#6D28D9]"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Đưa vào Soạn bài AI
                  </button>
                )}
                <a
                  href={selected.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Mở tab mới
                </a>
              </div>
            </div>
            <iframe
              key={selected.pdfUrl}
              src={`${selected.pdfUrl}#view=FitH`}
              title={`${selected.label}: ${selected.title}`}
              className="h-full min-h-[300px] w-full flex-1 bg-slate-200"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
