import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-subtle text-ink hover:bg-hairline/60 transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
          compact ? 'px-3 py-2 text-xs font-semibold' : 'px-4 py-2 text-sm font-semibold'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl border border-hairline bg-subtle text-ink hover:bg-hairline/60 transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
            compact ? 'px-3 py-2 text-xs font-semibold' : 'px-4 py-2 text-sm font-semibold'
          }`}
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>Install on iOS (Free)</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
          >
            <div className="w-full max-w-sm rounded-2xl bg-surface border border-hairline p-6 shadow-xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-accent-soft">
                    A thlawna Install Dan (App Store a ngai lo)
                  </p>
                  <h3 id="ios-install-title" className="mt-0.5 text-lg font-bold text-ink">
                    Install on iPhone / iPad
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-ink-muted hover:bg-subtle"
                  aria-label="Close install instructions"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-ink leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="font-bold tabular-nums text-accent">1.</span>
                  <span>
                    <strong>Safari</strong> browser-ah hawng rawh (WhatsApp/Facebook chhung atanga hawn a nih chuan <em>Open in Safari</em> hmet hmasa rawh).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-bold tabular-nums text-accent">2.</span>
                  <span>
                    Browser mawng lam emaw chung lama{' '}
                    <strong className="inline-flex items-center gap-1">
                      Share <Share className="w-3.5 h-3.5 inline" />
                    </strong>{' '}
                    icon hmet rawh.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-bold tabular-nums text-accent">3.</span>
                  <span>
                    Scroll thla la <strong>Add to Home Screen</strong> thlangin <strong>Add</strong> hmet rawh.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-accent-fg hover:bg-accent-hover transition-colors min-h-[44px]"
              >
                Aw le / Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-accent px-3.5 py-2 text-xs font-medium text-accent-fg shadow-lg border border-hairline">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Showing cached branch updates</span>
    </div>
  );
};
