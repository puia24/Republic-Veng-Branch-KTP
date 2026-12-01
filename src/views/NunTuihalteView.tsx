import React from 'react';
import { HeartHandshake } from 'lucide-react';
import { useKtpData } from '../context/KtpDataContext';
import { LeaderContactCard } from '../components/LeaderContactCard';

interface NunTuihalteViewProps {
  onZoomPhoto: (photoUrl: string, title: string, subtitle?: string) => void;
}

export const NunTuihalteView: React.FC<NunTuihalteViewProps> = ({ onZoomPhoto }) => {
  const { nunTuihalteTan, loading } = useKtpData();

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-hairline rounded-2xl p-6 md:p-7 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-subtle text-accent flex items-center justify-center shrink-0">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold text-ink">
              Nun Tuihalte Tan
            </h1>
            <p className="mt-1.5 text-sm md:text-base text-ink-muted leading-relaxed max-w-2xl">
              Prayer support, counseling, and caring fellowship for anyone seeking guidance, encouragement, or spiritual help. Reach out anytime via Call or WhatsApp.
            </p>
          </div>
        </div>
      </div>

      {loading && nunTuihalteTan.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-surface border border-hairline rounded-2xl p-5 h-44 animate-pulse" />
          ))}
        </div>
      ) : nunTuihalteTan.length === 0 ? (
        <div className="bg-surface border border-hairline rounded-2xl p-8 text-center text-sm text-ink-muted">
          No contacts added for Nun Tuihalte Tan yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {nunTuihalteTan.map((contact) => (
            <LeaderContactCard
              key={contact.id}
              name={contact.name}
              role={contact.role}
              phone={contact.phone}
              note={contact.note}
              photoUrl={contact.photoUrl}
              onZoomPhoto={onZoomPhoto}
            />
          ))}
        </div>
      )}
    </div>
  );
};
