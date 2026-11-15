// Draws the "Listão da Alegria" as portrait 1080x1920 images (WhatsApp status size).

import logoUrl from "@/assets/logo.png";
import {
  DISPLAY,
  LIST_H,
  LIST_W,
  SANS,
  background,
  fit,
  goldFill,
  loadImage,
  palette,
  roundRect,
  wrap,
  type Pal,
} from "@/components/app/listImage";
import {
  LISTAO_FOOTER,
  LISTAO_PERIOD,
  LISTAO_SUBTITLE,
  LISTAO_TITLE,
  LISTAO_TOP_TITLE,
  courtesyLabel,
  fullDate,
  splitListao,
  type ListaoEntry,
  type ListaoPart,
} from "@/lib/listao";
import { partLabel } from "@/lib/lista";

const M = 64;
const TAU = Math.PI * 2;
const PODIUM_H = 580;
const ROW_H = 84;
const ROW_GAP = 8;

type Logos = Map<string, HTMLImageElement | null>;

function medals() {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  return { silver: v("--silver"), bronze: v("--bronze"), ink: v("--primary-foreground") };
}

/** Round badge: logo inside a gold ring, or the first letter on a gold circle. */
function badge(
  ctx: CanvasRenderingContext2D,
  pal: Pal,
  ink: string,
  entry: ListaoEntry,
  img: HTMLImageElement | null,
  cx: number,
  cy: number,
  r: number,
) {
  ctx.save();
  ctx.shadowColor = pal.shadow;
  ctx.shadowBlur = r * 0.35;
  ctx.shadowOffsetY = r * 0.12;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = goldFill(ctx, pal, cy - r, cy + r);
  ctx.fill();
  ctx.restore();
  if (img) {
    const ir = r * 0.88;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, ir, 0, TAU);
    ctx.fillStyle = pal.cream;
    ctx.fill();
    ctx.clip();
    const box = ir * 1.5;
    const s = Math.min(box / img.naturalWidth, box / img.naturalHeight);
    const w = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    ctx.restore();
  } else {
    ctx.save();
    ctx.font = `${Math.round(r * 1.15)}px ${DISPLAY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = ink;
    ctx.fillText(
      entry.merchant.name.trim().charAt(0).toLocaleUpperCase("pt-BR"),
      cx,
      cy + r * 0.06,
    );
    ctx.restore();
  }
}

function medal(
  ctx: CanvasRenderingContext2D,
  pal: Pal,
  color: string | CanvasGradient,
  rank: number,
  cx: number,
  cy: number,
  r: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = r * 0.16;
  ctx.strokeStyle = pal.night;
  ctx.stroke();
  ctx.font = `${Math.round(r * 1.1)}px ${DISPLAY}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = pal.night;
  ctx.fillText(String(rank), cx, cy + r * 0.06);
  ctx.restore();
}

function drawPodium(
  ctx: CanvasRenderingContext2D,
  pal: Pal,
  podium: ListaoEntry[],
  logos: Logos,
  y0: number,
) {
  const md = medals();
  const colW = 300;
  const centers = [LIST_W / 2, LIST_W / 2 - 330, LIST_W / 2 + 330];
  const badgeR = [106, 82, 82];
  const badgeCy = [y0 + 180, y0 + 250, y0 + 262];
  const platTop = [y0 + 452, y0 + 500, y0 + 524];
  const bottom = y0 + PODIUM_H;
  const colors = [goldFill(ctx, pal, y0, bottom), md.silver, md.bronze];

  podium.forEach((entry, i) => {
    const cx = centers[i] ?? LIST_W / 2;
    const r = badgeR[i] ?? 82;
    const cy = badgeCy[i] ?? y0 + 250;
    const top = platTop[i] ?? bottom - 40;
    const color = colors[i] ?? md.bronze;

    // platform
    ctx.save();
    roundRect(ctx, cx - colW / 2 + 10, top, colW - 20, bottom - top, 22);
    ctx.fillStyle = pal.card;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.font = `${Math.min(52, (bottom - top) * 0.8)}px ${DISPLAY}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(`${i + 1}º`, cx, top + (bottom - top) / 2 + 3);
    ctx.restore();

    badge(ctx, pal, md.ink, entry, logos.get(entry.merchant.id) ?? null, cx, cy, r);
    medal(ctx, pal, color, i + 1, cx + r * 0.72, cy + r * 0.72, i === 0 ? 40 : 34);

    // name (2 lines max) and courtesies
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fs = i === 0 ? 44 : 40;
    ctx.font = `${fs}px ${DISPLAY}`;
    const lines = wrap(ctx, entry.merchant.name, colW - 16, 2);
    let ny = cy + r + 50;
    ctx.fillStyle = i === 0 ? pal.goldBright : pal.cream;
    for (const l of lines) {
      ctx.fillText(l, cx, ny);
      ny += fs * 1.08;
    }
    ctx.font = `900 34px ${SANS}`;
    ctx.fillStyle = pal.goldBright;
    ctx.fillText(courtesyLabel(entry.count), cx, ny + 4);
  });

  // "Parceiro destaque do mês" ribbon over the winner
  const first = podium[0];
  if (first) {
    ctx.save();
    ctx.font = `900 30px ${SANS}`;
    const w = ctx.measureText(LISTAO_TOP_TITLE).width + 48;
    const ry = y0 + 12;
    roundRect(ctx, LIST_W / 2 - w / 2, ry, w, 52, 26);
    ctx.fillStyle = goldFill(ctx, pal, ry, ry + 52);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.night;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = pal.night;
    ctx.fillText(LISTAO_TOP_TITLE, LIST_W / 2, ry + 27);
    ctx.restore();
  }
}

function drawRows(
  ctx: CanvasRenderingContext2D,
  pal: Pal,
  part: ListaoPart,
  logos: Logos,
  y0: number,
) {
  const md = medals();
  part.rest.forEach((entry, i) => {
    const y = y0 + i * (ROW_H + ROW_GAP);
    const cy = y + ROW_H / 2;
    roundRect(ctx, M, y, LIST_W - M * 2, ROW_H, ROW_H / 2.4);
    ctx.fillStyle = pal.card;
    ctx.fill();

    ctx.textBaseline = "middle";
    ctx.textAlign = "center";
    ctx.font = `44px ${DISPLAY}`;
    ctx.fillStyle = pal.gold;
    ctx.fillText(`${part.start + i}º`, M + 60, cy + 2);

    badge(ctx, pal, md.ink, entry, logos.get(entry.merchant.id) ?? null, M + 156, cy, 34);

    ctx.textAlign = "right";
    ctx.font = `900 32px ${SANS}`;
    ctx.fillStyle = pal.goldBright;
    const count = courtesyLabel(entry.count);
    const right = LIST_W - M - 30;
    ctx.fillText(count, right, cy + 1);
    const countW = ctx.measureText(count).width;

    ctx.textAlign = "left";
    const nameX = M + 206;
    const maxW = right - countW - 24 - nameX;
    let fs = 40;
    ctx.font = `800 ${fs}px ${SANS}`;
    while (fs > 30 && ctx.measureText(entry.merchant.name).width > maxW) {
      fs -= 1;
      ctx.font = `800 ${fs}px ${SANS}`;
    }
    ctx.fillStyle = pal.cream;
    ctx.fillText(fit(ctx, entry.merchant.name, maxW), nameX, cy + 1);
  });
}

async function drawPart(
  part: ListaoPart,
  index: number,
  total: number,
  today: string,
  logo: HTMLImageElement | null,
  logos: Logos,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = LIST_W;
  canvas.height = LIST_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  const pal = palette();
  background(ctx, pal);
  ctx.textBaseline = "middle";

  if (logo) {
    ctx.save();
    ctx.shadowColor = pal.shadow;
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(logo, (LIST_W - 190) / 2, 56, 190, 190);
    ctx.restore();
  }

  // title
  ctx.textAlign = "center";
  const title = LISTAO_TITLE.toLocaleUpperCase("pt-BR");
  let size = 104;
  ctx.font = `${size}px ${DISPLAY}`;
  while (size > 60 && ctx.measureText(title).width > LIST_W - M * 2) {
    size -= 4;
    ctx.font = `${size}px ${DISPLAY}`;
  }
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineWidth = 10;
  ctx.strokeStyle = pal.night;
  ctx.strokeText(title, LIST_W / 2, 316);
  ctx.fillStyle = goldFill(ctx, pal, 316 - size / 2, 316 + size / 2);
  ctx.fillText(title, LIST_W / 2, 316);
  ctx.restore();

  ctx.font = `800 44px ${SANS}`;
  ctx.fillStyle = pal.cream;
  ctx.fillText(LISTAO_SUBTITLE, LIST_W / 2, 400);
  ctx.font = `800 38px ${SANS}`;
  ctx.fillStyle = pal.goldBright;
  ctx.fillText(`${LISTAO_PERIOD} · até ${fullDate(today)}`, LIST_W / 2, 452);

  let y = 500;
  if (total > 1) {
    const label = partLabel(index, total);
    ctx.font = `900 36px ${SANS}`;
    const w = ctx.measureText(label).width + 64;
    roundRect(ctx, (LIST_W - w) / 2, y, w, 58, 29);
    ctx.fillStyle = goldFill(ctx, pal, y, y + 58);
    ctx.fill();
    ctx.fillStyle = pal.night;
    ctx.fillText(label, LIST_W / 2, y + 31);
    y += 58 + 16;
  }

  if (part.podium.length > 0) {
    drawPodium(ctx, pal, part.podium, logos, y);
    y += PODIUM_H + 24;
  } else {
    // a short list sits in the middle of the free area instead of hanging at the top
    const used = part.rest.length * (ROW_H + ROW_GAP) - ROW_GAP;
    y += Math.max(10, (1740 - y - used) / 2);
  }
  drawRows(ctx, pal, part, logos, y);

  // footer
  ctx.textAlign = "center";
  let ffs = 38;
  ctx.font = `800 ${ffs}px ${SANS}`;
  while (ffs > 26 && ctx.measureText(LISTAO_FOOTER).width > LIST_W - M * 2) {
    ffs -= 2;
    ctx.font = `800 ${ffs}px ${SANS}`;
  }
  ctx.fillStyle = pal.goldBright;
  ctx.fillText(LISTAO_FOOTER, LIST_W / 2, 1800);
  ctx.font = `800 32px ${SANS}`;
  ctx.fillStyle = pal.cream;
  ctx.fillText(fullDate(today), LIST_W / 2, 1852);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"),
  );
}

/** One PNG per part (see splitListao for how many shops go on each). */
export async function renderListaoImages(entries: ListaoEntry[], today: string): Promise<Blob[]> {
  try {
    await Promise.all([
      document.fonts.load(`80px ${DISPLAY}`),
      document.fonts.load(`800 40px ${SANS}`),
      document.fonts.load(`900 40px ${SANS}`),
    ]);
  } catch {
    // fonts may be offline; system fonts still work
  }
  const logo = await loadImage(logoUrl);
  const logos: Logos = new Map();
  await Promise.all(
    entries.map(async (e) => {
      logos.set(e.merchant.id, e.merchant.logo ? await loadImage(e.merchant.logo) : null);
    }),
  );
  const parts = splitListao(entries);
  const out: Blob[] = [];
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part) out.push(await drawPart(part, i, parts.length, today, logo, logos));
  }
  return out;
}
