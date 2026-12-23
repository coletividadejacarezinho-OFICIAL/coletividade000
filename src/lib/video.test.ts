import { describe, expect, it } from "vitest";

import { createSeedData, reviveData, type AppData } from "./roleta";
import {
  CAMERA_FAIL_MESSAGE,
  formatElapsed,
  pickMimeType,
  shareMessage,
  sideForCenter,
  videoFileName,
  whatsAppVideoFileName,
} from "./video";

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

  it("identifica o MP4 conferido pelo tempo medido e separa gravações do mesmo dia", () => {
    const original = "sorteio-teste-22-12-2026.mp4";
    expect(whatsAppVideoFileName(original, 7.7, "clip-curto")).toBe(
      "00m07s-sorteio-teste-22-12-2026-clip-curto-whatsapp.mp4",
    );
    expect(whatsAppVideoFileName(original, 120.4, "clip-longo")).toBe(
      "02m00s-sorteio-teste-22-12-2026-clip-longo-whatsapp.mp4",
    );
    expect(whatsAppVideoFileName(original, 120.4, "outro-clip-longo")).not.toBe(
      whatsAppVideoFileName(original, 120.4, "clip-longo"),
    );
  });

  it("arrastar a bolinha da câmera leva para o canto do lado onde o dedo soltou", () => {
    expect(sideForCenter(80, 0, 360)).toBe("left");
    expect(sideForCenter(300, 0, 360)).toBe("right");
    expect(sideForCenter(250, 100, 360)).toBe("left");
  });

  it("avisa com a frase certa quando a câmera não abre", () => {
    expect(CAMERA_FAIL_MESSAGE).toBe("Não deu para abrir a câmera. Vou gravar só a voz");
  });
});

describe("escolha de gravação lembrada no celular", () => {
  it("começa em Só a voz, com a bolinha no canto de cima à esquerda", () => {
    const data = createSeedData();
    expect(data.settings.recordMode).toBe("voice");
    expect(data.settings.cameraSide).toBe("left");
  });

  it("guarda a última escolha e o lado da bolinha", () => {
    const data = createSeedData();
    const saved = JSON.parse(
      JSON.stringify({
        ...data,
        settings: { ...data.settings, recordMode: "camera", cameraSide: "right" },
      }),
    ) as AppData;
    const back = reviveData(saved);
    expect(back.settings.recordMode).toBe("camera");
    expect(back.settings.cameraSide).toBe("right");
  });

  it("dados antigos ou estranhos voltam para Só a voz", () => {
    const data = createSeedData();
    const odd = { ...data, settings: { ...data.settings, recordMode: "xyz", cameraSide: 3 } };
    const back = reviveData(odd as unknown as AppData);
    expect(back.settings.recordMode).toBe("voice");
    expect(back.settings.cameraSide).toBe("left");
  });
});
