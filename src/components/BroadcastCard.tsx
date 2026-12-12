import { Globe, Tv, ArrowUpRight } from 'lucide-react';

interface BroadcastCardProps {
  variant: 'red' | 'dark';
  badge: string;
  title: string;
  description: string;
  href?: string;
}

export default function BroadcastCard({ variant, badge, title, description, href }: BroadcastCardProps) {
  const isRed = variant === 'red';
  const cardClasses = `relative overflow-hidden rounded-2xl p-6 md:p-7 min-h-[168px] flex flex-col transition-transform duration-300 ${
    href ? 'cursor-pointer' : 'cursor-default'
  } ${isRed ? 'bg-[#E10600] text-white' : 'bg-[var(--broadcast-dark-card)] border border-[var(--border-subtle)] text-[var(--text-primary)]'} hover:-translate-y-0.5`;
  const label = title.replace(/\.$/, '').trim();

  const card = (
    <div className={cardClasses} style={{ transitionTimingFunction: 'var(--motion-ease)' }}>
      {/* Badge */}
      <div className={`flex items-center gap-1.5 text-[10px] font-medium tracking-[0.2em] uppercase ${isRed ? 'text-white/70' : 'text-[var(--text-tertiary)]'}`}>
        {isRed ? <Globe size={12} className="text-white/50" /> : <Tv size={12} className="text-[var(--text-tertiary)]" />}
        {badge}
      </div>

      {/* Arrow */}
      <ArrowUpRight
        size={16}
        className={`absolute top-5 right-5 ${isRed ? 'text-white/50' : 'text-[var(--text-tertiary)]'}`}
      />

      {/* Content */}
      <div className="mt-auto pt-6">
        <h3 className={`text-[clamp(22px,2.2vw,30px)] font-bold tracking-[-0.02em] leading-tight ${isRed ? 'text-white' : 'text-[var(--text-primary)]'}`}>
          {title}
        </h3>
        <p className={`text-sm leading-relaxed mt-2 max-w-[360px] ${isRed ? 'text-white/80' : 'text-[var(--text-secondary)]'}`}>
          {description}
        </p>
      </div>
    </div>
  );

  if (href) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${label} website in a new tab`}
        className="block"
      >
        {card}
      </a>
    );
  }

  return card;
}

