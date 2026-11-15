import { describe, expect, it } from "vitest";

import {
  LISTAO_FIRST_ROWS,
  LISTAO_NEXT_ROWS,
  LISTAO_SINGLE_ROWS,
  buildListao,
  dayMonth,
  listaoFileName,
  listaoShareText,
  splitListao,
  type ListaoEntry,
} from "./listao";
import { createDraw, createMerchant, type Merchant } from "./roleta";

const TODAY = "2026-11-15";
const shop = (name: string): Merchant => createMerchant({ name });
const draw = (m: Merchant | undefined, date: string) =>
  createDraw({ merchantId: m?.id, date, prize: "Cortesia" });

describe("Listão da Alegria", () => {
  it("a cortesia do dia 1 fica até dia 30, sai dia 31 e usa o logo atual", () => {
    const a = { ...shop("Loja"), logo: "data:image/png;base64,bmV3" };
    const draws = [draw(a, "2026-01-01")];
    const list = buildListao(draws, [a], "2026-01-30");
    expect(list[0]?.until).toBe("2026-01-30");
    expect(list[0]?.merchant.logo).toBe("data:image/png;base64,bmV3");
    expect(buildListao(draws, [a], "2026-01-31")).toEqual([]);
  });
  it("cada sorteio com comércio conta uma cortesia para ele", () => {
    const a = shop("Pizzaria");
    const list = buildListao([draw(a, "2026-11-10"), draw(a, "2026-11-12")], [a], TODAY);
    expect(list).toHaveLength(1);
    expect(list[0]?.count).toBe(2);
    expect(list[0]?.lastDate).toBe("2026-11-12");
  });

  it("sorteio sem comércio não conta", () => {
    const a = shop("Pizzaria");
    expect(buildListao([draw(undefined, TODAY)], [a], TODAY)).toEqual([]);
  });

  it("fica no Listão por 30 dias contando o dia da cortesia e sai sozinho no 31º", () => {
    const a = shop("Pizzaria");
    const draws = [draw(a, "2026-11-12")];
    const entry = buildListao(draws, [a], "2026-11-12")[0];
    expect(entry?.until).toBe("2026-12-11");
    expect(buildListao(draws, [a], "2026-12-11")).toHaveLength(1);
    expect(buildListao(draws, [a], "2026-12-12")).toHaveLength(0);
  });

  it("se doar de novo, volta para o Listão", () => {
    const a = shop("Pizzaria");
    const draws = [draw(a, "2026-09-01"), draw(a, "2026-11-14")];
    const list = buildListao(draws, [a], TODAY);
    expect(list[0]?.count).toBe(1);
    expect(list[0]?.until).toBe("2026-12-13");
  });

  it("cortesias antigas (mais de 30 dias) não contam no ranking", () => {
    const a = shop("Pizzaria");
    const draws = [draw(a, "2026-10-16"), draw(a, "2026-10-15"), draw(a, TODAY)];
    expect(buildListao(draws, [a], TODAY)[0]?.count).toBe(1);
  });

  it("sorteio com data futura ainda não conta", () => {
    const a = shop("Pizzaria");
    expect(buildListao([draw(a, "2026-11-20")], [a], TODAY)).toEqual([]);
  });

  it("quem doou mais fica em primeiro", () => {
    const a = shop("A");
    const b = shop("B");
    const draws = [draw(a, "2026-11-14"), draw(b, "2026-11-01"), draw(b, "2026-11-02")];
    expect(buildListao(draws, [a, b], TODAY).map((e) => e.merchant.name)).toEqual(["B", "A"]);
  });

  it("no empate, fica na frente quem doou mais recentemente", () => {
    const a = shop("A");
    const b = shop("B");
    const draws = [draw(a, "2026-11-01"), draw(b, "2026-11-10")];
    expect(buildListao(draws, [a, b], TODAY).map((e) => e.merchant.name)).toEqual(["B", "A"]);
  });

  it("mostra a data de saída como dia/mês", () => {
    expect(dayMonth("2026-12-12")).toBe("12/12");
  });
});

describe("Listão em imagens", () => {
  const entries = (n: number): ListaoEntry[] =>
    Array.from({ length: n }, (_, i) => ({
      merchant: shop(`Loja ${i + 1}`),
      count: n - i,
      lastDate: TODAY,
      until: "2026-12-15",
    }));

  it("até 10 empresas cabem numa imagem só, com o pódio dos 3 primeiros", () => {
    expect(3 + LISTAO_SINGLE_ROWS).toBe(10);
    const parts = splitListao(entries(10));
    expect(parts).toHaveLength(1);
    expect(parts[0]?.podium).toHaveLength(3);
  });

  it("mais empresas viram mais imagens, sem passar do limite de cada uma", () => {
    expect(splitListao(entries(11))).toHaveLength(2);
    const parts = splitListao(entries(3 + LISTAO_FIRST_ROWS + LISTAO_NEXT_ROWS + 1));
    expect(parts).toHaveLength(3);
    expect(parts[0]?.rest).toHaveLength(LISTAO_FIRST_ROWS);
    expect(parts[1]?.podium).toHaveLength(0);
    expect(parts[1]?.start).toBe(4 + LISTAO_FIRST_ROWS);
    for (const p of parts) expect(p.rest.length).toBeLessThanOrEqual(LISTAO_NEXT_ROWS);
  });

  it("o texto tem as medalhas, o destaque do mês e o agradecimento", () => {
    const text = listaoShareText(entries(4), TODAY);
    expect(text).toContain("LISTÃO DA ALEGRIA");
    expect(text).toContain("🥇 *Loja 1* — 4 cortesias");
    expect(text).toContain("🥈 *Loja 2*");
    expect(text).toContain("🥉 *Loja 3*");
    expect(text).toContain("4. Loja 4 — 1 cortesia");
    expect(text).toContain("Parceiro destaque do mês");
    expect(text).toContain("Obrigado por fortalecer o Coletividade!");
  });

  it("nome do arquivo com a data e a parte", () => {
    expect(listaoFileName(TODAY, 0, 2)).toBe("listao-da-alegria-15-11-2026-parte-1.png");
    expect(listaoFileName(TODAY, 0, 1)).toBe("listao-da-alegria-15-11-2026.png");
  });
});
