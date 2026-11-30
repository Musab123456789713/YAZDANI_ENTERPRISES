import { useEffect, useState } from 'react';
import { Building2, Map as MapIcon, MessageCircle, UserRound } from 'lucide-react';
import { getAuthenticatedUser } from '@/lib/auth';
import { whatsappLink } from '@/data/siteContent';

type NavSection = 'listings' | 'societies';

const SECTION_IDS: NavSection[] = ['listings', 'societies'];

const ITEM_CLASS =
  'flex min-h-[52px] w-full flex-col items-center justify-center transition-colors';
const ACTIVE_CLASS = 'text-[#D4AF37]';
const IDLE_CLASS = 'text-[#9A9285] hover:text-[#D4AF37]';
const ICON_CLASS = 'h-5 w-5';
const LABEL_CLASS = 'mt-1 text-[11px] font-medium leading-tight tracking-normal';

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
    `${ITEM_CLASS} ${activeSection === section ? ACTIVE_CLASS : IDLE_CLASS}`;

  return (
    <nav className="fixed bottom-0 z-50 w-full border-t border-white/10 bg-[#0B0B0C] pb-[env(safe-area-inset-bottom)]">
      <div className="grid w-full grid-cols-4 items-center gap-1 px-2 py-2.5">
        <a href="#listings" className={tabClass('listings')} aria-current={activeSection === 'listings' ? 'page' : undefined}>
          <Building2 className={ICON_CLASS} strokeWidth={1.75} />
          <span className={LABEL_CLASS}>Portfolio</span>
        </a>
        <a href="#societies" className={tabClass('societies')} aria-current={activeSection === 'societies' ? 'page' : undefined}>
          <MapIcon className={ICON_CLASS} strokeWidth={1.75} />
          <span className={LABEL_CLASS}>Societies</span>
        </a>
        <a
          href={whatsappLink()}
          target="_blank"
          rel="noreferrer"
          className={`${ITEM_CLASS} ${IDLE_CLASS}`}
        >
          <MessageCircle className={ICON_CLASS} strokeWidth={1.75} />
          <span className={LABEL_CLASS}>WhatsApp</span>
        </a>
        <button
          type="button"
          onClick={() => window.location.assign(accountHref)}
          aria-label="Account — Sign In or Create Your Account"
          className={`${ITEM_CLASS} ${IDLE_CLASS}`}
        >
          <UserRound className={ICON_CLASS} strokeWidth={1.75} />
          <span className={LABEL_CLASS}>Account</span>
        </button>
      </div>
    </nav>
  );
}
