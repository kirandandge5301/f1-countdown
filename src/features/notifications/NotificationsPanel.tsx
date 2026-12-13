/** The bell's window: race alerts on or off, which ones, and a test. Loaded on first open. */
import { useEffect, useState } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Share, SquarePlus, X } from 'lucide-react';
import { Dialog, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from '@/components/ui/dialog';
import { useTimezone } from '@/context/TimezoneContext';
import { PRIVACY_PATH } from '@/lib/routes';
import {
  ALERTS, DEFAULT_PREFS, MAX_ALERTS_PER_WEEKEND, QUIET_FROM_HOUR, QUIET_UNTIL_HOUR,
  alertsPerWeekend, canTurnOn, parsePrefs, type AlertKey, type Prefs,
} from './alerts';
import {
  deleteChoices, loadChoices, loadConfig, loadSaved, pushSupport, rehearse, saveChoices, sendTest,
  storeSaved, subscribe, workerReady, type PushConfig,
} from './pushClient';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type View = 'loading' | 'unavailable' | 'install' | 'update-ios' | 'unsupported' | 'blocked' | 'off' | 'on';

const BUTTON =
  'min-h-11 px-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] text-sm font-medium text-[var(--text-primary)] flex items-center justify-center text-center disabled:opacity-50';
const PRIMARY = 'min-h-11 px-4 rounded-2xl bg-[#E10600] hover:bg-[#F21B12] text-white text-sm font-semibold disabled:opacity-50';
const HELP = 'text-xs text-[var(--text-secondary)]';
const TEXT = 'text-sm text-[var(--text-secondary)] leading-relaxed';

const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;

export default function NotificationsPanel({ open, onOpenChange }: Props) {
  const { timezone, timezoneLabel } = useTimezone();
  const [view, setView] = useState<View>('loading');
  const [config, setConfig] = useState<PushConfig | null>(null);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [prefs, setPrefs] = useState<Prefs>(() => loadSaved()?.prefs ?? DEFAULT_PREFS);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // What this device can do, and whether alerts are already on
  useEffect(() => {
    if (!open) return;
    let current = true;
    (async () => {
      const support = pushSupport();
      if (support !== 'ready') return setView(support);
      const [cfg, reg] = await Promise.all([loadConfig(), workerReady()]);
      if (!current) return;
      if (!cfg || !reg) return setView('unavailable');
      setConfig(cfg);
      setRegistration(reg);
      if (Notification.permission === 'denied') return setView('blocked');

      const sub = await reg.pushManager.getSubscription();
      if (!current) return;
      setSubscription(sub);
      if (sub) {
        const res = await loadChoices(sub);
        if (!current) return;
        const saved = res.ok ? parsePrefs(res.data?.prefs) : null;
        if (saved) {
          setPrefs(saved);
          storeSaved({ endpoint: sub.endpoint, prefs: saved, tz: typeof res.data?.tz === 'string' ? res.data.tz : timezone });
          return setView('on');
        }
        if (res.status !== 404 && res.status !== 403) return setView('unavailable');
      }
      storeSaved(null);
      setView('off');
    })();
    return () => {
      current = false;
    };
    // The time zone is read once here; a later change is passed on by the bell button
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const count = alertsPerWeekend(prefs);

  const turnOn = async () => {
    if (!registration || !config) return;
    setBusy(true);
    setMessage('');
    try {
      // Nothing is awaited before this: on iPhone the question must come straight from the tap
      const sub = subscription ?? (await subscribe(registration, config.publicKey));
      setSubscription(sub);
      const res = await saveChoices(sub, prefs, timezone);
      if (!res.ok) {
        setMessage(res.error ?? "Alerts couldn't be turned on. Please try again.");
        return;
      }
      storeSaved({ endpoint: sub.endpoint, prefs, tz: timezone });
      setView('on');
      setMessage(res.data?.created ? 'Alerts are on. A welcome alert is on its way.' : 'Alerts are on.');
    } catch {
      if (Notification.permission === 'denied') setView('blocked');
      else setMessage("Alerts couldn't be turned on. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (key: AlertKey) => {
    if (!prefs[key] && !canTurnOn(prefs, key)) {
      setMessage(`That's the limit of ${MAX_ALERTS_PER_WEEKEND} alerts per race weekend. Turn one off first.`);
      return;
    }
    const before = prefs;
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    setMessage('');
    if (view !== 'on' || !subscription) return;
    setBusy(true);
    const res = await saveChoices(subscription, next, timezone);
    setBusy(false);
    if (res.ok) {
      storeSaved({ endpoint: subscription.endpoint, prefs: next, tz: timezone });
      setMessage('Saved.');
    } else {
      setPrefs(before);
      setMessage(res.error ?? "Couldn't save that. Please try again.");
    }
  };

  const turnOff = async () => {
    if (!subscription) return;
    setBusy(true);
    const res = await deleteChoices(subscription);
    await subscription.unsubscribe().catch(() => false);
    storeSaved(null);
    setSubscription(null);
    setView('off');
    setBusy(false);
    setMessage(res.ok
      ? 'Alerts are off. Your details were deleted.'
      : "Alerts are off on this device. Anything left on our side is deleted the next time an alert would go out.");
  };

  const test = async (kind: 'test' | 'rehearse') => {
    if (!subscription) return;
    setBusy(true);
    setMessage(kind === 'test' ? 'Sending…' : 'Sending 5 test alerts, a few seconds apart…');
    const res = kind === 'test' ? await sendTest(subscription) : await rehearse(subscription);
    setBusy(false);
    if (res.status === 410) {
      storeSaved(null);
      setSubscription(null);
      setView('off');
    }
    setMessage(res.ok
      ? (kind === 'test' ? 'Test sent. It should arrive in a few seconds.' : 'Done. Check your notifications.')
      : res.error ?? "That didn't go through. Please try again.");
  };

  const choices = (
    <div className="space-y-1">
      {ALERTS.map(a => {
        const on = prefs[a.key];
        const allowed = on || canTurnOn(prefs, a.key);
        return (
          <div key={a.key} className="flex items-center justify-between gap-4 py-2">
            <div className="min-w-0">
              <p className="text-sm font-medium">{a.label}</p>
              <p id={`alert-${a.key}`} className={HELP}>{a.detail}</p>
            </div>
            <button
              role="switch"
              aria-checked={on}
              aria-label={a.label}
              aria-describedby={`alert-${a.key}`}
              disabled={busy}
              onClick={() => toggle(a.key)}
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors disabled:opacity-50 ${
                on ? 'bg-[#E10600] border-transparent' : 'bg-[var(--bg-surface-hover)] border-[var(--border-subtle)]'
              } ${allowed ? '' : 'opacity-40'}`}
            >
              <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        );
      })}
      <p className={`${HELP} pt-1`}>
        {count} of {MAX_ALERTS_PER_WEEKEND} alerts per race weekend, at most. Times are in {timezoneLabel}: change it with the
        globe at the top. Results and the playlist never arrive between {hour(QUIET_FROM_HOUR)} and {hour(QUIET_UNTIL_HOUR)}{' '}
        your time; they wait until morning.
      </p>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay className="z-[190] bg-black/70" />
        <DialogPrimitive.Content
          className="fixed left-1/2 top-1/2 z-[200] w-[calc(100%-24px)] max-w-md max-h-[calc(100dvh-24px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)] p-5 md:p-7 outline-none"
        >
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <DialogTitle className="text-xl font-semibold">Race alerts</DialogTitle>
              <DialogDescription className="text-sm text-[var(--text-secondary)] mt-1">
                Session reminders and results on your phone. Nothing else.
              </DialogDescription>
            </div>
            <DialogPrimitive.Close aria-label="Close" className="min-w-11 min-h-11 -mt-2 -mr-2 flex items-center justify-center text-[var(--text-secondary)]">
              <X size={22} />
            </DialogPrimitive.Close>
          </div>

          {view === 'loading' && <p className={`${TEXT} py-6`}>One moment…</p>}

          {view === 'unavailable' && (
            <p className={`${TEXT} py-4`}>Alerts aren't available right now. Please try again later.</p>
          )}

          {view === 'install' && (
            <div className="space-y-4">
              <p className={TEXT}>On iPhone and iPad, alerts work once GPCountdown is on your Home Screen:</p>
              <ol className="space-y-3 text-sm">
                <li className="flex gap-3"><span className="text-[#E10600] font-semibold">1</span><span>Tap <Share size={15} className="inline -mt-1" aria-label="Share" /> Share in Safari.</span></li>
                <li className="flex gap-3"><span className="text-[#E10600] font-semibold">2</span><span>Tap <SquarePlus size={15} className="inline -mt-1" aria-hidden /> Add to Home Screen, then Add.</span></li>
                <li className="flex gap-3"><span className="text-[#E10600] font-semibold">3</span><span>Open GPCountdown from your Home Screen and tap the bell there.</span></li>
              </ol>
              <p className={HELP}>Needs iOS 16.4 or later.</p>
            </div>
          )}

          {view === 'update-ios' && (
            <p className={`${TEXT} py-4`}>Alerts need iOS 16.4 or later. Update in Settings › General › Software Update, then try again.</p>
          )}

          {view === 'unsupported' && (
            <p className={`${TEXT} py-4`}>
              This browser can't show alerts. On iPhone, use Safari and add GPCountdown to your Home Screen. On Android or a computer,
              use Chrome, Edge or Firefox.
            </p>
          )}

          {view === 'blocked' && (
            <div className="space-y-3">
              <p className={TEXT}>Alerts are blocked for GPCountdown on this device.</p>
              <p className={HELP}>iPhone: Settings › Notifications › GPCountdown › Allow Notifications.</p>
              <p className={HELP}>Chrome: tap the icon left of the address, then Permissions › Notifications › Allow.</p>
              <p className={HELP}>Then open this window again.</p>
            </div>
          )}

          {view === 'off' && (
            <div className="space-y-4">
              {choices}
              <button className={`${PRIMARY} w-full`} disabled={busy || count === 0} onClick={turnOn}>
                Turn on notifications
              </button>
              <p className={HELP}>Your phone will ask you to allow notifications.</p>
            </div>
          )}

          {view === 'on' && (
            <div className="space-y-4">
              {choices}
              <div className={`grid gap-2 ${config?.rehearsal ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <button className={BUTTON} disabled={busy} onClick={() => test('test')}>Send me a test</button>
                {config?.rehearsal && (
                  <button className={BUTTON} disabled={busy} onClick={() => test('rehearse')}>Rehearse a race weekend</button>
                )}
              </div>
              <button className={`${BUTTON} w-full`} disabled={busy} onClick={turnOff}>Turn off notifications</button>
            </div>
          )}

          {(view === 'off' || view === 'on') && (
            <p className={`${HELP} mt-4`}>
              We keep only this device's push address, your choices and your time zone. Turning alerts off deletes them.{' '}
              <a href={PRIVACY_PATH} className="underline underline-offset-2 hover:text-[var(--text-primary)]">Privacy</a>
            </p>
          )}
          <p role="status" aria-live="polite" className="text-sm min-h-5 mt-3">{message}</p>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
