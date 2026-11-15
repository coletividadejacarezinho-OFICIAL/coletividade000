import { describe, expect, it } from "vitest";

import {
  COUNTDOWN_STEPS,
  COUNTDOWN_STEP_MS,
  DEFAULT_SETTINGS,
  MAX_NAMES,
  addNames,
  createSeedData,
  createDraw,
  finishWinnerRemoval,
  indexAtPointer,
  parsePastedList,
  randomIndex,
  removeFirst,
  reviveData,
  targetRotation,
} from "./roleta";

it("removes only the committed winner after celebration and keeps history", () => {
  const draw = createDraw({
    names: ["Ana", "Ana", "João"],
    pendingRemoval: "Ana",
    winners: [{ id: "w", name: "Ana", at: 1 }],
  });
  const result = { ...draw, ...finishWinnerRemoval(draw) };
  expect(result.names).toEqual(["Ana", "João"]);
  expect(result.pendingRemoval).toBeUndefined();
  expect(result.winners).toEqual(draw.winners);
});
it("keeps the winner in the list when removal is disabled", () => {
  const draw = createDraw({ names: ["Ana", "João"], pendingRemoval: "Ana", removeWinner: false });
  expect(finishWinnerRemoval(draw).names).toEqual(["Ana", "João"]);
});

describe("colar lista", () => {
  it("tira números e marcadores do começo da linha", () => {
    const text = "1. Maria\n2- João\n3) Ana\n• Pedro\n\n  10 - José  ";
    expect(parsePastedList(text)).toEqual(["Maria", "João", "Ana", "Pedro", "José"]);
  });

  it("ignora repetidos e conta quantos entraram e quantos foram ignorados", () => {
    const r = addNames(["Maria"], parsePastedList("1. maria\n2. João\n3. João\n4. Ana"), false);
    expect(r.names).toEqual(["Maria", "João", "Ana"]);
    expect(r.added).toBe(2);
    expect(r.duplicates).toBe(2);
  });

  it("aceita repetidos quando o ajuste está ligado", () => {
    const r = addNames(["Maria"], ["Maria"], true);
    expect(r.names).toEqual(["Maria", "Maria"]);
    expect(r.duplicates).toBe(0);
  });

  it("não passa de 200 nomes", () => {
    const many = Array.from({ length: 205 }, (_, i) => `Pessoa ${i + 1}`);
    const r = addNames([], many, false);
    expect(r.names).toHaveLength(MAX_NAMES);
    expect(r.overLimit).toBe(5);
  });
});

describe("roleta", () => {
  it("para exatamente no nome sorteado, de 2 a 200 nomes", () => {
    for (const count of [2, 3, 16, 77, 150, 200]) {
      for (let k = 0; k < 50; k++) {
        const winner = randomIndex(count);
        const start = Math.random() * 40 - 20;
        const end = targetRotation(start, winner, count, 8, Math.random());
        expect(indexAtPointer(end, count)).toBe(winner);
        expect(end).toBeGreaterThan(start + 8 * Math.PI * 2 - 1e-9);
      }
    }
  });

  it("sorteia todos os nomes com chance parecida", () => {
    const hits = new Array(4).fill(0);
    for (let i = 0; i < 20000; i++) hits[randomIndex(4)]++;
    for (const h of hits) expect(Math.abs(h - 5000)).toBeLessThan(400);
  });

  it("tira só uma vez o nome do ganhador", () => {
    expect(removeFirst(["Ana", "Bia", "Ana"], "Ana")).toEqual(["Bia", "Ana"]);
  });
});

describe("dados de exemplo", () => {
  it("cria o Enigma Premiado com Cortesia do dia e 16 nomes", () => {
    const data = createSeedData();
    expect(data.draws).toHaveLength(1);
    const draw = data.draws[0]!;
    expect(draw.title).toBe("Enigma Premiado");
    expect(draw.prize).toBe("Cortesia do dia");
    expect(draw.names).toHaveLength(16);
    expect(data.settings.spinDuration).toBe(7);
  });
});

describe("contagem regressiva", () => {
  it("vem ligada", () => {
    expect(DEFAULT_SETTINGS.countdown).toBe(true);
  });

  it("fica ligada ao abrir dados salvos antes de existir a opção", () => {
    const old = createSeedData();
    const { countdown: _ignored, ...oldSettings } = old.settings;
    const revived = reviveData({ ...old, settings: oldSettings as typeof old.settings });
    expect(revived.settings.countdown).toBe(true);
  });

  it("respeita quando foi desligada", () => {
    const old = createSeedData();
    const revived = reviveData({ ...old, settings: { ...old.settings, countdown: false } });
    expect(revived.settings.countdown).toBe(false);
  });

  it("mostra 3, 2, 1 e VALENDO!, um por segundo", () => {
    expect(COUNTDOWN_STEPS).toEqual(["3", "2", "1", "VALENDO!"]);
    expect(COUNTDOWN_STEP_MS).toBe(1000);
  });
});
