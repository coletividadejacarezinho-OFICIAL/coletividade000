export interface Voucher {
  code: string;
  winnerId: string;
  name: string;
  prize: string;
  shop: string;
  address: string;
  issued: number;
  until: string;
  closed?: { action: "Utilizado" | "Cancelado"; at: number };
}
export function dayBR(time: number) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(time);
}
export const displayDay = (day: string) => day.split("-").reverse().join("/");
export function statusOf(v: Voucher, time: number) {
  return v.closed?.action ?? (dayBR(time) > v.until ? "Vencido" : "Válido");
}
export function issueVoucher(
  fields: Pick<Voucher, "winnerId" | "name" | "prize" | "shop" | "address">,
  issued: number,
  days: number,
): Voucher {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const code = Array.from(bytes, (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32])
    .join("")
    .match(/.{4}/g)!
    .join("-");
  const until = new Date(Date.parse(dayBR(issued) + "T00:00:00Z") + days * 86400000)
    .toISOString()
    .slice(0, 10);
  return { ...fields, code, issued, until };
}
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[\s-]/g, "");
export function closeVoucher(
  list: Voucher[],
  code: string,
  closed: NonNullable<Voucher["closed"]>,
) {
  const matches = list.filter((v) => v.code === code);
  if (matches.length !== 1 || statusOf(matches[0]!, closed.at) !== "Válido") return null;
  return list.map((v) => (v.code === code ? { ...v, closed } : v));
}

export type VoucherOperation =
  | { kind: "days"; days: number }
  | { kind: "issue"; voucher: Voucher; drawId: string }
  | { kind: "close"; code: string; action: "Utilizado" | "Cancelado" };

export function validLedger(value: unknown): value is Voucher[] {
  if (!Array.isArray(value)) return false;
  const codes = new Set<string>(),
    winners = new Set<string>();
  return value.every((v: Voucher) => {
    if (
      !v ||
      typeof v.code !== "string" ||
      !/^([A-HJ-NP-Z2-9]{4}-){3}[A-HJ-NP-Z2-9]{4}$/.test(v.code) ||
      codes.has(v.code) ||
      winners.has(v.winnerId) ||
      ![v.winnerId, v.name, v.shop, v.prize, v.address].every((s) => typeof s === "string") ||
      !v.winnerId ||
      !Number.isSafeInteger(v.issued) ||
      !Number.isFinite(new Date(v.issued).getTime()) ||
      typeof v.until !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(v.until) ||
      !Number.isFinite(Date.parse(v.until)) ||
      new Date(v.until).toISOString().slice(0, 10) !== v.until ||
      (v.closed !== undefined &&
        (!v.closed ||
          !["Utilizado", "Cancelado"].includes(v.closed.action) ||
          !Number.isSafeInteger(v.closed.at)))
    )
      return false;
    codes.add(v.code);
    winners.add(v.winnerId);
    return true;
  });
}
