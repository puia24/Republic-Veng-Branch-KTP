import React, { useMemo, useState } from 'react';
import { Award, Calendar, Download, Edit3, Globe, MapPin, Users, ZoomIn } from 'lucide-react';
import { useKtpData } from '../context/KtpDataContext';
import { downloadPhotoHighClarity } from '../lib/photoUtils';
import { getInitials, KTP_GROUPS, normalizeGroupName } from '../types/ktp';

interface MissionaryViewProps {
  onZoomPhoto: (photoUrl: string, title: string, subtitle?: string) => void;
  onManage?: () => void;
}

export const MissionaryView: React.FC<MissionaryViewProps> = ({
  onZoomPhoto,
  onManage,
}) => {
  const { missionaries, isAuthorizedAdmin, loading } = useKtpData();
  const [selectedGroup, setSelectedGroup] = useState<'All' | string>('All');

  const filtered = useMemo(() => {
    if (selectedGroup === 'All') return missionaries;
    return missionaries.filter(
      (m) => normalizeGroupName(m.groupName) === selectedGroup
    );
  }, [missionaries, selectedGroup]);

  return (
    <div className="space-y-6 min-w-0">
      {/* Tribute Header */}
      <section className="bg-subtle border border-hairline rounded-2xl p-5 sm:p-6 md:p-7">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent-soft">
              <Award className="w-4 h-4 text-accent" />
              <span>Chawimawina · Republic Veng Branch KTP</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold text-ink">
              Branch Member Missionary-te
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              Lalpa hming avanga Chanchin Tha hril tura pen chhuak Branch member Missionary-te hi hna ropui tak thawktu an nih avangin he hmunah hian anmahni chawimawina leh hriatrengna atan tarlan an ni.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="rounded-xl bg-surface border border-hairline px-4 py-2.5 text-center">
              <p className="text-[11px] font-semibold text-ink-muted">Total</p>
              <p className="text-xl font-extrabold text-ink tabular-nums">
                {missionaries.length}
              </p>
            </div>
            {isAuthorizedAdmin && onManage && (
              <button
                type="button"
                onClick={onManage}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-xs sm:text-sm font-semibold hover:bg-accent-hover transition-colors min-h-[44px]"
              >
                <Edit3 className="w-4 h-4" />
                <span>Manage</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Group Filter */}
      <div className="flex items-center gap-1.5 p-1.5 bg-subtle border border-hairline rounded-xl overflow-x-auto no-scrollbar">
        {(['All', ...KTP_GROUPS] as const).map((group) => {
          const active = selectedGroup === group;
          return (
            <button
              key={group}
              type="button"
              onClick={() => setSelectedGroup(group)}
              className={`px-3.5 py-2 rounded-lg text-xs md:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                active
                  ? 'bg-accent text-accent-fg shadow-sm'
                  : 'text-ink-muted hover:text-ink hover:bg-surface/60'
              }`}
            >
              {group === 'All' ? 'All Groups' : group}
            </button>
          );
        })}
      </div>

      {/* Missionary Grid */}
      {loading && missionaries.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-surface border border-hairline rounded-2xl p-5 h-72 animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-surface border border-hairline rounded-2xl p-8 text-center">
          <Globe className="w-8 h-8 text-accent-soft mx-auto mb-2" />
          <p className="text-sm font-medium text-ink">
            {selectedGroup === 'All'
              ? 'Missionary chanchin dah luh a la awm rih lo.'
              : `${selectedGroup} atanga Missionary dah luh a la awm rih lo.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((m) => {
            const groupLabel = normalizeGroupName(m.groupName) || m.groupName;
            return (
              <article
                key={m.id}
                className="bg-surface border border-hairline rounded-2xl overflow-hidden flex flex-col justify-between shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-w-0"
              >
                <div>
                  {m.photoUrl ? (
                    <div className="relative aspect-[4/3] bg-subtle overflow-hidden group">
                      <button
                        type="button"
                        onClick={() =>
                          onZoomPhoto(
                            m.photoUrl!,
                            m.name,
                            `${groupLabel} · ${m.awmMeknaHmun}`
                          )
                        }
                        className="w-full h-full block focus:outline-none"
                        aria-label={`Zoom photo of ${m.name}`}
                      >
                        <img
                          src={m.photoUrl}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                        />
                      </button>
                      <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onZoomPhoto(
                              m.photoUrl!,
                              m.name,
                              `${groupLabel} · ${m.awmMeknaHmun}`
                            )
                          }
                          className="min-h-[36px] min-w-[36px] rounded-lg bg-[#24140D]/75 text-white flex items-center justify-center hover:bg-[#24140D]"
                          aria-label="Zoom photo"
                        >
                          <ZoomIn className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void downloadPhotoHighClarity(m.photoUrl!, m.name)}
                          className="min-h-[36px] min-w-[36px] rounded-lg bg-[#24140D]/75 text-white flex items-center justify-center hover:bg-[#24140D]"
                          aria-label="Download photo"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="aspect-[4/3] bg-subtle flex items-center justify-center border-b border-divider">
                      <div className="w-20 h-20 rounded-full bg-surface border border-hairline flex items-center justify-center text-2xl font-extrabold text-accent">
                        {getInitials(m.name)}
                      </div>
                    </div>
                  )}

                  <div className="p-5 space-y-3">
                    <div>
                      <p className="text-xs font-semibold text-accent-soft inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        <span>{groupLabel}</span>
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-ink break-words">
                        {m.name}
                      </h2>
                    </div>

                    <dl className="space-y-2 pt-2 border-t border-divider text-sm">
                      <div className="flex items-start gap-2">
                        <Calendar className="w-4 h-4 text-accent-soft shrink-0 mt-0.5" />
                        <div>
                          <dt className="text-[11px] font-medium text-ink-muted">
                            Missionary-a chhuah kum
                          </dt>
                          <dd className="font-semibold text-ink tabular-nums">
                            {m.chhuahKum}
                          </dd>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-accent-soft shrink-0 mt-0.5" />
                        <div>
                          <dt className="text-[11px] font-medium text-ink-muted">
                            Awm mekna hmun
                          </dt>
                          <dd className="font-semibold text-ink break-words">
                            {m.awmMeknaHmun}
                          </dd>
                        </div>
                      </div>
                    </dl>

                    {m.note && (
                      <p className="pt-2 border-t border-divider text-xs text-ink-muted leading-relaxed whitespace-pre-line break-words">
                        {m.note}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
