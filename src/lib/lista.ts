// Pure helpers for "Mandar lista no grupo" (Etapa 5): split into parts, layout, share text.

import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

import { fromISODate } from "./roleta";
import { slugify } from "./video";

/** Most names on one image, so the letters stay readable. */
export const NAMES_PER_IMAGE = 60;

export const EMPTY_LIST_MESSAGE = "Coloque os participantes antes de mandar a lista.";
export const LIST_FOOTER = "Boa sorte a todos! · Coletividade Jacarezinho PR";

export interface ListPart {
  /** 1-based number of the first name of this part. */
  start: number;
  names: string[];
}

/** Splits into as few images as possible (≤60 each), with balanced sizes. */
export function splitNames(names: string[], perImage = NAMES_PER_IMAGE): ListPart[] {
  if (names.length === 0) return [];
  const parts = Math.ceil(names.length / perImage);
  const size = Math.ceil(names.length / parts);
  const out: ListPart[] = [];
  for (let i = 0; i < names.length; i += size) {
    out.push({ start: i + 1, names: names.slice(i, i + size) });
  }
  return out;
}

/** 1 column for short lists, 2 for medium, 3 for long ones. */
export function columnsFor(count: number): number {
  if (count <= 12) return 1;
  if (count <= 30) return 2;
  return 3;
}

export function partLabel(index: number, total: number): string {
  return `Parte ${index + 1} de ${total}`;
}

/** "15 de novembro de 2026" */
export function longDate(iso: string): string {
  return format(fromISODate(iso), "d 'de' MMMM 'de' yyyy", { locale: ptBR });
}

/** "15/11/2026" */
export function shortDate(iso: string): string {
  return format(fromISODate(iso), "dd/MM/yyyy");
}

export interface ListInfo {
  title: string;
  merchant: string;
  prize: string;
  date: string; // YYYY-MM-DD
  names: string[];
}

/** Ready message for "Mandar como texto". */
export function listShareText({ title, merchant, prize, date, names }: ListInfo): string {
  const lines = [`🎉 *${title.toLocaleUpperCase("pt-BR")}*`, "Participantes do sorteio de hoje"];
  lines.push(`📅 ${shortDate(date)}`, "");
  if (merchant) lines.push(`🏪 Oferecimento: *${merchant}*`);
  if (prize) lines.push(`🎁 Cortesia: *${prize}*`);
  if (merchant || prize) lines.push("");
  names.forEach((n, i) => lines.push(`${i + 1}. ${n}`));
  lines.push("", "🍀 Boa sorte a todos!", "Coletividade Jacarezinho PR");
  return lines.join("\n");
}

/** e.g. "lista-enigma-premiado-15-11-2026-parte-1.png" */
export function listImageFileName(title: string, date: string, part: number, total: number) {
  const d = shortDate(date).replace(/\//g, "-");
  const suffix = total > 1 ? `-parte-${part + 1}` : "";
  return `lista-${slugify(title)}-${d}${suffix}.png`;
}
