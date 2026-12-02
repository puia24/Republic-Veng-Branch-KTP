import React from 'react';
import { Calendar, Edit3, Globe, MapPin, Users } from 'lucide-react';
import { useKtpData } from '../context/KtpDataContext';
import { getInitials, normalizeGroupName } from '../types/ktp';

interface MissionaryViewProps {
  onZoomPhoto: (photoUrl: string, title: string, subtitle?: string) => void;
  onManage?: () => void;
}

export const MissionaryView: React.FC<MissionaryViewProps> = ({
  onZoomPhoto,
  onManage,
}) => {
  const { missionaries, isAuthorizedAdmin, loading } = useKtpData();

  return (
    <div className="space-y-6 min-w-0">
      {/* Header */}
      <section className="bg-subtle border border-hairline rounded-2xl p-5 sm:p-6 md:p-7">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <h1 className="text-2xl md:text-3xl font-extrabold text-ink">
              Branch Member Missionary-te
            </h1>
            <p className="text-sm text-ink-muted leading-relaxed">
              Lalpa hming avanga Chanchin Tha hril tura pen chhuak Branch member Missionary-te hi kan chhuang takzet a. An rawngbawl zelna turah member ten i tawngtaipui thin ang u.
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

      {/* Missionary Grid */}
      {loading && missionaries.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-surface border border-hairline rounded-2xl p-5 h-44 animate-pulse"
            />
          ))}
        </div>
      ) : missionaries.length === 0 ? (
        <div className="bg-surface border border-hairline rounded-2xl p-8 text-center">
          <Globe className="w-8 h-8 text-accent-soft mx-auto mb-2" />
          <p className="text-sm font-medium text-ink">
            Missionary chanchin dah luh a la awm rih lo.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {missionaries.map((m) => {
            const groupLabel = normalizeGroupName(m.groupName) || m.groupName;
            return (
              <article
                key={m.id}
                className="bg-surface border border-hairline rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-w-0"
              >
                <div className="flex items-start gap-4 min-w-0">
                  {m.photoUrl ? (
                    <button
                      type="button"
                      onClick={() =>
                        onZoomPhoto(
                          m.photoUrl!,
                          m.name,
                          `${groupLabel} · ${m.awmMeknaHmun}`
                        )
                      }
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden bg-subtle border border-hairline shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent group"
                      aria-label={`View photo of ${m.name}`}
                    >
                      <img
                        src={m.photoUrl}
                        alt={m.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                      />
                    </button>
                  ) : (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-accent text-accent-fg flex items-center justify-center font-heading font-bold text-lg sm:text-xl shrink-0">
                      {getInitials(m.name)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-accent-soft inline-flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{groupLabel}</span>
                    </p>
                    <h2 className="mt-0.5 text-base md:text-lg font-bold text-ink leading-snug break-words">
                      {m.name}
                    </h2>

                    <dl className="mt-2.5 space-y-1.5 text-xs sm:text-sm">
                      <div className="flex items-start gap-1.5 text-ink-muted">
                        <Calendar className="w-3.5 h-3.5 text-accent-soft shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="text-ink-muted">Chhuah kum: </span>
                          <span className="font-semibold text-ink tabular-nums">
                            {m.chhuahKum}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-start gap-1.5 text-ink-muted">
                        <MapPin className="w-3.5 h-3.5 text-accent-soft shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <span className="text-ink-muted">Awmna hmun: </span>
                          <span className="font-semibold text-ink break-words">
                            {m.awmMeknaHmun}
                          </span>
                        </div>
                      </div>
                    </dl>
                  </div>
                </div>

                {m.note && (
                  <p className="pt-3 border-t border-divider text-xs sm:text-sm text-ink-muted leading-relaxed whitespace-pre-line break-words">
                    {m.note}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
