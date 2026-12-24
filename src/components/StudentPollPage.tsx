import { useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Radio,
} from 'lucide-react';
import type { LivePollSnapshot } from '../types/instructor';
import type { ModuleId, ParamValues } from '../types/math';
import type { CameraPreset } from '../types/sceneActions';

interface StudentPollPageProps {
  pollId: string;
  onOpenLab?: (scene?: {
    moduleId: ModuleId;
    params?: ParamValues;
    customFormula?: string;
    camera?: CameraPreset;
  }) => void;
}

const VOTER_TOKEN_KEY = 'mathhelp_poll_voter_token_v1';

function getOrCreateVoterToken(): string {
  try {
    const existing = window.localStorage.getItem(VOTER_TOKEN_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) return existing;
    const token = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(VOTER_TOKEN_KEY, token);
    return token;
  } catch {
    return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }
}

export function StudentPollPage({ pollId, onOpenLab }: StudentPollPageProps) {
  const [poll, setPoll] = useState<LivePollSnapshot | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(`mathhelp_poll_choice_${pollId}`);
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const fetchPoll = async () => {
      try {
        const res = await fetch(`/api/polls/${encodeURIComponent(pollId)}`);
        const data = (await res.json().catch(() => ({}))) as {
          poll?: LivePollSnapshot;
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !data.poll) {
          setError(data.error || 'Không tìm thấy câu hỏi nhanh này.');
          setLoading(false);
          return;
        }
        setPoll(data.poll);
        setLoading(false);
      } catch {
        if (active) {
          setError('Không thể kết nối tới lớp học. Vui lòng thử tải lại trang.');
          setLoading(false);
        }
      }
    };

    void fetchPoll();
    const timer = window.setInterval(() => void fetchPoll(), 2500);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [pollId]);

  const handleVote = async (optionId: 'a' | 'b' | 'c' | 'd') => {
    if (!poll || poll.closed || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const voterToken = getOrCreateVoterToken();
      const res = await fetch(`/api/polls/${encodeURIComponent(pollId)}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ optionId, voterToken }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        poll?: LivePollSnapshot;
        selectedOptionId?: string;
        error?: string;
      };
      if (!res.ok || !data.poll) {
        setError(data.error || 'Không thể gửi câu trả lời.');
        return;
      }
      setPoll(data.poll);
      setSelectedId(data.selectedOptionId ?? optionId);
      try {
        window.localStorage.setItem(`mathhelp_poll_choice_${pollId}`, optionId);
      } catch {
        // Ignore storage errors
      }
    } catch {
      setError('Mất kết nối mạng. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-61px)] items-center justify-center bg-[#F8FAFC] px-3 py-5 sm:px-4 sm:py-8">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        {loading ? (
          <div className="animate-pulse space-y-4 py-2" role="status" aria-label="Đang tải câu hỏi lớp học">
            <div className="h-4 w-28 rounded bg-slate-200/80" />
            <div className="space-y-2">
              <div className="h-5 w-11/12 rounded bg-slate-200/80" />
              <div className="h-5 w-3/4 rounded bg-slate-200/70" />
            </div>
            <div className="space-y-2.5 pt-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-12 w-full rounded-xl border border-slate-100 bg-slate-100/90" />
              ))}
            </div>
            <p className="pt-1 text-center text-xs text-slate-500">Đang kết nối phiên câu hỏi lớp học…</p>
          </div>
        ) : !poll ? (
          <div className="py-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-500" />
            <h1 className="mt-3 font-display text-base font-bold text-slate-900">
              Không mở được phiên hỏi nhanh
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              {error || 'Liên kết có thể đã hết hạn hoặc không hợp lệ.'}
            </p>
            {onOpenLab && (
              <button
                type="button"
                onClick={() => onOpenLab()}
                className="mt-5 inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white"
              >
                <span>Mở phòng thí nghiệm MathHelp</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-800">
                <Radio className={`h-3.5 w-3.5 shrink-0 ${poll.closed ? '' : 'animate-pulse'}`} />
                <span>{poll.closed ? 'Đã chốt đáp án' : 'Trả lời trực tiếp'}</span>
              </span>
              <span className="font-mono text-xs text-slate-500">
                {poll.totalVotes} lượt chọn
              </span>
            </div>

            <h1 className="mt-4 break-words font-display text-base font-bold leading-snug text-slate-900 sm:text-lg">
              {poll.question}
            </h1>

            <div className="mt-5 space-y-2.5">
              {poll.options.map((opt) => {
                const chosen = selectedId === opt.id;
                const showBars = Boolean(selectedId) || poll.closed || poll.revealAnswer;
                const pct =
                  poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
                const isCorrect = poll.revealAnswer && poll.correctId === opt.id;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={poll.closed || submitting}
                    onClick={() => void handleVote(opt.id)}
                    className={`relative min-h-[48px] w-full overflow-hidden rounded-xl border px-3.5 py-3 text-left transition-all active:scale-[0.99] sm:px-4 sm:py-3.5 ${
                      isCorrect
                        ? 'border-teal-400 bg-teal-50/40'
                        : chosen
                          ? 'border-blue-600 bg-blue-50/50'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {showBars && (
                      <div
                        className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                          isCorrect
                            ? 'bg-teal-200/70'
                            : chosen
                              ? 'bg-blue-200/60'
                              : 'bg-slate-100'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    )}
                    <div className="relative flex items-center justify-between gap-2.5 text-sm sm:gap-3">
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold uppercase ${
                            isCorrect
                              ? 'bg-teal-600 text-white'
                              : chosen
                                ? 'bg-blue-700 text-white'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {opt.id}
                        </span>
                        <span className="min-w-0 break-words font-medium text-slate-900">
                          {opt.label}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 font-mono text-xs font-bold text-slate-800">
                        {isCorrect && <CheckCircle2 className="h-4 w-4 text-teal-600" />}
                        {showBars && <span>{pct}%</span>}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {error && (
              <p className="mt-3 text-xs font-medium text-rose-700">{error}</p>
            )}

            {selectedId && !poll.revealAnswer && (
              <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-center text-xs text-slate-600">
                Đã ghi nhận bạn chọn <strong className="uppercase">{selectedId}</strong>.{' '}
                {poll.closed ? 'Chờ giảng viên công bố đáp án.' : 'Bạn vẫn có thể đổi đáp án trước khi khóa.'}
              </p>
            )}

            {poll.revealAnswer && (poll.explanation || poll.commonTrap) && (
              <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed">
                {poll.explanation && (
                  <p className="text-slate-800">
                    <strong className="text-teal-700">Giải thích:</strong> {poll.explanation}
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

            {onOpenLab && (
              <button
                type="button"
                onClick={() =>
                  onOpenLab(
                    poll.remediation
                      ? {
                          moduleId: poll.remediation.moduleId,
                          params: poll.remediation.params,
                          customFormula: poll.remediation.customFormula,
                          camera: poll.remediation.camera,
                        }
                      : undefined,
                  )
                }
                className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
              >
                <span>
                  {poll.remediation ? 'Mở mô hình 3D để tự xoay kiểm chứng' : 'Mở MathHelp 3D'}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
