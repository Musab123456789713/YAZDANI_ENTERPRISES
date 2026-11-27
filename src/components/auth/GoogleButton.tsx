interface GoogleButtonProps {
  /** Divider label shown above the button. Set to null to omit the divider. */
  dividerLabel?: string | null;
}

export default function GoogleButton({ dividerLabel = 'OR' }: GoogleButtonProps) {
  return (
    <div className="flex flex-col gap-4">
      {dividerLabel ? (
        <div className="flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-[#D4AF37]/20" />
          <span className="font-label-kicker text-[10px] tracking-[0.18em] text-[#C9B98F]">{dividerLabel}</span>
          <span className="h-px flex-1 bg-[#D4AF37]/20" />
        </div>
      ) : null}

      <a
        href="/api/auth/google"
        className="flex h-12 w-full items-center justify-center gap-3 rounded-none border border-[#D4AF37]/30 bg-[#0B0B0B] font-label-md text-[12px] font-semibold uppercase tracking-[0.14em] text-[#F5F1E8] transition-colors hover:border-[#D4AF37]/70 hover:bg-[#D4AF37]/10 focus:outline-none focus:ring-1 focus:ring-[#E5C158]/60"
      >
        <svg viewBox="0 0 18 18" className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.616z"
          />
          <path
            fill="#34A853"
            d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
          />
          <path
            fill="#FBBC05"
            d="M3.964 10.71a5.41 5.41 0 0 1-.282-1.71c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
          />
          <path
            fill="#EA4335"
            d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
          />
        </svg>
        Continue with Google
      </a>
    </div>
  );
}
