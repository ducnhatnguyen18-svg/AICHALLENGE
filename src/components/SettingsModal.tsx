import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Box,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  GraduationCap,
  Loader2,
  LogIn,
  LogOut,
  Moon,
  Palette,
  Presentation,
  RotateCcw,
  Sparkles,
  Sun,
  UserCheck,
  X,
} from 'lucide-react';
import { useAppPreferences } from '../contexts/AppContext';
import { formatHour, type FontScale, type ThemeMode, type UserRole } from '../lib/settings';
import type { ModuleId } from '../types/math';

export type SettingsTab = 'appearance' | 'lab3d' | 'learning' | 'account';

interface SettingsModalProps {
  open: boolean;
  initialTab?: SettingsTab;
  completedIds: ModuleId[];
  savedLabsCount: number;
  onClose: () => void;
  onOpenAuth: (tab?: 'login' | 'register') => void;
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="text-xs font-semibold text-slate-900">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? 'bg-blue-600' : 'bg-slate-300'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </div>
  );
}

export function SettingsModal({
  open,
  initialTab = 'appearance',
  completedIds,
  savedLabsCount,
  onClose,
  onOpenAuth,
}: SettingsModalProps) {
  const {
    user,
    profileDisplayName,
    profilePhotoURL,
    settings,
    effectiveTheme,
    syncStatus,
    updateSettings,
    resetSettings,
    updateAccountProfile,
    resendVerificationEmail,
    signOutUser,
  } = useAppPreferences();

  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);
  const [clockLabel, setClockLabel] = useState('');

  // Profile edit local state
  const [editName, setEditName] = useState(profileDisplayName);
  const [editInst, setEditInst] = useState(settings.institution);
  const [editRole, setEditRole] = useState<UserRole>(settings.role);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setConfirmReset(false);
    setProfileMsg(null);
    setVerifyMsg(null);
    setEditName(profileDisplayName);
    setEditInst(settings.institution);
    setEditRole(settings.role);
  }, [open, initialTab, profileDisplayName, settings.institution, settings.role]);

  useEffect(() => {
    if (!open) return;
    const updateClock = () => {
      const now = new Date();
      setClockLabel(
        `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 30_000);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      setProfileMsg({ kind: 'err', text: 'Tên hiển thị không được để trống.' });
      return;
    }
    setProfileBusy(true);
    setProfileMsg(null);
    try {
      await updateAccountProfile({
        displayName: editName,
        institution: editInst,
        role: editRole,
      });
      setProfileMsg({ kind: 'ok', text: 'Đã lưu thông tin hồ sơ của bạn.' });
    } catch {
      setProfileMsg({ kind: 'err', text: 'Chưa lưu được hồ sơ lúc này. Vui lòng thử lại.' });
    } finally {
      setProfileBusy(false);
    }
  };

  const handleExportBackup = () => {
    try {
      const backup = {
        exportedAt: new Date().toISOString(),
        settings,
        completedIds,
        customLabs: JSON.parse(window.localStorage.getItem('mathhelp_custom_labs_v1') || '[]'),
        studyStats: JSON.parse(window.localStorage.getItem('mathhelp_study_stats_v1') || '{}'),
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mathhelp-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setProfileMsg({ kind: 'err', text: 'Không thể xuất file sao lưu.' });
    }
  };

  const themeOptions: Array<{
    id: ThemeMode;
    label: string;
    desc: string;
    icon: typeof Sun;
  }> = [
    { id: 'light', label: 'Sáng', desc: 'Nền trắng sáng, rõ nét khi học ban ngày', icon: Sun },
    { id: 'dark', label: 'Tối', desc: 'Dịu mắt khi học ban đêm & tiết kiệm pin', icon: Moon },
    {
      id: 'auto',
      label: 'Tự động theo giờ',
      desc: `${formatHour(settings.autoLightStartHour)} sáng · ${formatHour(settings.autoDarkStartHour)} tối`,
      icon: Clock,
    },
  ];

  const fontOptions: Array<{ id: FontScale; label: string; sample: string }> = [
    { id: 'sm', label: 'Nhỏ', sample: 'A−' },
    { id: 'md', label: 'Chuẩn', sample: 'A' },
    { id: 'lg', label: 'Lớn', sample: 'A+' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Cài đặt MathHelp"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex max-h-[88vh] w-full max-w-[660px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">Cài đặt</h2>
                <p className="text-[11px] text-slate-500">
                  {user
                    ? syncStatus === 'syncing'
                      ? 'Đang đồng bộ lên tài khoản...'
                      : syncStatus === 'synced'
                        ? 'Đã tự động đồng bộ lên tài khoản của bạn'
                        : syncStatus === 'error'
                          ? 'Đang lưu cục bộ (chưa đồng bộ đám mây)'
                          : 'Tự động lưu thay đổi'
                    : 'Đang lưu trên trình duyệt · Đăng nhập để đồng bộ đa thiết bị'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng cài đặt"
                className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Navigation tabs */}
            <div className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2">
              {(
                [
                  { id: 'appearance', label: 'Giao diện', icon: Palette },
                  { id: 'lab3d', label: 'Phòng Lab 3D', icon: Box },
                  { id: 'learning', label: 'AI & Học tập', icon: Sparkles },
                  { id: 'account', label: 'Tài khoản & Dữ liệu', icon: UserCheck },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    tab === id
                      ? 'bg-blue-50 text-blue-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="studio-scroll flex-1 overflow-y-auto p-5">
              {tab === 'appearance' && (
                <div className="space-y-5">
                  <div>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900">Chế độ hiển thị</p>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] text-slate-600">
                        {effectiveTheme === 'dark' ? (
                          <Moon className="h-3 w-3 text-blue-400" />
                        ) : (
                          <Sun className="h-3 w-3 text-amber-500" />
                        )}
                        <span>
                          {clockLabel ? `${clockLabel} · ` : ''}Đang dùng:{' '}
                          {effectiveTheme === 'dark' ? 'Tối' : 'Sáng'}
                        </span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {themeOptions.map(({ id, label, desc, icon: Icon }) => {
                        const active = settings.themeMode === id;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => updateSettings({ themeMode: id })}
                            className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                              active
                                ? 'border-blue-500 bg-blue-50 ring-1 ring-blue-500/30'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex w-full items-center justify-between">
                              <Icon
                                className={`h-4 w-4 ${active ? 'text-blue-700' : 'text-slate-500'}`}
                              />
                              {active && <Check className="h-3.5 w-3.5 text-blue-700" />}
                            </div>
                            <p className="mt-2.5 text-xs font-semibold text-slate-900">{label}</p>
                            <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{desc}</p>
                          </button>
                        );
                      })}
                    </div>

                    {/* Auto schedule customization */}
                    {settings.themeMode === 'auto' && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                        <p className="text-xs font-semibold text-slate-800">
                          Lịch chuyển đổi tự động theo giờ thiết bị
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Hệ thống tự kiểm tra đồng hồ máy mỗi phút và chuyển mượt cả giao diện web lẫn không gian 3D.
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-3">
                          <label className="block">
                            <span className="mb-1 flex items-center gap-1 text-[11px] font-medium text-slate-600">
                              <Sun className="h-3 w-3 text-amber-500" />
                              Bắt đầu chế độ Sáng
                            </span>
                            <select
                              value={settings.autoLightStartHour}
                              onChange={(e) =>
                                updateSettings({ autoLightStartHour: Number(e.target.value) })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                            >
                              {Array.from({ length: 24 }, (_, h) => (
                                <option key={h} value={h}>
                                  {formatHour(h)}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="block">
                            <span className="mb-1 flex items-center gap-1 text-[11px] font-medium text-slate-600">
                              <Moon className="h-3 w-3 text-blue-500" />
                              Bắt đầu chế độ Tối
                            </span>
                            <select
                              value={settings.autoDarkStartHour}
                              onChange={(e) =>
                                updateSettings({ autoDarkStartHour: Number(e.target.value) })
                              }
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                            >
                              {Array.from({ length: 24 }, (_, h) => (
                                <option key={h} value={h}>
                                  {formatHour(h)}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Font Scale */}
                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-900">
                      Cỡ chữ &amp; công thức toán KaTeX
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {fontOptions.map((opt) => {
                        const active = settings.fontScale === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateSettings({ fontScale: opt.id })}
                            className={`flex flex-col items-center rounded-xl border py-2.5 transition-colors ${
                              active
                                ? 'border-blue-500 bg-blue-50 text-blue-800'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <span className="font-display text-sm font-bold">{opt.sample}</span>
                            <span className="mt-0.5 text-[11px] font-medium">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Reduced Motion */}
                  <ToggleRow
                    title="Giảm hiệu ứng chuyển động"
                    description="Hạn chế chuyển cảnh để mượt hơn trên máy cấu hình thấp hoặc khi bạn mỏi mắt."
                    checked={settings.reducedMotion}
                    onChange={(v) => updateSettings({ reducedMotion: v })}
                  />
                </div>
              )}

              {tab === 'lab3d' && (
                <div className="space-y-4">
                  <ToggleRow
                    title="Hiển thị lưới tọa độ 3D mặc định"
                    description="Tự động bật lưới Oxy khi mở bài mô phỏng hoặc Lab 3D tự tạo."
                    checked={settings.showGridByDefault}
                    onChange={(v) => updateSettings({ showGridByDefault: v })}
                  />

                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">Tốc độ hoạt ảnh 3D</span>
                      <span className="font-mono font-semibold tabular-nums text-blue-700">
                        {settings.animationSpeed.toFixed(1)}×
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Áp dụng khi bấm Phát hoạt ảnh biến đổi ma trận, tiếp tuyến hay tham số t.
                    </p>
                    <input
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.1}
                      value={settings.animationSpeed}
                      onChange={(e) =>
                        updateSettings({ animationSpeed: parseFloat(e.target.value) })
                      }
                      className="math-slider mt-3"
                    />
                    <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                      <span>0.5× (Chậm)</span>
                      <span>1.0× (Chuẩn)</span>
                      <span>2.0× (Nhanh)</span>
                    </div>
                  </div>

                  <ToggleRow
                    title="Tự động lưu Lab 3D tạo từ Omnibox"
                    description="Mỗi bài toán mới tạo bằng Ctrl+K sẽ tự được lưu vào Thư viện của tôi trên trình duyệt."
                    checked={settings.autoSaveCustomLabs}
                    onChange={(v) => updateSettings({ autoSaveCustomLabs: v })}
                  />
                </div>
              )}

              {tab === 'learning' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-semibold text-slate-900">Vai trò sử dụng mặc định</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Giúp gợi ý lối vào phù hợp giữa tự học 3D và soạn bài/trình chiếu trên lớp.
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => updateSettings({ role: 'student' })}
                        className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                          settings.role === 'student'
                            ? 'border-blue-500 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <GraduationCap className="h-4 w-4" />
                        <span>Sinh viên</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSettings({ role: 'instructor' })}
                        className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-semibold transition-colors ${
                          settings.role === 'instructor'
                            ? 'border-amber-500 bg-amber-50 text-amber-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Presentation className="h-4 w-4" />
                        <span>Giảng viên</span>
                      </button>
                    </div>
                  </div>

                  <ToggleRow
                    title="Bật Gia sư AI Socratic mặc định"
                    description="Khi mở khung trợ lý AI, ưu tiên đặt câu hỏi gợi mở từng bước thay vì đưa thẳng đáp án."
                    checked={settings.socraticByDefault}
                    onChange={(v) => updateSettings({ socraticByDefault: v })}
                  />

                  <ToggleRow
                    title="Đồng bộ tiến độ bài học lên đám mây"
                    description="Tự lưu và hợp nhất danh sách bài đã hoàn thành giữa máy tính và điện thoại khi đăng nhập."
                    checked={settings.syncProgressCloud}
                    onChange={(v) => updateSettings({ syncProgressCloud: v })}
                    disabled={!user}
                  />
                </div>
              )}

              {tab === 'account' && (
                <div className="space-y-4">
                  {!user ? (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 text-center">
                      <Cloud className="mx-auto h-8 w-8 text-blue-600" />
                      <h3 className="mt-2.5 font-display text-sm font-semibold text-slate-900">
                        Chưa đăng nhập tài khoản
                      </h3>
                      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                        Đăng nhập hoặc tạo tài khoản để đồng bộ chế độ sáng/tối, cài đặt phòng Lab 3D và tiến độ học trên mọi thiết bị.
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAuth('login');
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          <span>Đăng nhập</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAuth('register');
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                        >
                          Đăng ký miễn phí
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                        <div className="flex min-w-0 items-center gap-3">
                          {profilePhotoURL ? (
                            <img
                              src={profilePhotoURL}
                              alt={profileDisplayName}
                              referrerPolicy="no-referrer"
                              className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
                            />
                          ) : (
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 font-display text-sm font-bold text-white">
                              {(profileDisplayName || user.email || 'U').slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              {profileDisplayName}
                            </p>
                            <p className="truncate text-xs text-slate-500">{user.email}</p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => void signOutUser()}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          <LogOut className="h-3.5 w-3.5" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>

                      {!user.emailVerified && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          <span>Email chưa được xác minh.</span>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await resendVerificationEmail();
                                setVerifyMsg('Đã gửi lại email xác minh.');
                              } catch {
                                setVerifyMsg('Vui lòng thử lại sau ít phút.');
                              }
                            }}
                            className="font-semibold underline"
                          >
                            Gửi lại email
                          </button>
                          {verifyMsg && <span className="w-full text-[11px]">{verifyMsg}</span>}
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <label className="block">
                          <span className="mb-1 block text-[11px] font-medium text-slate-600">
                            Tên hiển thị
                          </span>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            maxLength={80}
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                          />
                        </label>
                        <label className="block">
                          <span className="mb-1 block text-[11px] font-medium text-slate-600">
                            Trường / Khoa (tùy chọn)
                          </span>
                          <input
                            type="text"
                            value={editInst}
                            onChange={(e) => setEditInst(e.target.value)}
                            maxLength={120}
                            placeholder="Ví dụ: ĐH Thủy lợi"
                            className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                          />
                        </label>
                      </div>

                      {profileMsg && (
                        <div
                          className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                            profileMsg.kind === 'ok'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-rose-200 bg-rose-50 text-rose-800'
                          }`}
                        >
                          {profileMsg.kind === 'ok' ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span>{profileMsg.text}</span>
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          disabled={profileBusy}
                          onClick={() => void handleSaveProfile()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          {profileBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                          <span>Lưu hồ sơ</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Data management */}
                  <div className="rounded-xl border border-slate-200 bg-white p-4">
                    <p className="text-xs font-semibold text-slate-900">Quản lý dữ liệu học tập</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Hiện có <strong>{completedIds.length}</strong> bài học đã hoàn thành và{' '}
                      <strong>{savedLabsCount}</strong> Lab 3D tự tạo lưu trên thiết bị này.
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportBackup}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Xuất bản sao JSON</span>
                      </button>

                      {!confirmReset ? (
                        <button
                          type="button"
                          onClick={() => setConfirmReset(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-rose-200 hover:text-rose-700"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Đặt lại cài đặt mặc định</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              resetSettings();
                              setConfirmReset(false);
                            }}
                            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                          >
                            Xác nhận đặt lại
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmReset(false)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600"
                          >
                            Hủy
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
