import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  Presentation,
  User,
  X,
} from 'lucide-react';
import { mapAuthErrorToVi, useAppPreferences } from '../contexts/AppContext';
import type { UserRole } from '../lib/settings';

export type AuthModalTab = 'login' | 'register' | 'reset';

interface AuthModalProps {
  open: boolean;
  initialTab?: AuthModalTab;
  onClose: () => void;
}

export function AuthModal({ open, initialTab = 'login', onClose }: AuthModalProps) {
  const { signInWithGoogle, signInWithEmail, registerWithEmail, sendResetPassword } =
    useAppPreferences();

  const [tab, setTab] = useState<AuthModalTab>(initialTab);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [emailProviderDisabled, setEmailProviderDisabled] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (!open) return;
    setTab(initialTab);
    setError(null);
    setSuccess(null);
    setEmailProviderDisabled(false);
    setPassword('');
    setConfirmPassword('');
  }, [open, initialTab]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  const handleGoogle = async () => {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setError(mapAuthErrorToVi(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Vui lòng nhập đúng định dạng email.');
      return;
    }

    const checkDisabled = (err: unknown) => {
      const code = (err as { code?: string })?.code ?? '';
      const message = (err as { message?: string })?.message ?? '';
      setEmailProviderDisabled(
        code === 'auth/operation-not-allowed' ||
          code === 'auth/admin-restricted-operation' ||
          message.includes('OPERATION_NOT_ALLOWED') ||
          message.includes('PASSWORD_LOGIN_DISABLED'),
      );
    };

    if (tab === 'reset') {
      setBusy(true);
      try {
        await sendResetPassword(cleanEmail);
        setSuccess('Đã gửi liên kết đặt lại mật khẩu vào email của bạn.');
      } catch (err) {
        checkDisabled(err);
        setError(mapAuthErrorToVi(err));
      } finally {
        setBusy(false);
      }
      return;
    }

    if (password.length < 6) {
      setError('Mật khẩu cần tối thiểu 6 ký tự.');
      return;
    }

    if (tab === 'register') {
      if (!displayName.trim()) {
        setError('Vui lòng nhập tên hiển thị của bạn.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Mật khẩu xác nhận không khớp.');
        return;
      }
      setBusy(true);
      setEmailProviderDisabled(false);
      try {
        const res = await registerWithEmail(displayName, cleanEmail, password, role);
        setSuccess(
          res.verificationSent
            ? 'Tạo tài khoản thành công! Chúng tôi đã gửi email xác minh.'
            : 'Tạo tài khoản thành công!',
        );
        closeTimerRef.current = window.setTimeout(() => {
          closeTimerRef.current = null;
          onClose();
        }, 700);
      } catch (err) {
        checkDisabled(err);
        setError(mapAuthErrorToVi(err));
      } finally {
        setBusy(false);
      }
      return;
    }

    // Login
    setBusy(true);
    setEmailProviderDisabled(false);
    try {
      await signInWithEmail(cleanEmail, password);
      onClose();
    } catch (err) {
      checkDisabled(err);
      setError(mapAuthErrorToVi(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Đăng nhập và đăng ký tài khoản MathHelp"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !busy) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[440px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {tab === 'login'
                    ? 'Đăng nhập MathHelp'
                    : tab === 'register'
                      ? 'Tạo tài khoản mới'
                      : 'Đặt lại mật khẩu'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Đồng bộ tiến độ học, cài đặt sáng/tối và hồ sơ cá nhân trên mọi thiết bị.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                aria-label="Đóng"
                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Tabs */}
              {tab !== 'reset' && (
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setTab('login');
                      setError(null);
                      setSuccess(null);
                      setEmailProviderDisabled(false);
                    }}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      tab === 'login'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Đăng nhập
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setTab('register');
                      setError(null);
                      setSuccess(null);
                      setEmailProviderDisabled(false);
                    }}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                      tab === 'register'
                        ? 'bg-white text-slate-900 shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Đăng ký
                  </button>
                </div>
              )}

              {/* Google Sign-In */}
              {tab !== 'reset' && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogle()}
                    className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.76 0 3.34.6 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
                      />
                    </svg>
                    <span>Tiếp tục với Google</span>
                  </button>

                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span className="h-px flex-1 bg-slate-200" />
                    <span>hoặc bằng Email</span>
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>
                </>
              )}

              {/* Form */}
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
                {tab === 'register' && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Họ và tên
                      </label>
                      <div className="relative">
                        <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          autoComplete="name"
                          maxLength={80}
                          placeholder="Ví dụ: Nguyễn Minh Đức"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-700">
                        Bạn sử dụng MathHelp với vai trò
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setRole('student')}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                            role === 'student'
                              ? 'border-blue-500 bg-blue-50 text-blue-800'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <GraduationCap className="h-3.5 w-3.5" />
                          <span>Sinh viên</span>
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setRole('instructor')}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
                            role === 'instructor'
                              ? 'border-amber-500 bg-amber-50 text-amber-800'
                              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Presentation className="h-3.5 w-3.5" />
                          <span>Giảng viên</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      placeholder="ban@truongdaihoc.edu.vn"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                {tab !== 'reset' && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium text-slate-700">Mật khẩu</label>
                      {tab === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setTab('reset');
                            setError(null);
                            setSuccess(null);
                          }}
                          className="text-[11px] font-medium text-blue-700 hover:underline"
                        >
                          Quên mật khẩu?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                        placeholder="Tối thiểu 6 ký tự"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((p) => !p)}
                        aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700"
                      >
                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'register' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-700">
                      Nhập lại mật khẩu
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        autoComplete="new-password"
                        placeholder="Nhập lại mật khẩu vừa tạo"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {error && (
                  <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs leading-relaxed text-rose-800">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <span>{error}</span>
                    </div>
                    {emailProviderDisabled && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleGoogle()}
                        className="ml-6 inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-900 transition-colors hover:bg-rose-100/60 disabled:opacity-60"
                      >
                        Đăng nhập nhanh bằng Google
                      </button>
                    )}
                  </div>
                )}

                {success && (
                  <div className="flex items-start gap-2 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2.5 text-xs leading-relaxed text-teal-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                    <span>{success}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-65"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {tab === 'login'
                      ? 'Đăng nhập'
                      : tab === 'register'
                        ? 'Tạo tài khoản'
                        : 'Gửi email đặt lại mật khẩu'}
                  </span>
                </button>

                {tab === 'reset' && (
                  <button
                    type="button"
                    onClick={() => {
                      setTab('login');
                      setError(null);
                      setSuccess(null);
                    }}
                    className="w-full py-1 text-center text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    ← Quay lại Đăng nhập
                  </button>
                )}
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
