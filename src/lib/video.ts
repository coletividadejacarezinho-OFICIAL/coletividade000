// Pure helpers for the draw video (Etapa 2): format choice, file name, share text, timer.

export const UNSUPPORTED_MESSAGE =
  "Este celular não grava por aqui. Use a gravação de tela do próprio celular.";

export const CAMERA_FAIL_MESSAGE = "Não deu para abrir a câmera. Vou gravar só a voz";

/** Where the camera bubble lands after a drag: the half of the stage its center is in. */
export function sideForCenter(
  centerX: number,
  stageLeft: number,
  stageWidth: number,
): "left" | "right" {
  return centerX < stageLeft + stageWidth / 2 ? "left" : "right";
}

/** MP4 first (WhatsApp accepts it best), then WebM as a last resort. */
export const MIME_CANDIDATES = [
  'video/mp4;codecs="avc1.42E01E, mp4a.40.2"',
  "video/mp4;codecs=avc1,mp4a",
  "video/mp4;codecs=avc1",
  "video/mp4",
  "video/webm;codecs=vp9,opus",
  "video/webm;codecs=vp8,opus",
  "video/webm",
];

export function pickMimeType(isSupported: (mime: string) => boolean): string | null {
  for (const m of MIME_CANDIDATES) {
    try {
      if (isSupported(m)) return m;
    } catch {
      // some browsers throw on unknown types
    }
  }
  return null;
}

export function isMp4(mime: string): boolean {
  return mime.toLowerCase().includes("mp4");
}

export function slugify(text: string): string {
  return (
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "sorteio"
  );
}

/** e.g. "sorteio-enigma-premiado-15-11-2026.mp4" */
export function videoFileName(title: string, date: Date, mime: string): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const ext = isMp4(mime) ? "mp4" : "webm";
  return `sorteio-${slugify(title)}-${dd}-${mm}-${date.getFullYear()}.${ext}`;
}

/** e.g. "🎉 Ganhador(a) do Enigma Premiado: Maria — Cortesia do dia" */
export function shareMessage(title: string, winner: string | null, prize: string): string {
  const prizePart = prize ? ` — ${prize}` : "";
  if (!winner) return `🎉 ${title}${prizePart}`;
  return `🎉 Ganhador(a) do ${title}: ${winner}${prizePart}`;
}

/** Seconds → "00:12" / "12:05". */
export function formatElapsed(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export function whatsAppVideoFileName(
  fileName: string,
  measuredSeconds: number,
  recordingId?: string,
) {
  const title = fileName
    .replace(/\.(mp4|webm)$/i, "")
    .replace(/^gravacao-v(?:1-|2-(?:audio|sem-audio)-)/, "");
  const duration = formatElapsed(measuredSeconds).replace(":", "m") + "s";
  // A draw can have several recordings with the same date and original filename.
  const recording = recordingId ? `-${recordingId}` : "";
  return `${duration}-${title}${recording}-whatsapp.mp4`;
}
