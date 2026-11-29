import Icon from '@/components/ui/Icon';
import { CONTACT, FOOTER_SOCIETIES, IMAGES, NAV_LINKS, whatsappLink } from '@/data/siteContent';

const iconButtonClass =
  'w-8 h-8 rounded-full border border-[#d4af37]/40 bg-surface-container-low flex items-center justify-center text-primary hover:bg-[#d4af37]/20 transition-colors';

export default function SiteFooter() {
  return (
    <footer className="w-full bg-[#0b0d10] px-space-md pt-8 sm:pt-10 pb-32 flex flex-col gap-space-md border-t border-[#d4af37]/20">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <img
            src={IMAGES.footerLogo}
            alt="Yazdani Enterprises Logo"
            className="w-12 h-12 rounded-full object-cover border border-[#d4af37]/60 shadow-[0_2px_12px_rgba(212,175,55,0.2)]"
          />
          <div className="flex flex-col">
            <span className="font-headline-sm text-[16px] text-on-surface tracking-tight leading-none uppercase font-bold">
              YAZDANI ENTERPRISES
            </span>
            <span className="font-label-kicker text-[10px] text-primary uppercase mt-1 leading-none tracking-wider">
              REAL ESTATE ADVISORY • KARACHI
            </span>
          </div>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant leading-relaxed">
          Generational Wealth Protected. Karachi's premier land advisory and demarcation specialists.
        </p>
        <div className="flex items-center gap-2 pt-1">
          <a aria-label="WhatsApp Social" href={whatsappLink()} target="_blank" rel="noreferrer" className={iconButtonClass}>
            <Icon name="chat" className="text-[16px]" />
          </a>
          <a aria-label="Call Social" href={CONTACT.phoneHref} className={iconButtonClass}>
            <Icon name="call" className="text-[16px]" />
          </a>
          <a aria-label="Email Inquiries" href={`mailto:${CONTACT.email}`} className={iconButtonClass}>
            <Icon name="mail" className="text-[16px]" />
          </a>
          <a aria-label="Office Location" href="#tour" className={iconButtonClass}>
            <Icon name="location_on" className="text-[16px]" />
          </a>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-label-kicker text-label-kicker text-primary uppercase font-bold">CORE SOCIETIES</span>
        <div className="flex flex-wrap gap-1.5">
          {FOOTER_SOCIETIES.map((society) => (
            <span
              key={society}
              className="px-2.5 py-1 rounded-full bg-surface-container text-[11px] font-label-md text-on-surface-variant border border-outline-variant/40"
            >
              {society}
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <span className="font-label-kicker text-label-kicker text-outline uppercase">QUICK NAVIGATION</span>
        <div className="grid grid-cols-2 gap-y-2 gap-x-space-sm text-body-sm font-body-sm">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-on-surface-variant hover:text-primary transition-colors flex items-center gap-1.5"
            >
              <Icon name="chevron_right" className="text-[14px] text-primary" />
              {link.label}
            </a>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-2 pt-2">
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noreferrer"
          className="w-full h-11 rounded-lg bg-surface-container-high border border-[#d4af37]/40 text-primary font-title-md text-[14px] flex items-center justify-center gap-2 shadow-md hover:bg-surface-bright transition-all"
        >
          <Icon name="forum" className="text-[18px]" />
          <span>Message on WhatsApp</span>
        </a>
        <a
          href={CONTACT.phoneHref}
          className="w-full h-11 rounded-lg bg-primary-container text-on-primary-container font-title-md text-[14px] font-bold flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(212,175,55,0.25)] hover:bg-primary transition-all"
        >
          <Icon name="call" className="text-[18px]" />
          <span>Call Clifton Desk Directly</span>
        </a>
      </div>

      <div className="pt-space-sm border-t border-outline-variant/30 flex flex-col gap-1 text-center">
        <span className="font-body-sm text-[11px] text-outline">
          © 2024 Yazdani Enterprises. Generational Wealth Protected.
        </span>
      </div>
    </footer>
  );
}
