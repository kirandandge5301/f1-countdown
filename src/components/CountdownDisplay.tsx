import { memo, useState } from 'react';
import { useCountdown } from '@/hooks/useCountdown';

interface CountdownDisplayProps {
  targetTime: Date | string | null;
  size?: 'hero' | 'mini';
  showLabels?: boolean;
}

function pad(n: number): string {
  return n.toString().padStart(2, '0');
}

const digitClass = "flex font-mono text-[clamp(44px,10vw,120px)] md:text-[clamp(60px,12vw,160px)] font-light text-[var(--text-hero-countdown)] tracking-[-0.04em] leading-none tabular-nums";
const separatorClass = "font-mono text-[clamp(40px,8vw,100px)] font-light text-[var(--text-tertiary)] opacity-50 self-start pt-[clamp(8px,1.5vw,16px)]";
const labelClass = "text-xs tracking-[0.15em] text-[var(--text-tertiary)] uppercase text-center mt-2";

/**
 * One digit of the hero countdown, in a fixed-width cell. When it changes, the old digit rolls
 * up and out while the new one rolls up into place. A digit that doesn't change isn't re-rendered.
 */
const RollingDigit = memo(function RollingDigit({ digit }: { digit: string }) {
  const [roll, setRoll] = useState({ digit, previous: digit, turn: 0 });
  if (roll.digit !== digit) {
    // React's way to react to a changed prop while rendering: keep the old digit to roll it out
    setRoll({ digit, previous: roll.digit, turn: roll.turn + 1 });
  }

  return (
    <span className="countdown-digit">
      {roll.turn > 0 && (
        <span key={`out-${roll.turn}`} className="countdown-digit-out">{roll.previous}</span>
      )}
      <span key={`in-${roll.turn}`} className={roll.turn > 0 ? 'countdown-digit-in' : undefined}>
        {roll.digit}
      </span>
    </span>
  );
});

interface CountdownUnitProps {
  value: number;
  label: string;
  showLabel: boolean;
  /** Screen readers aren't told about every change (the seconds) */
  quiet?: boolean;
}

/** Days, hours, minutes or seconds. Re-renders only when its own number changes. */
const CountdownUnit = memo(function CountdownUnit({ value, label, showLabel, quiet }: CountdownUnitProps) {
  const digits = pad(value);
  return (
    <div className="flex flex-col items-center" aria-live={quiet ? 'off' : undefined}>
      {/* The rolling digits are for the eye; screen readers get the plain number */}
      <span className={digitClass} aria-hidden="true">
        {[...digits].map((digit, i) => (
          // Keyed from the right, so the last digit stays the same cell when days drop below 100
          <RollingDigit key={digits.length - i} digit={digit} />
        ))}
      </span>
      <span className="sr-only">{value}</span>
      {showLabel && <span className={labelClass}>{label}</span>}
    </div>
  );
});

export default function CountdownDisplay({ targetTime, size = 'hero', showLabels = true }: CountdownDisplayProps) {
  const { days, hours, minutes, seconds } = useCountdown(targetTime);

  if (size === 'mini') {
    return (
      <span className="font-mono text-sm text-inherit tabular-nums">
        {pad(days)}d : {pad(hours)}h : {pad(minutes)}m : {pad(seconds)}s
      </span>
    );
  }

  return (
    <div className="flex flex-wrap justify-center items-start gap-x-[clamp(12px,2vw,32px)] md:flex-nowrap">
      <CountdownUnit value={days} label="DAYS" showLabel={showLabels} />
      <span className={separatorClass} aria-hidden="true">:</span>
      <CountdownUnit value={hours} label="HOURS" showLabel={showLabels} />
      <span className={separatorClass} aria-hidden="true">:</span>
      <CountdownUnit value={minutes} label="MINS" showLabel={showLabels} />
      <span className={separatorClass} aria-hidden="true">:</span>
      <CountdownUnit value={seconds} label="SECS" showLabel={showLabels} quiet />
    </div>
  );
}
