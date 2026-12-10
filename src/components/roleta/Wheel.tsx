import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

import { indexAtPointer, mod, spinEase, targetRotation, randomFloat } from "@/lib/roleta";

export interface WheelHandle {
  /** Spins until the pointer rests on `winner`. Resolves when the wheel stops. */
  spin: (names: string[], winner: number, durationMs: number, turns: number) => Promise<void>;
  finish: () => void;
}

interface WheelProps {
  names: string[];
  idle: boolean;
  celebrating: boolean;
  logoSrc: string;
  onTick?: (name: string, index: number) => void;
  ref?: Ref<WheelHandle>;
}

interface Palette {
  slices: string[];
  inkDark: string;
  inkLight: string;
  gold: string;
  goldBright: string;
  goldDeep: string;
  night: string;
  cream: string;
}

const SLICE_COLORS = 7;
const DARK_INK_SLICES = new Set([0, 1, 2, 3, 4, 5, 6]);
const TAU = Math.PI * 2;

function readPalette(el: HTMLElement): Palette {
  const cs = getComputedStyle(el);
  const v = (n: string) => cs.getPropertyValue(n).trim();
  return {
    slices: Array.from({ length: SLICE_COLORS }, (_, i) => v(`--slice-${i + 1}`)),
    inkDark: v("--slice-ink-dark"),
    inkLight: v("--slice-ink-light"),
    gold: v("--gold"),
    goldBright: v("--gold-bright"),
    goldDeep: v("--gold-deep"),
    night: v("--night"),
    cream: v("--cream"),
  };
}

function sliceColorIndex(i: number, n: number): number {
  const c = i % SLICE_COLORS;
  // avoid the same color touching where the wheel wraps around
  if (n > 1 && i === n - 1 && c === 0) return 2;
  return c;
}

function fitText(ctx: CanvasRenderingContext2D, text: string, max: number): string {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + "…").width > max) t = t.slice(0, -1);
  return t + "…";
}

function renderSlices(
  canvas: HTMLCanvasElement,
  names: string[],
  r: number,
  dpr: number,
  p: Palette,
) {
  const size = Math.ceil(r * 2 * dpr);
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.translate(r, r);
  const n = names.length;

  if (n === 0) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = p.slices[4] ?? p.night;
    ctx.fill();
    return;
  }

  const s = TAU / n;
  const fontSize = Math.min(r * 0.095, s * r * 0.62);
  const showText = fontSize >= 9;
  const markerStride = Math.max(1, Math.ceil(22.5 / (s * r * 0.86)));
  const markers = new Set(
    Array.from({ length: n }, (_, i) => i).filter((i) => i % markerStride === 0),
  );
  const lastMarker = Math.floor((n - 1) / markerStride) * markerStride;
  if (lastMarker > 0 && (n - lastMarker) * s * r * 0.86 < 22.5) markers.delete(lastMarker);
  const showBorders = n <= 90;

  for (let i = 0; i < n; i++) {
    const a0 = -Math.PI / 2 + i * s;
    const ci = sliceColorIndex(i, n);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, a0, a0 + s);
    ctx.closePath();
    ctx.fillStyle = p.slices[ci] ?? p.gold;
    ctx.fill();
    if (showBorders && n > 1) {
      ctx.lineWidth = n > 40 ? 0.6 : 1.2;
      ctx.strokeStyle = p.goldDeep;
      ctx.stroke();
    }
    if (showText || markers.has(i)) {
      ctx.save();
      ctx.rotate(a0 + s / 2);
      ctx.font = `800 ${showText ? fontSize : 9}px Nunito, system-ui, sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillStyle = DARK_INK_SLICES.has(ci) ? p.inkDark : p.inkLight;
      ctx.fillText(showText ? fitText(ctx, names[i] ?? "", r * 0.66) : String(i + 1), r * 0.92, 0);
      ctx.restore();
    }
  }
}

export function Wheel({ names, idle, celebrating, logoSrc, onTick, ref }: WheelProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const slicesRef = useRef<HTMLCanvasElement | null>(null);
  const logoRef = useRef<HTMLImageElement | null>(null);
  const paletteRef = useRef<Palette | null>(null);
  const sizeRef = useRef({ css: 0, dpr: 1 });
  const rotationRef = useRef(0);
  const namesRef = useRef<string[]>(names);
  const renderedNamesRef = useRef<string[] | null>(null);
  const idleRef = useRef(idle);
  const celebratingRef = useRef(celebrating);
  const onTickRef = useRef(onTick);
  const lastIndexRef = useRef(-1);
  const spinRef = useRef<{
    start: number;
    from: number;
    to: number;
    duration: number;
    resolve: () => void;
  } | null>(null);

  const finish = () => {
    const spin = spinRef.current;
    if (!spin) return;
    rotationRef.current = spin.to;
    spinRef.current = null;
    spin.resolve();
  };

  idleRef.current = idle;
  celebratingRef.current = celebrating;
  onTickRef.current = onTick;

  const rebuild = () => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    paletteRef.current ??= readPalette(wrap);
    const css = wrap.clientWidth;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    sizeRef.current = { css, dpr };
    canvas.width = Math.ceil(css * dpr);
    canvas.height = Math.ceil(css * dpr);
    const rimW = css * 0.065;
    const r = css / 2 - 1 - rimW;
    slicesRef.current ??= document.createElement("canvas");
    renderSlices(slicesRef.current, namesRef.current, r, dpr, paletteRef.current);
    renderedNamesRef.current = namesRef.current;
  };

  // names changed while idle → redraw slices
  useEffect(() => {
    namesRef.current = names;
    if (!spinRef.current) rebuild();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names]);

  useEffect(() => {
    const img = new Image();
    img.src = logoSrc;
    logoRef.current = img;
  }, [logoSrc]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => rebuild());
    ro.observe(wrap);
    void document.fonts?.ready.then(() => rebuild());

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const spin = spinRef.current;
      const n = namesRef.current.length;

      if (spin) {
        const t = Math.min(1, (now - spin.start) / spin.duration);
        rotationRef.current = spin.from + (spin.to - spin.from) * spinEase(t);
        if (n > 0) {
          const idx = indexAtPointer(rotationRef.current, n);
          if (idx !== lastIndexRef.current) {
            lastIndexRef.current = idx;
            onTickRef.current?.(namesRef.current[idx] ?? "", idx);
            const ptr = pointerRef.current;
            if (ptr) {
              ptr.style.transform = "translateX(-50%) rotate(-18deg)";
              window.setTimeout(() => {
                ptr.style.transform = "translateX(-50%) rotate(0deg)";
              }, 45);
            }
          }
        }
        if (t >= 1) {
          rotationRef.current = spin.to;
          spinRef.current = null;
          spin.resolve();
        }
      } else if (idleRef.current) {
        rotationRef.current += dt * 0.14;
      }

      draw(now);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      finish();
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = (now: number) => {
    const canvas = canvasRef.current;
    const p = paletteRef.current;
    const slices = slicesRef.current;
    if (!canvas || !p || !slices) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { css, dpr } = sizeRef.current;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, css, css);
    const c = css / 2;
    const rimOuter = c - 1;
    const rimW = css * 0.065;
    const r = rimOuter - rimW;

    // golden rim
    const rim = ctx.createLinearGradient(0, 0, css, css);
    rim.addColorStop(0, p.goldBright);
    rim.addColorStop(0.35, p.gold);
    rim.addColorStop(0.65, p.goldDeep);
    rim.addColorStop(1, p.goldBright);
    ctx.beginPath();
    ctx.arc(c, c, rimOuter, 0, TAU);
    ctx.fillStyle = rim;
    ctx.fill();

    // slices
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(rotationRef.current);
    ctx.drawImage(slices, -r, -r, r * 2, r * 2);
    ctx.restore();

    // inner edge
    ctx.beginPath();
    ctx.arc(c, c, r, 0, TAU);
    ctx.lineWidth = Math.max(2, css * 0.008);
    ctx.strokeStyle = p.night;
    ctx.stroke();

    // blinking lights
    const bulbs = 24;
    const spinning = spinRef.current !== null;
    const party = celebratingRef.current;
    const interval = spinning ? 80 : party ? 140 : 480;
    const phase = Math.floor(now / interval);
    for (let k = 0; k < bulbs; k++) {
      const a = (k / bulbs) * TAU - Math.PI / 2;
      const x = c + Math.cos(a) * (rimOuter - rimW / 2);
      const y = c + Math.sin(a) * (rimOuter - rimW / 2);
      const on = spinning ? (k + phase) % 3 === 0 : party ? phase % 2 === 0 : (k + phase) % 2 === 0;
      ctx.beginPath();
      ctx.arc(x, y, rimW * 0.26, 0, TAU);
      if (on) {
        ctx.shadowColor = p.goldBright;
        ctx.shadowBlur = rimW * 0.9;
        ctx.fillStyle = p.cream;
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = p.goldDeep;
      }
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // hub with logo
    const hubR = r * 0.2;
    const hub = ctx.createRadialGradient(c - hubR / 3, c - hubR / 3, hubR * 0.1, c, c, hubR);
    hub.addColorStop(0, p.goldBright);
    hub.addColorStop(1, p.goldDeep);
    ctx.beginPath();
    ctx.arc(c, c, hubR, 0, TAU);
    ctx.fillStyle = hub;
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = hubR * 0.5;
    ctx.fill();
    ctx.shadowBlur = 0;
    const logo = logoRef.current;
    if (logo && logo.complete && logo.naturalWidth > 0) {
      const lr = hubR * 0.86;
      ctx.save();
      ctx.beginPath();
      ctx.arc(c, c, lr, 0, TAU);
      ctx.clip();
      ctx.drawImage(logo, c - lr, c - lr, lr * 2, lr * 2);
      ctx.restore();
    }
  };

  useImperativeHandle(ref, () => ({
    finish,
    spin: (spinNames, winner, durationMs, turns) =>
      new Promise<void>((resolve) => {
        namesRef.current = spinNames;
        if (renderedNamesRef.current !== spinNames) rebuild();
        const from = mod(rotationRef.current, TAU);
        rotationRef.current = from;
        lastIndexRef.current = indexAtPointer(from, spinNames.length);
        spinRef.current = {
          start: performance.now(),
          from,
          to: targetRotation(from, winner, spinNames.length, turns, randomFloat()),
          duration: durationMs,
          resolve,
        };
      }),
  }));

  return (
    <div ref={wrapRef} className="relative aspect-square w-full">
      <canvas
        ref={canvasRef}
        data-rec="canvas"
        className="absolute inset-0 h-full w-full drop-shadow-2xl"
      />
      <div
        ref={pointerRef}
        data-rec="pointer"
        className="absolute left-1/2 top-[-4%] z-10 w-[11%] origin-[50%_30%] transition-transform duration-75"
        style={{ transform: "translateX(-50%)" }}
        aria-hidden
      >
        <svg viewBox="0 0 40 52" className="w-full drop-shadow-lg">
          <defs>
            <linearGradient id="ptr-gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--gold-bright)" />
              <stop offset="0.55" stopColor="var(--gold)" />
              <stop offset="1" stopColor="var(--gold-deep)" />
            </linearGradient>
          </defs>
          <path
            d="M20 50 L4 16 A16 16 0 1 1 36 16 Z"
            fill="url(#ptr-gold)"
            stroke="var(--night)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="16" r="6" fill="var(--night)" />
        </svg>
      </div>
    </div>
  );
}
