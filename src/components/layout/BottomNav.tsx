import { useEffect, useState } from 'react';
import Icon from '@/components/ui/Icon';
import { getAuthenticatedUser } from '@/lib/auth';
import { whatsappLink } from '@/data/siteContent';

type NavSection = 'listings' | 'societies';

const SECTION_IDS: NavSection[] = ['listings', 'societies'];

export default function BottomNav() {
  const [activeSection, setActiveSection] = useState<NavSection>('listings');
  const [accountHref, setAccountHref] = useState('/login');

  useEffect(() => {
    let active = true;

    getAuthenticatedUser()
      .then(({ user }) => {
        if (active) setAccountHref(user.role === 'admin' ? '/admin' : '/login');
      })
      .catch(() => {
        if (active) setAccountHref('/login');
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveSection(entry.target.id as NavSection);
        });
      },
      { rootMargin: '-40% 0px -55% 0px' }
    );

    SECTION_IDS.forEach((id) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, []);

  const tabClass = (section: NavSection) =>
    `flex flex-col items-center justify-center h-full py-1 transition-colors ${
      activeSection === section ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
    }`;

  return (
    <nav className="fixed bottom-0 w-full z-50 pb-safe bg-surface/95 backdrop-blur-md border-t border-[#d4af37]/30 shadow-[0_-8px_32px_rgba(0,0,0,0.75)]">
      <div className="h-16 px-space-sm grid grid-cols-4 items-center gap-1">
        <a href="#listings" className={tabClass('listings')} aria-current={activeSection === 'listings' ? 'page' : undefined}>
          <Icon name="domain" className="text-[22px]" />
          <span className="font-label-md text-[11px] font-semibold mt-0.5 leading-none">Portfolio</span>
        </a>
        <a href="#societies" className={tabClass('societies')} aria-current={activeSection === 'societies' ? 'page' : undefined}>
          <Icon name="map" className="text-[22px]" />
          <span className="font-label-md text-[11px] font-semibold mt-0.5 leading-none">Societies</span>
        </a>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noreferrer"
          className="flex flex-col items-center justify-center h-full py-1 text-primary hover:text-primary-fixed transition-colors"
        >
          <Icon name="chat" className="text-[22px]" />
          <span className="font-label-md text-[11px] font-semibold mt-0.5 leading-none">WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={() => window.location.assign(accountHref)}
          aria-label="Account — Sign In or Create Your Account"
          className="flex flex-col items-center justify-center h-11 rounded bg-[#141416] border border-[#d4af37]/45 text-primary shadow-[0_2px_10px_rgba(212,175,55,0.18)] hover:bg-[#d4af37]/10 hover:border-[#d4af37]/70 transition-all active:scale-[0.98] font-bold"
        >
          <Icon name="account_circle" className="text-[20px] leading-none" />
          <span className="font-label-md text-[10px] uppercase tracking-wider leading-none mt-0.5">Account</span>
        </button>
      </div>
    </nav>
  );
}
