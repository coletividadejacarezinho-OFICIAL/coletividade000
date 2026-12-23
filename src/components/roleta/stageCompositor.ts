// Redraws the on-screen roulette stage into a 9:16 canvas, frame by frame, for recording.
// Only elements marked with data-rec inside the stage are drawn, so the header, buttons
// and tab bar never enter the video.

const TAU = Math.PI * 2;

export interface StageCompositor {
  canvas: HTMLCanvasElement;
  draw: () => boolean;
}

interface Opts {
  stage: HTMLElement;
  confetti: HTMLCanvasElement | null;
  width: number;
  height: number;
}

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string };

function isClear(color: string) {
  return (
    color === "transparent" ||
    /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(color) ||
    /\/\s*0\s*\)$/.test(color)
  );
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function createStageCompositor({ stage, confetti, width, height }: Opts): StageCompositor {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d") as Ctx;
  const css = getComputedStyle(stage);
  const v = (n: string) => css.getPropertyValue(n).trim();
  const pal = {
    glow: v("--stage-glow"),
    glowClear: v("--stage-glow-clear"),
    halo: v("--stage-halo"),
    haloClear: v("--stage-halo-clear"),
    top: v("--stage-top"),
    bottom: v("--stage-bottom"),
    gold: v("--gold"),
    goldBright: v("--gold-bright"),
    goldDeep: v("--gold-deep"),
    night: v("--night"),
    shadow: v("--rec-shadow"),
  };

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

  const drawText = (el: HTMLElement, origin: DOMRect, k: number) => {
    const box = el.getBoundingClientRect();
    ctx.save();
    ctx.beginPath();
    ctx.rect(
      (box.left - origin.left) * k,
      (box.top - origin.top - 4) * k,
      box.width * k,
      (box.height + 8) * k,
    );
    ctx.clip();
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? "";
      if (!text.trim() || !node.parentElement) continue;
      const st = getComputedStyle(node.parentElement);
      const size = parseFloat(st.fontSize) * k;
      ctx.font = `${st.fontStyle} ${st.fontWeight} ${size}px ${st.fontFamily}`;
      if ("letterSpacing" in ctx) {
        const ls = parseFloat(st.letterSpacing);
        ctx.letterSpacing = Number.isFinite(ls) ? `${ls * k}px` : "0px";
      }
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      range.selectNodeContents(node);
      const rects = range.getClientRects();
      const paint = (t: string, r: DOMRect) => {
        if (r.width === 0) return;
        const x = (r.left - origin.left) * k;
        const y = (r.top - origin.top + r.height / 2) * k;
        if (isClear(st.color)) {
          const g = ctx.createLinearGradient(
            0,
            (r.top - origin.top) * k,
            0,
            (r.bottom - origin.top) * k,
          );
          g.addColorStop(0, pal.goldBright);
          g.addColorStop(0.45, pal.gold);
          g.addColorStop(1, pal.goldDeep);
          ctx.fillStyle = g;
        } else {
          ctx.fillStyle = st.color;
        }
        ctx.fillText(t, x, y);
      };
      if (rects.length <= 1) {
        const r = rects[0];
        if (r) paint(text, r);
        continue;
      }
      // wrapped text: paint word by word at its real position
      const re = /\S+/g;
      for (let m = re.exec(text); m; m = re.exec(text)) {
        range.setStart(node, m.index);
        range.setEnd(node, m.index + m[0].length);
        paint(m[0], range.getBoundingClientRect());
      }
    }
    ctx.restore();
  };

  const drawBox = (el: HTMLElement, origin: DOMRect, k: number) => {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    const x = (r.left - origin.left) * k;
    const y = (r.top - origin.top) * k;
    const w = r.width * k;
    const h = r.height * k;
    const radius = parseFloat(st.borderTopLeftRadius) * k || 0;
    const bw = parseFloat(st.borderTopWidth) * k || 0;
    roundRect(ctx, x, y, w, h, radius);
    if (!isClear(st.backgroundColor)) {
      ctx.fillStyle = st.backgroundColor;
      ctx.fill();
    }
    if (bw > 0) {
      roundRect(ctx, x + bw / 2, y + bw / 2, w - bw, h - bw, Math.max(0, radius - bw / 2));
      ctx.lineWidth = bw;
      ctx.strokeStyle = st.borderTopColor;
      ctx.stroke();
    }
  };

  const drawPointer = (el: HTMLElement, origin: DOMRect, k: number) => {
    const parent = el.offsetParent as HTMLElement | null;
    if (!parent) return;
    const pr = parent.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const left = pr.left + el.offsetLeft - w / 2; // translateX(-50%)
    const top = pr.top + el.offsetTop;
    const deg = Number(/rotate\((-?[\d.]+)deg\)/.exec(el.style.transform)?.[1] ?? 0);
    const s = (w / 40) * k;
    ctx.save();
    ctx.translate((left - origin.left + w / 2) * k, (top - origin.top + h * 0.3) * k);
    ctx.rotate((deg * Math.PI) / 180);
    ctx.translate(-20 * s, -0.3 * 52 * s);
    ctx.scale(s, s);
    const g = ctx.createLinearGradient(0, 0, 40, 52);
    g.addColorStop(0, pal.goldBright);
    g.addColorStop(0.55, pal.gold);
    g.addColorStop(1, pal.goldDeep);
    const path = new Path2D("M20 50 L4 16 A16 16 0 1 1 36 16 Z");
    ctx.shadowColor = pal.shadow;
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.shadowColor = "transparent";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.strokeStyle = pal.night;
    ctx.stroke(path);
    ctx.beginPath();
    ctx.arc(20, 16, 6, 0, TAU);
    ctx.fillStyle = pal.night;
    ctx.fill();
    ctx.restore();
  };

  // Shop logo: clip to the original circular frame; the image may be zoomed to remove baked-in margins.
  const drawLogo = (el: HTMLImageElement, origin: DOMRect, k: number) => {
    if (!el.complete || el.naturalWidth === 0) return;
    const r = el.getBoundingClientRect();
    const frame = el.parentElement?.hasAttribute("data-logo-frame") ? el.parentElement : el;
    const fr = frame.getBoundingClientRect();
    const st = getComputedStyle(el);
    const frameStyle = getComputedStyle(frame);
    const x = (r.left - origin.left) * k;
    const y = (r.top - origin.top) * k;
    const w = r.width * k;
    const h = r.height * k;
    const fx=(fr.left-origin.left)*k, fy=(fr.top-origin.top)*k;
    const fw=fr.width*k, fh=fr.height*k;
    ctx.save();
    roundRect(ctx, fx, fy, fw, fh, frame===el ? parseFloat(st.borderTopLeftRadius)*k||0 : Math.min(fw,fh)/2);
    ctx.clip();
    ctx.fillStyle = frameStyle.backgroundColor;
    ctx.fillRect(fx, fy, fw, fh);
    const pad = (parseFloat(st.paddingLeft) || 0) * k;
    const iw = w - pad * 2;
    const ih = h - pad * 2;
    const s = (st.objectFit === "cover" ? Math.max : Math.min)(
      iw / el.naturalWidth,
      ih / el.naturalHeight,
    );
    const dw = el.naturalWidth * s;
    const dh = el.naturalHeight * s;
    ctx.drawImage(el, x + pad + (iw - dw) / 2, y + pad + (ih - dh) / 2, dw, dh);
    ctx.restore();
  };

  // big countdown number: gold fill, dark outline, follows the CSS scale/fade animation
  const drawCountdown = (el: HTMLElement, origin: DOMRect, k: number) => {
    const st = getComputedStyle(el);
    const alpha = parseFloat(st.opacity);
    if (!(alpha > 0.01)) return;
    const text = (el.textContent ?? "").trim();
    if (!text) return;
    const m = st.transform && st.transform !== "none" ? new DOMMatrixReadOnly(st.transform) : null;
    const scale = m ? Math.hypot(m.a, m.b) : 1;
    const r = el.getBoundingClientRect();
    const cx = (r.left + r.width / 2 - origin.left) * k;
    const cy = (r.top + r.height / 2 - origin.top) * k;
    const size = parseFloat(st.fontSize) * scale * k;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `${st.fontStyle} ${st.fontWeight} ${size}px ${st.fontFamily}`;
    if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = size * 0.1;
    ctx.strokeStyle = pal.night;
    ctx.shadowColor = pal.shadow;
    ctx.shadowBlur = size * 0.08;
    ctx.shadowOffsetY = size * 0.04;
    ctx.strokeText(text, cx, cy);
    ctx.shadowColor = "transparent";
    const g = ctx.createLinearGradient(0, cy - size / 2, 0, cy + size / 2);
    g.addColorStop(0, pal.goldBright);
    g.addColorStop(0.45, pal.gold);
    g.addColorStop(1, pal.goldDeep);
    ctx.fillStyle = g;
    ctx.fillText(text, cx, cy);
    ctx.restore();
  };

  // camera bubble: round, filled like object-cover, mirrored for the front camera
  const drawCamera = (el: HTMLVideoElement, origin: DOMRect, k: number) => {
    if (el.readyState < 2 || el.videoWidth === 0) return;
    const r = el.getBoundingClientRect();
    const x = (r.left - origin.left) * k;
    const y = (r.top - origin.top) * k;
    const w = r.width * k;
    const h = r.height * k;
    const s = Math.max(w / el.videoWidth, h / el.videoHeight);
    const dw = el.videoWidth * s;
    const dh = el.videoHeight * s;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, TAU);
    ctx.clip();
    if (el.dataset["mirror"] === "1") {
      ctx.translate(x + w / 2, 0);
      ctx.scale(-1, 1);
      ctx.translate(-(x + w / 2), 0);
    }
    ctx.drawImage(el, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
    ctx.restore();
  };

  const draw = () => {
    const origin = stage.getBoundingClientRect();
    if (origin.width === 0 || origin.height === 0) return false;
    const k = width / origin.width;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.shadowColor = "transparent";

    // background (same layers as --gradient-stage)
    const lin = ctx.createLinearGradient(0, 0, 0, height);
    lin.addColorStop(0, pal.top);
    lin.addColorStop(1, pal.bottom);
    ctx.fillStyle = lin;
    ctx.fillRect(0, 0, width, height);
    ellipse(width / 2, height * 0.45, width * 1.2, height * 0.7, pal.glow, pal.glowClear);
    ellipse(width / 2, 0, width * 0.8, height * 0.4, pal.halo, pal.haloClear);

    const nodes = stage.querySelectorAll<HTMLElement>("[data-rec]");
    for (const el of nodes) {
      const kind = el.dataset["rec"];
      if (kind === "text") drawText(el, origin, k);
      else if (kind === "box") drawBox(el, origin, k);
      else if (kind === "pointer") drawPointer(el, origin, k);
      else if (kind === "countdown") drawCountdown(el, origin, k);
      else if (kind === "logo" && el instanceof HTMLImageElement) drawLogo(el, origin, k);
      else if (kind === "camera" && el instanceof HTMLVideoElement) drawCamera(el, origin, k);
      else if (kind === "img" || kind === "canvas") {
        const r = el.getBoundingClientRect();
        const src = el as HTMLImageElement | HTMLCanvasElement;
        if (src instanceof HTMLImageElement && !src.complete) continue;
        if (src.width === 0) continue;
        ctx.save();
        ctx.shadowColor = pal.shadow;
        ctx.shadowBlur = 24 * k;
        ctx.shadowOffsetY = 10 * k;
        ctx.drawImage(
          src,
          (r.left - origin.left) * k,
          (r.top - origin.top) * k,
          r.width * k,
          r.height * k,
        );
        ctx.restore();
      }
    }

    // confetti (full-screen canvas) — copy just the part over the stage
    if (confetti && confetti.width > 0 && window.innerWidth > 0) {
      const ratio = confetti.width / window.innerWidth;
      ctx.drawImage(
        confetti,
        origin.left * ratio,
        origin.top * ratio,
        origin.width * ratio,
        origin.height * ratio,
        0,
        0,
        width,
        height,
      );
    }

    // golden flash
    const flash = document.querySelector<HTMLElement>("[data-rec-flash]");
    if (flash) {
      const a = parseFloat(getComputedStyle(flash).opacity);
      if (a > 0.01) {
        ctx.globalAlpha = a;
        ctx.fillStyle = pal.goldBright;
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
      }
    }
    return true;
  };

  return { canvas, draw };
}
