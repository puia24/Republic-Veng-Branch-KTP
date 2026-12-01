import React, { useMemo, useState } from 'react';
import { useKtpData } from '../context/KtpDataContext';
import { ProgramCard } from '../components/ProgramCard';

type ProgramFilter = 'All' | 'Inkhawm' | 'Fellowship';

export const ProgramsView: React.FC = () => {
  const { programs, loading } = useKtpData();
  const [categoryFilter, setCategoryFilter] = useState<ProgramFilter>('All');

  const filtered = useMemo(() => {
    if (categoryFilter === 'All') return programs;
    const target = categoryFilter.toLowerCase();
    return programs.filter((p) => (p.category || '').trim().toLowerCase() === target);
  }, [programs, categoryFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-[#24140D]">
          INKHAWM HUN RUAT
        </h1>
        <p className="mt-1 text-sm text-[#6E584B]">
          Weekly Inkhawm and Fellowship chanvo schedules
        </p>
      </div>

      {/* Segmented Category Tabs */}
      <div className="inline-flex items-center gap-1.5 p-1.5 bg-[#F3EDE6] border border-[#E6DDD3] rounded-xl">
        {(['All', 'Inkhawm', 'Fellowship'] as const).map((tab) => {
          const active = categoryFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setCategoryFilter(tab)}
              className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                active
                  ? 'bg-[#4A2C1D] text-white shadow-sm'
                  : 'text-[#6E584B] hover:text-[#24140D] hover:bg-white/60'
              }`}
            >
              {tab === 'All' ? 'All Programs' : tab}
            </button>
          );
        })}
      </div>

      {loading && programs.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-[#E6DDD3] rounded-2xl p-6 h-64 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-[#E6DDD3] rounded-2xl p-8 text-center text-sm text-[#6E584B]">
          No {categoryFilter === 'All' ? '' : `${categoryFilter} `}programs scheduled yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filtered.map((program) => (
            <ProgramCard key={program.id} program={program} />
          ))}
        </div>
      )}
    </div>
  );
};
