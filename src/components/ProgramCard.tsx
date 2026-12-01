import React from 'react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { normalizeExtraChanvos, ProgramDoc } from '../types/ktp';

interface ProgramCardProps {
  program: ProgramDoc;
  compact?: boolean;
}

export const ProgramCard: React.FC<ProgramCardProps> = ({ program, compact = false }) => {
  const isFellowship = (program.category || '').trim().toLowerCase().includes('fellowship');
  const rawExtraChanvos = normalizeExtraChanvos(program.extraChanvos);

  const tawngtairualValue =
    program.tawngtairual?.trim() ||
    rawExtraChanvos.find((ec) => ec.role.trim().toLowerCase() === 'tawngtairual')?.name ||
    '';

  const extraChanvos = rawExtraChanvos.filter(
    (ec) => ec.role.trim().toLowerCase() !== 'tawngtairual'
  );

  const rawSpeakerRole = program.speakerRole?.trim() || '';
  const inkhawmSpeakerLabel =
    !rawSpeakerRole || rawSpeakerRole.toLowerCase() === 'thusawitu'
      ? 'Thuhriltu'
      : rawSpeakerRole;

  const chanvoRows: { label: string; value?: string }[] = isFellowship
    ? [
        { label: 'Hruaitu', value: program.hruaitu },
        { label: 'Tantu', value: program.tantu },
        { label: 'Tawngtairual', value: tawngtairualValue },
        { label: 'Hun Hmangtu', value: program.thusawitu },
      ].filter((item) => Boolean(item.value && item.value.trim()))
    : [
        { label: 'Hruaitu', value: program.hruaitu },
        { label: 'Tantu', value: program.tantu },
        { label: inkhawmSpeakerLabel, value: program.thusawitu },
        { label: 'Mi Hlate Puala Tawngtai', value: program.miHlatePualaTawngtai },
        { label: 'Bible Chhiar Rual Hruaitu', value: program.bibleChhiarRualHruaitu },
      ].filter((item) => Boolean(item.value && item.value.trim()));

  const displayTitle = !isFellowship ? program.title?.trim() : '';

  return (
    <article className="bg-surface border border-hairline rounded-2xl p-5 md:p-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)] min-w-0">
      {/* Unboxed Metadata Line */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-ink-muted">
        <span className="text-accent font-semibold">
          {program.category || 'Inkhawm'}
        </span>
        {program.featured && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-accent-soft font-semibold">Featured</span>
          </>
        )}
        {program.date && (
          <>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-accent-soft shrink-0" />
              {program.date}
            </span>
          </>
        )}
        {!isFellowship && program.time && (
          <>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-accent-soft shrink-0" />
              {program.time}
            </span>
          </>
        )}
      </div>

      {displayTitle && (
        <h3 className="mt-2 text-lg md:text-xl font-bold text-ink break-words">
          {displayTitle}
        </h3>
      )}

      {program.venue && (
        <p
          className={`${displayTitle ? 'mt-1.5' : 'mt-2.5'} inline-flex items-center gap-1.5 text-sm text-ink-muted`}
        >
          <MapPin className="w-4 h-4 text-accent-soft shrink-0" />
          <span>{program.venue}</span>
        </p>
      )}

      {program.thupui && (
        <div className="mt-4 pt-4 border-t border-divider">
          <p className="text-xs font-semibold text-accent-soft">Thupui</p>
          <p className="mt-0.5 text-sm md:text-base font-semibold text-ink break-words">
            {program.thupui}
          </p>
        </div>
      )}

      {(chanvoRows.length > 0 || (!isFellowship && !compact && extraChanvos.length > 0)) && (
        <dl className="mt-4 pt-4 border-t border-divider grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
          {chanvoRows.map((row) => (
            <div key={row.label} className="min-w-0">
              <dt className="text-xs font-medium text-ink-muted">{row.label}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-ink break-words">
                {row.value}
              </dd>
            </div>
          ))}

          {!isFellowship &&
            !compact &&
            extraChanvos.map((extra, idx) => (
              <div key={`${extra.role}-${idx}`} className="min-w-0">
                <dt className="text-xs font-medium text-ink-muted">{extra.role}</dt>
                <dd className="mt-0.5 text-sm font-semibold text-ink break-words">
                  {extra.name}
                </dd>
              </div>
            ))}
        </dl>
      )}

      {!compact && program.notePawimawh && (
        <div className="mt-4 pt-4 border-t border-divider">
          <p className="text-sm text-ink whitespace-pre-line leading-relaxed break-words">
            {program.notePawimawh}
          </p>
        </div>
      )}
    </article>
  );
};
