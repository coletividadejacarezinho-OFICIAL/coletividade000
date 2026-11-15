// Draws the "participants of the day" list as portrait 1080x1920 images (WhatsApp status size).

import logoUrl from "@/assets/logo.png";
import {
  LIST_FOOTER,
  columnsFor,
  longDate,
  partLabel,
  splitNames,
  type ListInfo,
} from "@/lib/lista";

export const LIST_W = 1080;
export const LIST_H = 1920;
const M = 64; // side margin
export const DISPLAY = '"Lilita One", "Nunito", system-ui, sans-serif';
export const SANS = '"Nunito", system-ui, sans-serif';

export interface ListImageInfo extends ListInfo {
  merchantLogo?: string | undefined;
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Cuts text with "…" so it fits maxWidth with the current font. */
export function fit(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (ctx.measureText(`${text.slice(0, mid).trimEnd()}…`).width <= maxWidth) lo = mid;
    else hi = mid - 1;
  }
  return `${text.slice(0, lo).trimEnd()}…`;
}

/** Up to `max` lines; the last one ends with "…" if it still doesn't fit. */
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, max: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : (words[i] ?? "");
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
      continue;
    }
    lines.push(line);
    line = words[i] ?? "";
    if (lines.length === max - 1) {
      line = words.slice(i).join(" ");
      break;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, max).map((l, i, all) => (i === all.length - 1 ? fit(ctx, l, maxWidth) : l));
}

export function palette() {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return {
    top: v("--stage-top"),
    bottom: v("--stage-bottom"),
    glow: v("--stage-glow"),
    glowClear: v("--stage-glow-clear"),
    halo: v("--stage-halo"),
    haloClear: v("--stage-halo-clear"),
    gold: v("--gold"),
    goldBright: v("--gold-bright"),
    goldDeep: v("--gold-deep"),
    night: v("--night"),
    card: v("--card"),
    cream: v("--cream"),
    shadow: v("--rec-shadow"),
  };
}

export type Pal = ReturnType<typeof palette>;

export function goldFill(ctx: CanvasRenderingContext2D, pal: Pal, y0: number, y1: number) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, pal.goldBright);
  g.addColorStop(0.45, pal.gold);
  g.addColorStop(1, pal.goldDeep);
  return g;
}

export function background(ctx: CanvasRenderingContext2D, pal: Pal) {
  const lin = ctx.createLinearGradient(0, 0, 0, LIST_H);
  lin.addColorStop(0, pal.top);
  lin.addColorStop(1, pal.bottom);
  ctx.fillStyle = lin;
  ctx.fillRect(0, 0, LIST_W, LIST_H);
  const ellipse = (cx: number, cy: number, rx: number, ry: number, from: string, to: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, from);
    g.addColorStop(0.7, to);
    g.addColorStop(1, to);
    ctx.fillStyle = g;
    ctx.fillRect(-2, -2, 4, 4);
    ctx.restore();
  };
  ellipse(LIST_W / 2, LIST_H * 0.5, LIST_W * 1.2, LIST_H * 0.7, pal.glow, pal.glowClear);
  ellipse(LIST_W / 2, 0, LIST_W * 0.8, LIST_H * 0.35, pal.halo, pal.haloClear);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.strokeStyle = pal.gold;
  roundRect(ctx, 26, 26, LIST_W - 52, LIST_H - 52, 48);
  ctx.stroke();
  ctx.restore();
}

/** Logo tile: light rounded square, whole image inside. */
function logoTile(
  ctx: CanvasRenderingContext2D,
  pal: Pal,
  img: HTMLImageElement,
  x: number,
  y: number,
  size: number,
) {
  roundRect(ctx, x, y, size, size, size * 0.18);
  ctx.fillStyle = pal.cream;
  ctx.fill();
  const pad = size * 0.07;
  const inner = size - pad * 2;
  const s = Math.min(inner / img.naturalWidth, inner / img.naturalHeight);
  const w = img.naturalWidth * s;
  const h = img.naturalHeight * s;
  ctx.drawImage(img, x + pad + (inner - w) / 2, y + pad + (inner - h) / 2, w, h);
}

/** "Label: value" on one line; label in gold, value in white. */
function labelled(
  ctx: CanvasRenderingContext2D,
  pal: Pal,
  label: string,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
  size: number,
  maxLines: number,
): number {
  ctx.font = `800 ${size}px ${SANS}`;
  const lw = ctx.measureText(`${label} `).width;
  ctx.fillStyle = pal.gold;
  ctx.fillText(`${label} `, x, y);
  ctx.font = `900 ${size}px ${SANS}`;
  ctx.fillStyle = pal.cream;
  // first line after the label, then full-width lines
  const first = wrap(ctx, value, maxWidth - lw, 1)[0] ?? "";
  const firstFull = wrap(ctx, value, maxWidth - lw, 2)[0] ?? "";
  if (maxLines === 1 || firstFull === value) {
    ctx.fillText(first, x + lw, y);
    return 1;
  }
  ctx.fillText(firstFull, x + lw, y);
  const rest = value.slice(firstFull.length).trim();
  const lines = wrap(ctx, rest, maxWidth, maxLines - 1);
  lines.forEach((l, i) => ctx.fillText(l, x, y + (i + 1) * size * 1.2));
  return 1 + lines.length;
}

async function drawPart(
  info: ListImageInfo,
  part: { start: number; names: string[] },
  index: number,
  total: number,
  logo: HTMLImageElement | null,
  merchantLogo: HTMLImageElement | null,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = LIST_W;
  canvas.height = LIST_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const pal = palette();
  background(ctx, pal);
  ctx.textBaseline = "middle";

  // group logo
  if (logo) {
    ctx.save();
    ctx.shadowColor = pal.shadow;
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(logo, (LIST_W - 210) / 2, 62, 210, 210);
    ctx.restore();
  }

  // title
  ctx.textAlign = "center";
  let size = 108;
  const title = info.title.toLocaleUpperCase("pt-BR");
  ctx.font = `${size}px ${DISPLAY}`;
  while (size > 60 && ctx.measureText(title).width > LIST_W - M * 2) {
    size -= 4;
    ctx.font = `${size}px ${DISPLAY}`;
  }
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineWidth = 10;
  ctx.strokeStyle = pal.night;
  ctx.strokeText(title, LIST_W / 2, 338);
  ctx.fillStyle = goldFill(ctx, pal, 338 - size / 2, 338 + size / 2);
  ctx.fillText(title, LIST_W / 2, 338);
  ctx.restore();

  ctx.font = `800 46px ${SANS}`;
  ctx.fillStyle = pal.cream;
  ctx.fillText("Participantes do sorteio de hoje", LIST_W / 2, 428);
  ctx.font = `800 40px ${SANS}`;
  ctx.fillStyle = pal.goldBright;
  ctx.fillText(longDate(info.date), LIST_W / 2, 482);

  // shop + courtesy highlight
  let y = 530;
  if (info.merchant || info.prize) {
    const boxH = 200;
    roundRect(ctx, M, y, LIST_W - M * 2, boxH, 36);
    ctx.fillStyle = pal.night;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = pal.gold;
    ctx.stroke();
    let tx = M + 36;
    if (merchantLogo) {
      logoTile(ctx, pal, merchantLogo, M + 24, y + 24, boxH - 48);
      tx = M + 24 + (boxH - 48) + 28;
    }
    const maxW = LIST_W - M - 32 - tx;
    ctx.textAlign = "left";
    const fs = 40;
    const rows: Array<[string, string, number]> = [];
    if (info.merchant) rows.push(["Oferecimento:", info.merchant, 1]);
    if (info.prize) rows.push(["Cortesia:", info.prize, info.merchant ? 2 : 3]);
    // measure total lines to center vertically
    const lineCount = rows.reduce((n, [label, value, max]) => {
      ctx.font = `800 ${fs}px ${SANS}`;
      const lw = ctx.measureText(`${label} `).width;
      ctx.font = `900 ${fs}px ${SANS}`;
      const one = ctx.measureText(value).width <= maxW - lw;
      return n + (one ? 1 : Math.min(max, 2));
    }, 0);
    const lh = fs * 1.2;
    let ly = y + boxH / 2 - ((lineCount - 1) * lh) / 2 - (rows.length > 1 ? 6 : 0);
    for (const [label, value, max] of rows) {
      const used = labelled(ctx, pal, label, value, tx, ly, maxW, fs, max);
      ly += used * lh + 12;
    }
    y += boxH + 26;
  }

  // part label
  ctx.textAlign = "center";
  if (total > 1) {
    const label = partLabel(index, total);
    ctx.font = `900 36px ${SANS}`;
    const w = ctx.measureText(label).width + 64;
    roundRect(ctx, (LIST_W - w) / 2, y, w, 58, 29);
    ctx.fillStyle = goldFill(ctx, pal, y, y + 58);
    ctx.fill();
    ctx.fillStyle = pal.night;
    ctx.fillText(label, LIST_W / 2, y + 31);
    y += 58 + 22;
  }

  // names, numbered, column by column
  const footerY = 1846;
  const areaTop = y;
  const areaH = footerY - 60 - areaTop;
  const n = part.names.length;
  const cols = columnsFor(n);
  const rows = Math.ceil(n / cols);
  const gap = 14;
  const rowH = Math.min(86, areaH / rows);
  const fs = Math.min(48, rowH * 0.64);
  const colW = (LIST_W - M * 2 - gap * (cols - 1)) / cols;
  const top = areaTop + Math.max(0, (areaH - rows * rowH) / 2);
  const numW = fs * (part.start + n - 1 >= 100 ? 2.1 : 1.55);
  for (let i = 0; i < n; i++) {
    const c = Math.floor(i / rows);
    const r = i % rows;
    const x = M + c * (colW + gap);
    const cy = top + r * rowH + rowH / 2;
    roundRect(ctx, x, cy - rowH / 2 + 4, colW, rowH - 8, (rowH - 8) / 2.4);
    ctx.fillStyle = pal.card;
    ctx.fill();
    ctx.textAlign = "right";
    ctx.font = `${fs}px ${DISPLAY}`;
    ctx.fillStyle = pal.gold;
    ctx.fillText(String(part.start + i), x + 14 + numW, cy + 1);
    ctx.textAlign = "left";
    const nameX = x + 14 + numW + 14;
    const maxW = x + colW - 16 - nameX;
    const name = part.names[i] ?? "";
    let nfs = fs;
    ctx.font = `800 ${nfs}px ${SANS}`;
    while (nfs > fs * 0.72 && ctx.measureText(name).width > maxW) {
      nfs -= 1;
      ctx.font = `800 ${nfs}px ${SANS}`;
    }
    ctx.fillStyle = pal.cream;
    ctx.fillText(fit(ctx, name, maxW), nameX, cy + 1);
  }

  // footer
  ctx.textAlign = "center";
  let ffs = 40;
  ctx.font = `800 ${ffs}px ${SANS}`;
  while (ffs > 26 && ctx.measureText(LIST_FOOTER).width > LIST_W - M * 2) {
    ffs -= 2;
    ctx.font = `800 ${ffs}px ${SANS}`;
  }
  ctx.fillStyle = pal.goldBright;
  ctx.fillText(LIST_FOOTER, LIST_W / 2, footerY);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"),
  );
}

/** One PNG per part (≤60 names each). */
export async function renderListImages(info: ListImageInfo): Promise<Blob[]> {
  try {
    await Promise.all([
      document.fonts.load(`80px ${DISPLAY}`),
      document.fonts.load(`800 40px ${SANS}`),
      document.fonts.load(`900 40px ${SANS}`),
    ]);
  } catch {
    // fonts may be offline; system fonts still work
  }
  const [logo, merchantLogo] = await Promise.all([
    loadImage(logoUrl),
    info.merchantLogo ? loadImage(info.merchantLogo) : Promise.resolve(null),
  ]);
  const parts = splitNames(info.names);
  const out: Blob[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part) out.push(await drawPart(info, part, i, parts.length, logo, merchantLogo));
  }
  return out;
}
