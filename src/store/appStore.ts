import { create } from 'zustand';
import { env } from '@/config/env';
import i18n, {
  DEFAULT_LOCALE,
  isSupportedLocale,
  type AppLocale,
} from '@/locales';
import {
  WebApp,
  clearIntroSeen,
  hapticSelection,
  loadIntroSeen,
  markIntroSeen,
  persistValue,
  readPersistedValue,
} from '@/services/telegram';

/** App-level navigation screens (no React Router in Phase A–D). */
export type AppScreen =
  | 'boot'
  | 'intro'
  | 'menu'
  | 'search'
  | 'setup'
  | 'game'
  | 'settings';

export type AppState = {
  screen: AppScreen;
  /** True after CloudStorage/localStorage says intro was already seen. */
  introSeen: boolean;
  /** Prefs loaded from storage — gate UI until true. */
  prefsHydrated: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  /** Show the green "possible moves" points on the board. */
  showHints: boolean;
  language: AppLocale;

  hydratePrefs: () => Promise<void>;
  setScreen: (screen: AppScreen) => void;
  /** Navigate to Main Menu (used by in-app back controls). */
  goToMenu: () => void;
  completeIntro: () => Promise<void>;
  skipIntro: () => Promise<void>;
  resetIntroPreference: () => Promise<void>;
  setSoundEnabled: (value: boolean) => void;
  setHapticsEnabled: (value: boolean) => void;
  setReducedMotion: (value: boolean) => void;
  setShowHints: (value: boolean) => void;
  setLanguage: (value: AppLocale) => void;
};

const PREFS_KEY = 'nard.prefs';

type StoredPrefs = {
  soundEnabled?: boolean;
  hapticsEnabled?: boolean;
  reducedMotion?: boolean;
  showHints?: boolean;
  language?: string;
};

function preferReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Adds/removes the "reduce-motion" class (CSS in styles/index.css turns animations off). */
function applyMotionClass(reduced: boolean): void {
  try {
    document.documentElement.classList.toggle('reduce-motion', reduced);
  } catch {
    // Ignore.
  }
}

/** Saved choice first, then the user's Telegram language, then Armenian. */
function detectLanguage(stored?: string): AppLocale {
  if (isSupportedLocale(stored)) return stored;
  try {
    const code = (WebApp.initDataUnsafe?.user?.language_code ?? '')
      .slice(0, 2)
      .toLowerCase();
    if (isSupportedLocale(code)) return code;
  } catch {
    // Ignore outside Telegram.
  }
  return DEFAULT_LOCALE;
}

function applyLanguage(lang: AppLocale): void {
  void i18n.changeLanguage(lang);
  try {
    document.documentElement.lang = lang;
  } catch {
    // Ignore.
  }
}

async function loadPrefs(): Promise<StoredPrefs> {
  try {
    const raw = await readPersistedValue(PREFS_KEY);
    return raw ? (JSON.parse(raw) as StoredPrefs) : {};
  } catch {
    return {};
  }
}

function savePrefs(s: AppState): void {
  void persistValue(
    PREFS_KEY,
    JSON.stringify({
      soundEnabled: s.soundEnabled,
      hapticsEnabled: s.hapticsEnabled,
      reducedMotion: s.reducedMotion,
      showHints: s.showHints,
      language: s.language,
    }),
  );
}

export const useAppStore = create<AppState>((set, get) => ({
  screen: 'boot',
  introSeen: false,
  prefsHydrated: false,
  soundEnabled: true,
  hapticsEnabled: true,
  reducedMotion: preferReducedMotion(),
  showHints: true,
  language: DEFAULT_LOCALE,

  hydratePrefs: async () => {
    const seen = env.forceIntro ? false : await loadIntroSeen();
    const stored = await loadPrefs();
    const reduced = preferReducedMotion();
    applyMotionClass(reduced);

    const language = detectLanguage(stored.language);
    applyLanguage(language);

    set({
      introSeen: seen,
      reducedMotion: reduced,
      soundEnabled: stored.soundEnabled ?? true,
      hapticsEnabled: true,
      showHints: stored.showHints ?? true,
      language,
      prefsHydrated: true,
      screen: seen ? 'menu' : 'intro',
    });
  },

  setScreen: (screen) => {
    if (get().hapticsEnabled) hapticSelection();
    set({ screen });
  },

  goToMenu: () => {
    if (get().hapticsEnabled) hapticSelection();
    set({ screen: 'menu' });
  },

  completeIntro: async () => {
    await markIntroSeen();
    set({ introSeen: true, screen: 'menu' });
  },

  skipIntro: async () => {
    if (get().hapticsEnabled) hapticSelection();
    await markIntroSeen();
    set({ introSeen: true, screen: 'menu' });
  },

  resetIntroPreference: async () => {
    await clearIntroSeen();
    set({ introSeen: false });
  },

  setSoundEnabled: (soundEnabled) => {
    set({ soundEnabled });
    savePrefs(get());
  },
  setHapticsEnabled: (hapticsEnabled) => {
    set({ hapticsEnabled });
    savePrefs(get());
  },
  setReducedMotion: (reducedMotion) => {
    applyMotionClass(reducedMotion);
    set({ reducedMotion });
    savePrefs(get());
  },
  setShowHints: (showHints) => {
    set({ showHints });
    savePrefs(get());
  },
  setLanguage: (language) => {
    applyLanguage(language);
    set({ language });
    savePrefs(get());
  },
}));
