import { createFileRoute } from "@tanstack/react-router";
import { ClipboardPaste, Pencil, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { sharedToken } from "@/lib/direct-import";
import { toast } from "sonner";

import { ShareImagesSheet } from "@/components/app/ShareImagesSheet";
import { reportImage, reportText, transferPlan, type ConferenceReport } from "@/lib/enigma-report";
import { isOrganizerName } from "@/lib/enigma-conference";
import { consultFiscalAi } from "@/lib/enigma-fiscal-ai.functions";
import { EnigmaConferencePanel } from "@/components/app/EnigmaConferencePanel";
import { useAccount } from "@/lib/account";
import { ConfirmButton } from "@/components/app/ConfirmButton";
import { ListShareSheet } from "@/components/app/ListShareSheet";
import { WhatsAppIcon } from "@/components/app/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EMPTY_LIST_MESSAGE } from "@/lib/lista";
import {
  MAX_NAMES,
  addNames,
  findMerchant,
  nameKey,
  parsePastedList,
  type ParticipantEdit,
} from "@/lib/roleta";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/nomes")({
  head: () => ({
    meta: [
      { title: "Nomes · Roleta Coletividade" },
      {
        name: "description",
        content: "Coloque, cole e organize os nomes que vão participar do sorteio.",
      },
      { property: "og:title", content: "Nomes · Roleta Coletividade" },
      {
        property: "og:description",
        content: "Lista de participantes do sorteio da Coletividade Jacarezinho PR.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NomesPage,
});

function ConferenceForAccount({ onClose, onReport }: { onClose: () => void; onReport: (r: ConferenceReport) => void }) {
  const { userId } = useAccount();
  const { current, canEdit, spinning, recording, importConference } = useStore();
  const lock = useRef(false);
  const transfer = async (r: ConferenceReport) => {
    if (lock.current || !canEdit || spinning || recording || current.pendingRemoval || current.winners.length) { toast.error("Sorteio ocupado, já realizado ou sem permissão."); return; }
    if (current.date !== r.date) { toast.error("A data da conferência deve ser a do sorteio selecionado."); return; }
    lock.current = true;
    try {
      const plan = transferPlan(current, r.result);
      if (!plan.added) { toast("Todos os nomes já estão na lista."); return; }
      if (!window.confirm("Sorteio: "+current.title+"\nAdicionar "+plan.added+" nomes; total "+plan.names.length+"."+(r.result.counts.review?"\nATENÇÃO: "+r.result.counts.review+" identificador(es) pendente(s) ficam de fora. O relatório será preliminar; não inicie o sorteio se ainda houver dúvidas sobre a elegibilidade.":"")+"\nConfirmar importação?")) return;
      if (await importConference(current, r.result)) { toast.success(plan.added+" nomes adicionados."); onReport(r); }
    } catch (e) { toast.error(e instanceof Error?e.message:"Falha na importação."); }
    finally { lock.current = false; }
  };
  return <EnigmaConferencePanel key={userId} scope={userId} onClose={onClose} onReport={onReport} onTransfer={r=>void transfer(r)} consultAi={items=>consultFiscalAi({data:items})} />;
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function NomesPage() {
  const { current, data, updateDraw, editParticipant, canEdit, spinning, recording } = useStore();
  const [edit, setEdit] = useState<ParticipantEdit | null>(null);
  const [editName, setEditName] = useState("");
  const [editSaving, setEditSaving] = useState(false);
  const editLock = useRef(false);
  const editingAllowed = canEdit && !spinning && !recording && !current.pendingRemoval;
  const [removing, setRemoving] = useState<number | null>(null);
  const removeLock = useRef(false);
  const allowDuplicates = data.settings.allowDuplicates;
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState("");
  const [shareOpen, setShareOpen] = useState(false);
  const [conferenceOpen, setConferenceOpen] = useState(false);
  const openedShare=useRef("");
  useEffect(()=>{
    const openShare=()=>{
      const hash=window.location.hash;
      if(!sharedToken(hash)&&hash!=="#wa-share-error"){openedShare.current="";return;}
      if(openedShare.current!==hash&&!spinning&&!recording){
        openedShare.current=hash;setConferenceOpen(true);
      }
    };
    openShare();
    window.addEventListener("hashchange",openShare);
    window.addEventListener("pageshow",openShare);
    return ()=>{window.removeEventListener("hashchange",openShare);window.removeEventListener("pageshow",openShare);};
  },[spinning,recording]);
  const [conferenceReport,setConferenceReport] = useState<ConferenceReport|null>(null);
  const merchant = findMerchant(data, current.merchantId);
  const listInfo = useMemo(
    () => ({
      title: current.title,
      merchant: merchant?.name ?? "",
      merchantLogo: merchant?.logo,
      prize: current.prize,
      date: current.date,
      names: current.names,
    }),
    [current.title, current.prize, current.date, current.names, merchant?.name, merchant?.logo],
  );

  const filtered = useMemo(() => {
    const q = nameKey(query);
    return current.names
      .map((n, i) => ({ name: n, index: i }))
      .filter(
        (item) =>
          !q || nameKey(item.name).includes(q) || (/^\d+$/.test(q) && Number(q) === item.index + 1),
      );
  }, [current.names, query]);

  const saveEdit = async () => {
    if (!edit || !editingAllowed || editLock.current) return;
    if (isOrganizerName(editName)) { toast.error("A administradora não participa do sorteio."); return; }
    editLock.current = true;
    setEditSaving(true);
    try {
      if (await editParticipant(edit, editName)) {
        setEdit(null);
        toast.success("Nome corrigido.");
      }
    } finally {
      editLock.current = false;
      setEditSaving(false);
    }
  };

  const addOne = async () => {
    if (isOrganizerName(name)) { toast.error("A administradora não participa do sorteio."); return; }
    const result = addNames(current.names, [name], allowDuplicates);
    if (result.duplicates) {
      toast.error("Esse nome já está na lista.");
      return;
    }
    if (result.overLimit) {
      toast.error(`A roleta aceita no máximo ${MAX_NAMES} nomes.`);
      return;
    }
    if (result.added) {
      if (!(await updateDraw(current.id, { names: result.names }))) return;
      setName("");
    }
  };

  const addPasted = async () => {
    const parsed = parsePastedList(pasteText);
    const incoming = parsed.filter(n=>!isOrganizerName(n));
    if(incoming.length!==parsed.length)toast.info("Administradora excluída da lista.");
    if(!incoming.length)return;
    const result = addNames(current.names, incoming, allowDuplicates);
    if (!(await updateDraw(current.id, { names: result.names }))) return;
    const parts = [
      plural(result.added, "nome entrou", "nomes entraram"),
      plural(result.duplicates, "repetido ignorado", "repetidos ignorados"),
    ];
    if (result.overLimit)
      parts.push(`${result.overLimit} ficaram de fora (limite de ${MAX_NAMES})`);
    toast.success(parts.join(" · "));
    setPasteText("");
    setPasteOpen(false);
  };

  const removeAt = async (index: number) => {
    if (removeLock.current) return;
    removeLock.current = true;
    setRemoving(index);
    try {
      if (await updateDraw(current.id, (d) => ({ names: d.names.filter((_, i) => i !== index) })))
        toast("Nome retirado.");
    } finally {
      removeLock.current = false;
      setRemoving(null);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 space-y-3 border-b border-border p-4">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            addOne();
          }}
        >
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Escreva um nome"
            aria-label="Nome do participante"
            className="h-14 rounded-2xl bg-field text-lg"
            enterKeyHint="done"
          />
          <Button type="submit" variant="gold" size="xl" disabled={!name.trim()}>
            Pôr
          </Button>
        </form>

        <div className="flex gap-2">
          <Button variant="soft" size="touch" className="flex-1" onClick={() => setPasteOpen(true)}>
            <ClipboardPaste /> Colar lista
          </Button>
          <ConfirmButton
            size="touch"
            className="flex-1"
            disabled={!canEdit || current.names.length === 0}
            confirmLabel="Toque de novo"
            onConfirm={async () => {
              if (await updateDraw(current.id, { names: [], pendingRemoval: undefined }))
                toast("Lista limpa.");
            }}
          >
            Limpar todos
          </ConfirmButton>
        </div>

        <Button variant="soft" size="touch" className="w-full" disabled={spinning || recording} onClick={() => setConferenceOpen(true)}>
          Conferir enigma — importar WhatsApp
        </Button>

        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Procurar um nome"
            aria-label="Procurar um nome"
            className="h-12 rounded-2xl pl-11 text-base"
            type="search"
          />
        </div>

        <Button
          variant="gold"
          size="xl"
          className="w-full [&_svg]:size-7"
          onClick={() => {
            if (current.names.length === 0) {
              toast.error(EMPTY_LIST_MESSAGE);
              return;
            }
            setShareOpen(true);
          }}
        >
          <WhatsAppIcon /> Mandar lista no grupo
        </Button>

        <p className="text-sm font-bold text-muted-foreground">
          {plural(current.names.length, "nome", "nomes")} em{" "}
          <span className="text-gold">{current.title}</span> · máximo {MAX_NAMES}
        </p>
      </div>

      <ol className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain p-4">
        {filtered.length === 0 && (
          <li className="py-10 text-center text-lg font-bold text-muted-foreground">
            {current.names.length === 0
              ? "Nenhum nome ainda. Escreva um nome ou cole a lista."
              : "Nenhum nome encontrado."}
          </li>
        )}
        {filtered.map((item) => (
          <li
            key={`${item.index}-${item.name}`}
            className="flex items-center gap-3 rounded-2xl border border-border bg-card py-2 pl-3 pr-2 shadow-card"
          >
            <span className="w-9 shrink-0 text-right font-display text-lg text-gold">
              {item.index + 1}
            </span>
            <span className="min-w-0 flex-1 break-words text-base font-bold">{item.name}</span>
            <Button
              variant="soft"
              size="touch"
              className="shrink-0 px-2 text-sm"
              disabled={!editingAllowed || removing !== null}
              aria-label={`Editar participante ${item.index + 1}: ${item.name}`}
              onClick={() => {
                setEdit({ draw: current, index: item.index, allowDuplicates });
                setEditName(item.name);
              }}
            >
              <Pencil className="size-4" /> Editar
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-11 min-w-11 shrink-0 rounded-full text-muted-foreground [&_svg]:size-6"
              aria-label={`Tirar ${item.name}`}
              disabled={!canEdit || removing !== null}
              onClick={() => void removeAt(item.index)}
            >
              {removing === item.index ? <span className="text-xs">Salvando...</span> : <X />}
            </Button>
          </li>
        ))}
      </ol>

      <Drawer
        open={pasteOpen}
        onOpenChange={setPasteOpen}
        shouldScaleBackground={false}
        repositionInputs={false}
      >
        <DrawerContent className="mx-auto max-w-xl">
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-display text-2xl font-normal text-gold">
              Colar lista
            </DrawerTitle>
            <DrawerDescription className="text-muted-foreground">
              Cole a lista do WhatsApp, um nome por linha. Números e marcadores no começo saem
              sozinhos.
            </DrawerDescription>
          </DrawerHeader>
          <div className="px-4">
            <Textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={"1. Maria\n2- João\n3) Ana\n• Pedro"}
              className="h-56 rounded-2xl bg-field text-lg"
              aria-label="Lista de nomes"
            />
          </div>
          <DrawerFooter className="pb-safe flex-row gap-3">
            <Button
              variant="soft"
              size="touch"
              className="flex-1"
              onClick={() => setPasteOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              variant="gold"
              size="touch"
              className="flex-1 text-lg"
              disabled={!pasteText.trim()}
              onClick={addPasted}
            >
              Pôr na lista
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <Drawer
        open={!!edit}
        onOpenChange={(open) => {
          if (!open && !editLock.current) setEdit(null);
        }}
        shouldScaleBackground={false}
        repositionInputs={false}
      >
        <DrawerContent className="mx-auto max-w-xl">
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-display text-2xl text-gold">
              Editar participante {edit ? edit.index + 1 : ""}
            </DrawerTitle>
            <DrawerDescription>Corrija o nome sem mudar sua posição na lista.</DrawerDescription>
          </DrawerHeader>
          <form
            className="px-4"
            onSubmit={(e) => {
              e.preventDefault();
              void saveEdit();
            }}
          >
            <Input
              aria-label="Corrigir nome"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              disabled={editSaving}
              className="h-14 text-lg"
            />
            <div className="flex gap-2 py-4 pb-safe">
              <Button
                type="button"
                variant="soft"
                size="touch"
                className="flex-1"
                disabled={editSaving}
                onClick={() => setEdit(null)}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="gold"
                size="touch"
                className="flex-1"
                disabled={editSaving || !editingAllowed || !editName.trim()}
              >
                {editSaving ? "Salvando…" : "Salvar"}
              </Button>
            </div>
          </form>
        </DrawerContent>
      </Drawer>
      <Drawer open={conferenceOpen} onOpenChange={setConferenceOpen} shouldScaleBackground={false} repositionInputs={false}>
        <DrawerContent className="mx-auto max-w-xl">
          <DrawerHeader><DrawerTitle className="font-display text-2xl text-gold">Conferência inteligente</DrawerTitle><DrawerDescription>Importe e confira as respostas antes de montar a roleta.</DrawerDescription></DrawerHeader>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-safe">{conferenceOpen && <ConferenceForAccount onClose={() => setConferenceOpen(false)} onReport={r=>{setConferenceOpen(false);setConferenceReport(r);}} />}</div>
        </DrawerContent>
      </Drawer>
      {conferenceReport && <ShareImagesSheet open={true} onOpenChange={o=>{if(!o)setConferenceReport(null);}} title="Resumo do Enigma Premiado" description={()=>"Confira a imagem antes de compartilhar."} renderKey={reportText(conferenceReport)} render={()=>reportImage(conferenceReport)} fileName={()=>"enigma-conferencia-"+conferenceReport.date+".png"} alt={()=>"Resultado da conferência do Enigma Premiado"} shareText={()=>reportText(conferenceReport)} />}
      <ListShareSheet open={shareOpen} onOpenChange={setShareOpen} info={listInfo} />
    </div>
  );
}
