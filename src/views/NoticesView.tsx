import React, { useMemo, useState } from 'react';
import { Download, Search, ZoomIn } from 'lucide-react';
import { useKtpData } from '../context/KtpDataContext';
import { formatDisplayDate } from '../types/ktp';
import { downloadPhotoHighClarity } from '../lib/photoUtils';

interface NoticesViewProps {
  onZoomPhoto: (photoUrl: string, title: string, subtitle?: string) => void;
}

export const NoticesView: React.FC<NoticesViewProps> = ({ onZoomPhoto }) => {
  const { notices, loading } = useKtpData();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notices;
    return notices.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q) ||
        n.date.toLowerCase().includes(q)
    );
  }, [notices, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#24140D]">
            BRANCH THU THAR
          </h1>
          <p className="mt-1 text-sm text-[#6E584B]">
            Official notices, announcements, and branch updates
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#6E584B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notices..."
            className="w-full rounded-xl border border-[#E6DDD3] bg-white pl-10 pr-4 py-2.5 text-sm text-[#24140D] placeholder:text-[#9A8578] focus:outline-none focus:ring-2 focus:ring-[#4A2C1D]/25 min-h-[44px]"
          />
        </div>
      </div>

      {loading && notices.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-[#E6DDD3] rounded-2xl p-6 h-56 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E6DDD3] rounded-2xl p-8 text-center text-sm text-[#6E584B]">
          {query ? 'No notices match your search.' : 'No branch notices available yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((notice) => {
            const displayDate = notice.date || formatDisplayDate(notice.createdAt);
            return (
              <article
                key={notice.id}
                className="bg-white border border-[#E6DDD3] rounded-2xl overflow-hidden flex flex-col shadow-[0_1px_3px_rgba(74,44,29,0.04)]"
              >
                {notice.photoUrl && (
                  <div className="relative bg-[#F3EDE6] aspect-[16/10] overflow-hidden group">
                    <button
                      type="button"
                      onClick={() => onZoomPhoto(notice.photoUrl!, notice.title, displayDate)}
                      className="w-full h-full block focus:outline-none"
                      aria-label={`Zoom photo for ${notice.title}`}
                    >
                      <img
                        src={notice.photoUrl}
                        alt={notice.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </button>
                    <div className="absolute bottom-3 right-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onZoomPhoto(notice.photoUrl!, notice.title, displayDate)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#24140D]/80 text-white text-xs font-semibold hover:bg-[#24140D] min-h-[40px]"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>Zoom</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void downloadPhotoHighClarity(notice.photoUrl!, notice.title)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F4]/95 text-[#4A2C1D] text-xs font-semibold hover:bg-white min-h-[40px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="p-5 md:p-6 flex-1 flex flex-col">
                  <p className="text-xs font-medium text-[#6E584B] tabular-nums">
                    Branch Thu Thar · {displayDate || 'Recent'}
                  </p>
                  <h2 className="mt-1.5 text-lg md:text-xl font-bold text-[#24140D]">
                    {notice.title}
                  </h2>
                  <p className="mt-3 text-sm md:text-[15px] text-[#4A2C1D] whitespace-pre-line leading-relaxed">
                    {notice.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
