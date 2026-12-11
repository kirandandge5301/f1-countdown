import type { ReactNode } from 'react';
import { useIntersectionObserver } from '@/hooks/useIntersectionObserver';
import { REVEAL_TRIGGER } from '@/lib/motion';

/** Fades its content in with the shared scroll reveal, once, when it comes on screen. */
export default function Reveal({ children }: { children: ReactNode }) {
  const [ref, shown] = useIntersectionObserver<HTMLDivElement>(REVEAL_TRIGGER);
  return (
    <div ref={ref} className="reveal" data-shown={shown || undefined}>
      {children}
    </div>
  );
}
