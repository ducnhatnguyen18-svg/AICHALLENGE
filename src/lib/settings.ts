export type ThemeMode = 'light' | 'dark' | 'auto';
export type FontScale = 'sm' | 'md' | 'lg';
export type UserRole = 'student' | 'instructor';

export interface AppSettings {
  themeMode: ThemeMode;
  autoLightStartHour: number;
  autoDarkStartHour: number;
  fontScale: FontScale;
  showGridByDefault: boolean;
  animationSpeed: number;
  reducedMotion: boolean;
  socraticByDefault: boolean;
  autoSaveCustomLabs: boolean;
  syncProgressCloud: boolean;
  role: UserRole;
  institution: string;
}

export const SETTINGS_STORAGE_KEY = 'mathhelp_settings_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'auto',
  autoLightStartHour: 6,
  autoDarkStartHour: 18,
  fontScale: 'md',
  showGridByDefault: true,
  animationSpeed: 1.0,
  reducedMotion: false,
  socraticByDefault: false,
  autoSaveCustomLabs: true,
  syncProgressCloud: true,
  role: 'student',
  institution: '',
};

function clampIntHour(v: unknown, fallback: number): number {
  const n = typeof v === 'number' ? Math.round(v) : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(23, Math.round(n)));
}

function clampSpeed(v: unknown, fallback: number): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.round(Math.max(0.5, Math.min(2.0, n)) * 10) / 10;
}

export function sanitizeSettings(raw: Partial<AppSettings> | null | undefined): AppSettings {
  const src = raw && typeof raw === 'object' ? raw : {};
  const themeMode: ThemeMode =
    src.themeMode === 'light' || src.themeMode === 'dark' || src.themeMode === 'auto'
      ? src.themeMode
      : DEFAULT_SETTINGS.themeMode;
  const fontScale: FontScale =
    src.fontScale === 'sm' || src.fontScale === 'md' || src.fontScale === 'lg'
      ? src.fontScale
      : DEFAULT_SETTINGS.fontScale;
  const role: UserRole =
    src.role === 'student' || src.role === 'instructor' ? src.role : DEFAULT_SETTINGS.role;

  return {
    themeMode,
    autoLightStartHour: clampIntHour(src.autoLightStartHour, DEFAULT_SETTINGS.autoLightStartHour),
    autoDarkStartHour: clampIntHour(src.autoDarkStartHour, DEFAULT_SETTINGS.autoDarkStartHour),
    fontScale,
    showGridByDefault:
      typeof src.showGridByDefault === 'boolean'
        ? src.showGridByDefault
        : DEFAULT_SETTINGS.showGridByDefault,
    animationSpeed: clampSpeed(src.animationSpeed, DEFAULT_SETTINGS.animationSpeed),
    reducedMotion:
      typeof src.reducedMotion === 'boolean' ? src.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
    socraticByDefault:
      typeof src.socraticByDefault === 'boolean'
        ? src.socraticByDefault
        : DEFAULT_SETTINGS.socraticByDefault,
    autoSaveCustomLabs:
      typeof src.autoSaveCustomLabs === 'boolean'
        ? src.autoSaveCustomLabs
        : DEFAULT_SETTINGS.autoSaveCustomLabs,
    syncProgressCloud:
      typeof src.syncProgressCloud === 'boolean'
        ? src.syncProgressCloud
        : DEFAULT_SETTINGS.syncProgressCloud,
    role,
    institution:
      typeof src.institution === 'string' ? src.institution.trim().slice(0, 120) : '',
  };
}

export function loadLocalSettings(): AppSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return sanitizeSettings(parsed);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveLocalSettings(settings: AppSettings): void {
  try {
    window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitizeSettings(settings)));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Resolves the effective display theme ('light' | 'dark') based on user setting
 * and the device's local clock when themeMode === 'auto'.
 */
export function resolveEffectiveTheme(
  settings: Pick<AppSettings, 'themeMode' | 'autoLightStartHour' | 'autoDarkStartHour'>,
  now: Date = new Date(),
): 'light' | 'dark' {
  if (settings.themeMode === 'light') return 'light';
  if (settings.themeMode === 'dark') return 'dark';

  const hour = now.getHours();
  const lightStart = clampIntHour(settings.autoLightStartHour, 6);
  const darkStart = clampIntHour(settings.autoDarkStartHour, 18);

  if (lightStart === darkStart) return 'light';
  if (lightStart < darkStart) {
    return hour >= lightStart && hour < darkStart ? 'light' : 'dark';
  }
  // Wrap-around case (e.g., light starts at 20:00, dark starts at 08:00)
  return hour >= lightStart || hour < darkStart ? 'light' : 'dark';
}

export function formatHour(hour: number): string {
  const h = Math.max(0, Math.min(23, Math.round(hour)));
  return `${String(h).padStart(2, '0')}:00`;
}

export function applyDocumentPreferences(settings: AppSettings, effectiveTheme: 'light' | 'dark'): void {
  const root = document.documentElement;
  root.classList.toggle('dark', effectiveTheme === 'dark');
  root.dataset.theme = effectiveTheme;
  root.dataset.fontScale = settings.fontScale;
  root.dataset.reducedMotion = settings.reducedMotion ? 'true' : 'false';
  root.style.colorScheme = effectiveTheme;
}
