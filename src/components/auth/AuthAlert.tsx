import Icon from '@/components/ui/Icon';

export default function AuthAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-[#FF8A80]/30 bg-[#FF8A80]/10 px-3 py-2.5 font-body-sm text-[13px] leading-relaxed text-[#FFB4AB]"
    >
      <Icon name="error_outline" className="mt-0.5 text-[18px]" />
      <span>{message}</span>
    </div>
  );
}
