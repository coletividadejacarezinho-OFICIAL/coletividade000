import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ManualAgendaManager } from "@/components/app/ManualAgendaManager";
import { MAX_CONTACTS, parseContactVcf } from "@/lib/enigma-conference";
import { contactPicker, parseSelectedContacts, mergeSelectedContacts } from "@/lib/direct-import";

type Names = Record<string,string>;
type Agenda = {names:Names; updatedAt:string|null};
const keyFor = (scope:string) => "roleta-coletividade:ep-c-contacts:"+scope;
export function loadAgenda(scope:string):Agenda {
  try {
    const data:unknown=JSON.parse(localStorage.getItem(keyFor(scope))??"{}");
    if(!data||typeof data!=="object"||Array.isArray(data))return {names:{},updatedAt:null};
    const entries=Object.entries(data);
    const names=Object.fromEntries(entries.filter(([k,v])=>/^phone:\d{10,15}$/.test(k)&&typeof v==="string"&&v.trim()&&v.length<=120).slice(0,MAX_CONTACTS)) as Names;
    const stamp=entries.find(([k])=>k==="_updatedAt")?.[1];
    return {names,updatedAt:typeof stamp==="string"&&Number.isFinite(Date.parse(stamp))&&Object.keys(names).length?stamp:null};
  }catch{return {names:{},updatedAt:null};}
}

const AGENDA_CHANGED = "roleta-coletividade:agenda-changed";
export function persistParticipantAgenda(scope:string,names:Names):void {
  const updatedAt=new Date().toISOString();
  localStorage.setItem(keyFor(scope),JSON.stringify({...names,_updatedAt:updatedAt}));
  window.dispatchEvent(new CustomEvent(AGENDA_CHANGED,{detail:scope}));
}

export function ParticipantAgenda({scope,disabled=false,onChange,manualManagement=false}:{scope:string;disabled?:boolean;onChange?:(names:Names)=>void;manualManagement?:boolean}){
  const [agenda,setAgenda]=useState(()=>loadAgenda(scope));
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const input=useRef<HTMLInputElement>(null);
  const generation=useRef(0);
  const lock=useRef(false);
  const disabledRef=useRef(disabled);disabledRef.current=disabled;
  const changeRef=useRef(onChange);changeRef.current=onChange;
  useEffect(()=>{
    const receive=(event:StorageEvent)=>{
      if(event.key!==keyFor(scope)&&event.key!==null)return;
      generation.current++;lock.current=false;setBusy(false);
      const next=loadAgenda(scope);setAgenda(next);changeRef.current?.(next.names);
      setStatus("Agenda atualizada em outra tela.");
    };
    const receiveLocal=(event:Event)=>{
      if((event as CustomEvent<string>).detail!==scope)return;
      generation.current++;lock.current=false;setBusy(false);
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
  const importDevice=async()=>{
    const picker=contactPicker();if(!picker||disabledRef.current||lock.current)return;
    const id=++generation.current;lock.current=true;setBusy(true);setStatus("");
    try{
      const selection=await picker.select(["name","tel"],{multiple:true});
      if(id!==generation.current||disabledRef.current||!selection.length)return;
      const parsed=parseSelectedContacts(selection), n=Object.keys(parsed.names).length;
      if(!n)throw Error("Nenhum número com nome inequívoco encontrado.");
      const names=mergeSelectedContacts(loadAgenda(scope).names,parsed.names);
      if(!window.confirm("Atualizar "+n+" números selecionados e manter os demais? "+parsed.conflicts+" conflitos ignorados."))return;
      const updatedAt=new Date().toISOString();
      localStorage.setItem(keyFor(scope),JSON.stringify({...names,_updatedAt:updatedAt}));
      setAgenda({names,updatedAt});changeRef.current?.(names);
      setStatus(n+" números selecionados importados. Total: "+Object.keys(names).length+". "+parsed.skipped+" registros ignorados.");
    }catch(err){if(id===generation.current)setStatus(err instanceof Error?err.message:"Não foi possível abrir a agenda. Use VCF.");}
    finally{if(id===generation.current){lock.current=false;setBusy(false);}}
  };
  const importFile=async(file:File)=>{
    if(disabledRef.current||lock.current)return;
    const id=++generation.current;lock.current=true;setBusy(true);setStatus("");
    try{
      if(!/\.vcf$/i.test(file.name)||file.size>8_000_000)throw Error("Selecione um arquivo .vcf de até 8 MB.");
      const parsed=parseContactVcf(await file.text());
      if(id!==generation.current||disabledRef.current)return;
      const n=Object.keys(parsed.names).length;
      if(!n)throw Error("Nenhum número com nome inequívoco encontrado.");
      const previous=Object.keys(loadAgenda(scope).names).length;
      if(!window.confirm((previous?"Substituir a agenda atual ("+previous+" números) por ":"Importar ")+n+" números deste arquivo? "+parsed.conflicts+" números conflitantes serão ignorados. A lista de sorteios não será alterada."))return;
      const updatedAt=new Date().toISOString();
      // Keep the existing storage key and phone entries; older versions ignore this metadata.
      localStorage.setItem(keyFor(scope),JSON.stringify({...parsed.names,_updatedAt:updatedAt}));
      setAgenda({names:parsed.names,updatedAt});changeRef.current?.(parsed.names);
      setStatus(n+" números importados. "+parsed.conflicts+" conflitos e "+parsed.skipped+" registros sem formato aproveitável ignorados.");
    }catch(err){if(id===generation.current)setStatus(err instanceof Error?err.message:"Não foi possível importar a agenda.");}
    finally{if(id===generation.current){lock.current=false;setBusy(false);}}
  };
  return <div className="rounded-xl border border-border p-3 space-y-2">
    <h3 className="font-bold text-gold">Agenda de participantes ({count} números)</h3>
    <p className="text-sm">Última atualização: {agenda.updatedAt?new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",dateStyle:"short",timeStyle:"short"}).format(new Date(agenda.updatedAt)):count?"Data não registrada (agenda anterior)":"Ainda não importada"}</p>
    <p className="text-sm">Selecione contatos diretamente no celular para acrescentar ou atualizar números, mantendo os demais. Como alternativa, importe um VCF completo (substitui a agenda anterior). Só nomes e números ficam neste aparelho até sair da conta; não são enviados à IA. Nomes iguais não unem pessoas.</p>
    {pickerAvailable?<Button variant="gold" className="w-full" disabled={disabled||busy} onClick={()=>void importDevice()}>Importar contatos do celular</Button>:<p className="text-sm">Seleção direta indisponível neste navegador. Use o arquivo VCF.</p>}
    <input ref={input} type="file" accept=".vcf,text/vcard,text/x-vcard" className="hidden" aria-label="Arquivo VCF de contatos" onChange={e=>{const file=e.target.files?.[0];e.target.value="";if(file)void importFile(file);}}/>
    <Button variant="soft" className="w-full" disabled={disabled||busy} onClick={()=>input.current?.click()}>{busy?"Lendo agenda…":count?"Atualizar agenda de participantes":"Importar agenda (.vcf)"}</Button>
    {count>0&&<Button variant="soft" className="w-full" disabled={disabled||busy} onClick={()=>{if(!window.confirm("Remover a agenda local? Os sorteios existentes não serão alterados."))return;try{localStorage.removeItem(keyFor(scope));generation.current++;setAgenda({names:{},updatedAt:null});changeRef.current?.({});setStatus("Agenda removida.");}catch{setStatus("Não foi possível remover a agenda.");}}}>Remover agenda</Button>}
    {manualManagement&&<ManualAgendaManager names={agenda.names} disabled={disabled||busy} readLatest={()=>loadAgenda(scope).names} persist={names=>{if(disabledRef.current||lock.current)throw Error("Agenda ocupada. Tente novamente.");const updatedAt=new Date().toISOString();localStorage.setItem(keyFor(scope),JSON.stringify({...names,_updatedAt:updatedAt}));setAgenda({names,updatedAt});changeRef.current?.(names);setStatus("");}}/>}
    {status&&<p role="status" className="text-sm">{status}</p>}
  </div>;
}
