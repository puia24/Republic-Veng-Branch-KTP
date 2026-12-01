import React from 'react';
import { Edit3, Users } from 'lucide-react';
import { useKtpData } from '../context/KtpDataContext';

interface MemberDinhmunViewProps {
  onEdit?: () => void;
}

export const MemberDinhmunView: React.FC<MemberDinhmunViewProps> = ({ onEdit }) => {
  const { groupMemberDinhmun, branchDinhmun, isAuthorizedAdmin } = useKtpData();

  const branchMemberTotal = (branchDinhmun.mipa || 0) + (branchDinhmun.hmeichhia || 0);
  const branchBoralTotal = (branchDinhmun.boralMipa || 0) + (branchDinhmun.boralHmeichhia || 0);
  const branchInneiGenderTotal =
    (branchDinhmun.inneiMipa || 0) + (branchDinhmun.inneiHmeichhia || 0);
  const branchInneiPlaceTotal =
    (branchDinhmun.inneiBiakInHawng || 0) + (branchDinhmun.inneiHmunDang || 0);
  const branchInneiDisplayTotal =
    branchInneiGenderTotal > 0 ? branchInneiGenderTotal : branchInneiPlaceTotal;

  return (
    <div className="space-y-6 min-w-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-ink">Member Dinhmun</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Group hrang hrangte member awm zat, boral zat, leh innei zat
          </p>
        </div>

        {isAuthorizedAdmin && onEdit && (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-accent text-accent-fg text-sm font-semibold hover:bg-accent-hover transition-colors min-h-[44px] self-start sm:self-auto shrink-0"
          >
            <Edit3 className="w-4 h-4" />
            <span>Update Member Dinhmun</span>
          </button>
        )}
      </div>

      {/* Branch Pum Summary */}
      <section className="bg-subtle border border-hairline rounded-2xl p-5 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Users className="w-4 h-4 text-accent" />
          <h2 className="text-base md:text-lg font-extrabold text-ink">
            Branch Pum Khaikhawmna
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface border border-hairline rounded-xl p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-accent-soft">Member zat</span>
              <span className="text-2xl font-extrabold text-ink tabular-nums">
                {branchMemberTotal}
              </span>
            </div>
            <div className="mt-2.5 pt-2.5 border-t border-divider flex items-center justify-between text-xs">
              <span className="text-ink-muted">
                Mipa: <strong className="text-ink tabular-nums">{branchDinhmun.mipa}</strong>
              </span>
              <span className="text-ink-muted">
                Hmeichhia:{' '}
                <strong className="text-ink tabular-nums">{branchDinhmun.hmeichhia}</strong>
              </span>
            </div>
          </div>

          <div className="bg-surface border border-hairline rounded-xl p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-accent-soft">Member boral zat</span>
              <span className="text-2xl font-extrabold text-ink tabular-nums">
                {branchBoralTotal}
              </span>
            </div>
            <div className="mt-2.5 pt-2.5 border-t border-divider flex items-center justify-between text-xs">
              <span className="text-ink-muted">
                Mipa:{' '}
                <strong className="text-ink tabular-nums">{branchDinhmun.boralMipa}</strong>
              </span>
              <span className="text-ink-muted">
                Hmeichhia:{' '}
                <strong className="text-ink tabular-nums">
                  {branchDinhmun.boralHmeichhia}
                </strong>
              </span>
            </div>
          </div>

          <div className="bg-surface border border-hairline rounded-xl p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-accent-soft">Innei zat</span>
              <span className="text-2xl font-extrabold text-ink tabular-nums">
                {branchInneiDisplayTotal}
              </span>
            </div>
            <div className="mt-2.5 pt-2.5 border-t border-divider space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">
                  Mipa:{' '}
                  <strong className="text-ink tabular-nums">{branchDinhmun.inneiMipa}</strong>
                </span>
                <span className="text-ink-muted">
                  Hmeichhia:{' '}
                  <strong className="text-ink tabular-nums">
                    {branchDinhmun.inneiHmeichhia}
                  </strong>
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-ink-muted">
                <span>
                  Biak in hawng:{' '}
                  <strong className="text-ink tabular-nums">
                    {branchDinhmun.inneiBiakInHawng}
                  </strong>
                </span>
                <span>
                  Hmun dang:{' '}
                  <strong className="text-ink tabular-nums">
                    {branchDinhmun.inneiHmunDang}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Per-Group Cards */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {groupMemberDinhmun.map((group) => {
          const memberTotal = (group.mipa || 0) + (group.hmeichhia || 0);
          const boralTotal = (group.boralMipa || 0) + (group.boralHmeichhia || 0);
          const inneiGenderTotal = (group.inneiMipa || 0) + (group.inneiHmeichhia || 0);
          const inneiPlaceTotal =
            (group.inneiBiakInHawng || 0) + (group.inneiHmunDang || 0);
          const inneiTotal = inneiGenderTotal > 0 ? inneiGenderTotal : inneiPlaceTotal;

          return (
            <article
              key={group.id}
              className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-w-0"
            >
              <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-divider">
                <h3 className="text-lg font-extrabold text-ink">{group.groupName}</h3>
                <span className="text-xs font-semibold text-accent-soft tabular-nums">
                  Total Member: {memberTotal}
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {/* Member zat */}
                <div className="rounded-xl bg-canvas border border-hairline px-3.5 py-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-accent-soft">
                    <span>Member awm zat</span>
                    <span className="text-ink font-bold tabular-nums">{memberTotal}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-sm">
                    <span className="text-ink-muted">
                      Mipa:{' '}
                      <strong className="text-ink tabular-nums">{group.mipa}</strong>
                    </span>
                    <span className="text-ink-muted">
                      Hmeichhia:{' '}
                      <strong className="text-ink tabular-nums">{group.hmeichhia}</strong>
                    </span>
                  </div>
                </div>

                {/* Member boral zat */}
                <div className="rounded-xl bg-canvas border border-hairline px-3.5 py-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-accent-soft">
                    <span>Boral zat</span>
                    <span className="text-ink font-bold tabular-nums">{boralTotal}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-sm">
                    <span className="text-ink-muted">
                      Mipa:{' '}
                      <strong className="text-ink tabular-nums">{group.boralMipa}</strong>
                    </span>
                    <span className="text-ink-muted">
                      Hmeichhia:{' '}
                      <strong className="text-ink tabular-nums">
                        {group.boralHmeichhia}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Innei zat */}
                <div className="rounded-xl bg-canvas border border-hairline px-3.5 py-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-accent-soft">
                    <span>Innei zat</span>
                    <span className="text-ink font-bold tabular-nums">{inneiTotal}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-sm">
                    <span className="text-ink-muted">
                      Mipa:{' '}
                      <strong className="text-ink tabular-nums">{group.inneiMipa}</strong>
                    </span>
                    <span className="text-ink-muted">
                      Hmeichhia:{' '}
                      <strong className="text-ink tabular-nums">
                        {group.inneiHmeichhia}
                      </strong>
                    </span>
                  </div>
                  <div className="mt-1.5 pt-1.5 border-t border-divider flex items-center justify-between text-xs text-ink-muted">
                    <span>
                      Biak in hawng:{' '}
                      <strong className="text-ink tabular-nums">
                        {group.inneiBiakInHawng}
                      </strong>
                    </span>
                    <span>
                      Hmun dang:{' '}
                      <strong className="text-ink tabular-nums">
                        {group.inneiHmunDang}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
