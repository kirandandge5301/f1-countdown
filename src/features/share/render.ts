/**
 * Draws a CardModel on a canvas in the "Full Send" design: full red, a giant slanted number,
 * the caption shouted in stacked words, a kerb stripe along the bottom.
 * Text wraps, then shrinks, then (last resort) gets an ellipsis.
 */
import type { LayoutId } from '@/features/playlist/content';
import type { CardModel, Format } from './cardModel';
import { loadCardFonts, SANS, SERIF } from './fonts';
import { COLORS, FORMATS, shoutLines, SIZES, SLANT, SQUEEZE, STYLES, type TextStyle } from './layouts';

const GAP = 24;          // space between two blocks
const CAP = 0.73;        // height of a capital or digit, as a share of the font size
const SMALL_INK = 'rgba(10,10,10,0.82)';

export type Measure = (text: string, size: number) => number;
export interface Fitted { lines: string[]; size: number }

function wrap(measure: Measure, text: string, width: number, size: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/ +/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next, size) > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  return line ? [...lines, line] : lines;
}

/** Pure (the measuring function is passed in), so it can be tested without a browser. */
export function fitText(measure: Measure, text: string, width: number, start: number, min: number, maxLines: number): Fitted {
  const fits = (lines: string[], size: number) =>
    lines.length <= maxLines && lines.every(l => measure(l, size) <= width);
  for (let size = Math.max(start, min); size > min; size -= 2) {
    const lines = wrap(measure, text, width, size);
    if (fits(lines, size)) return { lines, size };
  }
  const lines = wrap(measure, text, width, min);
  if (fits(lines, min)) return { lines, size: min };

  const kept = lines.slice(0, maxLines);
  return {
    size: min,
    lines: kept.map((l, i) => {
      const cut = i === kept.length - 1 && lines.length > maxLines;
      let out = cut ? `${l}…` : l;
      while (measure(out, min) > width && out.length > 1) out = `${out.replace(/…$/, '').slice(0, -1).trimEnd()}…`;
      return out;
    }),
  };
}

interface Block {
  height: number;
  /** extra space above this block */
  before?: number;
  draw: (y: number) => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`cover not found: ${src}`));
    img.src = src;
  });
}

async function loadCover(src: string): Promise<CanvasImageSource & { width: number; height: number } | null> {
  // Same-origin only: anything else would make the canvas impossible to export
  if (new URL(src, window.location.href).origin !== window.location.origin) return null;
  try {
    return await loadImage(src);
  } catch (err) {
    console.warn(err);
    return null;
  }
}

export interface RenderOptions {
  /** the week's layout choice: it only changes how the countdown is written (see cardModel) */
  layout: LayoutId;
  format: Format;
  watermark?: string;
}

export async function renderCard(model: CardModel, options: RenderOptions): Promise<HTMLCanvasElement> {
  await loadCardFonts();
  const cover = model.cover ? await loadCover(model.cover) : null;

  const { w, h, safe } = FORMATS[options.format];
  const size = SIZES[options.format];
  const width = safe.x1 - safe.x0;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.textBaseline = 'alphabetic';

  const setFont = (px: number, weight: number, serif = false, spacing = 0) => {
    ctx.font = serif ? `italic 400 ${px}px ${SERIF}` : `${weight} ${px}px ${SANS}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  };

  // ---- Background: red, faint speed streaks, kerb stripe ----
  ctx.fillStyle = COLORS.red;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.rotate(-0.14);
  ctx.fillStyle = COLORS.streak;
  for (let y = -200; y < h + 400; y += 50) ctx.fillRect(-200, y, w + 400, 4);
  ctx.restore();
  const kerbW = size.kerb;
  for (let x = 0, i = 0; x < w; x += kerbW, i++) {
    ctx.fillStyle = i % 2 ? COLORS.black : COLORS.white;
    ctx.fillRect(x, h - size.kerb, kerbW, size.kerb);
  }

  // ---- Blocks ----
  const textBlock = (text: string, style: TextStyle, color: string, scale: number, before = 0): Block => {
    const measure: Measure = (t, px) => {
      setFont(px, style.weight, style.serif, style.spacing);
      return ctx.measureText(t).width;
    };
    const fit = fitText(measure, text, width, Math.round(style.size * scale), style.min, style.maxLines);
    const step = fit.size * style.lineHeight;
    return {
      height: step * fit.lines.length,
      before,
      draw: y => {
        setFont(fit.size, style.weight, style.serif, style.spacing);
        ctx.fillStyle = color;
        fit.lines.forEach((line, i) => ctx.fillText(line, safe.x0, y + step * i + fit.size * 0.8));
      },
    };
  };

  /** Big slanted type: narrower than the font and leaning forward. Width includes the lean. */
  const slantWidth = (text: string, px: number) => {
    setFont(px, 800, false, -px * 0.02);
    return ctx.measureText(text).width * SQUEEZE + SLANT * CAP * px;
  };
  const drawSlanted = (text: string, x: number, baseline: number, px: number, mode: 'fill' | 'ghost', color: string) => {
    ctx.save();
    ctx.translate(x, baseline);
    ctx.transform(SQUEEZE, 0, -SLANT, 1, 0, 0);
    setFont(px, 800, false, -px * 0.02);
    if (mode === 'fill') {
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
    } else {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(3, px * 0.006);
      ctx.strokeText(text, 0, 0);
    }
    ctx.restore();
  };

  // The hero may run wider than the text column: it starts left of it and nearly touches the right edge
  const heroLeft = safe.x0 - 30;
  const heroWidth = w - heroLeft - 24;

  /** The hero takes the height the other blocks leave over (`room`), as large as the width allows. */
  const heroBlock = (room: number): Block => {
    if (cover) {
      const side = Math.round(Math.min(width * 0.86, room / 1.08));
      return {
        height: side * 1.08,
        before: 16,
        draw: y => {
          const crop = Math.min(cover.width, cover.height);
          ctx.save();
          ctx.translate(safe.x0 + side / 2 + 10, y + side * 0.54);
          ctx.rotate(-0.07);
          ctx.shadowColor = 'rgba(0,0,0,0.45)';
          ctx.shadowBlur = 50;
          ctx.shadowOffsetY = 24;
          ctx.drawImage(cover, (cover.width - crop) / 2, (cover.height - crop) / 2, crop, crop, -side / 2, -side / 2, side, side);
          ctx.restore();
        },
      };
    }
    // A one-digit count reads like a race clock: 3 → 03
    const hero = /^\d$/.test(model.hero) ? `0${model.hero}` : model.hero;
    let px = Math.round(Math.min(size.hero, room / CAP));
    while (px > 80 && slantWidth(hero, px) > heroWidth) px -= 4;
    const cap = CAP * px;
    return {
      height: cap,
      before: 30,
      draw: y => {
        drawSlanted(hero, heroLeft - px * 0.035, y + cap + px * 0.03, px, 'ghost', COLORS.ghost);
        drawSlanted(hero, heroLeft, y + cap, px, 'fill', COLORS.black);
      },
    };
  };

  const phraseBlock = (scale: number): Block | null => {
    const lines = shoutLines(model.heroCaption);
    if (lines.length === 0) return null;
    // One size for every line, so the stack reads as one shout
    let px = Math.round(size.phrase * scale);
    while (px > 40 && lines.some(l => slantWidth(l, px) > width)) px -= 2;
    const step = px * 0.92;
    return {
      height: step * lines.length,
      before: 34 * scale,
      draw: y => lines.forEach((line, i) => {
        const last = i === lines.length - 1;
        drawSlanted(line, safe.x0, y + step * i + CAP * px, px, 'fill', last ? COLORS.white : COLORS.black);
      }),
    };
  };

  /** Everything above the bottom group except the hero, which goes in at index 1 once its room is known. */
  const topBlocks = (scale: number): Block[] => {
    const blocks: Block[] = [textBlock(model.kicker, STYLES.kicker, COLORS.black, scale)];
    const phrase = phraseBlock(scale);
    if (phrase) blocks.push(phrase);
    if (model.subject) {
      blocks.push(textBlock(model.subject.name, STYLES.subjectName, COLORS.black, scale, 20));
      blocks.push(textBlock(model.subject.team, STYLES.subjectTeam, COLORS.black, scale));
    }
    blocks.push(textBlock(model.title, STYLES.title, COLORS.white, scale, 16));
    if (model.tagline) blocks.push(textBlock(model.tagline, STYLES.tagline, COLORS.black, scale));
    return blocks;
  };

  const bottomBlocks = (scale: number): Block[] => {
    const blocks = model.details.map(d => textBlock(d, STYLES.details, COLORS.black, scale));
    if (model.stamp) blocks.push(textBlock(model.stamp, STYLES.stamp, SMALL_INK, scale));
    // Wordmark and site address share the last line
    const markHeight = STYLES.wordmark.size * STYLES.wordmark.lineHeight;
    blocks.push({
      height: markHeight,
      before: 10,
      draw: y => {
        const base = y + STYLES.wordmark.size * 0.8;
        setFont(STYLES.wordmark.size, STYLES.wordmark.weight, false, STYLES.wordmark.spacing);
        ctx.fillStyle = COLORS.black;
        ctx.textAlign = 'left';
        ctx.fillText(model.wordmark, safe.x0, base);
        if (model.url) {
          setFont(STYLES.stamp.size, 700, false, 2);
          ctx.fillStyle = COLORS.black;
          ctx.textAlign = 'right';
          ctx.fillText(model.url.toUpperCase(), safe.x1, base);
          ctx.textAlign = 'left';
        }
      },
    });
    return blocks;
  };

  const stackHeight = (blocks: Block[]) =>
    blocks.reduce((sum, b, i) => sum + b.height + (i ? GAP + (b.before ?? 0) : 0), 0);

  // Shrink the words together until the hero has at least its minimum room; it then fills the rest
  const heroMin = options.format === 'story' ? 380 : 260;
  const heroGaps = GAP + 30; // the gap above the hero, as heroBlock sets it
  let top: Block[] = [];
  let bottom: Block[] = [];
  let room = 0;
  for (let scale = 1; scale >= 0.5; scale -= 0.04) {
    top = topBlocks(scale);
    bottom = bottomBlocks(scale);
    room = safe.y1 - safe.y0 - stackHeight(top) - stackHeight(bottom) - GAP * 2 - heroGaps;
    if (room >= heroMin) break;
  }
  top.splice(1, 0, heroBlock(Math.max(room, 120)));

  // Space the hero couldn't use (it hit the card's width) is shared out between the top blocks
  const spare = safe.y1 - safe.y0 - stackHeight(top) - stackHeight(bottom) - GAP * 2;
  const extra = spare > 0 ? Math.min(110, spare / top.length) : 0;

  let y = safe.y0;
  top.forEach((b, i) => {
    if (i) y += GAP + (b.before ?? 0) + extra;
    b.draw(y);
    y += b.height;
  });
  let up = safe.y1 - stackHeight(bottom);
  bottom.forEach((b, i) => {
    if (i) up += GAP + (b.before ?? 0);
    b.draw(up);
    up += b.height;
  });

  if (options.watermark) {
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 5);
    setFont(104, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    for (const dy of [-520, 0, 520]) {
      ctx.fillText(options.watermark, 0, dy);
      ctx.strokeText(options.watermark, 0, dy);
    }
    ctx.restore();
  }
  return canvas;
}

export async function renderPng(model: CardModel, options: RenderOptions): Promise<Blob> {
  const canvas = await renderCard(model, options);
  return new Promise((resolve, reject) =>
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('The image could not be created'))), 'image/png')
  );
}
