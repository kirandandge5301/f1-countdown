import { lazy, Suspense, useState } from 'react';
import { Share2 } from 'lucide-react';
import type { LayoutId } from '@/features/playlist/content';
import type { CardModel, CardType } from './cardModel';
import type { QualifyingResult } from './useQualifying';

const ShareDialog = lazy(() => import('./ShareDialog'));

interface Props {
  label: string;
  type: CardType;
  qualifying?: QualifyingResult | null;
  /** primary: the red call to action; secondary: the quiet grey button beside it */
  variant?: 'primary' | 'secondary';
  /** share this ready-made card only (the lights-out result) */
  card?: { model: CardModel; layout: LayoutId };
}

const PRIMARY =
  'share-cta px-8 py-4 rounded-2xl bg-[#E10600] hover:bg-[#F21B12] text-white text-[15px] font-semibold tracking-[-0.01em] flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E10600]';
const SECONDARY =
  'px-8 py-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] text-sm font-medium flex items-center gap-2 transition-all active:scale-95 motion-reduce:active:scale-100';

/** Opens the share dialog; its code is only downloaded on the first click. */
export default function ShareButton({ label, type, qualifying = null, variant = 'primary', card }: Props) {
  const [open, setOpen] = useState(false);
  // A new key per opening: the dialog always starts from the current moment
  const [opened, setOpened] = useState(0);

  return (
    <>
      <button
        onClick={() => { setOpened(n => n + 1); setOpen(true); }}
        className={variant === 'primary' ? PRIMARY : SECONDARY}
      >
        <Share2 size={variant === 'primary' ? 18 : 16} strokeWidth={variant === 'primary' ? 2.25 : 2} aria-hidden /> {label}
      </button>
      {opened > 0 && (
        <Suspense fallback={null}>
          <ShareDialog key={opened} open={open} onOpenChange={setOpen} initialType={type} qualifying={qualifying} card={card} />
        </Suspense>
      )}
    </>
  );
}
