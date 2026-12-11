import { parseContactVcf, MAX_CONTACTS } from "./enigma-conference";

export type SelectedContact = { name?: string[]; tel?: string[] };
type Picker = { select(properties: string[], options: { multiple: boolean }): Promise<SelectedContact[]> };
export function contactPicker(): Picker | undefined {
  if (typeof navigator === "undefined") return undefined;
  const picker = (navigator as Navigator & { contacts?: Picker }).contacts;
  return typeof picker?.select === "function" ? picker : undefined;
}

export function parseSelectedContacts(contacts: SelectedContact[]) {
  // Reuse exactly the same phone normalization/conflict rules as VCF.
  const escape = (s: string) => s.replace(/\\/g, "\\\\").replace(/[\r\n]+/g, " ").replace(/[,;]/g, "\\$&");
  const cards = contacts.map(contact => {
    const name = Array.isArray(contact.name) ? contact.name.find(n => typeof n === "string" && n.trim()) ?? "" : "";
    const phones = Array.isArray(contact.tel) ? contact.tel.filter(t => typeof t === "string" && !/[\r\n]/.test(t)) : [];
    return ["BEGIN:VCARD", "VERSION:3.0", "FN:" + escape(name), ...phones.map(t => "TEL:" + t), "END:VCARD"].join("\n");
  });
  return cards.length ? parseContactVcf(cards.join("\n")) : {names:{}, conflicts:0, skipped:0};
}

export function mergeSelectedContacts(previous: Record<string,string>, selected: Record<string,string>) {
  const merged = {...previous, ...selected};
  if (Object.keys(merged).length > MAX_CONTACTS) throw Error("Agenda excede 5.000 números.");
  return merged;
}

export function sharedToken(hash: string): string | null {
  const match = /^#wa-share=([a-f0-9-]{36})$/i.exec(hash);
  return match?.[1] ?? null;
}

export async function receiveSharedChat(token: string): Promise<File> {
  const worker = navigator.serviceWorker?.controller;
  if (!worker) throw Error("Compartilhamento indisponível. Exporte novamente ou use a importação manual.");
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const fail = () => { channel.port1.close(); reject(Error("Conversa não disponível ou expirada. Exporte novamente ou escolha o arquivo.")); };
    const timer = window.setTimeout(fail, 5000);
    channel.port1.onmessage = event => {
      window.clearTimeout(timer);
      channel.port1.close();
      if (event.data?.ok && event.data.file instanceof File) resolve(event.data.file);
      else fail();
    };
    try { worker.postMessage({type:"COLETIVIDADE_TAKE_SHARE",token}, [channel.port2]); }
    catch { window.clearTimeout(timer); fail(); }
  });
}
