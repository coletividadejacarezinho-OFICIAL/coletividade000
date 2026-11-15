import { describe, expect, it } from "vitest";
import { parseBackup } from "./backup";
import { createDraw, createMerchant, createSeedData } from "./roleta";

describe("safe backup", () => {
  it("counts 12 draws, 340 names and 8 merchants without changing the source", () => {
    const data = createSeedData();
    data.draws = Array.from({ length: 12 }, (_, i) =>
      createDraw({ names: Array.from({ length: i === 0 ? 120 : 20 }, (_, j) => `Pessoa ${j}`) }),
    );
    data.currentDrawId = data.draws[0]?.id ?? "";
    data.merchants = Array.from({ length: 8 }, (_, i) => createMerchant({ name: `Loja ${i}` }));
    const date = Date.UTC(2026, 10, 15, 12);
    const result = parseBackup({ ...data, backupCreatedAt: date }, 0);
    expect([result.draws, result.names, result.merchants, result.createdAt]).toEqual([
      12,
      340,
      8,
      date,
    ]);
    expect(data.draws).toHaveLength(12);
  });
  it.each([
    (d: ReturnType<typeof createSeedData>) => {
      d.settings.volume = 5;
    },
    (d: ReturnType<typeof createSeedData>) => {
      const draw = d.draws[0];
      if (draw) draw.winners = [{ id: "w", name: "", at: 1 }];
    },
    (d: ReturnType<typeof createSeedData>) => {
      const draw = d.draws[0];
      if (draw) draw.date = "2026-02-31";
    },
    (d: ReturnType<typeof createSeedData>) => {
      d.merchants = [createMerchant({ name: "Loja", logo: "https://invalid.test/logo" })];
    },
    (d: ReturnType<typeof createSeedData>) => {
      const draw = d.draws[0];
      if (draw) d.draws.push(draw);
    },
  ])("rejects invalid content anywhere before restoring", (change) => {
    const data = createSeedData();
    change(data);
    expect(() => parseBackup(data, 0)).toThrow("Esse arquivo não é uma cópia válida da roleta.");
  });
});
