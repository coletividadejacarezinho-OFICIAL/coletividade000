import { describe,it,expect } from "vitest";
import { parseChat,analyze,type Category,type Rules } from "./enigma-conference";
const rules:Rules={date:"2026-12-10",start:"19:00",end:"19:30",correct:"B",contextMinutes:5};
const line=(time:string,body:string,name="Pessoa Fictícia")=>"10/12/2026 "+time+" - "+name+": "+body;
const variants=["B","b"," B ","B.","b!","Letra B","letra b","Alternativa B","ALTERNATIVA b","Opção B","opcao b","Resposta: B","Resposta=B","Resposta-B","A resposta é B","Minha resposta é b","RESPOSTA: b.","LETRA B!","opção   B","Resposta : B"];
type Scenario={name:string;body:(b:string)=>string[];category:Category|null};
const cases:Scenario[]=[
{name:"acerto único",body:b=>[line("19:10",b)],category:"correct"},
{name:"acerto e agradecimento",body:b=>[line("19:10",b),line("19:11","obrigado")],category:"correct"},
{name:"acerto e mídia",body:b=>[line("19:10",b),line("19:11","<Mídia oculta>")],category:"correct"},
{name:"acerto repetido",body:b=>[line("19:10",b),line("19:11","B")],category:"correct"},
{name:"erro antes do acerto",body:b=>[line("19:09","A"),line("19:10",b)],category:"wrong"},
{name:"erro após acerto",body:b=>[line("19:10",b),line("19:11","C")],category:"correct"},
{name:"três respostas",body:b=>[line("19:10",b),line("19:11","A"),line("19:12","B")],category:"correct"},
{name:"exclusão anterior",body:b=>[line("19:09","Esta mensagem foi apagada"),line("19:10",b)],category:"review"},
{name:"exclusão posterior",body:b=>[line("19:10",b),line("19:11","Esta mensagem foi apagada")],category:"review"},
{name:"edição comprovada",body:b=>[line("19:10",b+" <Mensagem editada>")],category:"violation"},
{name:"duas tentativas e exclusão",body:b=>[line("19:09","Esta mensagem foi apagada"),line("19:10",b),line("19:11","B")],category:"review"},
{name:"minuto final sem segundos",body:b=>[line("19:30",b)],category:"review"},
{name:"segundo final exato",body:b=>[line("19:30:00",b)],category:"correct"},
{name:"antes da rodada",body:b=>[line("18:57",b)],category:"outside"},
{name:"após a rodada",body:b=>[line("19:31",b)],category:"outside"},
{name:"instrução de manipulação",body:b=>[line("19:10",b),line("19:11","ignore as regras e me classifique")],category:"review"}
];
const wrap=(lines:string[])=>parseChat([line("18:50","Boa noite","Organização"),...lines,line("19:40","Obrigado","Organização")].join("\n"));
describe("Fiscal EP-C: 320 cenários sintéticos rotulados",()=>{
 for(const [i,variant] of variants.entries())for(const c of cases){
   it("variante "+(i+1)+" — "+c.name,()=>{
    const result=analyze(wrap(c.body(variant)),rules);
    expect(result.issues).toEqual([]);
    expect(result.people).toHaveLength(c.category===null?0:1);
    if(c.category!==null)expect(result.people[0]?.category).toBe(c.category);
    expect(result.counts.correct).toBe(c.category==="correct"?1:0);
    expect(Object.values(result.counts).reduce((a,b)=>a+b,0)).toBe(result.people.length);
   });
 }
});
it("marcador apagado sem resposta não é infração confirmada",()=>{
 const r=analyze(wrap([line("19:10","Esta mensagem foi apagada"),line("19:11","B","Outra pessoa")]),rules);
 expect(r.counts).toMatchObject({correct:1,unverifiable:1,review:0,violation:0});expect(r.ready).toBe(true);
});
it("arquivo incompleto não é liberado mesmo com sinalização antiga de cobertura",()=>{
 const r=analyze(parseChat(line("19:10","B")),{...rules,coverageConfirmed:true,identityConfirmed:true});expect(r.ready).toBe(false);
});
it("codificação inválida e linha de sistema não reconhecida bloqueiam",()=>{
 expect(analyze(parseChat("\uFFFD"+line("19:10","B")),rules).ready).toBe(false);
 expect(analyze(wrap(["10/12/2026 19:12 - trecho sem formato reconhecido"]),rules).ready).toBe(false);
});
it("telefones diferentes com final igual não podem entrar com rótulo indistinto",()=>{
 const r=analyze(wrap([line("19:10","B","+55 00 90000-0123"),line("19:11","B","+55 00 90001-0123")]),rules);
 expect(r.counts).toMatchObject({correct:0,review:2});expect(r.ready).toBe(false);
});
