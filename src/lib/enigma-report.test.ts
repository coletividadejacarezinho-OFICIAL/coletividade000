import { describe,expect,it } from "vitest";
import { analyze,parseChat,review } from "./enigma-conference";
import { reportText,transferPlan,repeatedParticipants,possibleRepeatedParticipants,reportAllowed } from "./enigma-report";
const result=()=>analyze(parseChat("10/12/2026 19:00 - Organização: Boa noite\n10/12/2026 19:01 - Ana Fictícia: B\n10/12/2026 19:02 - Bia Fictícia: A\n10/12/2026 19:03 - +55 43 90000-1234: B\n10/12/2026 19:30 - Organização: Obrigado"),{date:"2026-12-10",start:"19:00",end:"19:30",correct:"B",coverageConfirmed:true,identityConfirmed:true});
it("resumo tem contagens e não expõe participantes nem telefones",()=>{
 const r=result();const s=reportText({date:"2026-12-10",start:"19:00",end:"19:30",correct:"B",result:r});
 expect(s).toContain("Classificados: 2");expect(s).toContain("Respostas erradas: 1");expect(s).not.toContain("Ana Fictícia");expect(s).not.toContain("90000");expect(s).not.toContain("1234");
});
it("transferência preserva lista, evita duplicatas e é idempotente",()=>{
 const p=transferPlan({names:[]},result());expect(p.added).toBe(2);expect(p.duplicates).toBe(0);expect(p.names).toEqual(["Ana Fictícia","Número final 1234"]);expect(transferPlan({names:p.names},result()).added).toBe(0);
 expect(()=>transferPlan({names:["Ana Fictícia"]},result())).toThrow(/sorteio vazio/);
 expect(()=>transferPlan({names:["Nome de outra rodada"]},result())).toThrow(/sorteio vazio/);
});
it("bloqueia resultado pendente, retirada, limite e colisão",()=>{
 const r=result();expect(()=>transferPlan({names:[]},{...r,ready:false})).toThrow();expect(()=>transferPlan({names:[],pendingRemoval:"x"},r)).toThrow();
 expect(()=>transferPlan({names:Array.from({length:199},(_,i)=>"Pessoa "+i)},r)).toThrow();
 const people=r.people.map(p=>p.category==="correct"?{...p,label:"Mesmo nome"}:p);
 expect(()=>transferPlan({names:[]},{...r,people})).toThrow();
});

it("preliminar separa pendências, não as importa nem anuncia resultado definitivo",()=>{
 const r=analyze(parseChat("10/12/2026 19:00 - Organização: Boa noite\n10/12/2026 19:01 - Ana: B\n10/12/2026 19:02 - Bia: B ou C\n10/12/2026 19:03 - Caio: Esta mensagem foi apagada\n10/12/2026 19:30 - Organização: Obrigado"),{date:"2026-12-10",start:"19:00",end:"19:30",correct:"B"});
 expect(r.ready).toBe(false);expect(r.counts).toMatchObject({correct:1,review:1,unverifiable:1});
 expect(transferPlan({names:[]},r).names).toEqual(["Ana"]);
 const text=reportText({date:"2026-12-10",start:"19:00",end:"19:30",correct:"B",result:r});expect(text).toContain("Resultado preliminar");expect(text).toContain("Pendências: 1");expect(text).not.toContain("Bia");
 expect(()=>transferPlan({names:[]},{...r,issues:["Histórico incompleto"]})).toThrow();
 expect(()=>transferPlan({names:[]},{...r,people:r.people.map(p=>p.category==="review"?{...p,reason:"Identidade ambígua"}:p)})).toThrow();
 expect(()=>transferPlan({names:[]},{...r,counts:{...r.counts,correct:2}})).toThrow();
});

it("auditoria rejeita relatório que marca pendência como definitivo ou contagem incoerente",()=>{const r=result();const doc={date:"2026-12-10",start:"19:00",end:"19:30",correct:"B",result:r};expect(()=>reportText({...doc,result:{...r,counts:{...r.counts,review:1}}})).toThrow();expect(()=>reportText({...doc,result:{...r,ready:false}})).toThrow();});

it("ensaio integrado de 100 pessoas: sete categorias, relatório e transferência",()=>{
 const rows=["10/12/2026 19:00 - Organização: Boa noite"];
 for(let i=1;i<=100;i++){
  const person="Pessoa Fictícia "+String(i).padStart(3,"0");
  const add=(body:string)=>rows.push("10/12/2026 19:10 - "+person+": "+body);
  if(i<=55)add("B");
  else if(i<=75)add("A");
  else if(i<=90){add("A");add("B");}
  else if(i<=95)add("B <Mensagem editada>");
  else add("Esta mensagem foi apagada");
 }
 rows.push("10/12/2026 19:30 - Organização: Obrigado");
 const result=analyze(parseChat(rows.join("\n")),{date:"2026-12-10",start:"19:00",end:"19:30",correct:"B"});
 expect(result.ready).toBe(true);
 expect(result.counts).toEqual({correct:55,wrong:35,repeat:0,violation:5,unverifiable:5,outside:0,review:0});
 expect(result.people).toHaveLength(100);
 const plan=transferPlan({names:[]},result);
 expect(plan.names).toEqual(Array.from({length:55},(_,i)=>"Pessoa Fictícia "+String(i+1).padStart(3,"0")));
 expect(transferPlan({names:plan.names},result).added).toBe(0);
 const report=reportText({date:"2026-12-10",start:"19:00",end:"19:30",correct:"B",result});
 expect(report).toContain("Classificados: 55");expect(report).toContain("Repetiram (informativo): 15");expect(report).toContain("Repetição é informativa e não se soma ao total.");expect(report).toContain("Sem resposta verificável: 5");expect(report).not.toContain("Pessoa Fictícia");
});

it("defesa da transferência rejeita administradora até em resultado adulterado",()=>{const r=result();const person=r.people.find(p=>p.category==="correct")!;const people=r.people.map(p=>p===person?{...p,label:"Mônica Hazama"}:p);expect(()=>transferPlan({names:[]},{...r,people})).toThrow();});

describe("decisões de horário e repetições no relatório",()=>{
 const rules={date:"2026-12-10",start:"19:00",end:"19:30",correct:"B"} as const;
 const row=(time:string,name:string,text:string)=>"10/12/2026 "+time+" - "+name+": "+text;
 const run=(rows:string[])=>analyze(parseChat([row("18:59","Organização","Boa noite"),...rows,row("19:40","Organização","Obrigado")].join("\n")),rules);
 const text=(r:ReturnType<typeof run>)=>reportText({...rules,result:r});
 it("confirma repetição apenas quando a segunda resposta no limite foi admitida",()=>{
  const r=run([row("19:29","Lua","B"),row("19:30","Lua","B")]);const p=r.people[0]!;
  expect(repeatedParticipants(r)).toBe(0);expect(possibleRepeatedParticipants(r)).toBe(1);
  const confirmed=review(r,p.key,"correct","Conferido no WhatsApp",1);
  expect(confirmed.people[0]?.boundaryAdmission).toEqual([p.evidence[1]?.message.id]);
  expect(repeatedParticipants(confirmed)).toBe(1);expect(possibleRepeatedParticipants(confirmed)).toBe(0);
  expect(text(confirmed)).toContain("Repetiram (informativo): 1");expect(transferPlan({names:[]},confirmed).names).toEqual(["Lua"]);
 });
 it("não conta mensagem explicitamente fora do horário como repetição",()=>{
  const r=run([row("19:29","Lua","B"),row("19:30","Lua","B")]);
  const confirmed=review(r,r.people[0]!.key,"correct","Segunda tentativa fora",0);
  expect(repeatedParticipants(confirmed)).toBe(0);expect(possibleRepeatedParticipants(confirmed)).toBe(0);
  expect(transferPlan({names:[]},confirmed).names).toEqual(["Lua"]);
 });
 it("confirma prefixo de duas tentativas e nunca seleciona só a segunda",()=>{
  const r=run([row("19:30","Lua","B"),row("19:30","Lua","A")]);const p=r.people[0]!;
  const one=review(r,p.key,"correct","Somente a primeira dentro",1);
  expect(repeatedParticipants(one)).toBe(0);expect(possibleRepeatedParticipants(one)).toBe(0);
  const both=review(one,p.key,"correct","Ambas dentro",2);
  expect(repeatedParticipants(both)).toBe(1);
  expect(()=>review(both,p.key,"correct","Nenhuma dentro",0)).toThrow();
  expect(()=>review(both,p.key,"correct","Quantidade inválida",3)).toThrow();
  const tampered={...both,people:[{...both.people[0]!,boundaryAdmission:[p.evidence[1]!.message.id]}]};
  expect(reportAllowed(tampered)).toBe(false);expect(()=>transferPlan({names:[]},tampered)).toThrow();
 });
 it("primeiro erro continua impeditivo em qualquer prefixo admitido",()=>{
  const r=run([row("19:30","Lua","A"),row("19:30","Lua","B")]);const p=r.people[0]!;
  for(const n of [0,1,2])expect(()=>review(r,p.key,"correct","Tentativa de promoção",n)).toThrow();
 });
 it("revisão antiga sem seleção explícita não inventa repetição confirmada",()=>{
  const r=run([row("19:29","Lua","B"),row("19:30","Lua","B")]);
  const legacy=review(r,r.people[0]!.key,"correct","Sem selecionar mensagens");
  expect(repeatedParticipants(legacy)).toBe(0);expect(possibleRepeatedParticipants(legacy)).toBe(1);
  expect(text(legacy)).toContain("Repetições possíveis no limite, sem confirmação: 1");
 });
});
