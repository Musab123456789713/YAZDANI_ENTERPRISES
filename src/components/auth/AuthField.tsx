import type { ReactNode } from 'react';

interface AuthFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  trailing?: ReactNode;
}

export default function AuthField({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  autoComplete,
  required,
  trailing,
}: AuthFieldProps) {
  return (
    <div className="flex flex-col">
      <label htmlFor={id} className="mb-1.5 font-label-md text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C9B98F]">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          required={required}
          className={`h-11 w-full rounded-none border border-[#D4AF37]/25 bg-[#0B0B0B] py-2.5 text-[14px] text-[#F5F1E8] outline-none transition-colors placeholder:text-[#6F685D] focus:border-[#E5C158] focus:ring-1 focus:ring-[#E5C158]/40 ${
            trailing ? 'pr-12 pl-4' : 'px-4'
          }`}
        />
        {trailing ? <div className="absolute inset-y-0 right-2 flex items-center">{trailing}</div> : null}
      </div>
    </div>
  );
}
