import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { NotificationPreferences, ThemeOption } from '../types/ktp';

const THEME_STORAGE_KEY = 'rvb_ktp_theme';
const NOTIF_STORAGE_KEY = 'rvb_ktp_notifications';

const DEFAULT_NOTIFICATIONS: NotificationPreferences = {
  enabled: false,
  branchNews: true,
  groupNews: true,
  programs: true,
  favoriteGroup: 'All',
};

type ResolvedTheme = Exclude<ThemeOption, 'system'>;

interface SettingsContextValue {
  theme: ThemeOption;
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemeOption) => void;
  notifications: NotificationPreferences;
  updateNotifications: (patch: Partial<NotificationPreferences>) => void;
  permissionState: NotificationPermission | 'unsupported';
  requestNotificationPermission: () => Promise<NotificationPermission | 'unsupported'>;
  sendLocalNotification: (title: string, body: string) => Promise<boolean>;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

function getThemeColorMeta(resolved: ResolvedTheme): string {
  switch (resolved) {
    case 'dark_espresso':
      return '#140E0A';
    case 'ktp_sky':
      return '#1F4E8C';
    case 'warm_olive':
      return '#2D4F38';
    case 'brown_bear':
    default:
      return '#4A2C1D';
  }
}

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeOption>(() => {
    if (typeof window === 'undefined') return 'system';
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeOption | null;
    if (
      saved === 'system' ||
      saved === 'brown_bear' ||
      saved === 'dark_espresso' ||
      saved === 'ktp_sky' ||
      saved === 'warm_olive'
    ) {
      return saved;
    }
    return 'system';
  });

  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(getSystemDark);

  const [notifications, setNotifications] = useState<NotificationPreferences>(() => {
    if (typeof window === 'undefined') return DEFAULT_NOTIFICATIONS;
    try {
      const raw = localStorage.getItem(NOTIF_STORAGE_KEY);
      if (!raw) return DEFAULT_NOTIFICATIONS;
      return { ...DEFAULT_NOTIFICATIONS, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_NOTIFICATIONS;
    }
  });

  const [permissionState, setPermissionState] = useState<
    NotificationPermission | 'unsupported'
  >(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: ResolvedTheme =
    theme === 'system'
      ? systemPrefersDark
        ? 'dark_espresso'
        : 'brown_bear'
      : theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    if (resolvedTheme === 'dark_espresso') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', getThemeColorMeta(resolvedTheme));
    }
  }, [resolvedTheme]);

  const setTheme = useCallback((next: ThemeOption) => {
    setThemeState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const updateNotifications = useCallback((patch: Partial<NotificationPreferences>) => {
    setNotifications((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const requestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermissionState('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setPermissionState(result);
      if (result === 'granted') {
        updateNotifications({ enabled: true });
      } else if (result === 'denied') {
        updateNotifications({ enabled: false });
      }
      return result;
    } catch {
      return Notification.permission;
    }
  }, [updateNotifications]);

  const sendLocalNotification = useCallback(
    async (title: string, body: string): Promise<boolean> => {
      if (typeof window === 'undefined' || !('Notification' in window)) return false;
      if (Notification.permission !== 'granted') return false;

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.showNotification(title, {
              body,
              icon: '/pwa-192x192.png',
              badge: '/pwa-192x192.png',
            });
            return true;
          }
        }
        new Notification(title, {
          body,
          icon: '/pwa-192x192.png',
        });
        return true;
      } catch {
        return false;
      }
    },
    []
  );

  return (
    <SettingsContext.Provider
      value={{
        theme,
        resolvedTheme,
        setTheme,
        notifications,
        updateNotifications,
        permissionState,
        requestNotificationPermission,
        sendLocalNotification,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
