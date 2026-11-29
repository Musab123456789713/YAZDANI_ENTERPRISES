import { useEffect } from 'react';
import Icon from '@/components/ui/Icon';
import { whatsappLink } from '@/data/siteContent';
import type { Society } from '@/lib/societies';

interface SocietyDetailsModalProps {
  society: Society;
  onClose: () => void;
  onViewMatchingPlots: (society: Society) => void;
}

export default function SocietyDetailsModal({ society, onClose, onViewMatchingPlots }: SocietyDetailsModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const inquiry = `Hello Yazdani Enterprises, I would like verified inventory and current rates for ${society.name}${
    society.subtitle ? ` in ${society.subtitle}` : ''
  }.`;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-space-md sm:items-center">
      <button
        type="button"
        aria-label="Close society details"
        onClick={onClose}
        className="absolute inset-0 animate-fade-in bg-[#060606]/85 backdrop-blur-sm"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="society-details-title"
        className="relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[#D4AF37]/35 bg-[#121214] shadow-[0_30px_90px_rgba(0,0,0,0.8)] animate-slide-up"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#D4AF37]/15 bg-[#181818] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E5C158]">
              <Icon name={society.icon_name || 'building'} className="text-[23px]" />
            </span>
            <div className="min-w-0">
              <span className="font-label-kicker text-[10px] uppercase tracking-[0.2em] text-[#E5C158]">
                Growth Corridor
              </span>
              <h2 id="society-details-title" className="mt-1 font-headline-sm text-[21px] font-semibold text-[#F5F1E8]">
                {society.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#0B0B0B] text-[#B9B0A0] transition-colors hover:border-[#D4AF37]/40 hover:text-[#F5F1E8]"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            {society.subtitle ? (
              <span className="rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-3 py-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#E5C158]">
                {society.subtitle}
              </span>
            ) : null}
            <span className="rounded-full border border-[#7FA97A]/35 bg-[#7FA97A]/10 px-3 py-1 font-label-kicker text-[10px] uppercase tracking-[0.12em] text-[#A8D6A1]">
              {society.development_status || 'Possession & Leasing Open'}
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.07] bg-[#0B0B0B] p-4">
              <span className="font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#8C8578]">
                Active Inventory
              </span>
              <p className="mt-1.5 font-title-md text-[15px] font-semibold text-[#F5F1E8]">
                {society.active_plots_label}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#0B0B0B] p-4">
              <span className="font-label-kicker text-[10px] uppercase tracking-[0.16em] text-[#8C8578]">
                Price / Demand Range
              </span>
              <p className="mt-1.5 font-title-md text-[15px] font-semibold text-[#E5C158]">
                {society.price_range || 'Price on request'}
              </p>
            </div>
          </div>

          <section className="mt-6">
            <h3 className="font-label-kicker text-[11px] uppercase tracking-[0.18em] text-[#E5C158]">
              Overview &amp; Investment Potential
            </h3>
            <p className="mt-2 font-body-sm text-[13px] leading-relaxed text-[#C9B98F]">
              {society.overview || 'Detailed investment notes are available from our Clifton advisory desk.'}
            </p>
          </section>

          {society.highlights.length > 0 ? (
            <section className="mt-6">
              <h3 className="font-label-kicker text-[11px] uppercase tracking-[0.18em] text-[#E5C158]">
                Key Highlights &amp; Infrastructure
              </h3>
              <ul className="mt-3 flex flex-col gap-2.5">
                {society.highlights.map((highlight, index) => (
                  <li key={`${highlight}-${index}`} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#D4AF37]/15 text-[#D4AF37]">
                      <Icon name="check" className="text-[14px]" />
                    </span>
                    <span className="font-body-sm text-[13px] leading-relaxed text-[#C9B98F]">{highlight}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5 border-t border-[#D4AF37]/15 bg-[#181818] px-5 py-4 sm:flex-row sm:px-6">
          <button
            type="button"
            onClick={() => onViewMatchingPlots(society)}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#E5C158]/40 bg-[#D4AF37] font-label-md text-[12px] font-bold uppercase tracking-[0.12em] text-[#0B0B0C] transition-colors hover:bg-[#C9A32E] active:bg-[#B89124]"
          >
            <Icon name="dashboard" className="text-[19px]" />
            View Matching Plots
          </button>
          <a
            href={whatsappLink(inquiry)}
            target="_blank"
            rel="noreferrer"
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/35 bg-[#0B0B0B] font-label-md text-[12px] font-bold uppercase tracking-[0.12em] text-[#E5C158] transition-colors hover:bg-[#D4AF37]/10"
          >
            <Icon name="forum" className="text-[19px]" />
            Inquire on WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
