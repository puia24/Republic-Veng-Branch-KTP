import React from 'react';
import { Calendar, Clock, MapPin } from 'lucide-react';
import { normalizeExtraChanvos, ProgramDoc } from '../types/ktp';

interface ProgramCardProps {
  program: ProgramDoc;
  compact?: boolean;
}

export const ProgramCard: React.FC<ProgramCardProps> = ({ program, compact = false }) => {
  const extraChanvos = normalizeExtraChanvos(program.extraChanvos);

  const chanvoRows: { label: string; value?: string }[] = [
    { label: 'Hruaitu', value: program.hruaitu },
    { label: 'Tantu', value: program.tantu },
    {
      label: program.speakerRole?.trim() || 'Thusawitu',
      value: program.thusawitu,
    },
    { label: 'Mi Hlate Puala Tawngtai', value: program.miHlatePualaTawngtai },
    { label: 'Bible Chhiar Rual Hruaitu', value: program.bibleChhiarRualHruaitu },
    { label: 'Special Item', value: program.specialItem },
  ].filter((item) => Boolean(item.value && item.value.trim()));

  return (
    <article className="bg-white border border-[#E6DDD3] rounded-2xl p-5 md:p-6 shadow-[0_1px_3px_rgba(74,44,29,0.04)]">
      {/* Unboxed Metadata Line */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#6E584B]">
        <span className="text-[#4A2C1D] font-semibold">
          {program.category || 'Inkhawm'}
        </span>
        {program.featured && (
          <>
            <span aria-hidden="true">·</span>
            <span className="text-[#7A4E33] font-semibold">Featured</span>
          </>
        )}
        {program.date && (
          <>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-[#7A4E33]" />
              {program.date}
            </span>
          </>
        )}
        {program.time && (
          <>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5 text-[#7A4E33]" />
              {program.time}
            </span>
          </>
        )}
      </div>

      <h3 className="mt-2 text-lg md:text-xl font-bold text-[#24140D]">
        {program.title}
      </h3>

      {program.venue && (
        <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-[#6E584B]">
          <MapPin className="w-4 h-4 text-[#7A4E33] shrink-0" />
          <span>{program.venue}</span>
        </p>
      )}

      {program.thupui && (
        <div className="mt-4 pt-4 border-t border-[#F0E8DF]">
          <p className="text-xs font-semibold text-[#7A4E33]">Thupui</p>
          <p className="mt-0.5 text-sm md:text-base font-semibold text-[#24140D]">
            {program.thupui}
          </p>
        </div>
      )}

      {(chanvoRows.length > 0 || extraChanvos.length > 0) && (
        <dl className="mt-4 pt-4 border-t border-[#F0E8DF] grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
          {chanvoRows.map((row) => (
            <div key={row.label} className="min-w-0">
              <dt className="text-xs font-medium text-[#6E584B]">{row.label}</dt>
              <dd className="mt-0.5 text-sm font-semibold text-[#24140D] break-words">
                {row.value}
              </dd>
            </div>
          ))}

          {!compact &&
            extraChanvos.map((extra, idx) => (
              <div key={`${extra.role}-${idx}`} className="min-w-0">
                <dt className="text-xs font-medium text-[#6E584B]">{extra.role}</dt>
                <dd className="mt-0.5 text-sm font-semibold text-[#24140D] break-words">
                  {extra.name}
                </dd>
              </div>
            ))}
        </dl>
      )}

      {!compact && program.notePawimawh && (
        <div className="mt-4 pt-4 border-t border-[#F0E8DF]">
          <p className="text-xs font-semibold text-[#7A4E33]">Note Pawimawh</p>
          <p className="mt-1 text-sm text-[#4A2C1D] whitespace-pre-line leading-relaxed">
            {program.notePawimawh}
          </p>
        </div>
      )}
    </article>
  );
};
