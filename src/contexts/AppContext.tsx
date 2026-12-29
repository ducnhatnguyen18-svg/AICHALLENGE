import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEFAULT_SETTINGS,
  applyDocumentPreferences,
  loadLocalSettings,
  resolveEffectiveTheme,
  sanitizeSettings,
  saveLocalSettings,
  type AppSettings,
  type UserRole,
} from '../lib/settings';
import type { ModuleId } from '../types/math';

const COMPLETED_STORAGE_KEY = 'toan3d_completed_modules_v1';

export function mapAuthErrorToVi(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  const message = (err as { message?: string })?.message ?? '';
  if (
    code === 'auth/operation-not-allowed' ||
    code === 'auth/admin-restricted-operation' ||
    message.includes('OPERATION_NOT_ALLOWED') ||
    message.includes('PASSWORD_LOGIN_DISABLED')
  ) {
    return 'Đăng ký/đăng nhập bằng Email & Mật khẩu chưa được bật trên dự án Firebase này. Hãy nhấn "Tiếp tục với Google" bên trên để vào ngay, hoặc bật Email/Password trong Firebase Console (Authentication → Sign-in method).';
  }
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email hoặc mật khẩu chưa chính xác.';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký tài khoản. Hãy chuyển sang tab Đăng nhập.';
    case 'auth/weak-password':
      return 'Mật khẩu quá ngắn (cần tối thiểu 6 ký tự).';
    case 'auth/password-does-not-meet-requirements':
      return 'Mật khẩu chưa đáp ứng chính sách bảo mật của hệ thống. Vui lòng thêm chữ hoa, số hoặc ký tự đặc biệt.';
    case 'auth/invalid-email':
      return 'Địa chỉ email không hợp lệ.';
    case 'auth/user-disabled':
      return 'Tài khoản này đã bị tạm khóa. Vui lòng liên hệ quản trị viên.';
    case 'auth/too-many-requests':
      return 'Bạn thao tác quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.';
    case 'auth/popup-closed-by-user':
      return 'Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.';
    case 'auth/cancelled-popup-request':
      return 'Yêu cầu đăng nhập Google đã bị hủy. Vui lòng thử lại.';
    case 'auth/popup-blocked':
      return 'Trình duyệt đang chặn cửa sổ đăng nhập. Vui lòng cho phép pop-up cho trang này.';
    case 'auth/unauthorized-domain':
      return 'Tên miền hiện tại chưa được cấp phép trong Firebase Authentication (Authorized domains).';
    case 'auth/configuration-not-found':
      return 'Cấu hình Firebase Authentication chưa sẵn sàng. Vui lòng kiểm tra lại dự án Firebase.';
    case 'auth/invalid-api-key':
      return 'Khóa cấu hình Firebase không hợp lệ.';
    case 'auth/network-request-failed':
      return 'Lỗi kết nối mạng. Vui lòng kiểm tra Internet và thử lại.';
    default:
      return 'Không thể hoàn tất thao tác tài khoản. Vui lòng thử lại hoặc đăng nhập bằng Google.';
  }
}

interface CloudProfile {
  displayName: string;
  email: string;
  photoURL: string;
  institution: string;
  role: UserRole;
  completedIds: ModuleId[];
  settings: AppSettings;
}

interface AppPreferencesContextValue {
  user: User | null;
  authReady: boolean;
  profileDisplayName: string;
  profilePhotoURL: string;
  settings: AppSettings;
  effectiveTheme: 'light' | 'dark';
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
  syncCompletedIdsToCloud: (ids: ModuleId[]) => void;
  onCloudCompletedMerge: (cb: (merged: ModuleId[]) => void) => () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (
    displayName: string,
    email: string,
    password: string,
    role: UserRole,
  ) => Promise<{ verificationSent: boolean }>;
  sendResetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  updateAccountProfile: (data: {
    displayName: string;
    institution: string;
    role: UserRole;
  }) => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AppPreferencesContext = createContext<AppPreferencesContextValue | null>(null);

function loadLocalCompleted(): ModuleId[] {
  try {
    const raw = window.localStorage.getItem(COMPLETED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed.slice(0, 30) as ModuleId[]) : [];
  } catch {
    return [];
  }
}

export function AppPreferencesProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileDisplayName, setProfileDisplayName] = useState('');
  const [profilePhotoURL, setProfilePhotoURL] = useState('');
  const [settings, setSettings] = useState<AppSettings>(() => loadLocalSettings());
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');

  const cloudMergeCallbacksRef = useRef<Set<(merged: ModuleId[]) => void>>(new Set());
  const settingsRef = useRef<AppSettings>(settings);
  const userRef = useRef<User | null>(null);
  const pendingSaveTimerRef = useRef<number | null>(null);
  const lastSavedJsonRef = useRef<string>('');
  const completedRef = useRef<ModuleId[]>(loadLocalCompleted());
  const pendingRegistrationRef = useRef<{ displayName: string; role: UserRole } | null>(null);

  settingsRef.current = settings;
  userRef.current = user;

  const effectiveTheme = useMemo(
    () => resolveEffectiveTheme(settings, new Date(nowTick)),
    [settings, nowTick],
  );

  // Apply theme, font scale, and reduced-motion classes immediately to <html>
  useEffect(() => {
    applyDocumentPreferences(settings, effectiveTheme);
    saveLocalSettings(settings);
  }, [settings, effectiveTheme]);

  // Re-evaluate local clock every 60s (and on tab focus) when in 'auto' mode
  useEffect(() => {
    if (settings.themeMode !== 'auto') return;
    const refresh = () => setNowTick(Date.now());
    const intervalId = window.setInterval(refresh, 60_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [settings.themeMode]);

  const flushCloudUpdate = useCallback(async (patchSettings?: AppSettings, patchCompleted?: ModuleId[]) => {
    const activeUser = userRef.current;
    if (!activeUser) return;
    const s = sanitizeSettings(patchSettings ?? settingsRef.current);
    const completed = (patchCompleted ?? completedRef.current)
      .filter((id): id is ModuleId => typeof id === 'string' && id.length <= 64)
      .slice(0, 30);

    const payloadKey = JSON.stringify({
      s,
      c: s.syncProgressCloud ? completed : [],
      n: activeUser.displayName || '',
    });
    if (payloadKey === lastSavedJsonRef.current) return;

    const safeName = (activeUser.displayName || activeUser.email?.split('@')[0] || 'Học viên')
      .trim()
      .slice(0, 80);

    const docPath = `users/${activeUser.uid}`;
    setSyncStatus('syncing');
    try {
      await updateDoc(doc(db, 'users', activeUser.uid), {
        displayName: safeName,
        email: (activeUser.email || '').slice(0, 160),
        photoURL: (activeUser.photoURL || '').slice(0, 500),
        role: s.role,
        institution: s.institution.slice(0, 120),
        themeMode: s.themeMode,
        autoLightStartHour: Math.round(s.autoLightStartHour),
        autoDarkStartHour: Math.round(s.autoDarkStartHour),
        fontScale: s.fontScale,
        showGridByDefault: s.showGridByDefault,
        animationSpeed: s.animationSpeed,
        reducedMotion: s.reducedMotion,
        socraticByDefault: s.socraticByDefault,
        autoSaveCustomLabs: s.autoSaveCustomLabs,
        syncProgressCloud: s.syncProgressCloud,
        ...(s.syncProgressCloud ? { completedIds: completed } : {}),
        updatedAt: serverTimestamp(),
      });
      lastSavedJsonRef.current = payloadKey;
      setSyncStatus('synced');
    } catch (error) {
      setSyncStatus('error');
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  }, []);

  const scheduleCloudSave = useCallback(
    (nextSettings: AppSettings, nextCompleted?: ModuleId[]) => {
      if (!userRef.current) return;
      if (pendingSaveTimerRef.current !== null) {
        window.clearTimeout(pendingSaveTimerRef.current);
      }
      pendingSaveTimerRef.current = window.setTimeout(() => {
        pendingSaveTimerRef.current = null;
        void flushCloudUpdate(nextSettings, nextCompleted).catch(() => {
          // Error already logged cleanly by handleFirestoreError
        });
      }, 1100);
    },
    [flushCloudUpdate],
  );

  // Load or bootstrap user profile document once per sign-in
  const loadOrCreateProfile = useCallback(async (u: User) => {
    const docPath = `users/${u.uid}`;
    const docRef = doc(db, 'users', u.uid);
    const localSettings = loadLocalSettings();
    const localCompleted = loadLocalCompleted();
    const pendingReg = pendingRegistrationRef.current;

    let opType = OperationType.GET;
    setSyncStatus('syncing');
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        pendingRegistrationRef.current = null;
        const data = snap.data() as Partial<CloudProfile> & Record<string, unknown>;
        const cloudSettings = sanitizeSettings({
          themeMode: data.themeMode as AppSettings['themeMode'],
          autoLightStartHour: data.autoLightStartHour as number,
          autoDarkStartHour: data.autoDarkStartHour as number,
          fontScale: data.fontScale as AppSettings['fontScale'],
          showGridByDefault: data.showGridByDefault as boolean,
          animationSpeed: data.animationSpeed as number,
          reducedMotion: data.reducedMotion as boolean,
          socraticByDefault: data.socraticByDefault as boolean,
          autoSaveCustomLabs: data.autoSaveCustomLabs as boolean,
          syncProgressCloud: data.syncProgressCloud as boolean,
          role: data.role as AppSettings['role'],
          institution: (data.institution as string) ?? '',
        });

        setSettings(cloudSettings);
        setProfileDisplayName(
          (typeof data.displayName === 'string' && data.displayName.trim()) ||
            u.displayName ||
            u.email?.split('@')[0] ||
            'Học viên',
        );
        setProfilePhotoURL((typeof data.photoURL === 'string' && data.photoURL) || u.photoURL || '');

        const cloudCompleted = Array.isArray(data.completedIds)
          ? (data.completedIds.filter((id): id is ModuleId => typeof id === 'string').slice(0, 30) as ModuleId[])
          : [];
        const merged = Array.from(new Set([...cloudCompleted, ...localCompleted])).slice(0, 30);
        completedRef.current = merged;

        if (cloudSettings.syncProgressCloud && merged.length > 0) {
          cloudMergeCallbacksRef.current.forEach((cb) => cb(merged));
        }

        lastSavedJsonRef.current = JSON.stringify({
          s: cloudSettings,
          c: cloudSettings.syncProgressCloud ? cloudCompleted : [],
          n: u.displayName || '',
        });
        setSyncStatus('synced');
        return;
      }

      // First-time sign-in: create profile document using pending registration info or local preferences
      const safeName = (
        pendingReg?.displayName ||
        u.displayName ||
        u.email?.split('@')[0] ||
        'Học viên'
      )
        .trim()
        .slice(0, 80);
      const effectiveRole: UserRole = pendingReg?.role ?? localSettings.role;
      const mergedInitialSettings = sanitizeSettings({ ...localSettings, role: effectiveRole });
      const safeEmail = (u.email || '').slice(0, 160);
      const safePhoto = (u.photoURL || '').slice(0, 500);
      const initialCompleted = mergedInitialSettings.syncProgressCloud
        ? localCompleted.slice(0, 30)
        : [];

      opType = OperationType.CREATE;
      await setDoc(docRef, {
        uid: u.uid,
        displayName: safeName,
        email: safeEmail,
        photoURL: safePhoto,
        role: mergedInitialSettings.role,
        institution: mergedInitialSettings.institution.slice(0, 120),
        themeMode: mergedInitialSettings.themeMode,
        autoLightStartHour: Math.round(mergedInitialSettings.autoLightStartHour),
        autoDarkStartHour: Math.round(mergedInitialSettings.autoDarkStartHour),
        fontScale: mergedInitialSettings.fontScale,
        showGridByDefault: mergedInitialSettings.showGridByDefault,
        animationSpeed: mergedInitialSettings.animationSpeed,
        reducedMotion: mergedInitialSettings.reducedMotion,
        socraticByDefault: mergedInitialSettings.socraticByDefault,
        autoSaveCustomLabs: mergedInitialSettings.autoSaveCustomLabs,
        syncProgressCloud: mergedInitialSettings.syncProgressCloud,
        completedIds: initialCompleted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      pendingRegistrationRef.current = null;
      setSettings(mergedInitialSettings);
      setProfileDisplayName(safeName);
      setProfilePhotoURL(safePhoto);
      lastSavedJsonRef.current = JSON.stringify({
        s: mergedInitialSettings,
        c: initialCompleted,
        n: safeName,
      });
      setSyncStatus('synced');
    } catch (error) {
      pendingRegistrationRef.current = null;
      setSyncStatus('error');
      handleFirestoreError(error, opType, docPath);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      userRef.current = nextUser;
      setAuthReady(true);
      if (nextUser) {
        setProfileDisplayName(
          nextUser.displayName || nextUser.email?.split('@')[0] || 'Học viên',
        );
        setProfilePhotoURL(nextUser.photoURL || '');
        void loadOrCreateProfile(nextUser).catch(() => {
          // Logged in handleFirestoreError; local UI continues working smoothly
        });
      } else {
        setProfileDisplayName('');
        setProfilePhotoURL('');
        setSyncStatus('idle');
        lastSavedJsonRef.current = '';
      }
    });
    return () => {
      unsub();
      if (pendingSaveTimerRef.current !== null) {
        window.clearTimeout(pendingSaveTimerRef.current);
      }
    };
  }, [loadOrCreateProfile]);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = sanitizeSettings({ ...prev, ...patch });
        scheduleCloudSave(next);
        return next;
      });
    },
    [scheduleCloudSave],
  );

  const resetSettings = useCallback(() => {
    const next = { ...DEFAULT_SETTINGS };
    setSettings(next);
    scheduleCloudSave(next);
  }, [scheduleCloudSave]);

  const syncCompletedIdsToCloud = useCallback(
    (ids: ModuleId[]) => {
      completedRef.current = ids.slice(0, 30);
      if (!userRef.current || !settingsRef.current.syncProgressCloud) return;
      scheduleCloudSave(settingsRef.current, completedRef.current);
    },
    [scheduleCloudSave],
  );

  const onCloudCompletedMerge = useCallback((cb: (merged: ModuleId[]) => void) => {
    cloudMergeCallbacksRef.current.add(cb);
    return () => {
      cloudMergeCallbacksRef.current.delete(cb);
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(
    async (displayName: string, email: string, password: string, role: UserRole) => {
      const safeName = displayName.trim().slice(0, 80) || 'Học viên';
      pendingRegistrationRef.current = { displayName: safeName, role };
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: safeName });
        setProfileDisplayName(safeName);
        setSettings((prev) => sanitizeSettings({ ...prev, role }));

        let verificationSent = false;
        try {
          await sendEmailVerification(cred.user);
          verificationSent = true;
        } catch {
          verificationSent = false;
        }
        return { verificationSent };
      } catch (err) {
        pendingRegistrationRef.current = null;
        throw err;
      }
    },
    [],
  );

  const sendResetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const updateAccountProfile = useCallback(
    async (data: { displayName: string; institution: string; role: UserRole }) => {
      const safeName = data.displayName.trim().slice(0, 80);
      const safeInst = data.institution.trim().slice(0, 120);
      if (auth.currentUser && safeName) {
        await updateProfile(auth.currentUser, { displayName: safeName });
        setProfileDisplayName(safeName);
      }
      const nextSettings = sanitizeSettings({
        ...settingsRef.current,
        institution: safeInst,
        role: data.role,
      });
      setSettings(nextSettings);
      if (auth.currentUser) {
        await flushCloudUpdate(nextSettings);
      }
    },
    [flushCloudUpdate],
  );

  const signOutUser = useCallback(async () => {
    if (pendingSaveTimerRef.current !== null) {
      window.clearTimeout(pendingSaveTimerRef.current);
      pendingSaveTimerRef.current = null;
    }
    await signOut(auth);
  }, []);

  const value = useMemo<AppPreferencesContextValue>(
    () => ({
      user,
      authReady,
      profileDisplayName,
      profilePhotoURL,
      settings,
      effectiveTheme,
      syncStatus,
      updateSettings,
      resetSettings,
      syncCompletedIdsToCloud,
      onCloudCompletedMerge,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendResetPassword,
      resendVerificationEmail,
      updateAccountProfile,
      signOutUser,
    }),
    [
      user,
      authReady,
      profileDisplayName,
      profilePhotoURL,
      settings,
      effectiveTheme,
      syncStatus,
      updateSettings,
      resetSettings,
      syncCompletedIdsToCloud,
      onCloudCompletedMerge,
      signInWithGoogle,
      signInWithEmail,
      registerWithEmail,
      sendResetPassword,
      resendVerificationEmail,
      updateAccountProfile,
      signOutUser,
    ],
  );

  return (
    <AppPreferencesContext.Provider value={value}>{children}</AppPreferencesContext.Provider>
  );
}

export function useAppPreferences(): AppPreferencesContextValue {
  const ctx = useContext(AppPreferencesContext);
  if (!ctx) {
    throw new Error('useAppPreferences must be used within AppPreferencesProvider');
  }
  return ctx;
}
