import type { ReactNode } from 'react';
import Icon from '@/components/ui/Icon';

interface AuthLayoutProps {
  kicker: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
}

export default function AuthLayout({ kicker, title, description, children, footer }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#0B0B0B] text-[#F5F1E8]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_-10%,rgba(212,175,55,0.16),transparent_55%)]" />

      <header className="relative z-10 flex items-center justify-between border-b border-[#D4AF37]/15 px-5 py-5 sm:px-8">
        <a href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4AF37]/60 bg-[#141414] text-[#E5C158]">
            <Icon name="account_balance" className="text-[20px]" />
          </span>
          <span className="font-headline-sm text-[15px] font-bold uppercase tracking-[0.08em] text-[#F5F1E8]">
            Yazdani Enterprises
          </span>
        </a>
        <span className="hidden font-label-kicker text-[10px] tracking-[0.2em] text-[#D4AF37] sm:inline-flex">
          SECURE ADMIN ACCESS
        </span>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <section className="animate-slide-up w-full max-w-md rounded-2xl border border-[#D4AF37]/25 bg-[#141414] p-6 shadow-[0_28px_90px_rgba(0,0,0,0.7)] sm:p-8">
          <div className="mb-6 flex flex-col gap-2">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/10 text-[#E5C158]">
              <Icon name="verified_user" className="text-[24px]" />
            </span>
            <span className="font-label-kicker text-[10px] tracking-[0.2em] text-[#E5C158]">{kicker}</span>
            <h1 className="font-headline-sm text-[26px] font-semibold leading-tight text-[#F5F1E8]">{title}</h1>
            <p className="font-body-sm text-[13px] leading-relaxed text-[#B9B0A0]">{description}</p>
          </div>

          {children}

          <div className="mt-6 border-t border-[#D4AF37]/15 pt-5 text-center font-body-sm text-[13px] text-[#B9B0A0]">
            {footer}
          </div>
        </section>
      </main>
    </div>
  );
}
