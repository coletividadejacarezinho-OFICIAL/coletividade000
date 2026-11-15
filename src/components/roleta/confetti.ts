interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
  round: boolean;
  wobble: number;
}

/** Bursts colorful confetti up from both bottom corners of the screen. */
export function launchConfetti(canvas: HTMLCanvasElement, durationMs = 4800) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = window.innerWidth;
  const H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cs = getComputedStyle(canvas);
  const colors = [
    "--gold-bright",
    "--gold",
    "--cream",
    "--slice-4",
    "--slice-1",
    "--slice-6",
    "--confetti-blue",
    "--confetti-pink",
    "--confetti-lime",
  ].map((v) => cs.getPropertyValue(v).trim());
  const palette = colors;

  const pieces: Piece[] = [];
  const burst = (side: -1 | 1, count: number) => {
    for (let i = 0; i < count; i++) {
      const tilt = 0.12 + Math.random() * 0.5; // lean toward the middle of the screen
      const speed = H * (0.022 + Math.random() * 0.013);
      pieces.push({
        x: side === -1 ? -10 + Math.random() * 30 : W + 10 - Math.random() * 30,
        y: H + 10,
        vx: Math.sin(tilt) * speed * (side === -1 ? 1 : -1),
        vy: -Math.cos(tilt) * speed,
        w: 6 + Math.random() * 7,
        h: 8 + Math.random() * 10,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.4,
        color: palette[Math.floor(Math.random() * palette.length)] ?? "gold",
        round: Math.random() < 0.25,
        wobble: Math.random() * Math.PI * 2,
      });
    }
  };
  burst(-1, 110);
  burst(1, 110);
  window.setTimeout(() => {
    burst(-1, 70);
    burst(1, 70);
  }, 450);

  const start = performance.now();
  const step = (now: number) => {
    const elapsed = now - start;
    ctx.clearRect(0, 0, W, H);
    const fade = elapsed > durationMs - 800 ? Math.max(0, (durationMs - elapsed) / 800) : 1;
    ctx.globalAlpha = fade;
    for (const p of pieces) {
      p.vy += 0.32;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.wobble += 0.1;
      p.x += p.vx + Math.sin(p.wobble) * 0.6;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.round) {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.wobble)));
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (elapsed < durationMs) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(step);
}
