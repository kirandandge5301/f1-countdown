import { lazy, Suspense, useEffect, useState, useSyncExternalStore } from 'react';
import { Bell, BellRing } from 'lucide-react';
import { useTimezone } from '@/context/TimezoneContext';
import { loadSaved, pushSupport, saveChoices, storeSaved } from './pushClient';

const NotificationsPanel = lazy(() => import('./NotificationsPanel'));

function onSavedChange(onChange: () => void) {
  window.addEventListener('gpcountdown-alerts', onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener('gpcountdown-alerts', onChange);
    window.removeEventListener('storage', onChange);
  };
}

/** Whether alerts were turned on from this device. */
function useAlertsOn(): boolean {
  return useSyncExternalStore(onSavedChange, () => loadSaved() !== null, () => false);
}

/** When the fan picks another time zone at the top of the page, their alerts follow it. */
function useFollowTimezone(timezone: string) {
  useEffect(() => {
    const saved = loadSaved();
    if (!saved || saved.tz === timezone || pushSupport() !== 'ready') return;
    let current = true;
    (async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      const sub = await registration?.pushManager.getSubscription();
      if (!current || !sub || sub.endpoint !== saved.endpoint) return;
      const res = await saveChoices(sub, saved.prefs, timezone);
      if (current && res.ok) storeSaved({ ...saved, tz: timezone });
    })();
    return () => {
      current = false;
    };
  }, [timezone]);
}

/** The bell in the header: opens the race alerts window (its code loads on the first tap). */
export default function NotificationsButton() {
  const [open, setOpen] = useState(false);
  // A new key per opening: the window always checks this device afresh
  const [opened, setOpened] = useState(0);
  const on = useAlertsOn();
  const { timezone } = useTimezone();
  useFollowTimezone(timezone);

  return (
    <>
      <button
        onClick={() => { setOpened(n => n + 1); setOpen(true); }}
        aria-label={on ? 'Race alerts (on)' : 'Race alerts'}
        className="w-9 h-9 flex items-center justify-center bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
      >
        {on ? <BellRing size={17} className="text-[#E10600]" /> : <Bell size={17} />}
      </button>
      {opened > 0 && (
        <Suspense fallback={null}>
          <NotificationsPanel key={opened} open={open} onOpenChange={setOpen} />
        </Suspense>
      )}
    </>
  );
}
