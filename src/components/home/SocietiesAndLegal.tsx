import Icon from '@/components/ui/Icon';
import { CONTACT, IMAGES, LEGAL_PILLARS, SOCIETIES, whatsappLink } from '@/data/siteContent';

export function SocietiesList() {
  return (
    <section id="societies" className="w-full px-space-md py-space-lg bg-surface-container-lowest flex flex-col gap-space-md scroll-mt-16">
      <div className="flex flex-col gap-1">
        <span className="font-label-kicker text-label-kicker text-primary uppercase">PREMIER GROWTH CORRIDORS</span>
        <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
          Invest in Karachi's Foremost Master-Planned Societies
        </h2>
        <p className="font-body-sm text-body-sm text-on-surface-variant">
          High-yield residential files, leased plots, and commercial strips across the Super Highway and Malir Express
          corridors.
        </p>
      </div>

      <div className="flex flex-col gap-space-xs">
        {SOCIETIES.map((society) => (
          <a
            key={society.name}
            href={whatsappLink(`Hello, I would like details on ${society.name}`)}
            target="_blank"
            rel="noreferrer"
            className="group p-space-sm rounded-xl bg-surface-container flex items-center justify-between gap-space-sm hover:bg-surface-container-high transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 shrink-0 rounded-lg bg-secondary-container/40 text-primary flex items-center justify-center">
                <Icon name={society.icon} className="text-[22px]" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-title-md text-title-md text-on-surface font-semibold">{society.name}</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">{society.detail}</span>
              </div>
            </div>
            <Icon name="chevron_right" className="text-primary text-[20px] transition-transform duration-300 group-hover:translate-x-1" />
          </a>
        ))}
      </div>
    </section>
  );
}

export function LegalAdvisory() {
  return (
    <section id="legal" className="w-full px-space-md py-space-lg flex flex-col gap-space-md scroll-mt-16">
      <div className="rounded-2xl bg-surface-container-low p-space-md shadow-xl flex flex-col gap-space-md relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-32 h-32 rounded-full bg-primary/10 blur-2xl pointer-events-none" />

        <div className="flex flex-col gap-1 relative">
          <div className="flex items-center gap-1.5 text-primary">
            <Icon name="verified_user" className="text-[18px]" />
            <span className="font-label-kicker text-label-kicker uppercase">FIDUCIARY TITLE GUARANTEE</span>
          </div>
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
            Protecting Land Capital Through Unwavering Legal Rigor
          </h2>
        </div>

        <figure className="p-space-md rounded-xl bg-surface-container flex flex-col gap-3 relative">
          <div className="flex items-center gap-3">
            <img
              src={IMAGES.founder}
              alt="Musab Ali, Principal Director Yazdani Enterprises"
              className="w-14 h-14 rounded-full object-cover shadow-md"
            />
            <div className="flex flex-col">
              <span className="font-title-md text-title-md text-on-surface font-bold">Musab Ali</span>
              <span className="font-label-md text-label-md text-primary">Principal Director &amp; Land Consultant</span>
              <span className="font-body-sm text-body-sm text-outline">Yazdani Advisory Karachi</span>
            </div>
          </div>
          <blockquote className="font-body-md text-body-md text-on-surface-variant italic leading-relaxed">
            “Our single covenant to Karachi families and overseas Pakistanis: Zero disputed files, physical plot
            verification on site, and absolute peace of mind.”
          </blockquote>
        </figure>

        <div className="flex flex-col gap-space-xs relative">
          {LEGAL_PILLARS.map((pillar) => (
            <div key={pillar.title} className="flex items-start gap-3">
              <Icon name="check_circle" className="text-primary text-[20px] mt-0.5" />
              <div className="flex flex-col">
                <span className="font-title-md text-title-md text-on-surface font-semibold">{pillar.title}</span>
                <span className="font-body-sm text-body-sm text-on-surface-variant">{pillar.description}</span>
              </div>
            </div>
          ))}
        </div>

        <a
          href={whatsappLink('Assalam o Alaikum Musab Bhai I need plot consultancy in Karachi')}
          target="_blank"
          rel="noreferrer"
          className="w-full h-12 rounded-lg bg-surface-container-high text-primary font-title-md text-title-md flex items-center justify-center gap-2 hover:bg-surface-bright transition-all shadow-md relative"
        >
          <Icon name="forum" className="text-[20px]" />
          <span>Connect with Musab Ali on WhatsApp</span>
        </a>
      </div>
    </section>
  );
}

export function TourCta() {
  return (
    <section id="tour" className="w-full px-space-md pb-space-xl scroll-mt-16">
      <div className="w-full rounded-2xl bg-gradient-to-br from-surface-container-high via-surface-container to-surface-container-low p-space-md flex flex-col gap-space-md shadow-2xl relative overflow-hidden">
        <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-primary/15 blur-3xl pointer-events-none" />

        <div className="flex flex-col gap-1 relative z-10">
          <span className="font-label-kicker text-label-kicker text-primary uppercase">EXCLUSIVE ON-SITE ACQUISITIONS</span>
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
            Planning to Buy, Sell or Value a Karachi Plot?
          </h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Speak with our Clifton senior desk. Get certified DC rate assessments, society files scrutiny, and immediate
            buyer matching.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 relative z-10">
          <a
            href={CONTACT.phoneHref}
            className="w-full h-12 rounded-lg bg-surface-container-lowest text-on-surface font-title-md text-title-md flex items-center justify-center gap-2 hover:bg-surface-container-high transition-colors shadow-sm"
          >
            <Icon name="call" className="text-primary text-[20px]" />
            <span>Direct Advisory: {CONTACT.phoneDisplay}</span>
          </a>
          <a
            href={whatsappLink('Hello Yazdani Enterprises I would like to book a society tour')}
            target="_blank"
            rel="noreferrer"
            className="w-full h-12 rounded-lg bg-primary-container text-on-primary-container font-title-md text-title-md flex items-center justify-center gap-2 hover:bg-primary transition-all shadow-[0_4px_20px_rgba(212,175,55,0.3)] font-bold"
          >
            <Icon name="explore" className="text-[20px]" />
            <span>Book Society Tour via WhatsApp</span>
          </a>
        </div>
      </div>
    </section>
  );
}
