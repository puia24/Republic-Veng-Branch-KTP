import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  HeartHandshake,
  Home,
  Newspaper,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { PhotoLightbox } from './components/PhotoLightbox';
import { KtpDataProvider, useKtpData } from './context/KtpDataContext';
import { AppTab } from './types/ktp';
import { AdminPanelView } from './views/AdminPanelView';
import { GroupNewsView } from './views/GroupNewsView';
import { HomeDashboardView } from './views/HomeDashboardView';
import { HruaituteView } from './views/HruaituteView';
import { NoticesView } from './views/NoticesView';
import { NunTuihalteView } from './views/NunTuihalteView';
import { ProgramsView } from './views/ProgramsView';

interface LightboxState {
  src: string;
  title: string;
  subtitle?: string;
}

const NAV_ITEMS: {
  key: Exclude<AppTab, 'admin'>;
  desktopLabel: string;
  mobileLabel: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { key: 'home', desktopLabel: 'Home', mobileLabel: 'Home', icon: Home },
  { key: 'notices', desktopLabel: 'Branch Thu Thar', mobileLabel: 'Thu Thar', icon: Bell },
  { key: 'group_news', desktopLabel: 'Group News', mobileLabel: 'Groups', icon: Newspaper },
  { key: 'programs', desktopLabel: 'Inkhawm Hun Ruat', mobileLabel: 'Hun Ruat', icon: Calendar },
  { key: 'hruaitute', desktopLabel: 'Hruaitute', mobileLabel: 'Hruaitute', icon: Users },
  { key: 'nun_tuihalte_tan', desktopLabel: 'Nun tuihalte tan', mobileLabel: 'Tuihalte', icon: HeartHandshake },
];

const AppShell: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);
  const { dataError, isAuthorizedAdmin } = useKtpData();

  const handleNavigate = (tab: AppTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleZoomPhoto = (src: string, title: string, subtitle?: string) => {
    setLightbox({ src, title, subtitle });
  };

  return (
    <div className="min-h-screen bg-[#FAF7F4] text-[#24140D] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF7F4]/95 backdrop-blur-md border-b border-[#E6DDD3]">
        <div className="max-w-7xl mx-auto px-4 md:px-6 h-[52px] lg:h-16 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="text-left font-heading text-base lg:text-lg font-extrabold tracking-tight text-[#4A2C1D] whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2C1D] rounded-lg"
          >
            Republic Veng Branch KTP
          </button>

          {/* Zone 2: Desktop Single-Line Text Nav */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-5 xl:gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavigate(item.key)}
                  className={`text-sm font-semibold whitespace-nowrap shrink-0 py-2 border-b-2 transition-colors ${
                    active
                      ? 'text-[#4A2C1D] border-[#4A2C1D]'
                      : 'text-[#6E584B] border-transparent hover:text-[#24140D]'
                  }`}
                >
                  {item.desktopLabel}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Install Prompt */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 lg:px-4 py-2 rounded-xl text-xs lg:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px] lg:min-h-[44px] ${
                activeTab === 'admin'
                  ? 'bg-[#24140D] text-white'
                  : 'bg-[#4A2C1D] text-white hover:bg-[#3B2216]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{isAuthorizedAdmin ? 'Admin Console' : 'Admin'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-6 pt-6 pb-24 lg:pb-12">
        <div className="sm:hidden mb-4 flex justify-end empty:hidden">
          <PWAInstallButton compact />
        </div>

        {dataError && (
          <div className="mb-6 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs md:text-sm text-[#4A2C1D]">
            {dataError}
          </div>
        )}

        {activeTab === 'home' && (
          <HomeDashboardView
            onNavigate={handleNavigate}
            onZoomPhoto={handleZoomPhoto}
          />
        )}
        {activeTab === 'notices' && <NoticesView onZoomPhoto={handleZoomPhoto} />}
        {activeTab === 'group_news' && <GroupNewsView onZoomPhoto={handleZoomPhoto} />}
        {activeTab === 'programs' && <ProgramsView />}
        {activeTab === 'hruaitute' && <HruaituteView onZoomPhoto={handleZoomPhoto} />}
        {activeTab === 'nun_tuihalte_tan' && (
          <NunTuihalteView onZoomPhoto={handleZoomPhoto} />
        )}
        {activeTab === 'admin' && <AdminPanelView />}
      </main>

      {/* Desktop Footer */}
      <footer className="hidden lg:block border-t border-[#E6DDD3] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-5 flex items-center justify-between text-xs text-[#6E584B]">
          <span>Republic Veng Branch KTP · Kristian Thalai Pawl</span>
          <span>Rawngbawl tura chhandam</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (< 1024px) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E6DDD3] pb-safe"
      >
        <div className="grid grid-cols-6 h-[60px] items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleNavigate(item.key)}
                className={`flex flex-col items-center justify-center h-full px-1 transition-colors ${
                  active ? 'text-[#4A2C1D]' : 'text-[#6E584B] hover:text-[#24140D]'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span
                  className={`mt-1 text-[10px] leading-none truncate max-w-full ${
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
      <KtpDataProvider>
        <AppShell />
      </KtpDataProvider>
    </ErrorBoundary>
  );
}
