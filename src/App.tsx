import React, { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  Globe,
  HeartHandshake,
  Home,
  Newspaper,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PhotoLightbox } from './components/PhotoLightbox';
import { KtpDataProvider, useKtpData } from './context/KtpDataContext';
import { SettingsProvider } from './context/SettingsContext';
import { AppTab } from './types/ktp';
import { AboutView } from './views/AboutView';
import { AdminPanelView, AdminSection } from './views/AdminPanelView';
import { GroupNewsView } from './views/GroupNewsView';
import { HomeDashboardView } from './views/HomeDashboardView';
import { HruaituteView } from './views/HruaituteView';
import { MemberDinhmunView } from './views/MemberDinhmunView';
import { MissionaryView } from './views/MissionaryView';
import { NoticesView } from './views/NoticesView';
import { NunTuihalteView } from './views/NunTuihalteView';
import { ProgramsView } from './views/ProgramsView';
import { SettingsView } from './views/SettingsView';

interface LightboxState {
  src: string;
  title: string;
  subtitle?: string;
}

const OFFICIAL_KTP_LOGO = '/assets/aistudio/KTP_LOGO_RGB_353e1be9.png';

function isAdminEntryUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return hash === '#admin' || params.get('admin') === '1' || path === '/admin';
}

const NAV_ITEMS: {
  key: Exclude<AppTab, 'admin' | 'about'>;
  desktopLabel: string;
  mobileLabel: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { key: 'home', desktopLabel: 'Home', mobileLabel: 'Home', icon: Home },
  { key: 'notices', desktopLabel: 'Branch News', mobileLabel: 'Branch News', icon: Bell },
  { key: 'group_news', desktopLabel: 'Group News', mobileLabel: 'Group News', icon: Newspaper },
  { key: 'programs', desktopLabel: 'Hun Ruat', mobileLabel: 'Hun Ruat', icon: Calendar },
  { key: 'hruaitute', desktopLabel: 'Hruaitute', mobileLabel: 'Hruaitute', icon: Users },
  {
    key: 'member_dinhmun',
    desktopLabel: 'Member Dinhmun',
    mobileLabel: 'Member Dinhmun',
    icon: BarChart3,
  },
  {
    key: 'missionary',
    desktopLabel: 'Missionary',
    mobileLabel: 'Missionary',
    icon: Globe,
  },
  {
    key: 'nun_tuihalte_tan',
    desktopLabel: 'Nun Tuihalte Tan',
    mobileLabel: 'Nun Tuihalte Tan',
    icon: HeartHandshake,
  },
  { key: 'settings', desktopLabel: 'Settings', mobileLabel: 'Settings', icon: Settings },
];

const AppShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(() =>
    isAdminEntryUrl() ? 'admin' : 'home'
  );
  const [adminInitialTab, setAdminInitialTab] = useState<AdminSection | undefined>(undefined);
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const { dataError, isAuthorizedAdmin } = useKtpData();
  const brandTapCountRef = useRef(0);
  const brandTapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const onHashOrPop = () => {
      if (isAdminEntryUrl()) {
        setActiveTab('admin');
      }
    };
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  const handleNavigate = (tab: AppTab, adminSection?: AdminSection) => {
    if (tab === 'admin' && adminSection) {
      setAdminInitialTab(adminSection);
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBrandTap = () => {
    brandTapCountRef.current += 1;
    if (brandTapTimerRef.current) {
      window.clearTimeout(brandTapTimerRef.current);
    }
    if (brandTapCountRef.current >= 5) {
      brandTapCountRef.current = 0;
      handleNavigate('admin');
      return;
    }
    brandTapTimerRef.current = window.setTimeout(() => {
      brandTapCountRef.current = 0;
    }, 2000);
    handleNavigate('home');
  };

  const handleZoomPhoto = (src: string, title: string, subtitle?: string) => {
    setLightbox({ src, title, subtitle });
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-canvas text-ink flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-canvas/95 backdrop-blur-md border-b border-hairline">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 h-[52px] lg:h-16 flex items-center justify-between gap-2 sm:gap-3 lg:gap-4">
          {/* Zone 1: Brand Mark & Title (5 quick taps opens Admin sign-in) */}
          <button
            type="button"
            onClick={handleBrandTap}
            className="min-w-0 flex-1 lg:flex-initial inline-flex items-center gap-2 text-left font-heading text-[13px] sm:text-base lg:text-lg font-extrabold tracking-tight text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
          >
            <img
              src={OFFICIAL_KTP_LOGO}
              alt="KṬP Logo"
              referrerPolicy="no-referrer"
              className="w-7 h-7 lg:w-8 lg:h-8 object-contain shrink-0"
            />
            <span className="truncate">Republic Veng Branch KṬP</span>
          </button>

          {/* Zone 2: Desktop Single-Line Text Nav */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-2.5 xl:gap-4"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavigate(item.key)}
                  className={`text-[12.5px] xl:text-sm font-semibold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors ${
                    active
                      ? 'text-accent border-accent'
                      : 'text-ink-muted border-transparent hover:text-ink'
                  }`}
                >
                  {item.desktopLabel}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Install Prompt + Authorized Admin Console (hidden from non-admins) */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            {isAuthorizedAdmin && (
              <button
                type="button"
                onClick={() => handleNavigate('admin')}
                className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 lg:px-4 py-2 rounded-xl text-xs lg:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px] lg:min-h-[44px] ${
                  activeTab === 'admin'
                    ? 'bg-accent-hover text-accent-fg'
                    : 'bg-accent text-accent-fg hover:bg-accent-hover'
                }`}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Admin Console</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 min-w-0 max-w-7xl w-full mx-auto px-3.5 sm:px-4 md:px-6 pt-5 sm:pt-6 pb-24 lg:pb-12">
        <div className="sm:hidden mb-4 flex justify-end empty:hidden">
          <PWAInstallButton compact />
        </div>

        {dataError && (
          <div className="mb-6 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs md:text-sm text-ink">
            {dataError}
          </div>
        )}

        {activeTab === 'home' && (
          <HomeDashboardView
            onNavigate={handleNavigate}
            onEditStats={() => handleNavigate('admin', 'group_stats')}
            onZoomPhoto={handleZoomPhoto}
          />
        )}
        {activeTab === 'about' && <AboutView onBack={() => handleNavigate('home')} />}
        {activeTab === 'notices' && <NoticesView onZoomPhoto={handleZoomPhoto} />}
        {activeTab === 'group_news' && <GroupNewsView onZoomPhoto={handleZoomPhoto} />}
        {activeTab === 'programs' && <ProgramsView />}
        {activeTab === 'hruaitute' && <HruaituteView onZoomPhoto={handleZoomPhoto} />}
        {activeTab === 'member_dinhmun' && (
          <MemberDinhmunView onEdit={() => handleNavigate('admin', 'group_stats')} />
        )}
        {activeTab === 'missionary' && (
          <MissionaryView
            onZoomPhoto={handleZoomPhoto}
            onManage={() => handleNavigate('admin', 'missionaries')}
          />
        )}
        {activeTab === 'nun_tuihalte_tan' && (
          <NunTuihalteView onZoomPhoto={handleZoomPhoto} />
        )}
        {activeTab === 'settings' && <SettingsView />}
        {activeTab === 'admin' && <AdminPanelView initialTab={adminInitialTab} />}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden lg:block border-t border-hairline bg-surface">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-ink-muted">
          <span className="inline-flex items-center gap-2">
            <img
              src={OFFICIAL_KTP_LOGO}
              alt=""
              aria-hidden="true"
              className="w-5 h-5 object-contain"
            />
            <span>Republic Veng Branch KṬP · Kristian Ṭhalai Pawl</span>
          </span>
          <span>Rawngbawl tura chhandam</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (< 1024px) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface/95 backdrop-blur-md border-t border-hairline pb-safe"
      >
        <div className="flex items-center h-[60px] overflow-x-auto no-scrollbar px-2 gap-1.5 md:justify-around">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavigate(item.key)}
                className={`flex flex-col items-center justify-center h-full px-2.5 shrink-0 transition-colors ${
                  active ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span
                  className={`mt-1 text-[10px] leading-none whitespace-nowrap ${
                    active ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Zoomable Photo Lightbox */}
      {lightbox && (
        <PhotoLightbox
          src={lightbox.src}
          title={lightbox.title}
          subtitle={lightbox.subtitle}
          onClose={() => setLightbox(null)}
        />
      )}

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <SettingsProvider>
        <KtpDataProvider>
          <AppShell />
        </KtpDataProvider>
      </SettingsProvider>
    </ErrorBoundary>
  );
}
