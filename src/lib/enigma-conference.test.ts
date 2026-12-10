import { describe,it,expect } from "vitest";
import { parseChat, analyze, identity, review, parseContactVcf, MAX_CHAT_CHARS, type Rules } from "./enigma-conference";
const rules:Rules={date:"2026-12-10",start:"19:00",end:"19:30",correct:"B",coverageConfirmed:true,identityConfirmed:true};
const msg=(name:string,text:string,time="19:10")=>"10/12/2026 "+time+" - "+name+": "+text;
const run=(lines:string[],extra:Partial<Rules>={})=>analyze(parseChat(["08/12/2026 18:00 - Organização: Boa noite",...lines,"11/12/2026 20:30 - Organização: Obrigado"].join("\n")),{...rules,...extra});
describe("EP-C parser local",()=>{
  it("Android pt-BR, BOM, multiline, iOS e AM/PM",()=>{
    const c=parseChat("\ufeff10/12/2026 19:00 - Ana: B\r\ncontinuação\r\n[10/12/26, 7:01:03 PM] Bia: A");
    expect(c.issues).toEqual([]);expect(c.messages.map(m=>[m.author,m.text,m.time])).toEqual([["Ana","B\ncontinuação","19:00"],["Bia","A","19:01:03"]]);
  });
  it("ignora sistema",()=>{const c=parseChat("10/12/2026 19:00 - Ana entrou no grupo\n"+msg("Ana","B"));expect(c.systemCount).toBe(1);expect(c.messages).toHaveLength(1);});
  it("bloqueia data inválida e formato desconhecido",()=>{expect(parseChat("31/02/2026 19:00 - A: B").issues.length).toBeGreaterThan(0);expect(analyze(parseChat("qualquer texto"),rules).ready).toBe(false);});
  it("detecta ordem inconsistente",()=>expect(run([msg("A","B","19:11"),msg("B","B","19:10")]).ready).toBe(false));
  it("limita tamanho",()=>expect(parseChat("x".repeat(MAX_CHAT_CHARS+1)).issues.length).toBeGreaterThan(0));
});
describe("EP-C regras",()=>{
  it("acerto, erro, repetição idêntica, erro seguido de acerto, acerto seguido de erro",()=>{
    const r=run([msg("A","b"),msg("B","A"),msg("C","B"),msg("C","B"),msg("D","A"),msg("D","B"),msg("E","B"),msg("E","A")]);
    expect(r.counts).toEqual({correct:1,wrong:1,repeat:3,violation:0,unverifiable:0,outside:0,review:0});expect(r.ready).toBe(true);
  });
  it("número exato, não substring",()=>expect(run([msg("A","4"),msg("B","14")],{correct:"4"}).counts).toMatchObject({correct:1,wrong:1}));
  it("palavra com acento, alternativa explícita e alias",()=>expect(run([msg("A","cafe"),msg("B","chá"),msg("C","café preto")],{correct:"Café",alternatives:["chá"],acceptedAliases:["café preto"]}).counts).toMatchObject({correct:2,wrong:1}));
  it("conversa comum não vira segunda resposta; incerteza bloqueia",()=>expect(run([msg("A","B"),msg("A","obrigada"),msg("B","acho que B ou C")]).counts).toMatchObject({correct:1,review:1,repeat:0}));
  it("exclusão isolada pede revisão, edição de resposta identificada desclassifica",()=>expect(run([msg("A","Esta mensagem foi apagada"),msg("A","B"),msg("B","B <Mensagem editada>")]).counts).toMatchObject({review:1,violation:1}));
  it("fim sem segundos exige decisão; fora da janela contextual não participa",()=>{
    const lines=[msg("A","B","18:55"),msg("B","B","19:30"),msg("C","B","19:31"),msg("D","B","19:30:00"),msg("E","B","19:30:10")];
    expect(run(lines,{contextMinutes:5}).counts).toMatchObject({outside:3,review:1,correct:1});
    expect(run(lines,{endMinute:"include"}).counts.correct).toBe(2);
  });
  it("exclui outros dias",()=>expect(run(["09/12/2026 19:10 - A: B",msg("A","B")]).counts.correct).toBe(1));
  it("telefone normalizado, não exposto; nomes semelhantes não unidos",()=>{
    expect(identity("+55 (43) 99999-1234").key).toBe(identity("+55 43 999991234").key);
    expect(identity("+55 43 999991234").label).toBe("Número final 1234");
    expect(run([msg("Ana","B"),msg("Âna","B")]).counts.review).toBe(2);
    expect(run([msg("+55 (43) 99999-1234","B"),msg("+55 43 999991234","B")]).counts.repeat).toBe(1);
  });
  it("homônimo sinalizado não é acusado; alias confirmado agrega",()=>{
    expect(run([msg("Ana","B"),msg("Ana","B")],{ambiguousAuthors:["Ana"]}).counts.review).toBe(1);
    expect(run([msg("Ana","B"),msg("+55 43 999991234","B")],{confirmedAliases:{"name:Ana":"Ana identificada","phone:5543999991234":"Ana identificada"}}).counts.repeat).toBe(1);
  });
  it("cobertura não pode ser liberada por caixa de confirmação; ausência de confirmação global não bloqueia cobertura observável",()=>{expect(analyze(parseChat(msg("A","B")),rules).ready).toBe(false);expect(run([msg("A","B")],{coverageConfirmed:false,identityConfirmed:false}).ready).toBe(true);});
  it("200 permitidos e 201 bloqueados, análise idempotente",()=>{
    const lines=Array.from({length:201},(_,i)=>msg("Pessoa "+i,"B"));
    expect(run(lines.slice(0,200)).ready).toBe(true);
    expect(run(lines).ready).toBe(false);expect(run(lines).counts.correct).toBe(201);
    expect(run(lines)).toEqual(run(lines));
  });
  it("decisão manual exige motivo e recalcula totais",()=>{
    const r=run([msg("A","B ou C")]);expect(r.ready).toBe(false);
    expect(()=>review(r,r.people[0]!.key,"wrong","")).toThrow();
    expect(review(r,r.people[0]!.key,"wrong","Conferido na conversa").ready).toBe(true);
  });
});

it("administradora não participa nem entra nas contagens, mesmo com resposta certa ou alias",()=>{
 const r=run([msg("Monica Hazama","B"),msg("~ MÔNICA HAZAMA","A"),msg("Mônica Hazama","Mensagem apagada"),msg("Mônica Hazama Silva","B"),msg("Outra Pessoa","B"),msg("+55 00 90000-0010","B")],{confirmedAliases:{"phone:5500900000010":"Mônica Hazama","name:Monica Hazama":"Apresentadora"}});
 expect(r.people.map(p=>p.label)).toEqual(["Mônica Hazama Silva","Outra Pessoa"]);expect(r.counts.correct).toBe(2);expect(r.ready).toBe(true);
});

it("agenda VCF: telefone completo, acentos, DDD brasileiro, conflito e exclusão da administradora",()=>{
 const card=(name:string,tel:string)=>"BEGIN:VCARD\r\nVERSION:3.0\r\nFN:"+name+"\r\nTEL;TYPE=CELL:"+tel+"\r\nEND:VCARD";
 const c=parseContactVcf([card("Pessoa Á","(43) 90000-0001"),card("Mônica Hazama","+55 43 90000-0002"),card("Pessoa B","+55 43 90000-0003"),card("Pessoa C","+55 43 90000-0003"),card("Pessoa Á","+55 43 90000-0004")].join("\r\n"));
 expect(c.conflicts).toBe(1);expect(c.names["phone:5543900000001"]).toBe("Pessoa Á");
 const r=run([msg("+55 43 90000-0001","B"),msg("+55 43 90000-0002","B"),msg("+55 43 90000-0003","B"),msg("+55 43 90000-0004","B"),msg("+55 43 90000-0005","B")],{contactNames:c.names});
 expect(r.counts).toMatchObject({correct:2,review:2});expect(r.people).toHaveLength(4);expect(r.people.some(p=>p.label==="Mônica Hazama")).toBe(false);
 expect(r.people.filter(p=>p.label==="Pessoa Á").map(p=>p.key)).toEqual(["phone:5543900000001","phone:5543900000004"]);
 expect(()=>parseContactVcf("BEGIN:VCARD\nFN:Incompleto")).toThrow();
});
