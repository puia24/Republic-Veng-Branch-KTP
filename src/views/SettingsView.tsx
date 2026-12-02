import React, { useState } from 'react';
import { Bell, BellOff, Check, Laptop, Moon, Palette, Send, Sun } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { KTP_GROUPS, ThemeOption } from '../types/ktp';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface ThemeChoice {
  id: ThemeOption;
  label: string;
  description: string;
  swatches: [string, string, string];
  icon: React.FC<{ className?: string }>;
}

const THEME_CHOICES: ThemeChoice[] = [
  {
    id: 'system',
    label: 'System Default',
    description: 'Device light/dark mode a zui nghal ang',
    swatches: ['#FAF7F4', '#4A2C1D', '#140E0A'],
    icon: Laptop,
  },
  {
    id: 'brown_bear',
    label: 'Brown Bear & White',
    description: 'Warm ivory canvas leh Brown Bear rawng',
    swatches: ['#FAF7F4', '#FFFFFF', '#4A2C1D'],
    icon: Sun,
  },
  {
    id: 'dark_espresso',
    label: 'Dark Espresso',
    description: 'Zan lam leh mit hahdamna tur Dark theme',
    swatches: ['#140E0A', '#201712', '#D4A373'],
    icon: Moon,
  },
  {
    id: 'ktp_sky',
    label: 'KTP Sky & White',
    description: 'Official KTP logo pawla thlurbing theme',
    swatches: ['#F3F8FE', '#78AAE6', '#1F4E8C'],
    icon: Palette,
  },
  {
    id: 'warm_olive',
    label: 'Warm Olive',
    description: 'Hnim hring leh parchment theme',
    swatches: ['#F4F7F3', '#E8EFE5', '#2D4F38'],
    icon: Palette,
  },
];

export const SettingsView: React.FC = () => {
  const {
    theme,
    resolvedTheme,
    setTheme,
    notifications,
    updateNotifications,
    permissionState,
    requestNotificationPermission,
    sendLocalNotification,
  } = useSettings();

  const [testFeedback, setTestFeedback] = useState<string | null>(null);

  const handleToggleMasterNotifications = async () => {
    setTestFeedback(null);
    if (!notifications.enabled) {
      if (permissionState !== 'granted') {
        const res = await requestNotificationPermission();
        if (res === 'denied') {
          setTestFeedback(
            'Browser notification block a ni. Browser settings-ah allow rawh.'
          );
          return;
        }
        if (res === 'unsupported') {
          setTestFeedback('He browser hian web notification a support lo.');
          return;
        }
      }
      updateNotifications({ enabled: true });
      setTestFeedback('Notification on a ni tawh e.');
    } else {
      updateNotifications({ enabled: false });
      setTestFeedback('Notification off a ni.');
    }
  };

  const handleSendTest = async () => {
    setTestFeedback(null);
    if (permissionState !== 'granted') {
      const res = await requestNotificationPermission();
      if (res !== 'granted') {
        setTestFeedback('Notification permission phalna pek hmasak a ngai.');
        return;
      }
    }
    const ok = await sendLocalNotification(
      'Republic Veng Branch KTP',
      'Notification a thleng tha e. Branch leh Group thu tharte i hre zung zung thei ang.'
    );
    setTestFeedback(
      ok
        ? 'Test notification thawn chhuah a ni.'
        : 'Notification thawn chhuah theih a ni rih lo.'
    );
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-ink">App Settings</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Theme thlan leh notification kalphungte i duh angin siam rem rawh
        </p>
      </div>

      {/* Theme Selection */}
      <section
        aria-labelledby="theme-settings-heading"
        className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="theme-settings-heading" className="text-lg font-bold text-ink">
              Theme &amp; Appearance
            </h2>
            <p className="text-xs md:text-sm text-ink-muted mt-0.5">
              System theme emaw theme dang i duh ber thlang rawh
            </p>
          </div>
          <span className="text-xs font-medium text-ink-muted">
            Active: {THEME_CHOICES.find((t) => t.id === resolvedTheme)?.label ?? 'Brown Bear'}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {THEME_CHOICES.map((choice) => {
            const Icon = choice.icon;
            const selected = theme === choice.id;
            return (
              <button
                key={choice.id}
                type="button"
                onClick={() => setTheme(choice.id)}
                className={`text-left rounded-2xl p-4 border transition-colors flex flex-col justify-between gap-3 min-h-[112px] ${
                  selected
                    ? 'border-accent bg-subtle'
                    : 'border-hairline bg-canvas hover:bg-subtle/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-accent shrink-0" />
                    <span className="text-sm font-bold text-ink">{choice.label}</span>
                  </div>
                  {selected && (
                    <span className="w-5 h-5 rounded-full bg-accent text-accent-fg flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>

                <p className="text-xs text-ink-muted leading-relaxed">
                  {choice.description}
                </p>

                <div className="flex items-center gap-1.5 pt-1">
                  {choice.swatches.map((hex, idx) => (
                    <span
                      key={idx}
                      className="w-5 h-5 rounded-md border border-hairline"
                      style={{ backgroundColor: hex }}
                      aria-hidden="true"
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Notification Settings */}
      <section
        aria-labelledby="notification-settings-heading"
        className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-subtle text-accent flex items-center justify-center shrink-0">
              {notifications.enabled ? (
                <Bell className="w-5 h-5" />
              ) : (
                <BellOff className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2
                id="notification-settings-heading"
                className="text-lg font-bold text-ink"
              >
                Notifications
              </h2>
              <p className="text-xs md:text-sm text-ink-muted mt-0.5">
                Branch News, Group News, leh Hun Ruat thar awm huna hriattirna dawnna
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleToggleMasterNotifications()}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[44px] ${
              notifications.enabled && permissionState === 'granted'
                ? 'bg-accent text-accent-fg hover:bg-accent-hover'
                : 'border border-hairline bg-canvas text-ink hover:bg-subtle'
            }`}
          >
            {notifications.enabled && permissionState === 'granted'
              ? 'Notifications On'
              : 'Enable Notifications'}
          </button>
        </div>

        <div className="text-xs text-ink-muted">
          Browser permission:{' '}
          <strong className="text-ink">
            {permissionState === 'granted'
              ? 'Allowed'
              : permissionState === 'denied'
                ? 'Blocked'
                : permissionState === 'unsupported'
                  ? 'Not supported'
                  : 'Not set'}
          </strong>
        </div>

        <div className="border-t border-divider pt-4 space-y-3">
          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer min-h-[44px]">
            <div>
              <p className="text-sm font-semibold text-ink">Branch News</p>
              <p className="text-xs text-ink-muted">Branch thu thar dah thar apiang hriattirna</p>
            </div>
            <input
              type="checkbox"
              checked={notifications.branchNews}
              onChange={(e) => updateNotifications({ branchNews: e.target.checked })}
              className="w-5 h-5 accent-[var(--bear-primary)] rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer min-h-[44px]">
            <div>
              <p className="text-sm font-semibold text-ink">Group News</p>
              <p className="text-xs text-ink-muted">Group thu thar post thar hriattirna</p>
            </div>
            <input
              type="checkbox"
              checked={notifications.groupNews}
              onChange={(e) => updateNotifications({ groupNews: e.target.checked })}
              className="w-5 h-5 accent-[var(--bear-primary)] rounded cursor-pointer"
            />
          </label>

          {notifications.groupNews && (
            <div className="pl-0 sm:pl-4 pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label htmlFor="fav-group-select" className="text-xs font-medium text-ink-muted">
                Group thlan bik (Group News hriattirna atan):
              </label>
              <select
                id="fav-group-select"
                value={notifications.favoriteGroup}
                onChange={(e) =>
                  updateNotifications({
                    favoriteGroup: e.target.value as 'All' | (typeof KTP_GROUPS)[number],
                  })
                }
                className="rounded-xl border border-hairline bg-canvas px-3 py-2 text-xs font-semibold text-ink min-h-[40px]"
              >
                <option value="All">All Groups</option>
                {KTP_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          )}

          <label className="flex items-center justify-between gap-4 py-2 cursor-pointer min-h-[44px]">
            <div>
              <p className="text-sm font-semibold text-ink">Inkhawm &amp; Fellowship Hun Ruat</p>
              <p className="text-xs text-ink-muted">Hun ruat thar dah belh huna hriattirna</p>
            </div>
            <input
              type="checkbox"
              checked={notifications.programs}
              onChange={(e) => updateNotifications({ programs: e.target.checked })}
              className="w-5 h-5 accent-[var(--bear-primary)] rounded cursor-pointer"
            />
          </label>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-divider">
          <button
            type="button"
            onClick={() => void handleSendTest()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-hairline bg-canvas text-ink text-xs md:text-sm font-semibold hover:bg-subtle transition-colors min-h-[44px]"
          >
            <Send className="w-4 h-4 text-accent" />
            <span>Send Test Notification</span>
          </button>

          {testFeedback && (
            <p className="text-xs font-medium text-ink-muted">{testFeedback}</p>
          )}
        </div>
      </section>

      {/* App Install Section */}
      <section className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-ink">Install App (A thlawn — Free PWA)</h2>
          <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
            App Store / Play Store ngai lovin phone Home Screen-ah a thlawna install theih a ni (iOS: Safari Share &rarr; Add to Home Screen; Android: Chrome &rarr; Install App).
          </p>
        </div>
        <PWAInstallButton />
      </section>
    </div>
  );
};
