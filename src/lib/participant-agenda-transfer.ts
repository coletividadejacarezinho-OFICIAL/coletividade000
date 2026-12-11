import { MAX_CONTACTS, parseContactVcf } from "./enigma-conference";
import type { AgendaNames } from "./participant-agenda-manual";

export type AgendaConflict = { key: string; current: string; incoming: string };
export type AgendaImportPlan = { names: AgendaNames; added: number; unchanged: number; conflicts: AgendaConflict[] };

const has = (obj: AgendaNames, key: string) => Object.prototype.hasOwnProperty.call(obj, key);
export function planAgendaImport(existing: AgendaNames, incoming: AgendaNames): AgendaImportPlan {
  const names = { ...existing };
  const conflicts: AgendaConflict[] = [];
  let added = 0, unchanged = 0;
  for (const [key, name] of Object.entries(incoming)) {
    if (!has(existing,key)) { names[key] = name; added++; }
    else if (existing[key] === name) unchanged++;
    else conflicts.push({ key, current: existing[key]!, incoming: name });
  }
  if (Object.keys(names).length > MAX_CONTACTS) throw Error("Agenda excede 5.000 números. Nenhum contato foi alterado.");
  return { names, added, unchanged, conflicts };
}
export function sameAgenda(a: AgendaNames, b: AgendaNames): boolean {
  return Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([key,name]) => has(b,key) && b[key] === name);
}
export function resolveAgendaImport(plan: AgendaImportPlan, accepted: readonly string[]): AgendaNames {
  const chosen = new Set(accepted);
  const names = { ...plan.names };
  for (const c of plan.conflicts) if (chosen.has(c.key)) names[c.key] = c.incoming;
  return names;
}

function escapeVcf(value: string): string {
  return value.replace(/\\/g,"\\\\").replace(/\r\n|\r|\n/g,"\\n").replace(/[,;]/g,"\\$&");
}
// Fold UTF-8 lines without splitting Unicode code points.
function foldVcf(line: string): string {
  const encoder = new TextEncoder();
  let result = "", bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) { result += "\r\n "; bytes = 1; }
    result += char; bytes += size;
  }
  return result;
}
export function exportAgendaVcf(names: AgendaNames): string {
  const entries = Object.entries(names).sort(([a],[b]) => a.localeCompare(b));
  if (!entries.length) throw Error("A agenda está vazia.");
  const text = entries.map(([key,name]) => {
    if (!/^phone:\d{10,15}$/.test(key) || !name.trim() || name.length > 120) throw Error("Há um contato inválido. Revise a agenda antes de exportar.");
    return ["BEGIN:VCARD","VERSION:3.0","FN:"+escapeVcf(name),"N:;"+escapeVcf(name)+";;;","TEL;TYPE=CELL:+"+key.slice(6),"END:VCARD"].map(foldVcf).join("\r\n");
  }).join("\r\n") + "\r\n";
  const roundTrip = parseContactVcf(text);
  if (roundTrip.conflicts || roundTrip.skipped || !sameAgenda(names, roundTrip.names))
    throw Error("Um nome ou telefone não pode ser reimportado sem alteração. Revise o cadastro antes de exportar.");
  return text;
}
