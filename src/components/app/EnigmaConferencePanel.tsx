import { prepareFiscalBatch, verifiedInterpretations, type FiscalItem } from "@/lib/enigma-fiscal-ai";
import type { FiscalGatewayResult } from "@/lib/enigma-fiscal-gateway.server";
import { useEffect, useRef, useState } from "react";
import { receiveSharedChat, sharedToken } from "@/lib/direct-import";
import { ParticipantAgenda, loadAgenda, readAgendaForWrite, persistParticipantAgenda } from "@/components/app/ParticipantAgenda";
import { manualEntry, saveManualContact } from "@/lib/participant-agenda-manual";
import { reportText, reportAllowed, safeTransferAllowed, repeatedParticipants, hasConfirmedRepetition, possibleRepeatedParticipants, type ConferenceReport } from "@/lib/enigma-report";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { analyze, parseChat, readChatFile, review, identity, isOrganizerName, boundaryMessages, type Rules, type Result, type Category, type Person } from "@/lib/enigma-conference";

const labels: Record<Category,string> = {correct:"Classificados",wrong:"Resposta errada",repeat:"Repetiram (informativo)",violation:"Exclusão ou edição confirmada",unverifiable:"Sem resposta verificável",outside:"Fora do horário",review:"Para conferir"};
const categories = Object.keys(labels) as Category[];
const today = () => new Intl.DateTimeFormat("en-CA",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
const dates = (d:string) => d.split("-").reverse().join("/");
const demo = (d:string) => [
  "18:59 - Organizador: Boa noite","19:01 - Ana Exemplo: B","19:02 - Bruno Exemplo: A","19:03 - Carla Exemplo: B","19:04 - Carla Exemplo: B","19:05 - +55 43 90000-0001: B","19:06 - Davi Exemplo: B ou C","19:07 - Eva Exemplo: Esta mensagem foi apagada","19:30 - Organizador: Obrigado"
].map(x=>dates(d)+" "+x).join("\n");
const stamp = (at:number|null) => at===null?"—":new Intl.DateTimeFormat("pt-BR",{timeZone:"UTC",dateStyle:"short",timeStyle:"short"}).format(at);
const selectClass="min-h-12 w-full rounded-xl border border-border bg-field p-2 text-base";
const split = (v:string) => v.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
type AliasMap=Record<string,string>;
const aliasKey=(scope:string)=>"roleta-coletividade:ep-c-alias:"+scope;
const consentKey=(scope:string)=>"roleta-coletividade:ep-c-ai-consent:"+scope;
function readConsent(scope:string){try{return localStorage.getItem(consentKey(scope))==="EP-C-2.1";}catch{return false;}}
function saveConsent(scope:string,enabled:boolean){try{if(enabled)localStorage.setItem(consentKey(scope),"EP-C-2.1");else localStorage.removeItem(consentKey(scope));return true;}catch{return false;}}
function loadAliases(scope:string):AliasMap {
  try {const obj:unknown=JSON.parse(localStorage.getItem(aliasKey(scope))??"{}");
    if(!obj||typeof obj!=="object"||Array.isArray(obj))return {};
    return Object.fromEntries(Object.entries(obj).filter(([k,v])=>/^(name|phone):/.test(k)&&typeof v==="string"&&v.trim()&&v.length<=120).slice(0,1000));
  }catch{return {};}
}
function storeAliases(scope:string,aliases:AliasMap){try{localStorage.setItem(aliasKey(scope),JSON.stringify(aliases));return true;}catch{return false;}}
function PersonReview({person,onReview,onAlias,onAgenda}:{person:Person;onReview:(category:Exclude<Category,"review">,reason:string,admittedBoundaryCount?:number)=>void;onAlias:(key:string,name:string)=>void;onAgenda:(person:Person,name:string)=>void}){
  const [choice,setChoice]=useState<Exclude<Category,"review">>("wrong");
  const [reason,setReason]=useState("");
  const [name,setName]=useState("");
  const boundary=boundaryMessages(person);
  const [admission,setAdmission]=useState(person.boundaryAdmission===undefined?"":String(person.boundaryAdmission.length));
  return <details className="rounded-xl border border-border p-3">
    <summary className="cursor-pointer font-bold break-words">{person.label} — {labels[person.category]}</summary>
    <p className="mt-2 text-sm">{person.reason}</p>
    {person.evidence.map(e=><div key={e.message.id} className="mt-1 break-words text-sm text-muted-foreground">{e.message.time} · {e.timing==="outside"?"Fora do horário · ":e.timing==="boundary"?"Limite do horário · ":""}{e.message.text || "[Mensagem sem conteúdo no TXT]"}</div>)}
    <div className="mt-3 space-y-2">
      {person.promotionBlocked&&<p className="text-xs text-gold">{person.promotionBlocked}</p>}
      {boundary.length>0&&<label className="block text-sm">Mensagens confirmadas no minuto final — {person.label}<select className={selectClass} value={admission} onChange={e=>setAdmission(e.target.value)}><option value="">Confira a ordem no WhatsApp</option><option value="0">Nenhuma dentro do horário</option>{boundary.map((e,i)=><option key={e.message.id} value={String(i+1)}>{i+1===boundary.length?"Todas dentro do horário": "Somente as primeiras "+(i+1)} · até linha {e.message.id} · {e.message.text.slice(0,50)}</option>)}</select><span className="block text-xs">Confirme somente as mensagens anteriores ao encerramento, na ordem original. Não é possível pular uma tentativa.</span></label>}
      <label className="block text-sm">Decisão manual
        <select className={selectClass} value={choice} onChange={e=>setChoice(e.target.value as Exclude<Category,"review">)}>
          {categories.filter(c=>c!=="review"&&c!=="repeat"&&!(c==="correct"&&person.promotionBlocked)).map(c=><option key={c} value={c}>{labels[c]}</option>)}
        </select>
      </label>
      <Input aria-label={"Motivo de "+person.label} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Motivo observado no WhatsApp"/>
      <Button variant="soft" size="touch" disabled={!reason.trim()||(boundary.length>0&&admission==="")} onClick={()=>{onReview(choice,reason,boundary.length?Number(admission):undefined);setReason("");}}>Registrar decisão</Button>
      {person.key.startsWith("phone:")||person.key.startsWith("name:")?<div className="space-y-2">
        <label className="block text-sm">Nome confirmado para este identificador</label>
        <Input aria-label={"Nome confirmado de "+person.label} value={name} onChange={e=>setName(e.target.value)} maxLength={120}/>
        {person.key.startsWith("phone:")&&<>
          <p className="text-xs text-muted-foreground">Telefone do remetente: {person.evidence[0]?.message.author}. Confira o nome antes de salvar.</p>
          <Button variant="gold" size="touch" disabled={!name.trim()} onClick={()=>onAgenda(person,name.trim())}>Salvar contato na agenda</Button>
          <p className="text-xs">Use a agenda para cadastrar ou corrigir este número. A identificação antiga abaixo é destinada a vincular origens da mesma pessoa.</p>
        </>}
        <Button variant="soft" size="touch" disabled={!name.trim()} onClick={()=>onAlias(person.key,name.trim())}>Salvar identificação neste aparelho</Button>
      </div>:null}
    </div>
  </details>;
}
export function EnigmaConferencePanel({scope="laboratorio",onClose,onReport,onTransfer,consultAi}:{scope?:string;consultAi?:(items:FiscalItem[])=>Promise<FiscalGatewayResult>;onClose:()=>void;onReport?:(r:ConferenceReport)=>void;onTransfer?:(r:ConferenceReport)=>void}){
  const [date,setDate]=useState(today);
  const [start,setStart]=useState("19:00"),[end,setEnd]=useState("19:30");
  const [correct,setCorrect]=useState("");
  const [raw,setRaw]=useState("");
  const [isDemo,setIsDemo]=useState(false);
  const [fileName,setFileName]=useState("");
  const [alternatives,setAlternatives]=useState(""),[accepted,setAccepted]=useState("");
  const [endMinute,setEndMinute]=useState<NonNullable<Rules["endMinute"]>>("review");
  const [context,setContext]=useState(5);
  const [ambiguous,setAmbiguous]=useState("");
  const [aliases,setAliases]=useState<AliasMap>(()=>loadAliases(scope));
  const [adminPhones,setAdminPhones]=useState(()=>Object.entries(loadAliases(scope)).filter(([k,v])=>k.startsWith("phone:55")&&v==="Administrador da Coletividade").map(([k])=>k.slice(8)).join("\n"));
  const [contacts,setContacts]=useState<AliasMap>(()=>loadAgenda(scope).names);
  const [result,setResult]=useState<Result|null>(null);
  const [filter,setFilter]=useState<Category|"all">("review");
  const [limit,setLimit]=useState(30);
  const [error,setError]=useState("");
  const [fileBusy,setBusy]=useState(false);
  const [aiBusy,setAiBusy]=useState(false);
  const busy=fileBusy||aiBusy;
  const [aiAllowed,setAiAllowed]=useState(()=>!!consultAi&&readConsent(scope));
  const [aiStatus,setAiStatus]=useState("");
  const generation=useRef(0);
  const loadId=useRef(0);
  const fileInput=useRef<HTMLInputElement>(null);
  const [shareHash,setShareHash]=useState("");
  const pendingShare=useRef<{token:string;promise:Promise<{text:string;name:string}>}|null>(null);
  useEffect(()=>{
    const sync=()=>setShareHash(window.location.hash);
    sync();window.addEventListener("hashchange",sync);window.addEventListener("pageshow",sync);
    return ()=>{loadId.current++;window.removeEventListener("hashchange",sync);window.removeEventListener("pageshow",sync);};
  },[]);
  const invalidate=()=>{generation.current++;setAiBusy(false);setResult(null);setError("");setAiStatus("");};
  const resetRound=()=>{setCorrect("");setAlternatives("");setAccepted("");setAmbiguous("");setEndMinute("review");setContext(5);setDate(today());setStart("19:00");setEnd("19:30");};
  useEffect(()=>{
    const token=sharedToken(shareHash);
    if(!token&&shareHash!=="#wa-share-error")return;
    const id=++loadId.current;
    // Sharing in WhatsApp is the user's explicit import action. Never run analysis or save a draw here.
    generation.current++;setAiBusy(false);setResult(null);setError("");setAiStatus("");
    setRaw("");setFileName("");setIsDemo(false);resetRound();
    const clearFragment=()=>{
      if(window.location.hash===shareHash){
        window.history.replaceState(window.history.state,"",window.location.pathname+window.location.search);
      }
      setShareHash(current=>current===shareHash?"":current);
    };
    if(!token){
      setBusy(false);setError("Arquivo compartilhado inválido. Exporte sem mídia ou use a importação manual.");clearFragment();return;
    }
    setBusy(true);
    // The worker consumes a token once. Reuse the same promise if React replays the effect.
    if(pendingShare.current?.token!==token){
      pendingShare.current={token,promise:receiveSharedChat(token).then(async file=>({text:await readChatFile(file),name:file.name}))};
    }
    const promise=pendingShare.current.promise;
    void promise.then(({text,name})=>{
      if(id!==loadId.current)return;
      setRaw(text);setFileName(name);
    }).catch(err=>{
      if(id===loadId.current)setError(err instanceof Error?err.message:"Não foi possível receber a conversa.");
    }).finally(()=>{
      if(id!==loadId.current)return;
      pendingShare.current=null;setBusy(false);clearFragment();
    });
    return ()=>{if(id===loadId.current)loadId.current++;};
  },[shareHash]);
  const changeRaw=(value:string)=>{setIsDemo(false);loadId.current++;setBusy(false);setRaw(value);resetRound();invalidate();};
  const run=async()=>{
    const id=++generation.current;
    const chat=parseChat(raw);
    const rules:Rules={date,start,end,correct,alternatives:split(alternatives),acceptedAliases:split(accepted),endMinute,contextMinutes:context,ambiguousAuthors:split(ambiguous),confirmedAliases:aliases,contactNames:isDemo?{}:contacts};
    const local=analyze(chat,rules);
    setResult(local);setFilter("review");setLimit(30);setAiStatus("");
    if(!aiAllowed||!consultAi||local.issues.length||isDemo)return;
    const batch=prepareFiscalBatch(local);
    if(!batch.items.length){setAiStatus("Nenhum trecho elegível para consulta externa.");return;}
    setAiBusy(true);setAiStatus("Conferindo trechos permitidos com IA…");
    try{
      const remote=await consultAi(batch.items);
      if(id!==generation.current)return;
      if(remote.status==="verified"){
        const verifiedAnswers=verifiedInterpretations(local,batch.items,remote.suggestions);
        setResult(analyze(chat,{...rules,verifiedAnswers}));
        setAiStatus("Consulta concluída; regras locais preservadas. "+Object.keys(verifiedAnswers).length+" resposta(s) corroborada(s).");
      }else setAiStatus((remote.status==="disabled"?"IA desativada no servidor. Resultado local preservado.":remote.status==="limited"?"Limite de consultas atingido. Resultado local preservado.":"IA indisponível. Resultado local preservado.")+(remote.diagnostic&&/^[A-Z0-9-]{1,30}$/.test(remote.diagnostic)?" Código: "+remote.diagnostic:""));
    }catch{if(id===generation.current)setAiStatus("IA indisponível. Resultado local preservado. Código: CLIENT-RPC");}
    finally{if(id===generation.current)setAiBusy(false);}
  };
  const setAlias=(key:string,name:string)=>{
    if(isDemo){setError("Exemplo fictício: use um TXT real para salvar identificações.");return;}
    if(Object.entries(aliases).some(([k,v])=>k!==key&&v===name)&&!window.confirm("Este nome já identifica outra origem. Você confirma que são a mesma pessoa?"))return;
    // Explicit international aliases use a qualified key, not ambiguous legacy digits.
    const storedKey=/^phone:[1-9]\d{9,10}$/.test(key)?"phone:+"+key.slice(6):key;
    const next={...aliases,[storedKey]:name};
    setAliases(next);invalidate();
    setError(storeAliases(scope,next)?"Identificação salva. Analise novamente.":"Identificação disponível apenas nesta sessão.");
  };
  const saveAgendaIdentity=(person:Person,name:string)=>{
    if(busy||!result?.people.some(p=>p===person)||!person.key.startsWith("phone:"))return;
    if(isDemo){setError("Exemplo fictício: use um TXT real para salvar contatos.");return;}
    try{
      const author=person.evidence[0]?.message.author;
      if(!author||identity(author).key!==person.key)throw Error("Não foi possível confirmar o telefone do remetente.");
      const entry=manualEntry(name,author);
      if(isOrganizerName(entry.name))throw Error("Use o cadastro de administradores para identificar a organização.");
      const latest=readAgendaForWrite(scope).names;
      const previous=latest[entry.key];
      if(entry.key!==person.key)throw Error("Telefone informado não corresponde à identidade conferida.");
      if(previous && previous!==entry.name && !window.confirm("Alterar o nome deste telefone de "+previous+" para "+entry.name+"?"))return;
      const next=saveManualContact(latest,entry,previous?{key:entry.key,name:previous}:undefined);
      persistParticipantAgenda(scope,next);
      setContacts(next);invalidate();
      setError("Contato salvo na agenda. Analise novamente para conferir a identificação.");
    }catch(err){setError(err instanceof Error?err.message:"Não foi possível salvar o contato na agenda.");}
  };
  const saveAdmins=()=>{
    const values=split(adminPhones);
    const phones=values.map(v=>v.replace(/\D/g,"")).map(v=>/^55\d{10,11}$/.test(v)?v.slice(2):v);
    if(values.some(v=>!/^\+?[\d ().-]+$/.test(v))||phones.some(v=>!/^\d{10,11}$/.test(v))){setError("Informe um telefone com DDD por linha, com ou sem +55.");return;}
    const next=Object.fromEntries(Object.entries(aliases).filter(([,v])=>v!=="Administrador da Coletividade"));
    for(const phone of phones){const key="phone:55"+phone;if(next[key]&&!isOrganizerName(next[key]!)&&!window.confirm("Este telefone tem uma identificação de participante. Confirma que pertence à administração?"))return;next[key]="Administrador da Coletividade";}
    setAliases(next);invalidate();
    setError(storeAliases(scope,next)?"Administradores salvos neste aparelho. Analise novamente.":"Administradores disponíveis somente nesta sessão.");
  };
  const report=result && reportAllowed(result) && !busy ? {date,start,end,correct,result}:null;
  const shown=result?.people.filter(p=>filter==="all"||(filter==="repeat"?hasConfirmedRepetition(p):p.category===filter))??[];
  return <section className="space-y-4 pb-4" aria-label="Conferência inteligente">
    <details className="rounded-2xl border border-border p-3">
      <summary className="cursor-pointer font-bold text-gold">Como usar — passo a passo</summary>
      <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
        <li>Após encerrar o enigma, abra o grupo no WhatsApp. Toque em ⋮, Mais, Exportar conversa, Sem mídia.</li>
        <li>Escolha Roleta Coletividade no menu de compartilhamento, se disponível. A conversa será carregada automaticamente, sem outro botão de importação. Caso contrário, salve o TXT ou ZIP e selecione abaixo. Não precisa descompactar. Se preferir, cole o texto. A exportação pode incluir outros dias.</li>
        <li>Informe a resposta correta. A data de hoje e o horário 19h–19h30 já vêm preenchidos; ajuste apenas se a rodada for diferente.</li>
        <li>Toque em Analisar automaticamente. O sistema confere as regras objetivas. Somente casos sem prova suficiente exigem intervenção.</li>
        <li>Mensagens apagadas ou editadas sem vestígio não são detectáveis. Confira diretamente no grupo.</li>
      </ol>
      <p className="mt-2 text-xs">A conversa fica em memória, não vai à nuvem. O compartilhamento direto expira após 90 segundos. Fechar a tela descarta a análise. Somente identificações confirmadas podem ficar neste aparelho, até sair da conta.</p>
    </details>
    <div className="space-y-2 rounded-2xl border border-border p-3">
      <h3 className="font-bold text-gold">1. Importar conversa (TXT ou ZIP)</h3>
      {fileBusy&&sharedToken(shareHash)&&<p role="status" className="text-sm text-gold">Recebendo conversa do WhatsApp automaticamente…</p>}
      <p className="text-sm">WhatsApp → Exportar conversa → Sem mídia → Roleta Coletividade (app instalado). A conversa é carregada automaticamente.</p>
        <input ref={fileInput} className="hidden" type="file" accept=".txt,.zip,text/plain,application/zip,application/x-zip-compressed" aria-label="Arquivo TXT ou ZIP do WhatsApp" onChange={async e=>{
          const file=e.target.files?.[0];e.target.value="";if(!file)return;
          const id=++loadId.current;setBusy(true);setIsDemo(false);invalidate();setRaw("");setFileName("");resetRound();
          try{const text=await readChatFile(file);if(id!==loadId.current)return;setRaw(text);setFileName(file.name);
          }catch(err){if(id===loadId.current)setError(err instanceof Error?err.message:"Não foi possível ler o arquivo.");}
          finally{if(id===loadId.current)setBusy(false);}
        }}/>
      <Button variant="soft" size="touch" className="w-full" disabled={busy} onClick={()=>fileInput.current?.click()}>{busy?"Lendo arquivo…":fileName?"Trocar arquivo":"Escolher arquivo do WhatsApp"}</Button>
      {fileName&&<p role="status" className="break-all text-sm text-gold">Arquivo carregado: {fileName}</p>}
      <details><summary className="cursor-pointer">Colar conversa manualmente</summary>
        <Textarea disabled={fileBusy} aria-label="Texto da conversa" value={raw} onChange={e=>{const wasDemo=isDemo;setFileName(wasDemo?"Exemplo fictício":"");changeRaw(e.target.value);if(wasDemo)setIsDemo(true);}} className="mt-2 h-28" maxLength={8000000}/>
      </details>
      {isDemo&&<Button variant="soft" size="touch" className="w-full" onClick={()=>{changeRaw("");setFileName("");}}>Limpar exemplo e usar conversa real</Button>}
      <Button variant="soft" size="touch" className="w-full" disabled={fileBusy} onClick={()=>{changeRaw(demo(today()));setIsDemo(true);setFileName("Exemplo fictício");setCorrect("B");setStart("19:00");setEnd("19:30");}}>Experimentar com exemplo fictício</Button>
    </div>
    <div className="space-y-2 rounded-2xl border border-border p-3">
      <h3 className="font-bold text-gold">2. Resposta e período</h3>
      <label className="block">Resposta correta<Input value={correct} onChange={e=>{setCorrect(e.target.value);invalidate();}} placeholder="B, 4 ou palavra"/></label>
      <p className="text-sm text-muted-foreground">Período: {dates(date)} · {start} às {end}</p>
      <label className="block">Data<Input type="date" value={date} onChange={e=>{setDate(e.target.value);invalidate();}}/></label>
      <div className="grid grid-cols-2 gap-2">
        <label>Início<Input type="time" value={start} onChange={e=>{setStart(e.target.value);invalidate();}}/></label>
        <label>Encerramento<Input type="time" value={end} onChange={e=>{setEnd(e.target.value);invalidate();}}/></label>
      </div>
      <details className="space-y-2"><summary className="cursor-pointer">Opções avançadas (se necessário)</summary>
        <label className="block">Outras alternativas válidas, uma por linha<Textarea value={alternatives} onChange={e=>{setAlternatives(e.target.value);invalidate();}}/></label>
        <label className="block">Variações aceitas da resposta correta<Textarea value={accepted} onChange={e=>{setAccepted(e.target.value);invalidate();}}/></label>
        <label className="block">Minuto de encerramento sem segundos<select className={selectClass} value={endMinute} onChange={e=>{setEndMinute(e.target.value as NonNullable<Rules["endMinute"]>);invalidate();}}><option value="review">Conferir manualmente</option><option value="include">Aceitar minuto final</option><option value="exclude">Excluir minuto final</option></select></label>
        <label className="block">Minutos para detectar palpites antes/depois (0–60)<Input type="number" min={0} max={60} value={context} onChange={e=>{setContext(Number(e.target.value));invalidate();}}/></label>
        <label className="block">Autores com identidade ambígua, um por linha<Textarea value={ambiguous} onChange={e=>{setAmbiguous(e.target.value);invalidate();}}/></label>
      </details>
      <details className="rounded-xl border border-border p-2"><summary className="cursor-pointer font-bold">Administradores do grupo (configurar uma vez)</summary>
        <p className="text-xs">Mônica Hazama e Rafael Atencia são excluídos da conferência por nome. Cadastre seus telefones completos para reconhecer também exportações por número. As exclusões de anúncios pela administração não são respostas.</p>
        <label className="block text-sm">Telefones dos administradores, um por linha<Textarea value={adminPhones} onChange={e=>setAdminPhones(e.target.value)} placeholder="DDD + telefone" /></label>
        <Button variant="soft" disabled={busy||isDemo} onClick={saveAdmins}>Salvar administradores neste aparelho</Button>
      </details>
      {consultAi && <details className="rounded-xl border border-border p-2"><summary className="cursor-pointer text-sm">Fiscal de IA — {aiAllowed?"consulta automática autorizada":"autorizar uma vez"}</summary><label className="flex gap-2 text-sm"><input type="checkbox" checked={aiAllowed} onChange={e=>{const enabled=e.target.checked;setAiAllowed(enabled);const saved=saveConsent(scope,enabled);invalidate();if(!saved)setError("Não foi possível salvar a preferência neste aparelho. Verifique o armazenamento antes da próxima análise.");}}/>Permitir consulta automática de trechos curtos sem identificação à IA Lovable, quando disponível no servidor. A escolha fica neste aparelho até ser desmarcada ou sair da conta.</label><p className="text-xs">Não envia nomes, telefones ou o histórico. A consulta pode consumir créditos de processamento. Sem autorização, a análise é local.</p></details>}
      <Button variant="gold" size="xl" className="w-full" disabled={busy||!raw.trim()||!correct.trim()||!date||!start||!end} onClick={()=>void run()}>{busy?"Analisando…":"Analisar automaticamente"}</Button>
      {aiStatus&&<p role="status" className="text-sm">{aiStatus}</p>}
      {error&&<p role="status" className="text-sm text-gold">{error}</p>}
    </div>
    {result&&<div className="space-y-3 rounded-2xl border border-border p-3">
      <h3 className="font-bold text-gold">3. Conferir resultado</h3>
      <p className="break-all text-xs">Arquivo analisado: {fileName||"Conversa colada manualmente"}</p>
      <p className="text-xs">Rodada analisada: {dates(date)} · {start} às {end} · resposta: {correct}</p>
      <p className="text-xs">Histórico lido: {stamp(result.first)} até {stamp(result.last)}</p>
      <p className="text-xs">Busca de palpites fora do horário: {context===0?"desativada":context+" min antes e depois"}.</p>
      <div className="grid grid-cols-2 gap-2">
        {categories.map(c=><button key={c} type="button" className="rounded-xl border border-border p-2 text-left" onClick={()=>{setFilter(c);setLimit(30);}} aria-pressed={filter===c}><strong className="block text-2xl text-gold">{c==="repeat"?repeatedParticipants(result):result.counts[c]}</strong><span className="text-xs">{labels[c]}</span></button>)}
      </div>
      <p className="text-xs">Vale a primeira resposta válida no horário. Identificadores com tentativas adicionais: {repeatedParticipants(result)} (informativo; não se soma ao total e não desclassifica automaticamente). Possíveis repetições no limite ainda sem confirmação: {possibleRepeatedParticipants(result)}.</p>
      <p className="text-xs">Identificadores com palpite fora do horário: {result.people.filter(p=>p.evidence.some(e=>e.timing==="outside"&&(e.kind==="correct"||e.kind==="wrong"))).length}. A categoria Fora do horário conta somente quem não tem outra classificação na rodada; os demais mantêm sua categoria principal.</p>
      {result.issues.map(i=><p key={i} role="alert" className="text-sm text-gold">{i}</p>)}
      <details className="space-y-2"><summary className="cursor-pointer font-bold">Ver participantes e evidências</summary>
      <label className="block text-sm">Exibir<select className={selectClass} value={filter} onChange={e=>{setFilter(e.target.value as Category|"all");setLimit(30);}}><option value="all">Todos</option>{categories.map(c=><option key={c} value={c}>{labels[c]}</option>)}</select></label>
      {shown.slice(0,limit).map(p=><PersonReview key={p.key} person={p} onReview={(c,r,n)=>{if(busy||!result)return;try{setResult(review(result,p.key,c,r,n));setError("");}catch(err){setError(err instanceof Error?err.message:"Revisão não permitida.");}}} onAlias={(k,n)=>{if(!busy)setAlias(k,n);}} onAgenda={saveAgendaIdentity}/>)}
      {shown.length>limit&&<Button variant="soft" onClick={()=>setLimit(x=>x+30)}>Mostrar mais</Button>}
      </details>
      <p className="text-sm">{busy?"Aguarde a análise em andamento.":!report?"Relatório e transferência bloqueados — confira os avisos e a consistência das identificações.":result.ready?"Revisão local pronta. Confira antes de compartilhar ou importar.":"Resultado preliminar — revise as pendências. Não gire antes de conferir a lista completa."}</p>
      {report && <div className="space-y-2">
        {isDemo && <p className="text-sm text-gold">Simulação fictícia: não pode ser transferida ao sorteio.</p>}
        <Button variant="soft" className="w-full" onClick={async()=>{try{await navigator.clipboard.writeText((isDemo?"SIMULAÇÃO FICTÍCIA\n":"")+reportText(report));setError("Resumo copiado.");}catch{setError("Não foi possível copiar. Use a prévia de texto.");}}}>Copiar resumo</Button>
        <details><summary>Prévia do relatório em texto</summary><pre className="whitespace-pre-wrap break-words text-sm">{isDemo?"SIMULAÇÃO FICTÍCIA\n":""}{reportText(report)}</pre></details>
        {onReport && <Button variant="gold" className="w-full" disabled={isDemo} onClick={()=>{if(window.confirm("Abrir o resumo sem importar os nomes encerra a conferência. Para importar e compartilhar em seguida, cancele e use Importar classificados. Continuar?"))onReport(report);}}>Compartilhar resumo sem importar</Button>}
        {onTransfer && <Button variant="gold" className="w-full" disabled={isDemo||!safeTransferAllowed(result)} onClick={()=>onTransfer(report)}>{result.ready?"Importar classificados e abrir resumo":"Importar somente classificados seguros"}</Button>}
      </div>}
    </div>}
    <ParticipantAgenda key={scope} scope={scope} disabled={busy} onChange={names=>{setContacts(names);invalidate();}}/>
    <details className="rounded-xl border border-border p-3"><summary className="cursor-pointer text-gold">Identificações salvas neste aparelho ({Object.keys(aliases).length})</summary>
      {Object.entries(aliases).map(([key,name])=><div key={key} className="mt-2 flex flex-wrap items-center justify-between gap-2"><span className="break-words text-sm">{name} · {key.startsWith("phone:")?"final "+key.slice(-4):key.slice(5)}</span><Button variant="soft" onClick={()=>{const next={...aliases};delete next[key];if(name==="Administrador da Coletividade"){const digits=key.slice(6);const pair=/^55\d{10,11}$/.test(digits)?"phone:"+digits.slice(2):/^\d{10,11}$/.test(digits)?"phone:55"+digits:"";if(pair&&next[pair]===name)delete next[pair];}setAliases(next);storeAliases(scope,next);setAdminPhones(Object.entries(next).filter(([k,v])=>k.startsWith("phone:55")&&v==="Administrador da Coletividade").map(([k])=>k.slice(8)).join("\n"));invalidate();}}>Excluir</Button></div>)}
    </details>
    <p className="text-xs text-muted-foreground">Fiscal local automático · {consultAi?(aiAllowed?"IA externa autorizada; disponibilidade verificada durante a análise.":"IA externa ainda não autorizada neste aparelho."):"IA externa ainda não ativada neste ambiente."} O histórico permanece no aparelho.</p>
    <Button variant="soft" size="touch" className="w-full" onClick={()=>{loadId.current++;generation.current++;onClose();}}>Fechar conferência</Button>
  </section>;
}
