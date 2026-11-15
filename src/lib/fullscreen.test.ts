import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { shouldAutoFullscreen, type DisplayMode } from "./fullscreen";

const tap = (
  displayMode: DisplayMode,
  extra: Partial<Parameters<typeof shouldAutoFullscreen>[0]> = {},
) =>
  shouldAutoFullscreen({
    displayMode,
    iosStandalone: false,
    inFullscreen: false,
    canRequest: true,
    ...extra,
  });

describe("tela cheia no primeiro toque (plano B)", () => {
  it("o app instalado que abriu com a barra de status entra em tela cheia no toque", () => {
    expect(tap("standalone")).toBe(true);
  });

  it("depois de sair da tela cheia, o próximo toque volta", () => {
    expect(tap("standalone", { inFullscreen: true })).toBe(false);
    expect(tap("standalone", { inFullscreen: false })).toBe(true);
  });

  it("no navegador comum não força a tela cheia", () => {
    expect(tap("browser")).toBe(false);
  });

  it("se já abriu em tela cheia de verdade, não faz nada", () => {
    expect(tap("fullscreen")).toBe(false);
  });

  it("onde o celular não deixa (iPhone), não tenta", () => {
    expect(tap("standalone", { canRequest: false })).toBe(false);
    expect(tap("standalone", { iosStandalone: true })).toBe(false);
  });
});

describe("configuração do app instalável", () => {
  const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));

  it("tela cheia primeiro, tela de app sem navegador em segundo", () => {
    expect(manifest.display).toBe("fullscreen");
    expect(manifest.display_override).toEqual(["fullscreen", "standalone"]);
  });

  it("sempre em pé, com nome e cores do app", () => {
    expect(manifest.orientation).toBe("portrait");
    expect(manifest.name).toBe("Roleta Coletividade");
    expect(manifest.background_color).toBe("#1a1033");
    expect(manifest.theme_color).toBe("#1a1033");
  });

  it("tem os ícones que o Chrome pede para instalar como app", () => {
    const sizes = manifest.icons.map(
      (i: { sizes: string; purpose: string }) => `${i.sizes} ${i.purpose}`,
    );
    expect(sizes).toEqual(
      expect.arrayContaining(["192x192 any", "512x512 any", "512x512 maskable"]),
    );
  });
});
