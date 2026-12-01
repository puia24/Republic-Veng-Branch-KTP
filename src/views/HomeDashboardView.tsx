import React, { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  MessageCircle,
  Users,
  Youtube,
  Facebook,
  ZoomIn,
} from 'lucide-react';
import { useKtpData } from '../context/KtpDataContext';
import { AppTab, formatDisplayDate } from '../types/ktp';
import { ProgramCard } from '../components/ProgramCard';
import { downloadPhotoHighClarity } from '../lib/photoUtils';

interface HomeDashboardViewProps {
  onNavigate: (tab: AppTab) => void;
  onZoomPhoto: (photoUrl: string, title: string, subtitle?: string) => void;
}

const SOCIAL_PLATFORMS = [
  {
    name: 'YouTube',
    handle: 'Republic Veng Branch KTP',
    description: 'Sermons, special items, and branch event recordings.',
    url: 'https://www.youtube.com/results?search_query=Republic+Veng+Branch+KTP',
    icon: Youtube,
  },
  {
    name: 'Facebook',
    handle: 'Republic Veng Branch KTP',
    description: 'Weekly updates, photos, and branch announcements.',
    url: 'https://www.facebook.com/search/top?q=Republic%20Veng%20Branch%20KTP',
    icon: Facebook,
  },
  {
    name: 'Instagram',
    handle: '@republicvengbranchktp',
    description: 'Fellowship highlights, youth moments, and stories.',
    url: 'https://www.instagram.com/',
    icon: Instagram,
  },
  {
    name: 'WhatsApp & Share',
    handle: 'Share Branch Web App',
    description: 'Copy app link to share quickly with KTP members.',
    url: '',
    icon: MessageCircle,
  },
];

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  onNavigate,
  onZoomPhoto,
}) => {
  const { programs, notices, groupNews, hruaitute, loading } = useKtpData();
  const [copiedAppLink, setCopiedAppLink] = useState(false);

  const featuredProgram =
    programs.find((p) => p.featured) ?? (programs.length > 0 ? programs[0] : null);
  const latestNotices = notices.slice(0, 3);

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedAppLink(true);
      setTimeout(() => setCopiedAppLink(false), 2200);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E6DDD3] rounded-2xl p-6 md:p-8 flex flex-col justify-between shadow-[0_1px_3px_rgba(74,44,29,0.04)]">
          <div>
            <div className="flex items-center gap-3">
              <img
                src="/src/assets/images/ktp_bear_emblem_1796137453439.jpg"
                alt="Republic Veng Branch KTP Emblem"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover border border-[#E6DDD3] shrink-0"
              />
              <div>
                <p className="text-xs font-semibold text-[#7A4E33]">
                  Kristian Thalai Pawl · Republic Veng Branch
                </p>
                <p className="text-xs text-[#6E584B]">
                  Rawngbawl tura chhandam
                </p>
              </div>
            </div>

            <h1 className="mt-5 text-3xl md:text-4xl font-extrabold text-[#24140D] leading-tight">
              Republic Veng Branch KTP
            </h1>
            <p className="mt-3 text-base text-[#6E584B] leading-relaxed max-w-2xl">
              Stay connected with branch announcements, Petera, Johana, Paula &amp; Timothea Group news, weekly Inkhawm &amp; Fellowship schedules, and branch leaders.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('programs')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#4A2C1D] text-white text-sm font-semibold hover:bg-[#3B2216] transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Calendar className="w-4 h-4 shrink-0" />
              <span>Inkhawm Hun Ruat</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('notices')}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] text-[#4A2C1D] text-sm font-semibold hover:bg-[#F3EDE6] transition-colors min-h-[44px] whitespace-nowrap"
            >
              <span>Branch Thu Thar</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#E6DDD3] bg-[#4A2C1D] relative min-h-[240px]">
          <img
            src="/src/assets/images/ktp_branch_banner_1796137452715.jpg"
            alt="Republic Veng Branch KTP Fellowship Hall"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#24140D]/80 via-[#24140D]/20 to-transparent flex flex-col justify-end p-6">
            <p className="text-xs font-medium text-[#E8DFD6]">Branch Overview</p>
            <div className="mt-2 grid grid-cols-3 gap-4 text-white">
              <div>
                <p className="text-xl font-bold tabular-nums">{notices.length}</p>
                <p className="text-xs text-white/80">Thu Thar</p>
              </div>
              <div>
                <p className="text-xl font-bold tabular-nums">{groupNews.length}</p>
                <p className="text-xs text-white/80">Group News</p>
              </div>
              <div>
                <p className="text-xl font-bold tabular-nums">{hruaitute.length}</p>
                <p className="text-xs text-white/80">Hruaitute</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Program */}
      <section aria-labelledby="featured-program-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 id="featured-program-heading" className="text-xl md:text-2xl font-bold text-[#24140D]">
              Featured Program
            </h2>
            <p className="text-sm text-[#6E584B]">
              Highlighted Inkhawm &amp; Fellowship schedule
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('programs')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A2C1D] hover:text-[#7A4E33] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <span>All Programs</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading && !featuredProgram ? (
          <div className="bg-white border border-[#E6DDD3] rounded-2xl p-6 animate-pulse h-44" />
        ) : featuredProgram ? (
          <ProgramCard program={featuredProgram} />
        ) : (
          <div className="bg-white border border-[#E6DDD3] rounded-2xl p-6 text-sm text-[#6E584B]">
            No featured program scheduled yet. Check Inkhawm Hun Ruat for upcoming programs.
          </div>
        )}
      </section>

      {/* BRANCH THU THAR Preview */}
      <section aria-labelledby="home-notices-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 id="home-notices-heading" className="text-xl md:text-2xl font-bold text-[#24140D]">
              BRANCH THU THAR
            </h2>
            <p className="text-sm text-[#6E584B]">Latest announcements from the branch</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('notices')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A2C1D] hover:text-[#7A4E33] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loading && latestNotices.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white border border-[#E6DDD3] rounded-2xl p-5 h-56 animate-pulse" />
            ))}
          </div>
        ) : latestNotices.length === 0 ? (
          <div className="bg-white border border-[#E6DDD3] rounded-2xl p-6 text-sm text-[#6E584B]">
            No branch notices posted yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {latestNotices.map((notice) => {
              const displayDate = notice.date || formatDisplayDate(notice.createdAt);
              return (
                <article
                  key={notice.id}
                  className="bg-white border border-[#E6DDD3] rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_1px_3px_rgba(74,44,29,0.04)]"
                >
                  <div>
                    {notice.photoUrl && (
                      <div className="relative aspect-[4/3] bg-[#F3EDE6] overflow-hidden group">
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
                      <p className="text-xs font-medium text-[#6E584B] tabular-nums">
                        {displayDate || 'Branch Notice'}
                      </p>
                      <h3 className="mt-1.5 text-base font-bold text-[#24140D] leading-snug">
                        {notice.title}
                      </h3>
                      <p className="mt-2 text-sm text-[#6E584B] line-clamp-3 leading-relaxed">
                        {notice.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-4 pt-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('notices')}
                      className="text-xs font-semibold text-[#4A2C1D] hover:text-[#7A4E33] inline-flex items-center gap-1 min-h-[36px]"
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

      {/* Branch Social Platforms & Quick Links */}
      <section aria-labelledby="social-platforms-heading">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h2 id="social-platforms-heading" className="text-xl md:text-2xl font-bold text-[#24140D]">
              Branch Social Platforms
            </h2>
            <p className="text-sm text-[#6E584B]">
              Connect with Republic Veng Branch KTP online
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('hruaitute')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A2C1D] hover:text-[#7A4E33] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            <span>Hruaitute</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {SOCIAL_PLATFORMS.map((platform) => {
            const Icon = platform.icon;
            if (!platform.url) {
              return (
                <button
                  key={platform.name}
                  type="button"
                  onClick={() => void handleCopyShareLink()}
                  className="text-left bg-white border border-[#E6DDD3] rounded-2xl p-5 hover:border-[#7A4E33] transition-colors flex flex-col justify-between gap-3 shadow-[0_1px_3px_rgba(74,44,29,0.04)]"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-10 h-10 rounded-xl bg-[#F3EDE6] text-[#4A2C1D] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    {copiedAppLink ? (
                      <Check className="w-4 h-4 text-[#4A2C1D]" />
                    ) : (
                      <Copy className="w-4 h-4 text-[#6E584B]" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#24140D]">{platform.name}</h3>
                    <p className="text-xs font-medium text-[#7A4E33] mt-0.5">
                      {copiedAppLink ? 'Link copied to clipboard' : platform.handle}
                    </p>
                    <p className="text-xs text-[#6E584B] mt-1.5 leading-relaxed">
                      {platform.description}
                    </p>
                  </div>
                </button>
              );
            }

            return (
              <a
                key={platform.name}
                href={platform.url}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white border border-[#E6DDD3] rounded-2xl p-5 hover:border-[#7A4E33] transition-colors flex flex-col justify-between gap-3 shadow-[0_1px_3px_rgba(74,44,29,0.04)]"
              >
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-[#F3EDE6] text-[#4A2C1D] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <ExternalLink className="w-4 h-4 text-[#6E584B]" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#24140D]">{platform.name}</h3>
                  <p className="text-xs font-medium text-[#7A4E33] mt-0.5 truncate">
                    {platform.handle}
                  </p>
                  <p className="text-xs text-[#6E584B] mt-1.5 leading-relaxed">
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
