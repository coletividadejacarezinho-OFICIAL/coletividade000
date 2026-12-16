import { encode } from "uqr";
import logo from "@/assets/logo.png";
import { dayBR, displayDay, statusOf, type Voucher } from "@/lib/voucher";

export async function voucherImage(v: Voucher, now: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext("2d")!;
  const ink = "#092442",
    gold = "#ffcf66",
    paper = "#fffaf0",
    muted = "#406077";
  function box(x: number, y: number, w: number, h: number, r: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function line(
    value: string,
    y: number,
    size: number,
    color = ink,
    x = 92,
    width = 895,
    weight = 700,
  ) {
    c.fillStyle = color;
    c.font = weight + " " + size + "px Arial, sans-serif";
    c.fillText(value, x, y, width);
  }
  function field(value: string, y: number, size: number) {
    const text = value.trim().replace(/\s+/g, " ");
    c.font = "700 " + size + "px Arial";
    if (c.measureText(text).width <= 905) return line(text, y, size);
    const words = text.split(" ");
    let split = Math.ceil(text.length / 2);
    if (words.length > 1)
      split = Array.from(text.matchAll(/ /g), (m) => m.index!).sort(
        (a, b) => Math.abs(a - split) - Math.abs(b - split),
      )[0]!;
    line(text.slice(0, split), y - size * 0.38, size * 0.76);
    line(text.slice(split).trim(), y + size * 0.46, size * 0.76);
  }
  box(0, 0, 1080, 1350, 0, ink);
  box(38, 38, 1004, 1274, 48, gold);
  box(44, 44, 992, 1262, 42, paper);
  box(44, 44, 992, 230, 42, ink);
  box(44, 210, 992, 64, 0, ink);
  const img = new Image();
  img.src = logo;
  try {
    await img.decode();
    c.drawImage(img, 78, 65, 184, 184);
  } catch {
    /* The wordmark remains visible. */
  }
  line("COLETIVIDADE  •  JACAREZINHO PR", 128, 31, gold, 290, 700);
  line("Vale-cortesia", 208, 74, paper, 285, 700);
  line("GANHADOR(A)", 340, 26, muted);
  field(v.name, 414, 56);
  line("CORTESIA", 505, 26, muted);
  field(v.prize, 580, 60);
  line("OFERECIMENTO", 678, 26, muted);
  field(v.shop, 736, 42);
  if (v.address) field(v.address, 806, 34);
  box(86, 851, 910, 114, 20, "#e6eff1");
  line("SORTEIO", 894, 24, muted, 116);
  line(displayDay(dayBR(v.issued)), 940, 37, ink, 116);
  line("RETIRAR ATÉ • INCLUSIVE", 894, 24, muted, 550, 425);
  line(displayDay(v.until), 940, 37, ink, 550);
  c.setLineDash([14, 12]);
  c.strokeStyle = "#92a5ae";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(44, 1001);
  c.lineTo(1036, 1001);
  c.stroke();
  for (const x of [44, 1036]) {
    c.fillStyle = ink;
    c.beginPath();
    c.arc(x, 1001, 24, 0, Math.PI * 2);
    c.fill();
  }
  const state = statusOf(v, now);
  box(90, 1041, 300, 58, 29, state === "Válido" ? "#00654f" : "#8d3435");
  line(state.toUpperCase(), 1082, 31, "white", 132, 227);
  line(v.code, 1165, 46, ink, 92, 625);
  line("Apresente esta imagem no comércio.", 1220, 31);
  line("Confirme o código no painel antes da entrega.", 1262, 27, muted, 92, 630, 500);
  const qr = encode(v.code, { ecc: "Q", border: 4 }).data;
  const unit = Math.floor(260 / qr.length);
  box(742, 1023, 260, 260, 0, "white");
  c.fillStyle = "#000";
  qr.forEach((row, i) =>
    row.forEach((on, j) => {
      if (on) c.fillRect(742 + j * unit, 1023 + i * unit, unit, unit);
    }),
  );
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(new File([blob], "Vale-" + v.code + ".png", { type: "image/png" }))
          : reject(new Error("PNG")),
      "image/png",
    ),
  );
}
