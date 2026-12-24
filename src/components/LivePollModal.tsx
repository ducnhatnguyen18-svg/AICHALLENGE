import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Ghost,
  Loader2,
  Lock,
  Maximize2,
  Play,
  Radio,
  Sparkles,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MODULE_MAP } from '../data/curriculum';
import {
  buildLivePollUrl,
  getSavedQrBaseOrigin,
  isPrivateDevHost,
} from '../lib/sceneShare';
import type { LivePollSnapshot, PollDiagnosis } from '../types/instructor';
import type { ModuleId, ParamValues } from '../types/math';
import type { CameraPreset } from '../types/sceneActions';
import { QrCodeImage } from './QrCodeImage';

interface LivePollModalProps {
  open: boolean;
  poll: LivePollSnapshot | null;
  ownerToken: string | null;
  onPollUpdate: (poll: LivePollSnapshot) => void;
  onApplyRemediation: (rem: {
    moduleId: ModuleId;
    params?: ParamValues;
    customFormula?: string;
    camera?: CameraPreset;
    playAnimation?: boolean;
    ghostId?: string;
  }) => void;
  onClose: () => void;
}

export function LivePollModal({
  open,
  poll,
  ownerToken,
  onPollUpdate,
  onApplyRemediation,
  onClose,
}: LivePollModalProps) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [baseOrigin, setBaseOrigin] = useState<string>(() => getSavedQrBaseOrigin());
  const [diagnosis, setDiagnosis] = useState<PollDiagnosis | null>(null);
  const [diagnosing, setDiagnosing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    setZoomed(false);
    setBaseOrigin(getSavedQrBaseOrigin());
    setDiagnosis(null);
    setDiagnosing(false);
  }, [open, poll?.id]);

  // Auto-diagnose top wrong answer when instructor reveals answers
  useEffect(() => {
    if (!open || !poll?.id || !poll.revealAnswer || !ownerToken) {
      if (!poll?.revealAnswer) setDiagnosis(null);
      return;
    }
    let cancelled = false;
    setDiagnosing(true);
    fetch(`/api/polls/${encodeURIComponent(poll.id)}/diagnose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ownerToken }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { diagnosis?: PollDiagnosis } | null) => {
        if (!cancelled && data?.diagnosis) {
          setDiagnosis(data.diagnosis);
        }
      })
      .catch(() => {
        // Keep modal crisp without blocking error if network skips
      })
      .finally(() => {
        if (!cancelled) setDiagnosing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, poll?.id, poll?.revealAnswer, poll?.totalVotes, ownerToken]);

  const pollLink = useMemo(
    () => (poll ? buildLivePollUrl(poll.id, baseOrigin || undefined) : ''),
    [poll, baseOrigin],
  );
  const isDevLink = pollLink ? isPrivateDevHost(pollLink) : false;

  const handleCopyPollLink = async () => {
    if (!pollLink) return;
    try {
      await navigator.clipboard.writeText(pollLink);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = pollLink;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  // Poll live vote counts every 2 seconds while modal is open
  useEffect(() => {
    if (!open || !poll?.id) return;
    let cancelled = false;
    const pollId = poll.id;

    const tick = async () => {
      try {
        const res = await fetch(`/api/polls/${encodeURIComponent(pollId)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { poll?: LivePollSnapshot };
        if (!cancelled && data.poll) {
          onPollUpdate(data.poll);
        }
      } catch {
        // Silent transient network skip
      }
    };

    const timer = window.setInterval(() => void tick(), 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [open, poll?.id, onPollUpdate]);

  const sendControl = async (patch: { closed?: boolean; revealAnswer?: boolean }) => {
    if (!poll || !ownerToken || busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/polls/${encodeURIComponent(poll.id)}/control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownerToken, ...patch }),
      });
      const data = (await res.json()) as { poll?: LivePollSnapshot };
      if (res.ok && data.poll) {
        onPollUpdate(data.poll);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && poll && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-3 sm:items-center sm:p-4">
          <motion.button
            type="button"
            aria-label="Đóng bảng bình chọn"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/45"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Câu hỏi nhanh trực tiếp trên lớp"
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 my-auto grid max-h-[92vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl md:grid-cols-[290px_1fr]"
          >
            {/* Left QR column */}
            <div className="flex flex-col items-center justify-between border-b border-slate-200 bg-slate-50 p-4 sm:p-6 md:border-r md:border-b-0">
              <div className="w-full text-center">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-semibold text-rose-800">
                  <Radio className={`h-3.5 w-3.5 ${poll.closed ? '' : 'animate-pulse'}`} />
                  <span>{poll.closed ? 'Đã khóa bình chọn' : 'Đang mở bình chọn'}</span>
                </div>
                <p className="mt-3 text-xs font-medium text-slate-600">
                  Quét mã bằng điện thoại để trả lời ngay
                </p>
              </div>

              <button
                type="button"
                onClick={() => setZoomed(true)}
                title="Bấm để phóng to mã QR"
                className="group my-4 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs transition-transform hover:scale-[1.01]"
              >
                <QrCodeImage
                  value={pollLink}
                  alt="Mã QR tham gia câu hỏi nhanh"
                  className="h-44 w-44 rounded-md sm:h-56 sm:w-56"
                />
                <span className="mt-1 flex items-center justify-center gap-1 text-[10px] font-medium text-slate-500 group-hover:text-slate-800">
                  <Maximize2 className="h-3 w-3" />
                  <span>Phóng to QR</span>
                </span>
              </button>

              <div className="w-full space-y-2 text-center">
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Users className="h-4 w-4 text-blue-700" />
                  <span className="font-mono tabular-nums">{poll.totalVotes}</span>
                  <span className="font-normal text-slate-500">lượt trả lời</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyPollLink()}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
                  <span className="break-words">{copied ? 'Đã chép link bình chọn!' : `Sao chép link (#${poll.id})`}</span>
                </button>
                {isDevLink && (
                  <p className="rounded-md border border-amber-200 bg-amber-50 px-2 py-1.5 text-[10px] leading-snug text-amber-900">
                    Đang dùng link <strong>ais-dev</strong> riêng tư. Hãy xuất bản app hoặc đặt tên miền công khai trong nút Chia sẻ QR để điện thoại sinh viên truy cập được.
                  </p>
                )}
              </div>
            </div>

            {/* Right Question & Live Bars column */}
            <div className="flex min-w-0 flex-col p-4 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 break-words font-display text-base font-bold leading-snug text-slate-900 sm:text-lg">
                  {poll.question}
                </h2>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Đóng"
                  className="-mt-1.5 -mr-1.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-5 flex-1 space-y-3">
                {poll.options.map((opt) => {
                  const pct =
                    poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
                  const isCorrect = poll.revealAnswer && poll.correctId === opt.id;
                  const isWrongPopular =
                    poll.revealAnswer && poll.correctId && opt.id !== poll.correctId && pct >= 25;

                  return (
                    <div
                      key={opt.id}
                      className={`relative overflow-hidden rounded-xl border px-4 py-3 transition-colors ${
                        isCorrect
                          ? 'border-teal-400 bg-teal-50/40'
                          : isWrongPopular
                            ? 'border-amber-300 bg-amber-50/30'
                            : 'border-slate-200 bg-white'
                      }`}
                    >
                      <motion.div
                        initial={false}
                        animate={{ width: `${pct}%` }}
                        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                        className={`absolute inset-y-0 left-0 ${
                          isCorrect
                            ? 'bg-teal-200/70'
                            : isWrongPopular
                              ? 'bg-amber-200/60'
                              : 'bg-blue-100/70'
                        }`}
                      />
                      <div className="relative flex items-center justify-between gap-3 text-sm">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold uppercase ${
                              isCorrect
                                ? 'bg-teal-600 text-white'
                                : 'bg-slate-900 text-white'
                            }`}
                          >
                            {opt.id}
                          </span>
                          <span className="min-w-0 break-words font-medium text-slate-900">
                            {opt.label}
                          </span>
                          {isCorrect && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-slate-900 sm:text-sm">
                          {pct}%{' '}
                          <span className="text-[11px] font-normal text-slate-500 sm:text-xs">
                            ({opt.votes})
                          </span>
                        </span>
                      </div>
                    </div>
                  );
                })}

                {poll.totalVotes === 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600">
                    <span>
                      Chưa có sinh viên nào gửi câu trả lời. Chiếu mã QR để cả lớp quét tham gia trực tiếp.
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomed(true)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-800 transition-colors hover:bg-slate-100"
                    >
                      <Maximize2 className="h-3 w-3" />
                      <span>Phóng to QR</span>
                    </button>
                  </div>
                )}
              </div>

              {poll.revealAnswer && (
                <div className="mt-4 space-y-2.5">
                  {/* Distribution & AI Misconception Diagnosis */}
                  {(diagnosing || diagnosis) && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50/75 p-3.5 text-xs leading-relaxed text-slate-800">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-blue-900">
                          {diagnosing ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-700" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5 text-blue-700" />
                          )}
                          <span>
                            {diagnosing
                              ? 'Đang phân tích hiểu lầm phổ biến...'
                              : diagnosis?.source === 'ai'
                                ? 'Chẩn đoán AI từ kết quả lớp'
                                : 'Tóm tắt chẩn đoán lớp học'}
                          </span>
                        </span>
                      </div>
                      {diagnosing && !diagnosis ? (
                        <div className="mt-2 animate-pulse space-y-1.5" aria-hidden="true">
                          <div className="h-3 w-5/6 rounded bg-blue-200/60" />
                          <div className="h-3 w-full rounded bg-blue-100/80" />
                          <div className="h-2.5 w-2/3 rounded bg-blue-100/70" />
                        </div>
                      ) : diagnosis ? (
                        <div className="mt-1.5 space-y-1">
                          <p className="font-medium text-slate-900">{diagnosis.summary}</p>
                          <p className="text-slate-700">{diagnosis.likelyMisconception}</p>
                          {diagnosis.teachingTip && (
                            <p className="text-[11px] font-medium text-blue-800">
                              Gợi ý giảng: {diagnosis.teachingTip}
                            </p>
                          )}
                        </div>
                      ) : null}
                    </div>
                  )}

                  {(poll.explanation || poll.commonTrap) && (
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed">
                      {poll.explanation && (
                        <p className="text-slate-800">
                          <strong className="text-teal-700">Đáp án đúng:</strong> {poll.explanation}
                        </p>
                      )}
                      {poll.commonTrap && (
                        <p className="flex items-start gap-1.5 text-amber-900">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                          <span>
                            <strong>Bẫy sai phổ biến:</strong> {poll.commonTrap}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void sendControl({ closed: !poll.closed })}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 sm:flex-initial"
                  >
                    {poll.closed ? (
                      <>
                        <Unlock className="h-3.5 w-3.5" />
                        <span>Mở lại bình chọn</span>
                      </>
                    ) : (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        <span>Khóa bình chọn</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void sendControl({ revealAnswer: !poll.revealAnswer, closed: true })
                    }
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 sm:flex-initial"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>{poll.revealAnswer ? 'Ẩn đáp án' : 'Hiện đáp án & bẫy sai'}</span>
                  </button>
                </div>

                {poll.remediation && (() => {
                  const rem = poll.remediation;
                  const targetMod = MODULE_MAP[rem.moduleId];
                  const misconceptions = targetMod?.misconceptions ?? [];
                  // Identify top wrong option from live votes (or diagnosis)
                  const topWrongOpt =
                    diagnosis?.topWrongOptionId ??
                    poll.options
                      .filter((o) => o.id !== poll.correctId && o.votes > 0)
                      .sort((a, b) => b.votes - a.votes)[0]?.id;
                  const matchedGhost =
                    (topWrongOpt
                      ? misconceptions.find((m) => m.wrongOptionIds?.includes(topWrongOpt))
                      : undefined) ??
                    (rem.ghostId ? misconceptions.find((m) => m.id === rem.ghostId) : undefined) ??
                    misconceptions[0];

                  return (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyRemediation({
                          moduleId: rem.moduleId,
                          params: matchedGhost?.recommendedParams
                            ? { ...(rem.params ?? {}), ...matchedGhost.recommendedParams }
                            : rem.params,
                          customFormula: rem.customFormula,
                          camera: matchedGhost?.recommendedCamera ?? rem.camera,
                          playAnimation: matchedGhost ? false : rem.playAnimation,
                          ghostId: matchedGhost?.id,
                        });
                        onClose();
                      }}
                      title={
                        matchedGhost
                          ? `Sửa sai kèm Bóng Ma 3D: ${matchedGhost.title}`
                          : rem.label || 'Sửa sai ngay trên mô hình 3D'
                      }
                      className="inline-flex min-h-[44px] w-full max-w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 sm:w-auto sm:max-w-[290px]"
                    >
                      {matchedGhost ? (
                        <Ghost className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Play className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">
                        {matchedGhost
                          ? `Sửa sai + Bóng ma: ${matchedGhost.title}`
                          : rem.label
                            ? `Sửa sai: ${rem.label.replace(/^Phản ví dụ:\s*/i, '')}`
                            : 'Sửa sai ngay trên 3D'}
                      </span>
                    </button>
                  );
                })()}
              </div>
            </div>
          </motion.div>

          {zoomed && (
            <div
              className="fixed inset-0 z-60 flex flex-col items-center justify-center bg-white p-6"
              role="dialog"
              aria-modal="true"
              aria-label="Phóng to mã QR Live Poll"
            >
              <p className="max-w-xl text-center font-display text-lg font-bold text-slate-900">
                {poll.question}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Quét mã bằng điện thoại để gửi đáp án ngay
              </p>
              <div className="mt-5 rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-sm">
                <QrCodeImage
                  value={pollLink}
                  alt="Mã QR phóng to Live Poll"
                  className="h-[min(72vw,420px)] w-[min(72vw,420px)]"
                />
              </div>
              <button
                type="button"
                onClick={() => setZoomed(false)}
                className="mt-6 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F172A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
                <span>Thu nhỏ</span>
              </button>
            </div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
