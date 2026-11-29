import { Building2, Compass, Landmark, MapPin, Shield, type LucideIcon } from 'lucide-react';
import { normalizeSocietyIconName, societyIconBadgeClass } from '@/lib/societyIcons';

const ICON_COMPONENTS: Record<ReturnType<typeof normalizeSocietyIconName>, LucideIcon> = {
  building: Building2,
  shield: Shield,
  compass: Compass,
  landmark: Landmark,
  map: MapPin,
};

interface SocietyIconProps {
  name?: string | null;
  className?: string;
}

export function SocietyIcon({ name, className = 'w-5 h-5 text-[#D4AF37]' }: SocietyIconProps) {
  const IconComponent = ICON_COMPONENTS[normalizeSocietyIconName(name)];
  return <IconComponent className={className} aria-hidden="true" />;
}

interface SocietyIconBadgeProps {
  name?: string | null;
}

export function SocietyIconBadge({ name }: SocietyIconBadgeProps) {
  return (
    <span className={societyIconBadgeClass}>
      <SocietyIcon name={name} />
    </span>
  );
}
