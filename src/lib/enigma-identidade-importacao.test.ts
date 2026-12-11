import { expect,it } from "vitest";
import { analyze,parseChat,identity,type Rules } from "./enigma-conference";
const rules:Rules={date:"2026-12-11",start:"19:00",end:"19:30",correct:"B"};
const run=(rows:string[],extra:Partial<Rules>={})=>analyze(parseChat(["11/12/2026 18:59 - Organização: Boa noite",...rows,"11/12/2026 19:40 - Organização: Obrigado"].join("\n")),{...rules,...extra});
const row=(n:string,t:string,h="19:01")=>"11/12/2026 "+h+" - "+n+": "+t;
it("Rafael sem sobrenome não é administrador, nomes completos e telefones confirmados são excluídos",()=>{
 const r=run([row("Rafael","B"),row("Rafael Atencia","B"),row("Mônica Hazama","B"),row("43 90000-0012","B"),row("+55 43 90000-0012","B")],{confirmedAliases:{"phone:5543900000012":"Administrador da Coletividade"}});
 expect(r.people.map(p=>p.label)).toEqual(["Rafael"]);expect(r.counts.correct).toBe(1);
});
it("mesmo número com e sem +55 tem uma primeira resposta e nome da agenda",()=>{
 const r=run([row("43 90000-0001","A"),row("+55 43 90000-0001","B","19:02")],{contactNames:{"phone:5543900000001":"Pessoa"}});
 expect(r.people).toHaveLength(1);expect(r.people[0]).toMatchObject({label:"Pessoa",category:"wrong"});
 expect(identity("43 90000-0001").key).toBe(identity("+55 43 90000-0001").key);
 expect(identity("+43 90000-0001").key).not.toBe(identity("43 90000-0001").key);
});
it("chaves antigas conflitantes não mesclam contatos nem silenciam participantes",()=>{
 const r=run([row("43 90000-0001","B")],{contactNames:{"phone:43900000001":"Nome antigo","phone:5543900000001":"Nome novo"}});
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
