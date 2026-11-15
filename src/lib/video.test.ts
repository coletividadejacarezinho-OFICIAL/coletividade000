import { describe, expect, it } from "vitest";

import { formatElapsed, pickMimeType, shareMessage, videoFileName } from "./video";

describe("vídeo do sorteio", () => {
  it("prefere MP4 quando o celular aceita", () => {
    const mime = pickMimeType((m) => m.startsWith("video/mp4") || m.startsWith("video/webm"));
    expect(mime?.startsWith("video/mp4")).toBe(true);
  });

  it("usa outro formato só quando MP4 não dá", () => {
    expect(pickMimeType((m) => m === "video/webm")).toBe("video/webm");
    expect(pickMimeType(() => false)).toBeNull();
  });

  it("dá nome ao arquivo como sorteio-enigma-premiado-15-11-2026", () => {
    const date = new Date(2026, 10, 15, 12, 40);
    expect(videoFileName("Enigma Premiado", date, "video/mp4")).toBe(
      "sorteio-enigma-premiado-15-11-2026.mp4",
    );
    expect(videoFileName("Enigma Premiado", date, "video/webm")).toBe(
      "sorteio-enigma-premiado-15-11-2026.webm",
    );
  });

  it("monta a mensagem pronta do WhatsApp com ganhador e prêmio", () => {
    expect(shareMessage("Enigma Premiado", "Maria", "Cortesia do dia")).toBe(
      "🎉 Ganhador(a) do Enigma Premiado: Maria — Cortesia do dia",
    );
  });

  it("mostra o tempo de gravação como 00:12", () => {
    expect(formatElapsed(12)).toBe("00:12");
    expect(formatElapsed(125.7)).toBe("02:05");
  });
});
