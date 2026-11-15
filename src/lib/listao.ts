// Pure rules for the "Listão da Alegria": shops that gave courtesies in the last 30 days.

import { slugify } from "./video";
import type { Draw, Merchant } from "./roleta";

/** A shop stays on the Listão for this many days after its last courtesy. */
export const LISTAO_DAYS = 30;
/** Rows below the podium when everything fits on one image (top 3 + 7 = 10 shops). */
export const LISTAO_SINGLE_ROWS = 7;
/** Rows below the podium on the first of several images (it also shows "Parte 1 de 2"). */
export const LISTAO_FIRST_ROWS = 6;
/** Rows on the next images. */
export const LISTAO_NEXT_ROWS = 10;

export const LISTAO_TITLE = "Listão da Alegria";
export const LISTAO_SUBTITLE = "Empresas que fortalecem o nosso grupo";
export const LISTAO_PERIOD = "Últimos 30 dias";
export const LISTAO_TOP_TITLE = "Parceiro destaque do mês";
export const LISTAO_FOOTER = "Obrigado por fortalecer o Coletividade! 💛 · Jacarezinho PR";
export const LISTAO_EMPTY =
  "Nenhuma empresa no Listão ainda. Cadastre o comércio no sorteio para ele aparecer aqui.";

export interface ListaoEntry {
  merchant: Merchant;
  /** Courtesies given in the last 30 days. */
  count: number;
  /** Date of the latest courtesy, YYYY-MM-DD. */
  lastDate: string;
  /** Last day the shop stays on the Listão, YYYY-MM-DD. */
  until: string;
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

function dayNumber(iso: string): number | null {
  const m = ISO.exec(iso);
  if (!m) return null;
  return Math.round(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000);
}

function fromDayNumber(n: number): string {
  const d = new Date(n * 86400000);
  const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${d.getUTCFullYear()}-${mm}-${dd}`;
}

export function addDays(iso: string, days: number): string {
  const n = dayNumber(iso);
  return n === null ? iso : fromDayNumber(n + days);
}

/**
 * Ranking: each draw with a saved shop counts one courtesy on the draw date.
 * Only draws from the last 30 days count (future draws don't count yet).
 * More courtesies first; on a tie, the most recent one first.
 */
export function buildListao(draws: Draw[], merchants: Merchant[], today: string): ListaoEntry[] {
  const now = dayNumber(today);
  if (now === null) return [];
  const byId = new Map(merchants.map((m) => [m.id, m]));
  const acc = new Map<string, { count: number; last: number }>();
  for (const d of draws) {
    if (!d.merchantId || !byId.has(d.merchantId)) continue;
    const day = dayNumber(d.date);
    if (day === null || day > now || now - day >= LISTAO_DAYS) continue;
    const cur = acc.get(d.merchantId) ?? { count: 0, last: day };
    acc.set(d.merchantId, { count: cur.count + 1, last: Math.max(cur.last, day) });
  }
  const out: ListaoEntry[] = [];
  for (const [id, { count, last }] of acc) {
    const merchant = byId.get(id);
    if (!merchant) continue;
    out.push({
      merchant,
      count,
      lastDate: fromDayNumber(last),
      until: fromDayNumber(last + LISTAO_DAYS - 1),
    });
  }
  return out.sort(
    (a, b) =>
      b.count - a.count ||
      b.lastDate.localeCompare(a.lastDate) ||
      a.merchant.name.localeCompare(b.merchant.name, "pt-BR"),
  );
}

/** "1 cortesia" / "3 cortesias" */
export function courtesyLabel(count: number): string {
  return `${count} ${count === 1 ? "cortesia" : "cortesias"}`;
}

/** "1 empresa" / "4 empresas" */
export function companiesLabel(count: number): string {
  return `${count} ${count === 1 ? "empresa" : "empresas"}`;
}

/** "2026-12-12" → "12/12" */
export function dayMonth(iso: string): string {
  const m = ISO.exec(iso);
  return m ? `${m[3]}/${m[2]}` : iso;
}

/** "2026-11-15" → "15/11/2026" */
export function fullDate(iso: string): string {
  const m = ISO.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

export interface ListaoPart {
  /** Top 3 (only on the first image). */
  podium: ListaoEntry[];
  /** Other shops on this image. */
  rest: ListaoEntry[];
  /** 1-based ranking position of the first `rest` entry. */
  start: number;
}

/**
 * Up to 10 shops fit on one image (podium + 7). With more, the first image has
 * the podium + 6 and the next ones 10 each, so letters stay big.
 */
export function splitListao(entries: ListaoEntry[]): ListaoPart[] {
  if (entries.length === 0) return [];
  const podium = entries.slice(0, 3);
  const others = entries.slice(3);
  if (others.length <= LISTAO_SINGLE_ROWS) return [{ podium, rest: others, start: 4 }];
  const parts: ListaoPart[] = [{ podium, rest: others.slice(0, LISTAO_FIRST_ROWS), start: 4 }];
  for (let i = LISTAO_FIRST_ROWS; i < others.length; i += LISTAO_NEXT_ROWS) {
    parts.push({ podium: [], rest: others.slice(i, i + LISTAO_NEXT_ROWS), start: 4 + i });
  }
  return parts;
}

const MEDALS = ["🥇", "🥈", "🥉"];

/** Ready message for "Mandar como texto". */
export function listaoShareText(entries: ListaoEntry[], today: string): string {
  const lines = [
    `🎉 *${LISTAO_TITLE.toLocaleUpperCase("pt-BR")}* 🎉`,
    `${LISTAO_SUBTITLE} 💪`,
    `📅 ${LISTAO_PERIOD} · até ${fullDate(today)}`,
    "",
  ];
  entries.forEach((e, i) => {
    const medal = MEDALS[i];
    if (medal) {
      lines.push(`${medal} *${e.merchant.name}* — ${courtesyLabel(e.count)}`);
      if (i === 0) lines.push(`   ⭐ ${LISTAO_TOP_TITLE} ⭐`);
    } else {
      lines.push(`${i + 1}. ${e.merchant.name} — ${courtesyLabel(e.count)}`);
    }
  });
  lines.push(
    "",
    "💛 Obrigado por fortalecer o Coletividade!",
    "Cada cortesia deixa o nosso grupo mais feliz. 🙏",
    "Coletividade Jacarezinho PR",
  );
  return lines.join("\n");
}

/** e.g. "listao-da-alegria-15-11-2026-parte-1.png" */
export function listaoFileName(today: string, part: number, total: number): string {
  const suffix = total > 1 ? `-parte-${part + 1}` : "";
  return `${slugify(LISTAO_TITLE)}-${fullDate(today).replace(/\//g, "-")}${suffix}.png`;
}
