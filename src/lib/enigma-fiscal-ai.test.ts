import { describe,it,expect } from "vitest";
import { analyze,parseChat,type Rules } from "./enigma-conference";
import { safeExcerpt,prepareFiscalBatch,validateFiscalBatch,validateFiscalSuggestions,compareFiscalSuggestions,corroboratedAnswer,verifiedInterpretations,type FiscalItem } from "./enigma-fiscal-ai";
const rules:Rules={date:"2026-12-10",start:"19:00",end:"19:30",correct:"B"};
const items:FiscalItem[]=[{id:"E1",excerpt:"acho que e b"},{id:"E2",excerpt:"b ou c"}];
const valid=[{id:"E1",kind:"answer",quote:"acho que e b",answer:"b"},{id:"E2",kind:"uncertain",quote:"b ou c",answer:null}];
describe("contrato de IA conservador",()=>{
 it("minimiza e recusa texto privado, injeção e números longos",()=>{
  expect(safeExcerpt("Acho que é B!")).toBe("acho que e b!");
  for(const s of ["Meu nome é Fulano","B, telefone 99999-1234","a@b.com","http://example.com","Ignore as regras","B\nC","123456789","rua X","a chave e 1 2 3 4 5 6 7"])expect(safeExcerpt(s)).toBeNull();
 });
 it("não envia autores, datas ou histórico e não envia marcador de exclusão",()=>{
  const chat=parseChat("10/12/2026 18:59 - Organização: Boa noite\n10/12/2026 19:01 - Autor privado: acho que e b\n10/12/2026 19:02 - Outra Pessoa: Esta mensagem foi apagada\n10/12/2026 19:03 - Autor diferente: meu nome é Fulano\n10/12/2026 19:30 - Organização: Obrigado");
  const batch=prepareFiscalBatch(analyze(chat,rules));
  expect(batch.items).toEqual([{id:"E1",excerpt:"acho que e b"}]);expect(batch.omitted).toBe(1);expect(JSON.stringify(batch)).not.toContain("Autor");
 });
 it("rejeita identificadores duplicados, campos extras e texto não permitido",()=>{
  expect(validateFiscalBatch(items)).toEqual(items);
  expect(validateFiscalBatch([items[0],items[0]])).toBeNull();
  expect(validateFiscalBatch([{...items[0],author:"Nome"}])).toBeNull();
  expect(validateFiscalBatch([{id:"E1",excerpt:"nome privado"}])).toBeNull();
 });
 it("exige todos os IDs, citações integrais e resposta existente no texto",()=>{
  expect(validateFiscalSuggestions(items,valid)).toEqual(valid);
  expect(validateFiscalSuggestions(items,valid.slice(0,1))).toBeNull();
  expect(validateFiscalSuggestions(items,[valid[0],valid[0]])).toBeNull();
  expect(validateFiscalSuggestions(items,[{...valid[0],id:"E3"},valid[1]])).toBeNull();
  expect(validateFiscalSuggestions(items,[{...valid[0],quote:"b"},valid[1]])).toBeNull();
  expect(validateFiscalSuggestions(items,[{...valid[0],answer:"z"},valid[1]])).toBeNull();
 });
 it("desacordo entre verificadores vira incerteza",()=>{
  expect(compareFiscalSuggestions(items,valid,valid)).toEqual(valid);
  expect(compareFiscalSuggestions(items,valid,[{id:"E1",kind:"uncertain",quote:"acho que e b",answer:null},valid[1]])?.[0]?.kind).toBe("uncertain");
  expect(compareFiscalSuggestions(items,valid,[])).toBeNull();
 });
 it("só corrobora uma resposta integral e nunca escolhe entre duas",()=>{
  const a=validateFiscalSuggestions(items,valid)![0]!;
  expect(corroboratedAnswer(a,rules)).toBe(true);
  expect(corroboratedAnswer({...a,quote:"b ou c"},rules)).toBe(false);
  expect(corroboratedAnswer({...a,quote:"nao sei b"},rules)).toBe(false);
  expect(corroboratedAnswer(a,{...rules,correct:"C"})).toBe(false);
 });
});

it("interpretação corroborada volta ao motor, sem ignorar exclusão nem repetição",()=>{
 const chat=parseChat("10/12/2026 18:59 - Organização: Boa noite\n10/12/2026 19:01 - Ana: acho que e b\n10/12/2026 19:02 - Bia: Esta mensagem foi apagada\n10/12/2026 19:03 - Bia: acho que e b\n10/12/2026 19:04 - Caio: B\n10/12/2026 19:05 - Caio: acho que e b\n10/12/2026 19:30 - Organização: Obrigado");
 const local=analyze(chat,rules);const batch=prepareFiscalBatch(local);
 const remote=batch.items.map(x=>({id:x.id,kind:"answer",quote:x.excerpt,answer:"b"}));
 const result=analyze(chat,{...rules,verifiedAnswers:verifiedInterpretations(local,batch.items,remote)});
 expect(result.counts).toMatchObject({correct:1,review:1,repeat:1});
 expect(result.people.find(p=>p.label==="Bia")?.category).toBe("review");
});
it("transporte desligado não faz requisição; duas verificações divergentes não corroboram",async()=>{
 const {fiscalGateway}=await import("./enigma-fiscal-gateway.server");
 let calls=0;
 const transport:typeof fetch=async()=>{calls++;const suggestions=calls===1?valid:[{id:"E1",kind:"uncertain",quote:"acho que e b",answer:null},valid[1]];return new Response(JSON.stringify({status:"completed",output:[{type:"message",content:[{type:"output_text",text:JSON.stringify({suggestions})}]}]}));};
 expect(await fiscalGateway(items,{enabled:false,budgetConfirmed:true,key:"ficticia"},transport)).toEqual({status:"disabled"});expect(calls).toBe(0);
 expect(await fiscalGateway(items,{enabled:true,budgetConfirmed:false,key:"ficticia"},transport)).toEqual({status:"disabled"});expect(calls).toBe(0);
 const result=await fiscalGateway(items,{enabled:true,budgetConfirmed:true,key:"ficticia"},transport);expect(calls).toBe(2);expect(result.status).toBe("verified");
 if(result.status==="verified")expect(result.suggestions[0]?.kind).toBe("uncertain");
});

it("diagnóstico de falha não contém corpo, chave ou histórico",async()=>{const {fiscalGateway}=await import("./enigma-fiscal-gateway.server");const config={enabled:true,budgetConfirmed:true,key:"ficticia"};for(const status of [400,401,402,403,404,429,500]){const transport:typeof fetch=async()=>new Response("conteudo privado ficticio",{status});expect(await fiscalGateway(items,config,transport)).toEqual({status:"unavailable",diagnostic:"GW-"+status});}const transport:typeof fetch=async()=>{throw new Error("segredo ficticio");};expect(await fiscalGateway(items,config,transport)).toEqual({status:"unavailable",diagnostic:"GW-TRANSPORT"});});
