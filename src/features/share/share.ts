/** Captions, links and what this browser can do. */
import type { CardModel } from './cardModel';

const LIMIT = 280;
const LINK_LENGTH = 23; // X counts every link as 23 characters

/** "Qatar Grand Prix" → "#QatarGP", accents removed */
export function raceHashtag(raceName: string): string {
  const plain = raceName.normalize('NFD').replace(/\p{M}/gu, '').replace('Grand Prix', 'GP');
  return `#${plain.replace(/[^A-Za-z0-9]/g, '')}`;
}

/** Without the link; leaves room for it. The tagline is dropped before anything is cut. */
export function caption(model: CardModel, hashtag?: string): string {
  const raceTag = hashtag ?? (model.round ? raceHashtag(model.title) : '');
  const tags = raceTag && raceTag.length <= 60 ? `#F1 ${raceTag}` : '#F1';
  const main = {
    countdown: `${model.title}: ${model.summary}.`,
    qualifying: `Fastest in qualifying at the ${model.title}: ${model.summary}.`,
    playlist: `${model.summary}.`,
    reaction: `${model.summary}. Can you beat it?`,
  }[model.type];
  const room = LIMIT - LINK_LENGTH - 1;
  const join = (...p: Array<string | undefined>) => p.filter(Boolean).join(' ');
  const full = join(main, model.tagline, tags);
  if (full.length <= room) return full;
  const short = join(main, tags);
  return short.length <= room ? short : join(`${main.slice(0, room - tags.length - 2)}…`, tags);
}

/** A short post for X: the card says the rest. e.g. "96 days to lights out 🏁 #BahrainGP" */
export function xCaption(model: CardModel, hashtag?: string): string {
  const raceTag = hashtag ?? (model.round ? raceHashtag(model.title) : '');
  const main = {
    countdown: `${model.summary} 🏁`,
    qualifying: `Fastest in qualifying: ${model.summary}`,
    playlist: `${model.summary} 🎧`,
    reaction: `${model.summary} 🚦 Can you beat it?`,
  }[model.type];
  return [main, raceTag && raceTag.length <= 40 ? raceTag : '#F1'].join(' ');
}

export function siteUrl(): string {
  return ((import.meta.env.VITE_SITE_URL as string | undefined) || window.location.origin).replace(/\/+$/, '');
}

const ANCHOR: Partial<Record<CardModel['type'], string>> = { playlist: '#playlist', reaction: 'lights-out' };

/**
 * The plain site address (playlist cards jump to the playlist, reaction cards open the game's page). No tracking tags: nothing on the
 * site reads them, and they made shared links long in WhatsApp and elsewhere.
 */
export function shareLink(base: string, model: CardModel): string {
  return `${base}/${ANCHOR[model.type] ?? ''}`;
}

export const xUrl = (text: string, link: string) =>
  `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(link)}`;
export const facebookUrl = (link: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;
export const whatsappUrl = (text: string, link: string) => `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`;

/** Desktop Chrome can also "share files", so a touch screen as the main input is needed too. */
export function canShareImage(file: File): boolean {
  try {
    return window.matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [file] });
  } catch {
    return false;
  }
}

export const canCopyImage = () => typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;
export const canCopyText = () => !!navigator.clipboard?.writeText;
