import React from 'react';
import { MessageCircle, Phone } from 'lucide-react';
import {
  formatPhoneForTel,
  formatPhoneForWhatsApp,
  getInitials,
} from '../types/ktp';

interface LeaderContactCardProps {
  name: string;
  role: string;
  subCommitteeRole?: string;
  groupName?: string;
  phone?: string;
  note?: string;
  photoUrl?: string;
  onZoomPhoto?: (photoUrl: string, title: string, subtitle?: string) => void;
}

export const LeaderContactCard: React.FC<LeaderContactCardProps> = ({
  name,
  role,
  subCommitteeRole,
  groupName,
  phone,
  note,
  photoUrl,
  onZoomPhoto,
}) => {
  const telHref = formatPhoneForTel(phone);
  const waHref = formatPhoneForWhatsApp(phone);
  const hasPhone = Boolean(phone && phone.trim());

  return (
    <article className="bg-white border border-[#E6DDD3] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(74,44,29,0.04)]">
      <div className="flex items-start gap-4">
        {photoUrl ? (
          <button
            type="button"
            onClick={() => onZoomPhoto?.(photoUrl, name, role)}
            className="w-16 h-16 rounded-2xl overflow-hidden bg-[#F3EDE6] border border-[#E6DDD3] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4A2C1D] group"
            aria-label={`View photo of ${name}`}
          >
            <img
              src={photoUrl}
              alt={name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
            />
          </button>
        ) : (
          <div className="w-16 h-16 rounded-2xl bg-[#4A2C1D] text-[#FAF7F4] flex items-center justify-center font-heading font-bold text-lg shrink-0">
            {getInitials(name)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          {groupName && (
            <p className="text-xs font-medium text-[#7A4E33] truncate">{groupName}</p>
          )}
          <h3 className="text-base md:text-lg font-bold text-[#24140D] leading-snug break-words">
            {name}
          </h3>
          <p className="mt-0.5 text-sm font-medium text-[#4A2C1D]">{role}</p>
          {subCommitteeRole && (
            <p className="mt-1 text-xs text-[#6E584B] leading-relaxed">
              {subCommitteeRole}
            </p>
          )}
        </div>
      </div>

      {note && (
        <p className="text-sm text-[#4A2C1D] leading-relaxed whitespace-pre-line pt-3 border-t border-[#F0E8DF]">
          {note}
        </p>
      )}

      {hasPhone && (
        <div className="pt-3 border-t border-[#F0E8DF] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#6E584B] tabular-nums">
            {phone}
          </span>
          <div className="flex items-center gap-2">
            <a
              href={`tel:${telHref}`}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4A2C1D] text-white text-xs font-semibold hover:bg-[#3B2216] transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>Call</span>
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E6DDD3] bg-[#FAF7F4] text-[#4A2C1D] text-xs font-semibold hover:bg-[#F3EDE6] transition-colors min-h-[44px] whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      )}
    </article>
  );
};
