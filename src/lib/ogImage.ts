import { createCanvas, GlobalFonts, type SKRSContext2D } from '@napi-rs/canvas';
import { createRequire } from 'node:module';
import { formatDateYmd } from './date';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
const MARGIN = 76;
const TITLE_WIDTH = OG_WIDTH - MARGIN * 2;
const fontFamily = (weight: number) => `OG Noto Sans JP ${weight}`;
const require = createRequire(import.meta.url);

let fontsRegistered = false;

// Bundle the Japanese and Latin fonts with the build, not the OS or a CDN.
function registerFonts() {
  if (fontsRegistered) return;
  for (const weight of [400, 700]) {
    for (const subset of ['latin', 'latin-ext', 'japanese', 'extra', 'cyrillic', 'vietnamese']) {
      const path = require.resolve(
        `@fontsource/noto-sans-jp/files/noto-sans-jp-${subset}-${weight}-normal.woff2`,
      );
      if (!GlobalFonts.registerFromPath(path, fontFamily(weight))) {
        throw new Error(`Failed to register OGP font: ${subset} ${weight}`);
      }
    }
  }
  fontsRegistered = true;
}

const words = new Intl.Segmenter('ja', { granularity: 'word' });
const graphemes = new Intl.Segmenter('ja', { granularity: 'grapheme' });

function splitTitle(title: string, width: number, measure: (text: string) => number): string[] {
  const normalized = title.replace(/\s+/gu, ' ').trim();
  const tokens = Array.from(words.segment(normalized), ({ segment }) =>
    measure(segment) <= width ? [segment] : Array.from(graphemes.segment(segment), (part) => part.segment),
  ).flat();

  // Prefer balanced lines rather than filling the first line and leaving an orphan.
  const lines: string[] = [];
  let start = 0;
  while (start < tokens.length) {
    let end = start;
    let line = '';
    while (end < tokens.length) {
      const next = line + tokens[end];
      if (line && measure(next.trim()) > width) break;
      line = next;
      end++;
    }
    if (end === tokens.length) {
      lines.push(line.trim());
      break;
    }
    const remaining = tokens.slice(start).join('').trim();
    const lineCount = Math.ceil(measure(remaining) / width);
    const targetWidth = measure(remaining) / lineCount;
    let split = end;
    let best = Infinity;
    for (let i = start + 1; i <= end; i++) {
      const candidate = tokens.slice(start, i).join('').trim();
      const next = tokens[i]?.trimStart() ?? '';
      if (!candidate || /^[、。！？）】」』]/u.test(next)) continue;
      const delta = Math.abs(measure(candidate) - targetWidth);
      if (delta < best) {
        split = i;
        best = delta;
      }
    }
    lines.push(tokens.slice(start, split).join('').trim());
    start = split;
  }
  return lines;
}

function setTitleFont(ctx: SKRSContext2D, size: number) {
  ctx.font = `700 ${size}px "${fontFamily(700)}"`;
}

export function layoutOgTitle(ctx: SKRSContext2D, title: string) {
  // Keep the A2 title area clear of the footer, even for very long titles.
  for (const size of [70, 64, 58, 52, 46, 40]) {
    setTitleFont(ctx, size);
    const lines = splitTitle(title, TITLE_WIDTH, (text) => ctx.measureText(text).width);
    const lineHeight = Math.round(size * 1.43);
    if (lines.length * lineHeight <= 400) return { lines, size, lineHeight };
  }
  const size = 40;
  setTitleFont(ctx, size);
  const lineHeight = Math.round(size * 1.43);
  const lines = splitTitle(title, TITLE_WIDTH, (text) => ctx.measureText(text).width);
  const visible = lines.slice(0, 7);
  let last = Array.from(graphemes.segment(visible[6] ?? ''), ({ segment }) => segment);
  while (last.length && ctx.measureText(last.join('') + '…').width > TITLE_WIDTH) last.pop();
  visible[6] = last.join('') + '…';
  return { lines: visible, size, lineHeight };
}

export function renderOgImage(title: string, createdAt?: string): Buffer {
  registerFonts();
  const canvas = createCanvas(OG_WIDTH, OG_HEIGHT);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, OG_WIDTH, OG_HEIGHT);
  ctx.textBaseline = 'alphabetic';

  const { lines, size, lineHeight } = layoutOgTitle(ctx, title);
  setTitleFont(ctx, size);
  ctx.fillStyle = '#292927';
  const ascent = Math.max(...lines.map((line) => ctx.measureText(line).actualBoundingBoxAscent), 0);
  const descent = Math.max(...lines.map((line) => ctx.measureText(line).actualBoundingBoxDescent), 0);
  const blockHeight = ascent + (lines.length - 1) * lineHeight + descent;
  const firstBaseline = 250 - blockHeight / 2 + ascent;
  lines.forEach((line, index) => ctx.fillText(line, MARGIN, firstBaseline + lineHeight * index));

  // A2: one fine divider, name at left, date at right, no URL or extra decoration.
  ctx.fillStyle = '#e9e9e6';
  ctx.fillRect(MARGIN, 527, TITLE_WIDTH, 2);
  ctx.fillStyle = '#292927';
  ctx.font = `700 30px "${fontFamily(700)}"`;
  ctx.fillText('wato787', MARGIN, 585);
  ctx.fillStyle = '#686864';
  ctx.font = `400 26px "${fontFamily(400)}"`;
  ctx.textAlign = 'right';
  const label = createdAt ? formatDateYmd(createdAt).replaceAll('-', '.') : 'wato787.com';
  ctx.fillText(label, OG_WIDTH - MARGIN, 585);

  return canvas.toBuffer('image/png');
}
