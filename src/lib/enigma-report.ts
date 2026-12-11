import { isOrganizerName, promotionEvidenceBlock, boundaryAdmissionValid, type Person, type Result } from "./enigma-conference";
import { addNames, nameKey, MAX_NAMES, type Draw } from "./roleta";

export const reportLabels = { correct:"Classificados", wrong:"Respostas erradas", repeat:"Repetiram (informativo)", violation:"Exclusão/edição confirmada", unverifiable:"Sem resposta verificável", outside:"Fora do horário", review:"Pendências" } as const;
export function hasConfirmedRepetition(p:Person):boolean {
  return p.evidence.filter(e=>(e.timing==="inside"&&(e.kind==="correct"||e.kind==="wrong"))||(e.timing==="boundary"&&p.boundaryAdmission?.includes(e.message.id)&&(e.boundaryKind==="correct"||e.boundaryKind==="wrong"))).length>1;
}
export const repeatedParticipants=(result:Result)=>result.people.filter(hasConfirmedRepetition).length;
export const possibleRepeatedParticipants=(result:Result)=>result.people.filter(p=>!hasConfirmedRepetition(p)&&p.boundaryAdmission===undefined&&p.evidence.filter(e=>(e.timing==="inside"&&(e.kind==="correct"||e.kind==="wrong"))||(e.timing==="boundary"&&(e.boundaryKind==="correct"||e.boundaryKind==="wrong"))).length>1).length;
const shownCount=(result:Result,k:keyof typeof reportLabels)=>k==="repeat"?repeatedParticipants(result):result.counts[k];
export interface ConferenceReport { date:string; start:string; end:string; correct:string; result:Result; }
// A preliminary report is never represented as the final result.
export function reportAllowed(result:Result):boolean{
  if(result.issues.length || result.ready !== (result.counts.review===0) || Object.values(result.counts).reduce((a,b)=>a+b,0)!==result.people.length || result.counts.correct>MAX_NAMES)return false;
  if(result.people.some(p=>!boundaryAdmissionValid(p)))return false;
  if(result.people.some(p=>p.category==="correct"&&(isOrganizerName(p.label)||p.evidence.some(e=>isOrganizerName(e.message.author))||!!promotionEvidenceBlock(p))))return false;
  const keys=new Set(result.people.map(p=>p.key));
  return keys.size===result.people.length && Object.keys(reportLabels).every(k=>result.counts[k as keyof typeof reportLabels]===result.people.filter(p=>p.category===k).length);
}
export function safeTransferAllowed(result:Result):boolean{
  return reportAllowed(result) && result.counts.correct>0 && result.counts.correct<=MAX_NAMES &&
    !result.people.some(p=>p.category==="correct"&&!!promotionEvidenceBlock(p)) &&
    !result.people.some(p=>p.category==="review" && /identidade|identificaç|homônim|rótulo/i.test(p.reason));
}
export function reportText(r:ConferenceReport){
  if(!reportAllowed(r.result))throw Error("Conferência incompleta ou inconsistente.");
  return [r.result.ready?"ENIGMA PREMIADO — Resultado da conferência":"ENIGMA PREMIADO — Resultado preliminar (pendências fora da lista)", "Coletividade Jacarezinho PR", "Data: "+r.date.split("-").reverse().join("/"), "Resposta correta: "+r.correct, "Período: "+r.start+"–"+r.end, ...Object.entries(reportLabels).map(([k,label])=>label+": "+shownCount(r.result,k as keyof typeof reportLabels)), "Repetições possíveis no limite, sem confirmação: "+possibleRepeatedParticipants(r.result),"Repetição é informativa e não se soma ao total.","Total de identificadores conferidos: "+r.result.people.length].join("\n");
}
export function transferPlan(draw:Pick<Draw,"names"|"pendingRemoval">,result:Result){
  if(!safeTransferAllowed(result) || draw.pendingRemoval)throw Error("Conferência ou retirada de ganhador pendente.");
  const names=result.people.filter(p=>p.category==="correct").map(p=>p.label);
  if(!names.length)throw Error("Nenhum classificado.");
  if(new Set(names.map(nameKey)).size!==names.length||names.some(n=>!nameKey(n)))throw Error("Há nomes iguais ou inválidos. Confirme identificações distintas.");
  // A new conference must not mix with an old or partially filled list.
  if (draw.names.length) {
    const existing = new Set(draw.names.map(nameKey));
    if (draw.names.length === names.length && existing.size === names.length && names.every(n => existing.has(nameKey(n))))
      return {names:[...draw.names],added:0,duplicates:names.length,existing:draw.names.length};
    throw Error("A lista atual já contém nomes. Selecione um sorteio vazio para não misturar participantes.");
  }
  const added=addNames(draw.names,names,false);
  if(added.overLimit || added.names.length>MAX_NAMES)throw Error("Limite da roleta excedido. Nenhum nome será importado.");
  if(added.added!==names.length || added.duplicates!==0)throw Error("Não foi possível conferir todos os nomes.");
  return {names:added.names,added:added.added,duplicates:added.duplicates,existing:draw.names.length};
}
export async function reportImage(r:ConferenceReport):Promise<Blob[]>{
  reportText(r);
  const canvas=document.createElement("canvas");canvas.width=1080;canvas.height=1920;
  const ctx=canvas.getContext("2d");if(!ctx)throw Error("Canvas indisponível.");
  ctx.fillStyle="#241740";ctx.fillRect(0,0,1080,1920);
  ctx.strokeStyle="#c8a34a";ctx.lineWidth=5;ctx.strokeRect(32,32,1016,1856);
  const center=(s:string,y:number,size:number,color="#fff")=>{ctx.fillStyle=color;ctx.font="bold "+size+"px system-ui,sans-serif";ctx.textAlign="center";ctx.fillText(s,540,y,950);};
  center("ENIGMA PREMIADO",145,76,"#ffcf50");center(r.result.ready?"Resultado da conferência":"PRELIMINAR — pendências fora da lista",220,48);center(r.date.split("-").reverse().join("/")+" · "+r.start+" às "+r.end,305,43);
  center("Resposta correta",410,48);center(r.correct,520,94,"#ffcf50");
  Object.entries(reportLabels).forEach(([k,label],i)=>{
    const y=610+i*144;ctx.fillStyle="#37254f";ctx.fillRect(75,y,930,130);
    ctx.font="bold 43px system-ui,sans-serif";ctx.textAlign="left";ctx.fillStyle="#fff";ctx.fillText(label,105,y+80,720);
    ctx.textAlign="right";ctx.fillStyle=k==="correct"?"#75dfa6":"#ffcf50";ctx.font="bold 64px system-ui,sans-serif";ctx.fillText(String(shownCount(r.result,k as keyof typeof reportLabels)),975,y+86);
  });
  center("Total de identificadores: "+r.result.people.length,1655,42);
  center("Possíveis repetições no limite: "+possibleRepeatedParticipants(r.result),1700,29);
  center("Repetição não se soma ao total",1740,29);
  center("COLETIVIDADE JACAREZINHO PR",1790,45,"#ffcf50");
  const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error("Imagem indisponível.")),"image/png"));
  return [blob];
}
