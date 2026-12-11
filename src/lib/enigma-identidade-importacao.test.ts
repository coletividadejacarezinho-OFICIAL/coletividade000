import { expect,it } from "vitest";
import { analyze,parseChat,identity,parseContactVcf,review,type Rules } from "./enigma-conference";
import { exportAgendaVcf } from "./participant-agenda-transfer";
import { reportAllowed,transferPlan } from "./enigma-report";
const rules:Rules={date:"2026-12-11",start:"19:00",end:"19:30",correct:"B"};
const run=(rows:string[],extra:Partial<Rules>={})=>analyze(parseChat(["11/12/2026 18:59 - Organização: Boa noite",...rows,"11/12/2026 19:40 - Organização: Obrigado"].join("\n")),{...rules,...extra});
const row=(n:string,t:string,h="19:01")=>"11/12/2026 "+h+" - "+n+": "+t;
it("Rafael sem sobrenome exige revisão, nomes completos e telefones confirmados são excluídos",()=>{
 const r=run([row("Rafael","B"),row("Rafael Atencia","B"),row("Mônica Hazama","B"),row("43 90000-0012","B"),row("+55 43 90000-0012","B")],{confirmedAliases:{"phone:5543900000012":"Administrador da Coletividade"}});
 expect(r.people.map(p=>p.label)).toEqual(["Rafael"]);expect(r.counts.review).toBe(1);
});
it("mesmo número com e sem +55 tem uma primeira resposta e nome da agenda",()=>{
 const r=run([row("43 90000-0001","A"),row("+55 43 90000-0001","B","19:02")],{contactNames:{"phone:5543900000001":"Pessoa"}});
 expect(r.people).toHaveLength(1);expect(r.people[0]).toMatchObject({label:"Pessoa",category:"wrong"});
 expect(identity("43 90000-0001").key).toBe(identity("+55 43 90000-0001").key);
 expect(identity("+43 90000-0001").key).not.toBe(identity("43 90000-0001").key);
});
it("aliases antigos conflitantes não mesclam contatos nem silenciam participantes",()=>{
 const r=run([row("43 90000-0001","B")],{confirmedAliases:{"phone:43900000001":"Nome antigo","phone:5543900000001":"Nome novo"}});
 expect(r.counts.review).toBe(1);expect(r.people[0]?.reason).toMatch(/Identidade/);
});
it("identificadores com caracteres invisíveis ou composição Unicode equivalente não geram dois participantes",()=>{
 const r=run([row("Jo\u200bão","A"),row("Joa\u0303o","B","19:02")]);
 expect(r.people).toHaveLength(1);expect(r.counts.wrong).toBe(1);
});
it("gabarito OK ou obrigado tem prioridade sobre palavras ignoradas",()=>{
 expect(run([row("Ana","OK")],{correct:"OK"}).counts.correct).toBe(1);
 expect(run([row("Ana","obrigado")],{correct:"obrigado"}).counts.correct).toBe(1);
 expect(run([row("Ana","OK")],{alternatives:["OK"]}).counts.wrong).toBe(1);
});
it("mensagem com autor e conteúdo semelhante a aviso não é descartada",()=>{
 const c=parseChat(row("Ana","Fulano entrou no grupo"));
 expect(c.messages).toHaveLength(1);expect(c.systemCount).toBe(0);
 expect(run([row("Ana","Fulano entrou no grupo")],{correct:"Fulano entrou no grupo"}).counts.correct).toBe(1);
 expect(parseChat("11/12/2026 19:01 - Fulano entrou no grupo").systemCount).toBe(1);
});

it("VCF internacional com 11 dígitos não vira telefone brasileiro após exportação e reimportação",()=>{
 const initial=parseContactVcf("BEGIN:VCARD\nVERSION:3.0\nFN:Exterior\nTEL;TYPE=CELL:+43 90000-0001\nEND:VCARD").names;
 const agenda=parseContactVcf(exportAgendaVcf(initial)).names;
 expect(agenda).toEqual(initial);
 const r=run([row("+43 90000-0001","B"),row("43 90000-0001","B","19:02")],{contactNames:agenda});
 expect(r.people.map(p=>[p.key,p.label])).toEqual([["phone:43900000001","Exterior"],["phone:5543900000001","Número final 0001"]]);
 expect(transferPlan({names:[]},r).names).toEqual(["Exterior","Número final 0001"]);
});
it("duas chaves internacionais exatas coexistem sem colidir",()=>{
 const r=run([row("+43 90000-0001","B"),row("43 90000-0001","B","19:02"),row("+55 43 90000-0001","A","19:03")],{contactNames:{"phone:43900000001":"Exterior","phone:5543900000001":"Brasil"}});
 expect(r.people.map(p=>p.label)).toEqual(["Exterior","Brasil"]);expect(r.counts.correct).toBe(2);
});
it("alias antigo de administrador em conflito com participante não silencia nem permite promoção",()=>{
 const r=run([row("43 90000-0001","B"),row("+55 43 90000-0001","B"),row("Lua","B")],{confirmedAliases:{"phone:43900000001":"Administrador da Coletividade","phone:5543900000001":"Participante"}});
 const p=r.people.find(p=>p.phone)!;
 expect(p.category).toBe("review");expect(p.evidence).toHaveLength(2);
 expect(()=>review(r,p.key,"correct","Sem corrigir vínculo")).toThrow();
 expect(()=>transferPlan({names:[]},r)).toThrow();
});
it("conflito entre administrador confirmado e agenda de participante pede revisão",()=>{
 const r=run([row("43 90000-0001","B"),row("Lua","B")],{confirmedAliases:{"phone:5543900000001":"Administrador da Coletividade"},contactNames:{"phone:5543900000001":"Participante"}});
 expect(r.counts.review).toBe(1);expect(r.people).toHaveLength(2);
});
it("homônimo de nome completo na agenda permite relatório após exclusão manual, mas não transferência do homônimo",()=>{
 const r=run([row("43 90000-0001","B"),row("Lua","B")],{contactNames:{"phone:5543900000001":"Mônica Hazama"}});
 const p=r.people.find(p=>p.phone)!;
 expect(p.category).toBe("review");expect(()=>review(r,p.key,"correct","Sem diferenciar")).toThrow();
 const done=review(r,p.key,"unverifiable","Identidade não confirmada");
 expect(reportAllowed(done)).toBe(true);expect(transferPlan({names:[]},done).names).toEqual(["Lua"]);
});
it("nome curto de administrador vindo da agenda recebe mesma revisão que autor textual",()=>{
 const r=run([row("43 90000-0001","B"),row("~ Rafael.","B"),row("Mô\u200bnica Hazama","B"),row("Rafael Silva","B")],{contactNames:{"phone:5543900000001":"Rafael"}});
 expect(r.people.map(p=>p.category)).toEqual(["review","review","correct"]);
});
it("alias internacional qualificado não é reinterpretado como brasileiro",()=>{
 const r=run([row("+43 90000-0001","B"),row("43 90000-0001","B")],{confirmedAliases:{"phone:+43900000001":"Exterior"}});
 expect(r.people.map(p=>p.label)).toEqual(["Exterior","Número final 0001"]);
});
it("marcador de mídia não é resposta nem pode ser gabarito ou alternativa",()=>{
 const rows=[row("Lua","Imagem ocultada"),row("Lua","B","19:02")];
 expect(run(rows).counts.correct).toBe(1);
 expect(run(rows,{correct:"Imagem ocultada"}).issues.join(" ")).toMatch(/Marcador de mídia/);
 expect(run(rows,{alternatives:["Imagem ocultada"]}).issues.join(" ")).toMatch(/Marcador de mídia/);
});
it("autoria com delimitador ambíguo e falso aviso bloqueia transferência, sem adivinhar autor",()=>{
 for(const raw of [row("Equipe: Lua","B"),row("Base adicionou participante","B")]){
   const c=parseChat(raw);expect(c.messages[0]?.ambiguousAuthorship).toBe(true);
   const r=run([raw,row("Lua","B")]);expect(r.issues.join(" ")).toMatch(/Autoria ambígua/);
   expect(()=>transferPlan({names:[]},r)).toThrow();
 }
 expect(run([row("Lua","Resposta: B")]).counts.correct).toBe(1);
});
it("nome composto exclusivamente de caracteres invisíveis é rejeitado",()=>{
 const r=run([row("\u200b","B")]);expect(r.issues.length).toBeGreaterThan(0);expect(r.counts.correct).toBe(0);
});
