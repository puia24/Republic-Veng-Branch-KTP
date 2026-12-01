import React, { useMemo, useState } from 'react';
import { useKtpData } from '../context/KtpDataContext';
import {
  HruaituSection,
  KTP_GROUPS,
  normalizeGroupName,
  normalizeHruaituSection,
} from '../types/ktp';
import { LeaderContactCard } from '../components/LeaderContactCard';

interface HruaituteViewProps {
  onZoomPhoto: (photoUrl: string, title: string, subtitle?: string) => void;
}

const SECTION_TABS: { key: HruaituSection; label: string }[] = [
  { key: 'Branch', label: 'Branch OB' },
  { key: 'Branch Committee', label: 'Branch Committee' },
  { key: 'Group', label: 'Group' },
];

export const HruaituteView: React.FC<HruaituteViewProps> = ({ onZoomPhoto }) => {
  const { hruaitute, loading } = useKtpData();
  const [section, setSection] = useState<HruaituSection>('Branch');
  const [groupFilter, setGroupFilter] = useState<'All' | (typeof KTP_GROUPS)[number]>('All');

  const filtered = useMemo(() => {
    return hruaitute.filter((leader) => {
      const normalizedSec = normalizeHruaituSection(leader.section);
      if (normalizedSec !== section) return false;
      if (section === 'Group' && groupFilter !== 'All') {
        return normalizeGroupName(leader.groupName) === groupFilter;
      }
      return true;
    });
  }, [hruaitute, section, groupFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-ink">
          Hruaitute
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Branch Office Bearers, Committee Members, and Group Leaders
        </p>
      </div>

      {/* Main Section Sub-tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="inline-flex items-center gap-1.5 p-1.5 bg-subtle border border-hairline rounded-xl overflow-x-auto no-scrollbar">
          {SECTION_TABS.map((tab) => {
            const active = section === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setSection(tab.key)}
                className={`px-4 py-2 rounded-lg text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                  active
                    ? 'bg-accent text-accent-fg shadow-sm'
                    : 'text-ink-muted hover:text-ink hover:bg-surface/60'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {section === 'Group' && (
          <div className="inline-flex items-center gap-1 p-1 bg-surface border border-hairline rounded-xl overflow-x-auto no-scrollbar">
            {(['All', ...KTP_GROUPS] as const).map((group) => {
              const active = groupFilter === group;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setGroupFilter(group)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[36px] ${
                    active
                      ? 'bg-accent-soft text-accent-fg'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {group === 'All' ? 'All Groups' : group.replace(' Group', '')}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {loading && hruaitute.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-surface border border-hairline rounded-2xl p-5 h-44 animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-surface border border-hairline rounded-2xl p-8 text-center text-sm text-ink-muted">
          No leaders listed in this section yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((leader) => (
            <LeaderContactCard
              key={leader.id}
              name={leader.name}
              role={leader.role}
              subCommitteeRole={leader.subCommitteeRole}
              groupName={
                section === 'Group'
                  ? normalizeGroupName(leader.groupName) || leader.groupName
                  : undefined
              }
              phone={leader.phone}
              photoUrl={leader.photoUrl}
              onZoomPhoto={onZoomPhoto}
            />
          ))}
        </div>
      )}
    </div>
  );
};
