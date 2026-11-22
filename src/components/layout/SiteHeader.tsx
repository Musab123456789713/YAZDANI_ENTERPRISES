import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import { IMAGES, NAV_LINKS, whatsappLink } from '@/data/siteContent';

export default function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed top-0 w-full z-50 pt-safe bg-surface-container-lowest/80 backdrop-blur-xl shadow-[0_4px_24px_rgba(0,0,0,0.6)]">
      <div className="h-16 px-space-md flex items-center justify-between gap-space-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Navigation Menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="w-10 h-10 flex items-center justify-center rounded-lg text-primary hover:text-primary-fixed hover:bg-surface-container transition-colors focus:outline-none"
          >
            <Icon name={menuOpen ? 'close' : 'menu'} className="text-[24px]" />
          </button>
          <a href="#top" className="flex items-center gap-2">
            <img
              src={IMAGES.logo}
              alt="Yazdani Enterprises Logo"
              className="w-10 h-10 rounded-full object-cover shadow-md border border-[#d4af37]/60"
            />
            <div className="flex flex-col">
              <span className="font-headline-sm text-[16px] text-on-surface tracking-tight leading-none uppercase font-bold">
                YAZDANI ENTERPRISES
              </span>
              <span className="font-label-kicker text-[10px] text-primary uppercase mt-1 leading-none tracking-wider">
                REAL ESTATE ADVISORY • KARACHI
              </span>
            </div>
          </a>
        </div>
        <a
          href={whatsappLink('Assalam o Alaikum, I would like advisory on Karachi plots')}
          target="_blank"
          rel="noreferrer"
          aria-label="WhatsApp Advisory Direct"
          className="w-10 h-10 flex items-center justify-center rounded-full bg-secondary-container/40 text-primary hover:bg-secondary-container/60 shadow-sm transition-colors"
        >
          <Icon name="chat" className="text-[20px]" />
        </a>
      </div>

      {menuOpen && (
        <nav className="border-t border-outline-variant/30 bg-surface-container-lowest/95 px-space-md py-space-sm grid grid-cols-2 gap-y-2 gap-x-space-sm">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-1.5 py-2 text-on-surface-variant hover:text-primary transition-colors font-body-md text-body-md"
            >
              <Icon name="chevron_right" className="text-[14px] text-primary" />
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
