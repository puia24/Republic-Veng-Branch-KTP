import React, { useMemo, useState } from 'react';
import { Download, Search, ZoomIn } from 'lucide-react';
import { useKtpData } from '../context/KtpDataContext';
import {
  formatDisplayDate,
  KTP_GROUPS,
  normalizeGroupName,
} from '../types/ktp';
import { downloadPhotoHighClarity } from '../lib/photoUtils';

interface GroupNewsViewProps {
  onZoomPhoto: (photoUrl: string, title: string, subtitle?: string) => void;
}

export const GroupNewsView: React.FC<GroupNewsViewProps> = ({ onZoomPhoto }) => {
  const { groupNews, loading } = useKtpData();
  const [selectedGroup, setSelectedGroup] = useState<'All' | (typeof KTP_GROUPS)[number]>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groupNews.filter((item) => {
      const normalized = normalizeGroupName(item.groupName);
      if (selectedGroup !== 'All' && normalized !== selectedGroup) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        normalized.toLowerCase().includes(q)
      );
    });
  }, [groupNews, selectedGroup, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-[#24140D]">
            Group News
          </h1>
          <p className="mt-1 text-sm text-[#6E584B]">
            Updates from Petera, Johana, Paula, and Timothea Groups
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#6E584B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search group news..."
            className="w-full rounded-xl border border-[#E6DDD3] bg-white pl-10 pr-4 py-2.5 text-sm text-[#24140D] placeholder:text-[#9A8578] focus:outline-none focus:ring-2 focus:ring-[#4A2C1D]/25 min-h-[44px]"
          />
        </div>
      </div>

      {/* Group Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1.5 bg-[#F3EDE6] border border-[#E6DDD3] rounded-xl overflow-x-auto no-scrollbar">
        {(['All', ...KTP_GROUPS] as const).map((group) => {
          const active = selectedGroup === group;
          return (
            <button
              key={group}
              type="button"
              onClick={() => setSelectedGroup(group)}
              className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                active
                  ? 'bg-[#4A2C1D] text-white shadow-sm'
                  : 'text-[#6E584B] hover:text-[#24140D] hover:bg-white/60'
              }`}
            >
              {group === 'All' ? 'All Groups' : group}
            </button>
          );
        })}
      </div>

      {loading && groupNews.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-[#E6DDD3] rounded-2xl p-6 h-56 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E6DDD3] rounded-2xl p-8 text-center text-sm text-[#6E584B]">
          No news found for {selectedGroup === 'All' ? 'any group' : selectedGroup}.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((item) => {
            const displayGroup = normalizeGroupName(item.groupName) || 'Group';
            const displayDate = item.date || formatDisplayDate(item.createdAt);

            return (
              <article
                key={item.id}
                className="bg-white border border-[#E6DDD3] rounded-2xl overflow-hidden flex flex-col shadow-[0_1px_3px_rgba(74,44,29,0.04)]"
              >
                {item.photoUrl && (
                  <div className="relative bg-[#F3EDE6] aspect-[16/10] overflow-hidden group">
                    <button
                      type="button"
                      onClick={() =>
                        onZoomPhoto(item.photoUrl!, item.title, `${displayGroup} · ${displayDate}`)
                      }
                      className="w-full h-full block focus:outline-none"
                      aria-label={`Zoom photo for ${item.title}`}
                    >
                      <img
                        src={item.photoUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </button>
                    <div className="absolute bottom-3 right-3 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onZoomPhoto(item.photoUrl!, item.title, `${displayGroup} · ${displayDate}`)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#24140D]/80 text-white text-xs font-semibold hover:bg-[#24140D] min-h-[40px]"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                        <span>Zoom</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void downloadPhotoHighClarity(item.photoUrl!, item.title)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF7F4]/95 text-[#4A2C1D] text-xs font-semibold hover:bg-white min-h-[40px]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="p-5 md:p-6 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#6E584B]">
                    <span className="text-[#4A2C1D] font-semibold">{displayGroup}</span>
                    {displayDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{displayDate}</span>
                      </>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-lg md:text-xl font-bold text-[#24140D]">
                    {item.title}
                  </h2>
                  <p className="mt-3 text-sm md:text-[15px] text-[#4A2C1D] whitespace-pre-line leading-relaxed">
                    {item.description}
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
