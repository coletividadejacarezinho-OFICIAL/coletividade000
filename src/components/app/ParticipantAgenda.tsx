import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ManualAgendaManager } from "@/components/app/ManualAgendaManager";
import { MAX_CONTACTS, parseContactVcf } from "@/lib/enigma-conference";
import { contactPicker, parseSelectedContacts } from "@/lib/direct-import";
import { planAgendaImport, resolveAgendaImport, sameAgenda, exportAgendaVcf, type AgendaImportPlan } from "@/lib/participant-agenda-transfer";

type Names = Record<string,string>;
type Agenda = {names:Names; updatedAt:string|null};
const keyFor = (scope:string) => "roleta-coletividade:ep-c-contacts:"+scope;
/** Mutations must never treat unreadable or damaged storage as an empty agenda. */
export function readAgendaForWrite(scope:string):Agenda {
  const raw=localStorage.getItem(keyFor(scope));
  if(raw===null)return {names:{},updatedAt:null};
  const data:unknown=JSON.parse(raw);
  if(!data||typeof data!=="object"||Array.isArray(data))throw Error("Agenda ilegível. Nenhum contato foi alterado.");
  const entries=Object.entries(data).filter(([key])=>key!=="_updatedAt");
  if(entries.length>MAX_CONTACTS||entries.some(([k,v])=>!/^phone:\d{10,15}$/.test(k)||typeof v!=="string"||!v.trim()||v.length>120))
    throw Error("Agenda contém dados inválidos. Nenhum contato foi alterado.");
  const names=Object.fromEntries(entries) as Names;
  const stamp=Object.entries(data).find(([k])=>k==="_updatedAt")?.[1];
  return {names,updatedAt:typeof stamp==="string"&&Number.isFinite(Date.parse(stamp))&&entries.length?stamp:null};
}
export function loadAgenda(scope:string):Agenda {
  try{return readAgendaForWrite(scope);}catch{return {names:{},updatedAt:null};}
}

const AGENDA_CHANGED = "roleta-coletividade:agenda-changed";
export function persistParticipantAgenda(scope:string,names:Names):void {
  readAgendaForWrite(scope);
  const updatedAt=new Date().toISOString();
  localStorage.setItem(keyFor(scope),JSON.stringify({...names,_updatedAt:updatedAt}));
  window.dispatchEvent(new CustomEvent(AGENDA_CHANGED,{detail:scope}));
}

export function ParticipantAgenda({scope,disabled=false,onChange,manualManagement=false}:{scope:string;disabled?:boolean;onChange?:(names:Names)=>void;manualManagement?:boolean}){
  const [agenda,setAgenda]=useState(()=>loadAgenda(scope));
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const [pending,setPending]=useState<{base:Names; plan:AgendaImportPlan; conflicts:number; skipped:number}|null>(null);
  const [accepted,setAccepted]=useState<string[]>([]);
  const [conflictLimit,setConflictLimit]=useState(30);
  const input=useRef<HTMLInputElement>(null);
  const generation=useRef(0);
  const lock=useRef(false);
  const disabledRef=useRef(disabled);disabledRef.current=disabled;
  const changeRef=useRef(onChange);changeRef.current=onChange;
  useEffect(()=>{
    const receive=(event:StorageEvent)=>{
      if(event.key!==keyFor(scope)&&event.key!==null)return;
      generation.current++;lock.current=false;setBusy(false);setPending(null);setAccepted([]);
      const next=loadAgenda(scope);setAgenda(next);changeRef.current?.(next.names);
      setStatus("Agenda atualizada em outra tela.");
    };
    const receiveLocal=(event:Event)=>{
      if((event as CustomEvent<string>).detail!==scope)return;
      generation.current++;lock.current=false;setBusy(false);setPending(null);setAccepted([]);
      const next=loadAgenda(scope);setAgenda(next);changeRef.current?.(next.names);
      setStatus("Agenda atualizada.");
    };
    window.addEventListener("storage",receive);
    window.addEventListener(AGENDA_CHANGED,receiveLocal);
    return ()=>{generation.current++;lock.current=false;window.removeEventListener("storage",receive);window.removeEventListener(AGENDA_CHANGED,receiveLocal);};
  },[scope]);
  const [pickerAvailable,setPickerAvailable]=useState(false);
  useEffect(()=>{setPickerAvailable(!!contactPicker());},[]);
  const count=Object.keys(agenda.names).length;
  const applyPlan=(base:Names,plan:AgendaImportPlan,chosen:string[],conflicts:number,skipped:number)=>{
    if(!sameAgenda(base,readAgendaForWrite(scope).names))throw Error("A agenda mudou em outra tela. Importe novamente para evitar perda de contatos.");
    const names=resolveAgendaImport(plan,chosen);
    if(!sameAgenda(base,names))persistParticipantAgenda(scope,names);
    setPending(null);setAccepted([]);
    setStatus(plan.added+" novos · "+plan.unchanged+" já existentes · "+chosen.length+" nomes atualizados · "+(plan.conflicts.length-chosen.length)+" conflitos preservados · "+conflicts+" conflitos no arquivo ignorados · "+skipped+" registros ignorados. Total: "+Object.keys(names).length+".");
  };
  const prepareImport=(parsed:{names:Names;conflicts:number;skipped:number})=>{
    if(!Object.keys(parsed.names).length)throw Error("Nenhum número com nome inequívoco encontrado.");
    const base=readAgendaForWrite(scope).names, plan=planAgendaImport(base,parsed.names);
    if(plan.conflicts.length){
      setPending({base,plan,conflicts:parsed.conflicts,skipped:parsed.skipped});setAccepted([]);setConflictLimit(30);
      setStatus("Confira os conflitos. Por padrão, os nomes já cadastrados serão mantidos.");
      return;
    }
    if(!window.confirm("Acrescentar "+plan.added+" novos contatos e manter todos os anteriores? "+plan.unchanged+" já existentes; "+parsed.conflicts+" conflitos na origem ignorados."))return;
    applyPlan(base,plan,[],parsed.conflicts,parsed.skipped);
  };
  const importDevice=async()=>{
    const picker=contactPicker();if(!picker||disabledRef.current||lock.current||pending)return;
    const id=++generation.current;lock.current=true;setBusy(true);setStatus("");
    try{
      const selection=await picker.select(["name","tel"],{multiple:true});
      if(id!==generation.current||disabledRef.current||!selection.length)return;
      prepareImport(parseSelectedContacts(selection));
    }catch(err){if(id===generation.current)setStatus(err instanceof Error?err.message:"Não foi possível abrir a agenda. Use VCF.");}
    finally{if(id===generation.current){lock.current=false;setBusy(false);}}
  };
  const importFile=async(file:File)=>{
    if(disabledRef.current||lock.current||pending)return;
    const id=++generation.current;lock.current=true;setBusy(true);setStatus("");
    try{
      if(!/\.vcf$/i.test(file.name)||file.size>8_000_000)throw Error("Selecione um arquivo .vcf de até 8 MB.");
      const parsed=parseContactVcf(await file.text());
      if(id!==generation.current||disabledRef.current)return;
      prepareImport(parsed);
    }catch(err){if(id===generation.current)setStatus(err instanceof Error?err.message:"Não foi possível importar a agenda.");}
    finally{if(id===generation.current){lock.current=false;setBusy(false);}}
  };
  const downloadAgenda=()=>{
    if(disabledRef.current||lock.current||pending)return;
    let url:string|undefined;
    try{
      const text=exportAgendaVcf(readAgendaForWrite(scope).names);
      url=URL.createObjectURL(new Blob([text],{type:"text/vcard;charset=utf-8"}));
      const a=document.createElement("a");a.href=url;a.download="Agenda_Roleta_Coletividade.vcf";
      document.body.appendChild(a);try{a.click();}finally{a.remove();}
      setStatus("Arquivo VCF gerado. Confira o download e guarde-o em local privado.");
    }catch(err){setStatus(err instanceof Error?err.message:"Não foi possível exportar a agenda.");}
    finally{if(url){const revoke=url;window.setTimeout(()=>URL.revokeObjectURL(revoke),30000);}}
  };
  const protectStorage=async()=>{
    try{
      const granted=await navigator.storage?.persist?.();
      setStatus(granted?"Armazenamento persistente autorizado pelo navegador. Continue fazendo cópias VCF.":"O navegador não concedeu armazenamento persistente. Guarde uma cópia VCF.");
    }catch{setStatus("Proteção indisponível neste navegador. Guarde uma cópia VCF.");}
  };
  return <div className="rounded-xl border border-border p-3 space-y-2">
    <h3 className="font-bold text-gold">Agenda de participantes ({count} números)</h3>
    <p className="text-sm">Última atualização: {agenda.updatedAt?new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",dateStyle:"short",timeStyle:"short"}).format(new Date(agenda.updatedAt)):count?"Data não registrada (agenda anterior)":"Ainda não importada"}</p>
    <p className="text-sm">Importe contatos do celular ou de um VCF para acrescentar números sem apagar os anteriores. Nomes conflitantes só mudam após sua escolha. A agenda fica neste aparelho até sair da conta; não é enviada à IA. Exporte um VCF antes de sair da conta, limpar dados ou trocar de aparelho. Nomes iguais não unem pessoas.</p>
    {pickerAvailable?<Button variant="gold" className="w-full" disabled={disabled||busy||!!pending} onClick={()=>void importDevice()}>Importar contatos do celular</Button>:<p className="text-sm">Seleção direta indisponível neste navegador. Use o arquivo VCF.</p>}
    <input ref={input} type="file" accept=".vcf,text/vcard,text/x-vcard" className="hidden" aria-label="Arquivo VCF de contatos" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void importFile(file);}}/>
    <Button variant="soft" className="w-full" disabled={disabled||busy||!!pending} onClick={()=>input.current?.click()}>{busy?"Lendo agenda…":count?"Atualizar agenda de participantes":"Importar agenda (.vcf)"}</Button>
    {count>0&&<Button variant="soft" className="w-full" disabled={disabled||busy||!!pending} onClick={()=>{if(!window.confirm("Remover a agenda local? Os sorteios existentes não serão alterados."))return;try{readAgendaForWrite(scope);localStorage.removeItem(keyFor(scope));window.dispatchEvent(new CustomEvent(AGENDA_CHANGED,{detail:scope}));setStatus("Agenda removida.");}catch{setStatus("Não foi possível remover a agenda.");}}}>Remover agenda</Button>}
    {pending&&<div className="space-y-2 rounded-xl border border-border p-3" aria-label="Conflitos da importação">
      <h4 className="font-bold text-gold">Conferir {pending.plan.conflicts.length} conflitos de nome</h4>
      <p className="text-sm">{pending.plan.added} novos contatos serão acrescentados. Marque apenas os nomes novos que você confirma. Os demais permanecem como estão.</p>
      {pending.plan.conflicts.slice(0,conflictLimit).map(c=><label key={c.key} className="flex items-start gap-2 rounded-lg border border-border p-2 text-sm">
        <input type="checkbox" className="mt-1" disabled={disabled||busy} checked={accepted.includes(c.key)} onChange={e=>setAccepted(prev=>e.target.checked?[...prev,c.key]:prev.filter(k=>k!==c.key))}/>
        <span className="min-w-0 break-words">+{c.key.slice(6)}<br/>Atual: {c.current}<br/>Usar: {c.incoming}</span>
      </label>)}
      {conflictLimit<pending.plan.conflicts.length&&<Button type="button" variant="soft" onClick={()=>setConflictLimit(n=>n+30)}>Mostrar mais conflitos</Button>}
      <Button type="button" variant="gold" className="w-full" disabled={disabled||busy} onClick={()=>{try{applyPlan(pending.base,pending.plan,accepted,pending.conflicts,pending.skipped);}catch(err){setPending(null);setAccepted([]);setStatus(err instanceof Error?err.message:"Não foi possível importar.");}}}>Confirmar importação ({accepted.length} nomes alterados)</Button>
      <Button type="button" variant="soft" className="w-full" onClick={()=>{setPending(null);setAccepted([]);setStatus("Importação cancelada. Nenhum contato alterado.");}}>Cancelar importação</Button>
    </div>}
    {manualManagement&&count>0&&<Button type="button" variant="soft" className="w-full" disabled={disabled||busy||!!pending} onClick={downloadAgenda}>Exportar agenda atualizada (.vcf)</Button>}
    {manualManagement&&<Button type="button" variant="soft" className="w-full" disabled={disabled||busy||!!pending} onClick={()=>void protectStorage()}>Proteger armazenamento neste aparelho</Button>}
    {manualManagement&&<ManualAgendaManager names={agenda.names} disabled={disabled||busy||!!pending} readLatest={()=>readAgendaForWrite(scope).names} persist={names=>{if(disabledRef.current||lock.current)throw Error("Agenda ocupada. Tente novamente.");persistParticipantAgenda(scope,names);setStatus("");}}/>}
    {status&&<p role="status" className="text-sm">{status}</p>}
  </div>;
}
