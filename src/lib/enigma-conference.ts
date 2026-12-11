import { explicitCandidate, safeExcerpt } from "./enigma-fiscal-ai";
// EP-C etapa 1: motor puro, sem rede, armazenamento, IA ou acesso ao sorteio.
export const MAX_CHAT_CHARS = 8_000_000;
export const MAX_CHAT_LINES = 100_000;
export type Precision = "minute" | "second";
export interface Message {
  id: number; date: string; time: string; at: number; precision: Precision;
  author: string; text: string; ambiguousAuthorship?: boolean;
}
export interface Chat {
  messages: Message[]; first: number | null; last: number | null;
  issues: string[]; systemCount: number;
  orderConflicts?: Array<{from:number;to:number}>;
}
export type Category = "correct" | "wrong" | "repeat" | "violation" | "unverifiable" | "outside" | "review";
export interface Rules {
  date: string; start: string; end: string;
  correct: string; alternatives?: string[];
  acceptedAliases?: string[];
  // Optional bounded context, in minutes either side of the round. Default five.
  contextMinutes?: number;
  endMinute?: "review" | "include" | "exclude";
  // Organizer-confirmed distinct identifiers / collisions, never inferred by similarity.
  ambiguousAuthors?: string[];
  confirmedAliases?: Record<string, string>;
  contactNames?: Record<string,string>;
  coverageConfirmed?: boolean;
  identityConfirmed?: boolean;
  verifiedAnswers?: Record<number,string>;
  // Sugestões da IA só reinterpretam texto; cobertura, horário e exclusões ficam de fora.
  aiInterpretations?: Record<number,
    | { classification: "not_answer" }
    | { classification: "answer"; answer: string }
  >;
}
export interface Evidence { message: Message; kind: "correct" | "wrong" | "uncertain" | "deleted" | "edited" | "boundary"; timing?: "inside" | "outside" | "boundary"; boundaryKind?: Evidence["kind"]; }
export interface Person { key: string; label: string; phone: boolean; category: Category; evidence: Evidence[]; reason: string; promotionBlocked?: string; boundaryAdmission?: number[]; }
export interface Result {
  people: Person[]; counts: Record<Category, number>; issues: string[];
  ready: boolean; first: number | null; last: number | null;
}
const clean = (s: string) => s.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "").trim();
const normalized = (s: string) => clean(s).normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR").replace(/\s+/g," ");
// A apresentadora não participa, independentemente da resposta ou da IA.
export function isOrganizerName(name:string):boolean {
  return ["monica hazama","rafael atencia","administrador da coletividade"].includes(normalized(name.replace(/\p{Cf}/gu,"")).replace(/^~\s*/,""));
}
export function possibleOrganizerName(name:string):boolean {
  const n=normalized(name.replace(/\p{Cf}/gu,"")).replace(/^~\s*/,"").replace(/[.!]+$/,"").trim();
  return ["rafael","monica"].includes(n)||isOrganizerName(n);
}
const pad = (n:number) => String(n).padStart(2,"0");
function stamp(y:number,m:number,d:number,h:number,min:number,sec:number) {
  if (y<2000 || y>2099 || m<1 || m>12 || d<1 || d>31 || h<0 || h>23 || min<0 || min>59 || sec<0 || sec>59) return null;
  const t=Date.UTC(y,m-1,d,h,min,sec);
  const check=new Date(t);
  return check.getUTCDate()===d && check.getUTCMonth()===m-1 ? t : null;
}
function configStamp(date:string,time:string) {
  const d=/^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t=/^(\d{2}):(\d{2})$/.exec(time);
  if(!d || !t) return null;
  return stamp(+d[1]!,+d[2]!,+d[3]!,+t[1]!,+t[2]!,0);
}
// Android pt-BR and iOS bracketed day/month/year. Explicit DMY, 24h or AM/PM.
const header=/^(?:\[(\d{1,2})[\/.](\d{1,2})[\/.](\d{2}|\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?\]\s*|(\d{1,2})[\/.](\d{1,2})[\/.](\d{2}|\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?\s+[-–]\s+)(.*)$/i;
const system=/^(?:as mensagens e as chamadas|messages and calls|voc[eê] (?:entrou|saiu|adicionou|alterou)|.+ (?:entrou no grupo|saiu do grupo|adicionou .+|mudou (?:a imagem|o nome)|alterou (?:a imagem|o nome)))[.!]?$/i;
// Locale-specific exports use explicit Portuguese day periods rather than AM/PM.
const ptHeader=/^(\d{1,2}[\/.]\d{1,2}[\/.](?:\d{2}|\d{4}),?\s+)(\d{1,2}):(\d{2})(?::(\d{2}))?\s+(da manhã|da madrugada|da tarde|da noite|meio-dia|meia-noite)\s+([-–]\s+.*)$/i;
function normalizePtHeader(line:string):string {
 const m=ptHeader.exec(line);
 if(!m)return line;
 const hour=Number(m[2]),period=normalized(m[5]!);
 if(hour<1||hour>12)return line;
 if((period==="meio-dia"||period==="meia-noite")&&(hour!==12||m[3]!=="00"||(m[4]&&m[4]!=="00")))return line;
 const pm=["da tarde","da noite","meio-dia"].includes(period);
 return m[1]+pad(hour%12+(pm?12:0))+":"+m[3]+(m[4]?":"+m[4]:"")+" "+m[6];
}
function isGroupNotice(body:string):boolean {
 const b=normalized(body);
 return system.test(body)||/^(?:as mensagens e ligacoes sao protegidas\b|voce criou este grupo\b|todos os membros podem convidar\b|agora somente admins podem editar\b)/.test(b)||
 /^[^:\n]+ (?:entrou usando o link do grupo|deseja entrar no grupo|foi adicionado\(a\)|foram adicionados\(as\)|saiu|fixou uma mensagem|mudou de numero de telefone(?:\..*)?|(?:ativou|desativou) as mensagens temporarias(?:\..*)?|atualizou a duracao das mensagens temporarias(?:\..*)?)[.!]?$/.test(b)||
 /^[^:\n]+ (?:pediu para adicionar|adicionou|removeu) [^:\n]+[.!]?$/.test(b)||
 /^[^:\n]+ mudou (?:a descricao|a imagem|o nome) do grupo(?:\..*)?$/.test(b);
}
export function parseChat(raw:string): Chat {
  const chat:Chat={messages:[],first:null,last:null,issues:[],systemCount:0,orderConflicts:[]};
  if(raw.includes("\uFFFD") || raw.includes("\u0000")){chat.issues.push("Codificação do TXT inválida ou não reconhecida.");return chat;}
  if(raw.length>MAX_CHAT_CHARS){chat.issues.push("Arquivo excede o limite local de 8 milhões de caracteres.");return chat;}
  const lines=raw.replace(/\r\n?/g,"\n").split("\n");
  if(lines.length>MAX_CHAT_LINES){chat.issues.push("Arquivo excede o limite de linhas.");return chat;}
  let previous:Message|undefined; let lastAt:number|null=null;
  let bad=0, orphan=0;
  for(let i=0;i<lines.length;i++){
    const line=normalizePtHeader(clean(lines[i]!));
    if(!line) continue;
    const h=header.exec(line);
    if(!h){
      // A timestamp-looking line must not silently become part of an answer.
      if(/^\[?\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}/.test(line)){bad++;previous=undefined;}
      else if(previous) previous.text+="\n"+line;
      else orphan++;
      continue;
    }
    const g=h[1]?1:8;
    const d=+h[g]!, m=+h[g+1]!, yy=h[g+2]!, y=yy.length===2?2000+Number(yy):Number(yy);
    let hour=+h[g+3]!; const min=+h[g+4]!, sec=h[g+5]===undefined?0:+h[g+5]!;
    const ap=h[g+6]?.toUpperCase();
    if(ap){if(hour<1||hour>12){bad++;previous=undefined;continue;} hour=hour%12+(ap==="PM"?12:0);}
    const at=stamp(y,m,d,hour,min,sec);
    if(at===null){bad++;previous=undefined;continue;}
    chat.first=chat.first===null?at:Math.min(chat.first,at);chat.last=chat.last===null?at:Math.max(chat.last,at);
    const body=h[15]!;
    previous=undefined;
    const colon=body.indexOf(": ");
    // Never discard a recognizable authored message as a system notice.
    if(colon<0&&!body.endsWith(":")&&isGroupNotice(body)){chat.systemCount++;continue;}
    if(colon<=0 && !body.endsWith(":")){bad++;continue;}
    const splitAt=colon>0?colon:body.length-1;
    if(lastAt!==null&&at<lastAt)chat.orderConflicts!.push({from:at,to:lastAt});
    lastAt=at;
    const author=clean(body.slice(0,splitAt));
    if(!author.replace(/\p{Cf}/gu,"").trim()||author.length>160){bad++;continue;}
    const content=clean(body.slice(splitAt+2));
    const ambiguousAuthorship=colon>0&&(isGroupNotice(body.slice(0,colon))||isGroupNotice(body)&&/\b(?:adicionou|removeu|pediu para adicionar)\b/i.test(body.slice(0,colon))||(content.includes(": ")&&!/^(?:(?:a |minha )?resposta\s*:)/i.test(content)));
    previous={id:i+1,date:y+"-"+pad(m)+"-"+pad(d),time:pad(hour)+":"+pad(min)+(h[g+5]!==undefined?":"+pad(sec):""),at,precision:h[g+5]===undefined?"minute":"second",author,text:content,...(ambiguousAuthorship?{ambiguousAuthorship:true}:{})};
    chat.messages.push(previous);
  }
  if(bad) chat.issues.push(bad+" linhas com data/formato inválido.");
  if(orphan) chat.issues.push(orphan+" linhas sem mensagem identificável.");
  if(!chat.messages.length) chat.issues.push("Nenhuma mensagem de participante reconhecida.");
  return chat;
}
export function identity(author:string): {key:string;label:string;phone:boolean} {
  const a=clean(author).replace(/\p{Cf}/gu,"").normalize("NFC").replace(/\s+/g," ").trim();
  // Only format actual phone-shaped strings; never infer missing country/area code.
  const digits=a.replace(/\D/g,"");
  if(/^\+?[\d ().-]+$/.test(a)&&digits.length>=10&&digits.length<=15)
    return {key:"phone:"+(!a.startsWith("+")&&/^[1-9]\d{9,10}$/.test(digits)?"55"+digits:digits),label:"Número final "+digits.slice(-4),phone:true};
  // Preserve case and accents of author to avoid joining similar names.
  return {key:"name:"+a,label:a,phone:false};
}
const ignored=/^(?:obrigad[oa](?: pessoal)?|valeu|boa sorte(?: a todos)?|boa noite|bom dia|boa tarde|parabens|kkkk+|ok)[.!]*$/;
const mediaMarker=/^(?:<midia oculta>|<media omitted>|arquivo de midia oculto|imagem ocultada|figurinha omitida|video omitido|audio omitido|documento omitido)[.!]*$/;
function answerForm(s:string) {
  return normalized(s).replace(/^(?:(?:a |minha )?resposta\s*(?:[:=-]|e\b)\s*|(?:letra|alternativa|opcao|numero)\s+)/,"").replace(/[.!]$/,"").trim();
}
// Usada para conferir se a IA preservou a resposta inteira, sem escolher parte do texto.
export const answerFormForAi = (s:string) => answerForm(s);
function classifyText(text:string, correct:Set<string>, options:Set<string>): Evidence["kind"] | null {
  const s=normalized(text);
  if(/^(?:<)?(?:esta mensagem foi apagada|mensagem apagada|this message was deleted|voce apagou esta mensagem)(?:>)?[.!]?$/.test(s))return "deleted";
  if(/(?:<mensagem editada>|<this message was edited>|\(mensagem editada\))\s*$/.test(s))return "edited";
  if(!s)return "uncertain";
  if(mediaMarker.test(s))return null;
  // Explicit answer/alternative wins over generic conversational ignore words, not deletion or moderation markers.
  // Explicit moderation notices describe removal by an admin, not an answer attempt.
  if(/^(?:<)?(?:mensagem apagada (?:por|pelo|pela) (?:um |uma |o |a )?(?:admin(?:istrador(?:a)?)?|monica hazama|rafael(?: atencia)?)(?:\b.*)?|this message was deleted by an admin)(?:>)?[.!]?$/.test(s))return null;
  const a=answerForm(s);
  if(correct.has(a))return "correct";
  if(options.has(a)||/^[a-z]$|^\d+$/.test(a))return "wrong";
  if(ignored.test(s))return null;
  return "uncertain";
}
function classifyWithAi(text:string, messageId:number, correct:Set<string>, options:Set<string>, rules:Rules): Evidence["kind"] | null {
  const local=classifyText(text,correct,options);
  // Neither external interpretation nor a missing transcript may override hard local evidence.
  if(local!=="uncertain"||!text.trim())return local;
  const interpretation=rules.aiInterpretations?.[messageId];
  if(interpretation?.classification==="not_answer")return local;
  if(interpretation?.classification==="answer"){
    const a=answerForm(interpretation.answer);
    if(a!==answerForm(text))return "uncertain";
    if(correct.has(a))return "correct";
    if(options.has(a)||/^[a-z]$|^\d+$/.test(a))return "wrong";
    return "uncertain";
  }
  return local;
}
// Read old local phone keys without changing persisted data. Conflicting labels require review.
function indexedLabels(source:Record<string,string>|undefined, legacyAliases=false){
 const labels=new Map<string,string>(), conflicts=new Set<string>(), admins=new Set<string>();
 const entries=Object.entries(source??{});
 const put=(key:string,value:string)=>{
   const previous=labels.get(key);
   if(previous!==undefined&&previous!==value)conflicts.add(key);
   else labels.set(key,value);
   if(isOrganizerName(value))admins.add(key);
 };
 for(const [key,value] of entries){
   if(key.startsWith("name:")){put(identity(key.slice(5)).key,value);continue;}
   if(!key.startsWith("phone:"))continue;
   const digits=key.slice(6);
   // Agenda keys are already international digits, including countries with
   // 10–11 digit numbers. Never infer another country for stored contacts.
   if(!legacyAliases||digits.startsWith("+")||!/^[1-9]\d{9,10}$/.test(digits)){put("phone:"+digits.replace(/^\+/,""),value);continue;}
   // Old aliases stored bare local digits. A matching full BR pair confirms
   // the national association; a lone/contradictory key requires correction.
   const full="phone:55"+digits, paired=source?.[full];
   if(paired===value)continue;
   conflicts.add(full);conflicts.add(key);
 }
 return {labels,conflicts,admins};
}
// A manual cutoff is a prefix of the original ordered boundary messages.
export function boundaryMessages(person:Pick<Person,"evidence">):Evidence[] {
  return person.evidence.filter(e=>e.timing==="boundary").sort((a,b)=>a.message.id-b.message.id);
}
export function boundaryAdmissionValid(person:Pick<Person,"evidence"|"boundaryAdmission">):boolean {
  const admitted=person.boundaryAdmission;
  if(admitted===undefined)return true;
  const boundary=boundaryMessages(person);
  return Array.isArray(admitted)&&admitted.length<=boundary.length&&admitted.every((id,i)=>id===boundary[i]?.message.id);
}
export function reviewEvidence(person:Pick<Person,"evidence"|"boundaryAdmission">):Evidence[] {
  return person.evidence.filter(e=>e.timing==="inside"||(e.timing==="boundary"&&(person.boundaryAdmission===undefined||person.boundaryAdmission.includes(e.message.id))));
}
// Conservatively evaluate the entire ordered evidence, including the original
// kind of an uncertain final-minute message. Admission at the closing boundary
// is a prefix of that minute, never permission to select a later answer.
export function promotionEvidenceBlock(person:Pick<Person,"evidence"|"promotionBlocked"|"boundaryAdmission">):string|undefined {
  if(!boundaryAdmissionValid(person))return "Decisão de horário incompatível com a ordem original das mensagens.";
  if(person.promotionBlocked)return person.promotionBlocked;
  const eligible=person.evidence.filter(e=>e.timing==="inside"||e.timing==="boundary");
  const kind=(e:Evidence)=>e.kind==="boundary"?e.boundaryKind:e.kind;
  const attempts=eligible.filter(e=>kind(e)==="correct"||kind(e)==="wrong").sort((a,b)=>a.message.id-b.message.id);
  const first=attempts[0];
  if(first&&kind(first)==="wrong")return "Primeira resposta identificável incorreta; uma tentativa posterior não pode substituí-la.";
  if(first?.timing==="boundary"&&attempts.some(e=>e.timing==="inside"&&kind(e)==="wrong"&&e.message.at===first.message.at))return "Ordem entre minuto sem segundos e resposta com segundos exatos inconclusiva.";
  if(!reviewEvidence(person).length)return "Não há resposta dentro do horário confirmado.";
  return undefined;
}
export function analyze(chat:Chat, rules:Rules): Result {
  const issues=[...chat.issues];
  const counts:Record<Category,number>={correct:0,wrong:0,repeat:0,violation:0,unverifiable:0,outside:0,review:0};
  const start=configStamp(rules.date,rules.start),end=configStamp(rules.date,rules.end);
  const correct=new Set([rules.correct,...(rules.acceptedAliases??[])].map(answerForm).filter(Boolean));
  const options=new Set((rules.alternatives??[]).map(answerForm).filter(Boolean));
  const finish=(people:Person[]):Result=>({people,counts,issues,ready:issues.length===0&&counts.review===0&&counts.correct<=200,first:chat.first,last:chat.last});
  if(start===null||end===null||end<=start||!answerForm(rules.correct)||correct.size===0){issues.push("Informe data, intervalo e resposta válidos.");return finish([]);}
  if([...correct,...options].some(x=>mediaMarker.test(x))){issues.push("Marcador de mídia não pode ser usado como gabarito ou alternativa; informe uma resposta textual inequívoca.");return finish([]);}
  const context=rules.contextMinutes??5;
  if(!Number.isInteger(context)||context<0||context>60){issues.push("Contexto deve estar entre 0 e 60 minutos.");return finish([]);}
  if(chat.first===null||chat.last===null||chat.first>start||chat.last<end){
    const describe=(at:number|null)=>at===null?"sem horário reconhecido":new Date(at).toISOString().slice(0,16).replace("T"," ");
    if(chat.first===null||chat.first>start)issues.push("Histórico sem cobertura do início: primeiro registro "+describe(chat.first)+"; início configurado "+describe(start)+".");
    if(chat.last===null||chat.last<end)issues.push("Histórico sem cobertura do encerramento: último registro "+describe(chat.last)+"; fim configurado "+describe(end)+". Exporte novamente após o encerramento.");
  }
  if(chat.orderConflicts?.some(c=>c.from<=end+Math.max(context*60000,59999)&&c.to>=start-context*60000))issues.push("Ordem de horários inconsistente no período da rodada; confira o arquivo.");
  // Identidades textuais não são prova de identidade única. Só conflitos observáveis são sinalizados.
  const ambiguous=new Set((rules.ambiguousAuthors??[]).flatMap(v=>[v,identity(v).key]));
  const aliasIndex=indexedLabels(rules.confirmedAliases,true), contactIndex=indexedLabels(rules.contactNames);
  const groups=new Map<string,{person:Person;inside:Evidence[];outside:Evidence[];ambiguous:boolean}>();
  for(const m of chat.messages){
    if(m.date!==rules.date||m.at<start-context*60000||m.at>end+Math.max(context*60000,59999))continue;
    if(m.ambiguousAuthorship){issues.push("Autoria ambígua na linha "+m.id+"; confira o delimitador e o remetente no WhatsApp antes de transferir.");continue;}
    let kind=classifyWithAi(m.text,m.id,correct,options,rules);
    const suggested=rules.verifiedAnswers?.[m.id];
    if(kind==="uncertain"&&suggested&&explicitCandidate(safeExcerpt(m.text)??"")===suggested)kind=correct.has(suggested)?"correct":"wrong";
    if(!kind)continue;
    // Nearby ordinary chat or missing media is not proof of a late answer.
    if((m.at<start||m.at>end||(m.at===end&&m.precision==="minute"&&rules.endMinute==="exclude"))&&kind!=="correct"&&kind!=="wrong")continue;
    const raw=identity(m.author);
    const aliasLabel=aliasIndex.labels.get(raw.key), contactLabel=contactIndex.labels.get(raw.key);
    const conflict=aliasIndex.conflicts.has(raw.key)||contactIndex.conflicts.has(raw.key)||!!(aliasLabel&&contactLabel&&isOrganizerName(aliasLabel)!==isOrganizerName(contactLabel)&&(isOrganizerName(aliasLabel)||isOrganizerName(contactLabel)));
    const alias=conflict?undefined:aliasIndex.labels.get(raw.key);
    const contact=raw.phone&&!conflict?contactIndex.labels.get(raw.key):undefined;
    if(!conflict&&(isOrganizerName(m.author)||aliasIndex.admins.has(raw.key)))continue;
    const possibleAdmin=possibleOrganizerName(m.author)||!!contact&&possibleOrganizerName(contact)||!!alias&&possibleOrganizerName(alias);
    const key=alias?"confirmed:"+alias:raw.key;
    const p=groups.get(key)??{person:{...raw,key,label:alias??contact??raw.label,category:"review",reason:"",evidence:[]},inside:[],outside:[],ambiguous:false};
    p.ambiguous ||= possibleAdmin||conflict||ambiguous.has(raw.key)||ambiguous.has(m.author);
    if(conflict)p.person.promotionBlocked="Conflito de identidade/administrador: corrija a identificação salva e analise novamente.";
    else if(possibleAdmin&&(isOrganizerName(p.person.label)||isOrganizerName(m.author)))p.person.promotionBlocked="Nome de administrador não confirmado: diferencie a identidade antes de classificar." ;
    const boundary=m.at===end&&m.precision==="minute"&&(rules.endMinute??"review")==="review";
    const inTime=m.at>=start&&(m.at<end||(m.at===end&&m.precision==="second")||(m.at===end&&m.precision==="minute"&&rules.endMinute==="include"));
    const ev:Evidence={message:m,kind:boundary?"boundary":kind,timing:boundary?"boundary":inTime?"inside":"outside",...(boundary?{boundaryKind:kind}:{})};
    if(boundary||inTime)p.inside.push(ev);
    else if(context>0 && m.at<=end+context*60000)p.outside.push(ev);
    groups.set(key,p);
  }
  const people:Person[]=[];
  for(const {person:p,inside,outside,ambiguous:amb} of groups.values()){
    if(!inside.length&&!outside.length)continue;
    p.evidence=[...inside,...outside].sort((a,b)=>a.message.id-b.message.id);
    const attempts=inside.filter(e=>e.kind==="correct"||e.kind==="wrong").sort((a,b)=>a.message.at-b.message.at||a.message.id-b.message.id);
    const deleted=inside.some(e=>e.kind==="deleted");
    const uncertain=inside.some(e=>["uncertain","boundary","edited"].includes(e.kind));
    // A deletion/edit marker alone is not proof it was an answer.
    // Edited message whose retained content is an explicit answer is attributable evidence.
    const confirmedEdit=inside.some(e=>e.kind==="edited"&&["correct","wrong"].includes(classifyText(e.message.text.replace(/(?:<mensagem editada>|<this message was edited>|\(mensagem editada\))\s*$/i,""),correct,options)??""));
    const boundaryEdit=inside.some(e=>e.kind==="boundary"&&e.boundaryKind==="edited"&&["correct","wrong"].includes(classifyText(e.message.text.replace(/(?:<mensagem editada>|<this message was edited>|\(mensagem editada\))\s*$/i,""),correct,options)??""));
    if(confirmedEdit||boundaryEdit)p.promotionBlocked="Resposta editada com conteúdo identificável.";
    else if(!attempts.length&&inside.length>0&&inside.every(e=>e.kind==="boundary"&&["wrong","deleted","edited"].includes(e.boundaryKind??"uncertain")))p.promotionBlocked="Nenhuma resposta correta ou ambígua verificável no limite do horário.";
    else {const block=promotionEvidenceBlock(p);if(block)p.promotionBlocked=block;}
    if(amb){p.category="review";p.reason="Identidade ambígua";}
    else if(confirmedEdit){p.category="violation";p.reason="Resposta com edição identificável";}
    else if(uncertain || (deleted && attempts.length>0)){
      p.category="review";
      const reasons:string[]=[];
      if(inside.some(e=>e.kind==="uncertain"&&!e.message.text.trim()))reasons.push("Mensagem vazia no TXT: conteúdo desconhecido");
      if(inside.some(e=>e.kind==="uncertain"&&e.message.text.trim()))reasons.push("Texto sem resposta inequívoca");
      if(inside.some(e=>e.kind==="boundary"))reasons.push("Horário de encerramento sem segundos");
      if(inside.some(e=>e.kind==="edited"))reasons.push("Edição sem resposta identificável");
      if(deleted)reasons.push("Exclusão sem conteúdo original");
      if(outside.some(e=>e.kind==="correct"||e.kind==="wrong"))reasons.push("Palpite fora do horário também registrado; não elimina a pendência anterior");
      p.reason=reasons.join("; ")||"Resposta, horário ou exclusão/edição inconclusiva";
    }
    else if(deleted){p.category="unverifiable";p.reason="Mensagem apagada sem resposta verificável; não é infração confirmada";}
    else if(attempts.length>=1){p.category=attempts[0]!.kind==="correct"?"correct":"wrong";p.reason=(p.category==="correct"?"Primeira resposta correta":"Primeira resposta incorreta")+(attempts.length>1?"; "+(attempts.length-1)+" tentativa(s) adicional(is) ignorada(s)":"");}
    else if(outside.some(e=>e.kind==="correct"||e.kind==="wrong")){p.category="outside";p.reason="Resposta identificável fora do horário";}
    else {p.category="review";p.reason="Contexto fora do horário ambíguo";}
    counts[p.category]++;people.push(p);
  }
  // Colisões observáveis de rótulos não podem virar nomes duplicados na roleta.
  const labels=new Map<string,Person[]>();
  for(const p of people){if(p.category!=="correct")continue;const key=normalized(p.label);const same=labels.get(key)??[];same.push(p);labels.set(key,same);}
  for(const same of labels.values())if(same.length>1)for(const p of same){counts.correct--;counts.review++;p.category="review";p.reason="Identificações distintas com rótulo igual; não é possível distingui-las na roleta";}
  if(counts.correct>200)issues.push("Mais de 200 classificados: transferência integral bloqueada.");
  return finish(people);
}
// Manual decision is explicit and evidence-linked; no data is written to the draw.
export function review(result:Result,key:string,category:Exclude<Category,"review">,reason:string,admittedBoundaryCount?:number):Result {
  const person=result.people.find(p=>p.key===key);
  if(!reason.trim()||!person)throw Error("Decisão precisa de participante e motivo.");
  const boundary=boundaryMessages(person);
  if(admittedBoundaryCount!==undefined&&(!Number.isInteger(admittedBoundaryCount)||admittedBoundaryCount<0||admittedBoundaryCount>boundary.length))throw Error("Confirme apenas mensagens do limite na ordem original.");
  const revised:Person=admittedBoundaryCount===undefined?person:{...person,boundaryAdmission:boundary.slice(0,admittedBoundaryCount).map(e=>e.message.id)};
  if(category==="correct"){
    const blocked=promotionEvidenceBlock(revised);
    if(blocked)throw Error("Não é possível classificar: "+blocked);
    if(!reviewEvidence(revised).some(e=>(e.kind==="correct"||e.kind==="uncertain"||(e.kind==="boundary"&&["correct","uncertain"].includes(e.boundaryKind??""))) && !!e.message.text.trim()))throw Error("Não há evidência de resposta elegível para classificar.");
  }
  const people=result.people.map(p=>p.key===key?{...revised,category,reason:"Revisão manual: "+reason.trim()}:{...p});
  const labels=new Map<string,Person[]>();
  for(const p of people){if(p.category!=="correct")continue;const k=normalized(p.label);const same=labels.get(k)??[];same.push(p);labels.set(k,same);}
  for(const same of labels.values())if(same.length>1)for(const p of same){p.category="review";p.reason="Identificações distintas com rótulo igual; não é possível distingui-las na roleta";}
  const counts:Record<Category,number>={correct:0,wrong:0,repeat:0,violation:0,unverifiable:0,outside:0,review:0};
  for(const p of people)counts[p.category]++;
  const issues=result.issues.filter(i=>i!=="Mais de 200 classificados: transferência integral bloqueada.");
  if(counts.correct>200)issues.push("Mais de 200 classificados: transferência integral bloqueada.");
  return {...result,people,counts,issues,ready:issues.length===0&&counts.review===0&&counts.correct<=200};
}

 // Import only exact phone/name pairs. Contact labels never merge identities.
export const MAX_CONTACTS=5000;
export function parseContactVcf(text:string):{names:Record<string,string>;conflicts:number;skipped:number} {
 if(text.length>8_000_000||/[\u0000\uFFFD]/.test(text))throw Error("Agenda muito grande ou com codificação inválida.");
 const lines=text.replace(/\r\n?/g,"\n").replace(/\n[ \t]/g,"").split("\n");
 const names=new Map<string,string>(), conflicts=new Set<string>();
 let card=false,fn="",phones:string[]=[],skipped=0,cards=0;
 const decode=(s:string)=>s.replace(/\\[nN]/g," ").replace(/\\([,;\\])/g,"$1").trim();
 const finish=()=>{
  cards++;const label=clean(decode(fn)).replace(/\s+/g," ");
  if(!label||label.length>120||!phones.length){skipped++;return;}
  for(const tel of phones){
   const value=tel.replace(/^tel:/i,"").trim();
   if(!/^\+?[\d ().-]+$/.test(value)){skipped++;continue;}
   const digits=value.replace(/\D/g,"");
   const full=digits.length>=12&&digits.length<=13&&digits.startsWith("55")?digits:
     !value.startsWith("+")&&/^[1-9]\d{9,10}$/.test(digits)?"55"+digits:
     value.startsWith("+")&&digits.length>=10&&digits.length<=15?digits:null;
   if(!full){skipped++;continue;}
   const key="phone:"+full;
   if(conflicts.has(key))continue;
   if(names.has(key)&&names.get(key)!==label){names.delete(key);conflicts.add(key);continue;}
   names.set(key,label);
   if(names.size+conflicts.size>MAX_CONTACTS)throw Error("Agenda excede 5.000 números.");
  }
 };
 for(const line of lines){
  if(/^BEGIN:VCARD$/i.test(line.trim())){if(card)throw Error("VCF incompleto.");card=true;fn="";phones=[];continue;}
  if(/^END:VCARD$/i.test(line.trim())){if(!card)throw Error("VCF inválido.");finish();card=false;continue;}
  if(!card)continue;
  const sep=line.indexOf(":");if(sep<0)continue;
  const prop=line.slice(0,sep),value=line.slice(sep+1);
  if(/(?:^|\.)FN(?:;|$)/i.test(prop)&&!/ENCODING=(?:QUOTED-PRINTABLE|BASE64|B)(?:;|$)/i.test(prop))fn=value;
  if(/(?:^|\.)TEL(?:;|$)/i.test(prop))phones.push(value);
 }
 if(card||!cards)throw Error("Arquivo VCF inválido ou incompleto.");
 return {names:Object.fromEntries(names),conflicts:conflicts.size,skipped};
}

// Only one conversation TXT, processed in memory. No ZIP entries are written to disk.
const MAX_IMPORT_BYTES=12_000_000;
function crc32(data:Uint8Array):number {
 let crc=0xffffffff;
 for(const byte of data){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
 return (crc^0xffffffff)>>>0;
}
export async function readChatFile(file:Blob & {name:string}):Promise<string>{
 if(file.size>MAX_IMPORT_BYTES||!/\.(?:txt|zip)$/i.test(file.name))throw Error("Selecione um TXT ou ZIP de até 12 MB.");
 const bytes=new Uint8Array(await file.arrayBuffer());
 let content=bytes;
 if(/\.zip$/i.test(file.name)){
  const v=new DataView(bytes.buffer);const u16=(p:number)=>v.getUint16(p,true);const u32=(p:number)=>v.getUint32(p,true);
  const invalid=()=>Error("ZIP inválido ou incompatível. Exporte a conversa sem mídia novamente.");
  let end=-1;
  for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
  if(end<0)throw invalid();
  const count=u16(end+10),size=u32(end+12),start=u32(end+16);
  if(u16(end+4)||u16(end+6)||u16(end+8)!==count||!count||count>512||start+size!==end)throw invalid();
  let pos=start;
  let entry:{flags:number;method:number;crc:number;compressed:number;expanded:number;offset:number;filename:Uint8Array}|undefined;
  for(let i=0;i<count;i++){
   if(pos+46>end||u32(pos)!==0x02014b50)throw invalid();
   const len=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),next=pos+46+len+extra+comment;
   if(next>end||!len||u16(pos+34))throw invalid();
   const filename=bytes.slice(pos+46,pos+46+len);
   // Match extension in raw ASCII, so names in legacy ZIP encoding are also supported.
   const suffix=String.fromCharCode(...filename.slice(-4)).toLowerCase();
   if(suffix===".txt"){
    if(entry)throw Error("Há mais de um TXT no ZIP. Exporte apenas uma conversa.");
    entry={flags:u16(pos+8),method:u16(pos+10),crc:u32(pos+16),compressed:u32(pos+20),expanded:u32(pos+24),offset:u32(pos+42),filename};
   }
   pos=next;
  }
  if(pos!==end||!entry)throw Error("Não encontrei um único TXT de conversa no ZIP.");
  const {flags,method,crc,compressed,expanded,offset,filename}=entry;
  if((flags&0x2041)||![0,8].includes(method)||expanded>MAX_IMPORT_BYTES||compressed>MAX_IMPORT_BYTES||offset+30>start||u32(offset)!==0x04034b50||u16(offset+6)!==flags||u16(offset+8)!==method)throw invalid();
  const localLen=u16(offset+26),localExtra=u16(offset+28),dataStart=offset+30+localLen+localExtra;
  if(localLen!==filename.length||dataStart+compressed>start||filename.some((b,i)=>b!==bytes[offset+30+i]))throw invalid();
  if(!(flags&8)&&(u32(offset+14)!==crc||u32(offset+18)!==compressed||u32(offset+22)!==expanded))throw invalid();
  const packed=bytes.slice(dataStart,dataStart+compressed);
  if(method===0){if(compressed!==expanded)throw invalid();content=packed;}
  else{
   if(typeof DecompressionStream==="undefined")throw Error("Este navegador não descompacta ZIP. Atualize o Chrome ou importe o TXT.");
   const reader=new ReadableStream<BufferSource>({start(c){c.enqueue(packed);c.close();}}).pipeThrough(new DecompressionStream("deflate-raw")).getReader();
   const output=new Uint8Array(expanded);let written=0;
   try{while(true){const chunk=await reader.read();if(chunk.done)break;if(written+chunk.value.length>expanded)throw invalid();output.set(chunk.value,written);written+=chunk.value.length;}}
   catch(err){void reader.cancel().catch(()=>{});throw err;}
   finally{reader.releaseLock();}
   if(written!==expanded)throw invalid();content=output;
  }
  if(crc32(content)!==crc)throw Error("ZIP corrompido: verificação de integridade falhou.");
  // UTF-8 validation is applied below for both formats.
 }
 let text:string;
 try{text=new TextDecoder("utf-8",{fatal:true}).decode(content);}catch{throw Error("Codificação do TXT inválida. Exporte novamente sem mídia.");}
 if(text.length>MAX_CHAT_CHARS||text.includes("\u0000"))throw Error("Conversa muito grande ou inválida.");
 return text;
}
