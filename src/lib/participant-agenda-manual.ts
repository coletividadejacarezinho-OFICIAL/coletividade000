import { MAX_CONTACTS } from "./enigma-conference";
import { parseSelectedContacts } from "./direct-import";

export type AgendaNames = Record<string, string>;
export type AgendaEntry = { key: string; name: string };
const has = (names: AgendaNames, key: string) => Object.prototype.hasOwnProperty.call(names, key);
const folded = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR").replace(/\s+/g, " ").trim();

export function manualEntry(name: string, phone: string): AgendaEntry {
  const cleaned = name.replace(/\s+/g, " ").trim();
  if (!cleaned || cleaned.length > 120 || !/[\p{L}\p{N}]/u.test(cleaned) || /[\p{Cc}\p{Cf}]/u.test(cleaned)) {
    throw Error("Informe um nome válido (até 120 caracteres).");
  }
  if (!/^\+?[\d ().-]+$/.test(phone.trim())) throw Error("Informe um telefone completo, com DDD.");
  const parsed = parseSelectedContacts([{ name: [cleaned], tel: [phone.trim()] }]);
  const entries = Object.entries(parsed.names);
  if (entries.length !== 1 || parsed.conflicts || parsed.skipped) throw Error("Telefone inválido. Informe o DDD e o número.");
  return { key: entries[0]![0], name: entries[0]![1] };
}

function assertOriginal(names: AgendaNames, original: AgendaEntry) {
  if (!has(names, original.key) || names[original.key] !== original.name) {
    throw Error("Este contato mudou em outra tela. Abra a agenda novamente.");
  }
}

export function sameNameExists(names: AgendaNames, entry: AgendaEntry, original?: AgendaEntry) {
  return Object.entries(names).some(([key, name]) => key !== original?.key && key !== entry.key && folded(name) === folded(entry.name));
}

export function saveManualContact(names: AgendaNames, entry: AgendaEntry, original?: AgendaEntry, allowSameName = false): AgendaNames {
  if (original) assertOriginal(names, original);
  if (has(names, entry.key) && original?.key !== entry.key) throw Error("Este telefone já está cadastrado. Edite o contato existente.");
  if (!allowSameName && sameNameExists(names, entry, original)) throw Error("Já existe um nome igual. Confirme a identificação ou diferencie o nome.");
  const next = { ...names };
  if (original && original.key !== entry.key) delete next[original.key];
  next[entry.key] = entry.name;
  if (Object.keys(next).length > MAX_CONTACTS) throw Error("Agenda excede 5.000 números.");
  return next;
}

export function removeManualContact(names: AgendaNames, original: AgendaEntry): AgendaNames {
  assertOriginal(names, original);
  const next = { ...names };
  delete next[original.key];
  return next;
}

export function searchManualContacts(names: AgendaNames, query: string): AgendaEntry[] {
  const q = folded(query), digits = query.replace(/\D/g, "");
  return Object.entries(names)
    .filter(([key, name]) => !q || folded(name).includes(q) || (/^\+?[\d ().-]+$/.test(query.trim()) && !!digits && key.slice(6).includes(digits)))
    .map(([key, name]) => ({ key, name }))
    .sort((a,b) => a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" }) || a.key.localeCompare(b.key));
}

/** Use exact stored phone keys first. A BR number with DDD but no + or country
 * prefix may use the matching +55 entry. Never infer missing digits or join identities. */
export function contactLabelsForAuthors(names: AgendaNames, authors: string[]): AgendaNames {
  const labels = { ...names };
  for (const author of authors) {
    const raw = author.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim();
    if (!/^[\d ().-]+$/.test(raw)) continue;
    const digits = raw.replace(/\D/g, "");
    if (!/^[1-9]\d{9,10}$/.test(digits)) continue;
    const localKey = "phone:" + digits, fullKey = "phone:55" + digits;
    if (!has(labels, localKey) && has(names, fullKey)) labels[localKey] = names[fullKey]!;
  }
  return labels;
}
