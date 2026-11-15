import { describe, expect, it } from "vitest";

import {
  EMPTY_LIST_MESSAGE,
  columnsFor,
  listImageFileName,
  listShareText,
  partLabel,
  splitNames,
} from "./lista";
import { createSeedData, reviveData } from "./roleta";

const people = (n: number) => Array.from({ length: n }, (_, i) => `Pessoa ${i + 1}`);

describe("lista em imagens", () => {
  it("até 60 nomes cabem em uma imagem só", () => {
    expect(splitNames(people(60))).toHaveLength(1);
    expect(splitNames(people(16))[0]?.names).toHaveLength(16);
  });

  it("mais de 60 nomes viram várias partes, nenhuma com mais de 60", () => {
    for (const n of [61, 120, 121, 200]) {
      const parts = splitNames(people(n));
      expect(parts).toHaveLength(Math.ceil(n / 60));
      for (const p of parts) expect(p.names.length).toBeLessThanOrEqual(60);
      expect(parts.flatMap((p) => p.names)).toEqual(people(n));
    }
  });

  it("a numeração continua de uma parte para a outra", () => {
    const parts = splitNames(people(150));
    expect(parts.map((p) => p.start)).toEqual([1, 51, 101]);
    expect(partLabel(0, 3)).toBe("Parte 1 de 3");
  });

  it("sem nomes não há imagem e o aviso é o combinado", () => {
    expect(splitNames([])).toEqual([]);
    expect(EMPTY_LIST_MESSAGE).toBe("Coloque os participantes antes de mandar a lista.");
  });

  it("usa colunas conforme a quantidade de nomes", () => {
    expect(columnsFor(10)).toBe(1);
    expect(columnsFor(25)).toBe(2);
    expect(columnsFor(60)).toBe(3);
  });

  it("nome do arquivo tem a data e a parte", () => {
    expect(listImageFileName("Enigma Premiado", "2026-11-15", 1, 3)).toBe(
      "lista-enigma-premiado-15-11-2026-parte-2.png",
    );
  });
});

describe("lista como texto", () => {
  it("tem título, comércio, cortesia, data e nomes numerados", () => {
    const text = listShareText({
      title: "Enigma Premiado",
      merchant: "Pizzaria do Zé",
      prize: "1 pizza grande + refrigerante 2L",
      date: "2026-11-15",
      names: ["Ana", "João"],
    });
    expect(text).toContain("ENIGMA PREMIADO");
    expect(text).toContain("Oferecimento: *Pizzaria do Zé*");
    expect(text).toContain("Cortesia: *1 pizza grande + refrigerante 2L*");
    expect(text).toContain("15/11/2026");
    expect(text).toContain("1. Ana\n2. João");
  });
});

describe("comércios salvos", () => {
  it("dados antigos sem comércios continuam abrindo, com a data do sorteio", () => {
    const old = createSeedData() as Partial<ReturnType<typeof createSeedData>>;
    delete old.merchants;
    const revived = reviveData(old as ReturnType<typeof createSeedData>);
    expect(revived.merchants).toEqual([]);
    expect(revived.draws[0]?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("guarda o comércio do sorteio e esquece comércio que não existe", () => {
    const data = createSeedData();
    const m = { id: "m1", name: "Pizzaria", address: "", contact: "", createdAt: 1 };
    const ok = reviveData({
      ...data,
      merchants: [m],
      draws: data.draws.map((d) => ({ ...d, merchantId: "m1" })),
    });
    expect(ok.draws[0]?.merchantId).toBe("m1");
    const gone = reviveData({
      ...data,
      draws: data.draws.map((d) => ({ ...d, merchantId: "nope" })),
    });
    expect(gone.draws[0]?.merchantId).toBeUndefined();
  });
});
