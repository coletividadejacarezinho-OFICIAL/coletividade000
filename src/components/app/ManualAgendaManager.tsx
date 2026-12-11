import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { manualEntry, searchManualContacts, saveManualContact, removeManualContact, sameNameExists, type AgendaEntry, type AgendaNames } from "@/lib/participant-agenda-manual";

type Props = {
  names: AgendaNames;
  disabled: boolean;
  readLatest: () => AgendaNames;
  persist: (names: AgendaNames) => void;
};
export function ManualAgendaManager({ names, disabled, readLatest, persist }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(30);
  const [editing, setEditing] = useState<AgendaEntry | null>(null);
  const [form, setForm] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [status, setStatus] = useState("");
  const entries = searchManualContacts(names, query);
  const start = (entry?: AgendaEntry) => {
    setEditing(entry ?? null);
    setName(entry?.name ?? "");
    setPhone(entry ? "+" + entry.key.slice(6) : "");
    setStatus("");
    setForm(true);
  };
  const closeForm = () => { setForm(false); setEditing(null); setName(""); setPhone(""); };
  const save = () => {
    if (disabled) return;
    try {
      const entry = manualEntry(name, phone);
      const latest = readLatest();
      const duplicateName = sameNameExists(latest, entry, editing ?? undefined);
      if (duplicateName && !window.confirm("Outro telefone já usa este nome. Confirma que são pessoas distintas? Prefira nomes que possam ser diferenciados na roleta.")) return;
      const next = saveManualContact(latest, entry, editing ?? undefined, duplicateName);
      if (editing && editing.key !== entry.key && !window.confirm("Confirma substituir o telefone deste contato pelo novo?")) return;
      persist(next);
      closeForm();
      setStatus("Contato salvo na agenda.");
    } catch (err) { setStatus(err instanceof Error ? err.message : "Não foi possível salvar o contato."); }
  };
  const remove = (entry: AgendaEntry) => {
    if (disabled || !window.confirm("Excluir " + entry.name + " da agenda? Sorteios anteriores não serão alterados.")) return;
    try {
      persist(removeManualContact(readLatest(), entry));
      if (editing?.key === entry.key) closeForm();
      setStatus("Contato excluído.");
    } catch (err) { setStatus(err instanceof Error ? err.message : "Não foi possível excluir."); }
  };
  return <div className="space-y-3 border-t border-border pt-3">
    <Button type="button" variant="soft" className="w-full" disabled={disabled} aria-expanded={open} onClick={() => { setOpen(!open); closeForm(); setStatus(""); }}>
      {open ? "Fechar gerenciamento" : "Gerenciar contatos"}
    </Button>
    {open && <>
      <Button type="button" variant="gold" className="w-full" disabled={disabled} onClick={() => start()}>Adicionar contato manualmente</Button>
      {form && <div className="space-y-2 rounded-xl border border-border p-3">
        <h4 className="font-bold text-gold">{editing ? "Editar contato" : "Novo contato"}</h4>
        <label className="block text-sm">Nome
          <Input aria-label="Nome do contato" autoComplete="off" maxLength={120} disabled={disabled} value={name} onChange={e => setName(e.target.value)} />
        </label>
        <label className="block text-sm">Telefone com DDD
          <Input aria-label="Telefone do contato" type="tel" autoComplete="off" maxLength={32} disabled={disabled} value={phone} onChange={e => setPhone(e.target.value)} placeholder="(43) 90000-0000" />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="gold" disabled={disabled || !name.trim() || !phone.trim()} onClick={save}>Salvar contato</Button>
          <Button type="button" variant="soft" onClick={closeForm}>Cancelar</Button>
        </div>
      </div>}
      {status && <p role="status" className="break-words text-sm">{status}</p>}
      <Input aria-label="Pesquisar contatos" placeholder="Pesquisar nome ou telefone" value={query} onChange={e => { setQuery(e.target.value); setLimit(30); }} />
      <p className="text-sm text-muted-foreground">{entries.length} contatos encontrados</p>
      {entries.slice(0, limit).map(entry => <div key={entry.key} className="space-y-1 rounded-xl border border-border p-2">
        <p className="break-words font-medium">{entry.name}</p>
        <p className="text-sm text-muted-foreground">+{entry.key.slice(6)}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="soft" disabled={disabled} aria-label={"Editar " + entry.name} onClick={() => start(entry)}>Editar</Button>
          <Button type="button" variant="soft" disabled={disabled} aria-label={"Excluir " + entry.name} onClick={() => remove(entry)}>Excluir</Button>
        </div>
      </div>)}
      {limit < entries.length && <Button type="button" variant="soft" className="w-full" onClick={() => setLimit(n => n + 30)}>Mostrar mais contatos</Button>}
    </>}
  </div>;
}
