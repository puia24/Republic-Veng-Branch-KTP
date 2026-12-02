import React from 'react';
import {
  ArrowRight,
  Calendar,
  Download,
  Edit3,
  ExternalLink,
  Instagram,
  Users,
  Youtube,
  ZoomIn,
} from 'lucide-react';
import { useKtpData } from '../context/KtpDataContext';
import { AppTab, formatDisplayDate } from '../types/ktp';
import { ProgramCard } from '../components/ProgramCard';
import { downloadPhotoHighClarity } from '../lib/photoUtils';

interface HomeDashboardViewProps {
  onNavigate: (tab: AppTab) => void;
  onEditStats?: () => void;
  onZoomPhoto: (photoUrl: string, title: string, subtitle?: string) => void;
}

const OFFICIAL_KTP_LOGO = '/assets/aistudio/KTP_LOGO_RGB_353e1be9.png';

const SOCIAL_PLATFORMS = [
  {
    name: 'YouTube',
    handle: 'Republic Veng Branch KTP',
    description: 'Sermons, special items, and branch event recordings.',
    url: 'https://www.youtube.com/channel/UCcbYffWPwUUfNcOrQHcsqAw',
    icon: Youtube,
  },
  {
    name: 'Instagram',
    handle: '@rep_veng_branch_ktp_official',
    description: 'Fellowship highlights, youth moments, and stories.',
    url: 'https://www.instagram.com/rep_veng_branch_ktp_official?utm_source=ig_web_button_share_sheet&avpt=ZDNlZDc0MzIxNw==',
    icon: Instagram,
  },
];

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  onNavigate,
  onEditStats,
  onZoomPhoto,
}) => {
  const { programs, notices, branchDinhmun, isAuthorizedAdmin, loading } = useKtpData();

  const featuredProgram =
    programs.find((p) => p.featured) ?? (programs.length > 0 ? programs[0] : null);
  const latestNotices = notices.slice(0, 3);

  const memberTotal = (branchDinhmun.mipa || 0) + (branchDinhmun.hmeichhia || 0);
  const boralTotal = (branchDinhmun.boralMipa || 0) + (branchDinhmun.boralHmeichhia || 0);
  const inneiGenderTotal =
    (branchDinhmun.inneiMipa || 0) + (branchDinhmun.inneiHmeichhia || 0);
  const inneiPlaceTotal =
    (branchDinhmun.inneiBiakInHawng || 0) + (branchDinhmun.inneiHmunDang || 0);
  const inneiTotal = inneiGenderTotal > 0 ? inneiGenderTotal : inneiPlaceTotal;

  return (
    <div className="space-y-10 min-w-0">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 min-w-0 bg-surface border border-hairline rounded-2xl p-5 sm:p-6 md:p-8 flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div>
            <div className="flex items-center gap-3.5">
              <img
                src={OFFICIAL_KTP_LOGO}
                alt="Official Kristian Thalai Pawl Logo"
                referrerPolicy="no-referrer"
                className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-accent-soft">
                  Kristian Thalai Pawl · Republic Veng Branch
                </p>
                <p className="text-xs text-ink-muted">
                  Rawngbawl tura chhandam
                </p>
              </div>
            </div>

            <h1 className="mt-5 text-2xl sm:text-3xl md:text-4xl font-extrabold text-ink leading-tight">
              Republic Veng Branch KTP
            </h1>
            <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed max-w-2xl">
              Branch Inkhawm leh Fellowship hun hrang hrang te, Branch leh Group thu tharte lo ngaihven la. Hruaitute i lo hriat a, biak duhna i neih chuah hetah hian biak theihna tur a awm bawk e.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('programs')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Inkhawm Hun Ruat</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('notices')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-hairline bg-canvas text-ink text-sm font-semibold hover:bg-subtle transition-colors min-h-[44px] whitespace-nowrap"
            >
              <span>Branch News</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Official KTP Logo Watermark + Branch dinhmun */}
        <div className="lg:col-span-6 min-w-0 rounded-2xl overflow-hidden border border-hairline bg-subtle text-ink relative flex flex-col justify-between p-5 sm:p-6 md:p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
          <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none select-none overflow-hidden">
            <img
              src={OFFICIAL_KTP_LOGO}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="w-56 h-56 md:w-72 md:h-72 object-contain opacity-[0.11]"
            />
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg md:text-xl font-extrabold text-ink">
              Branch dinhmun
            </h2>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('member_dinhmun')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface/80 hover:bg-surface border border-hairline text-accent text-xs font-semibold transition-colors min-h-[36px]"
              >
                <span>A kimchangin</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {isAuthorizedAdmin && (
                <button
                  type="button"
                  onClick={() => (onEditStats ? onEditStats() : onNavigate('admin'))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface/80 hover:bg-surface border border-hairline text-accent text-xs font-semibold transition-colors min-h-[36px]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          </div>

          <div className="relative z-10 mt-5 space-y-3.5">
            {/* Member zat (Branch pum member zat) */}
            <div className="rounded-xl bg-surface/85 backdrop-blur-xs border border-hairline p-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-xs font-semibold text-accent-soft">Member zat</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-ink tabular-nums">
                  {memberTotal}
                </p>
              </div>
              <div className="mt-3 pt-3 border-t border-divider grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted font-medium">Mipa</span>
                  <span className="font-bold text-ink tabular-nums">
                    {branchDinhmun.mipa}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted font-medium">Hmeichhia</span>
                  <span className="font-bold text-ink tabular-nums">
                    {branchDinhmun.hmeichhia}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Member boral zat (Mipa & Hmeichhia) */}
              <div className="rounded-xl bg-surface/85 backdrop-blur-xs border border-hairline p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-accent-soft">
                    Member boral zat
                  </p>
                  <p className="text-2xl font-extrabold text-ink tabular-nums">
                    {boralTotal}
                  </p>
                </div>
                <div className="mt-2.5 pt-2.5 border-t border-divider space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-muted">Mipa</span>
                    <span className="font-bold text-ink tabular-nums">
                      {branchDinhmun.boralMipa}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-muted">Hmeichhia</span>
                    <span className="font-bold text-ink tabular-nums">
                      {branchDinhmun.boralHmeichhia}
                    </span>
                  </div>
                </div>
              </div>

              {/* Innei zat (Mipa/Hmeichhia & Biak in hawng/Hmun dang) */}
              <div className="rounded-xl bg-surface/85 backdrop-blur-xs border border-hairline p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-accent-soft">
                    Innei zat
                  </p>
                  <p className="text-2xl font-extrabold text-ink tabular-nums">
                    {inneiTotal}
                  </p>
                </div>
                <div className="mt-2.5 pt-2.5 border-t border-divider space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-muted">Mipa / Hmeichhia</span>
                    <span className="font-bold text-ink tabular-nums">
                      {branchDinhmun.inneiMipa} / {branchDinhmun.inneiHmeichhia}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-muted">Biak in / Hmun dang</span>
                    <span className="font-bold text-ink tabular-nums">
                      {branchDinhmun.inneiBiakInHawng} / {branchDinhmun.inneiHmunDang}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HUN RUAT */}
      <section aria-labelledby="featured-program-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="min-w-0">
            <h2 id="featured-program-heading" className="text-xl md:text-2xl font-bold text-ink">
              HUN RUAT
            </h2>
            <p className="text-sm text-ink-muted">
              Inkhawm &amp; Fellowship hun ruat hrang hrangte
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('programs')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-soft transition-colors min-h-[44px] whitespace-nowrap shrink-0"
          >
            <span>All Programs</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading && !featuredProgram ? (
          <div className="bg-surface border border-hairline rounded-2xl p-6 animate-pulse h-44" />
        ) : featuredProgram ? (
          <ProgramCard program={featuredProgram} />
        ) : (
          <div className="bg-surface border border-hairline rounded-2xl p-6 text-sm text-ink-muted">
            No featured program scheduled yet. Check Inkhawm Hun Ruat for upcoming programs.
          </div>
        )}
      </section>

      {/* BRANCH THU THAR Preview */}
      <section aria-labelledby="home-notices-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="min-w-0">
            <h2 id="home-notices-heading" className="text-xl md:text-2xl font-bold text-ink">
              BRANCH THU THAR
            </h2>
            <p className="text-sm text-ink-muted">Branch thu thar hrang hrangte</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('notices')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-soft transition-colors min-h-[44px] whitespace-nowrap shrink-0"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading && latestNotices.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-surface border border-hairline rounded-2xl p-5 h-56 animate-pulse"
              />
            ))}
          </div>
        ) : latestNotices.length === 0 ? (
          <div className="bg-surface border border-hairline rounded-2xl p-6 text-sm text-ink-muted">
            No branch notices posted yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {latestNotices.map((notice) => {
              const displayDate = notice.date || formatDisplayDate(notice.createdAt);
              return (
                <article
                  key={notice.id}
                  className="bg-surface border border-hairline rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-w-0"
                >
                  <div>
                    {notice.photoUrl && (
                      <div className="relative aspect-[4/3] bg-subtle overflow-hidden group">
                        <button
                          type="button"
                          onClick={() =>
                            onZoomPhoto(notice.photoUrl!, notice.title, displayDate)
                          }
                          className="w-full h-full block focus:outline-none"
                          aria-label={`Zoom photo for ${notice.title}`}
                        >
                          <img
                            src={notice.photoUrl}
                            alt={notice.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                          />
                        </button>
                        <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onZoomPhoto(notice.photoUrl!, notice.title, displayDate)
                            }
                            className="min-h-[36px] min-w-[36px] rounded-lg bg-[#24140D]/75 text-white flex items-center justify-center hover:bg-[#24140D]"
                            aria-label="Zoom photo"
                          >
                            <ZoomIn className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void downloadPhotoHighClarity(notice.photoUrl!, notice.title)
                            }
                            className="min-h-[36px] min-w-[36px] rounded-lg bg-[#24140D]/75 text-white flex items-center justify-center hover:bg-[#24140D]"
                            aria-label="Download photo"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="p-5">
                      <p className="text-xs font-medium text-ink-muted tabular-nums">
                        {displayDate || 'Branch News'}
                      </p>
                      <h3 className="mt-1.5 text-base font-bold text-ink leading-snug">
                        {notice.title}
                      </h3>
                      <p className="mt-2 text-sm text-ink-muted line-clamp-3 leading-relaxed">
                        {notice.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-4 pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('notices')}
                      className="text-xs font-semibold text-accent hover:text-accent-soft inline-flex items-center gap-1 min-h-[36px]"
                    >
                      <span>Read notice</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Branch Social Platforms (YouTube & Instagram) */}
      <section aria-labelledby="social-platforms-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="min-w-0">
            <h2 id="social-platforms-heading" className="text-xl md:text-2xl font-bold text-ink">
              Branch Social Platforms
            </h2>
            <p className="text-sm text-ink-muted">
              Connect with Republic Veng Branch KTP online
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('hruaitute')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-soft transition-colors min-h-[44px] whitespace-nowrap shrink-0"
          >
            <Users className="w-4 h-4" />
            <span>Hruaitute</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {SOCIAL_PLATFORMS.map((platform) => {
            const Icon = platform.icon;
            return (
              <a
                key={platform.name}
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-surface border border-hairline rounded-2xl p-5 hover:border-accent-soft transition-colors flex flex-col justify-between gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-w-0"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-subtle text-accent flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <ExternalLink className="w-4 h-4 text-ink-muted" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-ink">{platform.name}</h3>
                  <p className="text-xs font-medium text-accent-soft mt-0.5 truncate">
                    {platform.handle}
                  </p>
                  <p className="text-xs text-ink-muted mt-1.5 leading-relaxed">
                    {platform.description}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      </section>
    </div>
  );
};
