import { it, expect } from "vitest";
import { closeVoucher, normalizeCode, issueVoucher, statusOf } from "./voucher";
import { createSeedData, reviveData } from "./roleta";
const at = Date.parse("2026-12-31T01:00Z");
const fields = { winnerId: "w", name: "João", shop: "Loja", prize: "Café", address: "" };
const v = issueVoucher(fields, at, 7);
it("inclui o último dia inteiro no horário de Brasília", () => {
  expect(v.until).toBe("2027-01-06");
  expect(statusOf(v, Date.parse("2027-01-07T02:59:59Z"))).toBe("Válido");
  const late = Date.parse("2027-01-07T03:00Z");
  expect(statusOf(v, late)).toBe("Vencido");
  expect(closeVoucher([v], v.code, { at: late, action: "Utilizado" })).toBeNull();
});
it("gera um código de texto sem link e aceita digitação sem hífens", () => {
  expect(v.code).toMatch(/^([A-Z2-9]{4}-){3}[A-Z2-9]{4}$/);
  expect(normalizeCode(v.code.toLowerCase().replaceAll("-", " "))).toBe(normalizeCode(v.code));
  expect(issueVoucher(fields, at, 7).code).not.toBe(v.code);
});
it.each(["Cancelado", "Utilizado"] as const)("preserva %s e rejeita reutilização", (action) => {
  const list = closeVoucher([v], v.code, { at, action })!;
  const restored = reviveData({ ...createSeedData(), vouchers: list });
  expect(statusOf(restored.vouchers![0]!, at + 1000000000)).toBe(action);
  expect(closeVoucher(restored.vouchers!, v.code, { at, action: "Utilizado" })).toBeNull();
});
it("bloqueia código inexistente ou ambíguo", () => {
  for (const list of [[], [v, v]])
    expect(closeVoucher(list, v.code, { at, action: "Utilizado" })).toBeNull();
});
