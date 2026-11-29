import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import Icon from '@/components/ui/Icon';

interface LuxuryDropdownProps {
  id: string;
  label: string;
  icon: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

export default function LuxuryDropdown({ id, label, icon, options, value, onChange }: LuxuryDropdownProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, options.indexOf(value)));
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const labelId = `${id}-label`;
  const listId = `${id}-listbox`;
  const disabled = options.length === 0;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (open) setActiveIndex(Math.max(0, options.indexOf(value)));
  }, [open, options, value]);

  function commit(index: number) {
    const option = options[index];
    if (!option) return;
    onChange(option);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function handleTriggerKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((current) => (current + direction + options.length) % options.length);
      return;
    }
    if (!open) return;

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      commit(activeIndex);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      setActiveIndex(event.key === 'Home' ? 0 : options.length - 1);
    }
  }

  return (
    <div className="flex min-w-0 flex-col">
      <span
        id={labelId}
        className="font-label-kicker text-[10px] sm:text-[11px] uppercase tracking-wider mb-1 text-[#B9B0A0]"
      >
        {label}
      </span>

      <div ref={wrapperRef} className="relative">
        <button
          id={id}
          ref={triggerRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-labelledby={`${labelId} ${id}-value`}
          aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
          disabled={disabled}
          onClick={() => setOpen((current) => !current)}
          onKeyDown={handleTriggerKeyDown}
          className={`flex h-10 sm:h-11 w-full items-center gap-2.5 rounded-xl border bg-[#141414] px-3 sm:px-3.5 text-left transition-colors focus:border-[#D4AF37]/60 focus:outline-none focus:ring-1 focus:ring-[#D4AF37]/30 disabled:cursor-not-allowed disabled:opacity-60 ${
            open ? 'border-[#D4AF37]/60' : 'border-white/10 hover:border-[#D4AF37]/35'
          }`}
        >
          <Icon name={icon} className="shrink-0 text-[19px] text-[#D4AF37]" />
          <span id={`${id}-value`} className="min-w-0 flex-1 truncate font-body-md text-[13px] text-[#F5F1E8]">
            {disabled ? 'No active societies' : value}
          </span>
          <Icon
            name="expand_more"
            className={`shrink-0 text-[20px] text-[#C9B98F] transition-transform duration-200 ${open ? 'rotate-180 text-[#D4AF37]' : ''}`}
          />
        </button>

        {open ? (
          <div
            id={listId}
            role="listbox"
            aria-labelledby={labelId}
            className="animate-fade-in absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-56 overflow-y-auto overscroll-contain rounded-xl border border-[#D4AF37]/30 bg-[#121214]/95 p-1.5 shadow-2xl shadow-black/70 backdrop-blur-xl"
          >
            {options.map((option, index) => {
              const selected = option === value;
              const active = index === activeIndex;
              return (
                <button
                  key={option}
                  id={`${id}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  tabIndex={-1}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => commit(index)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left font-body-md text-[13px] transition-colors ${
                    active ? 'bg-[#D4AF37]/15 text-[#F3D06B]' : 'text-[#C9B98F]'
                  } ${selected ? 'font-semibold' : ''}`}
                >
                  <span className="min-w-0 truncate">{option}</span>
                  {selected ? <Icon name="check" className="shrink-0 text-[18px] text-[#D4AF37]" /> : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}
