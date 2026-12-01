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
    <article className="bg-surface border border-hairline rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      <div className="flex items-start gap-4">
        {photoUrl ? (
          <button
            type="button"
            onClick={() => onZoomPhoto?.(photoUrl, name, role)}
            className="w-16 h-16 rounded-2xl overflow-hidden bg-subtle border border-hairline shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent group"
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
          <div className="w-16 h-16 rounded-2xl bg-accent text-accent-fg flex items-center justify-center font-heading font-bold text-lg shrink-0">
            {getInitials(name)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          {groupName && (
            <p className="text-xs font-medium text-accent-soft truncate">{groupName}</p>
          )}
          <h3 className="text-base md:text-lg font-bold text-ink leading-snug break-words">
            {name}
          </h3>
          <p className="mt-0.5 text-sm font-medium text-accent">{role}</p>
          {subCommitteeRole && (
            <p className="mt-1 text-xs text-ink-muted leading-relaxed">
              {subCommitteeRole}
            </p>
          )}
        </div>
      </div>

      {note && (
        <p className="text-sm text-ink leading-relaxed whitespace-pre-line pt-3 border-t border-divider">
          {note}
        </p>
      )}

      {hasPhone && (
        <div className="pt-3 border-t border-divider flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-ink-muted tabular-nums">
            {phone}
          </span>
          <div className="flex items-center gap-2">
            <a
              href={`tel:${telHref}`}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent text-accent-fg text-xs font-semibold hover:bg-accent-hover transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>Call</span>
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-hairline bg-canvas text-ink text-xs font-semibold hover:bg-subtle transition-colors min-h-[44px] whitespace-nowrap"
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
