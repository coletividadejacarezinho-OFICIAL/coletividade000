import { expect,it } from "vitest";
import { analyze,parseChat,review,type Rules } from "./enigma-conference";
import { transferPlan } from "./enigma-report";
const rules:Rules={date:"2026-12-11",start:"19:00",end:"19:30",correct:"B"};
const line=(time:string,name:string,text:string)=>"11/12/2026 "+time+" - "+name+": "+text;
const run=(rows:string[],extra:Partial<Rules>={})=>analyze(parseChat([line("18:59","Organização","Boa noite"),...rows,line("19:40","Organização","Obrigado")].join("\n")),{...rules,...extra});
it.each([["B","B","correct"],["B","A","correct"],["A","B","wrong"],["A","A","wrong"]] as const)("primeira tentativa: %s depois %s => %s",(first,second,category)=>{
 const r=run([line("19:01","Pessoa",first),line("19:02","Pessoa",second)]);
 expect(r.people[0]?.category).toBe(category);expect(r.people[0]?.evidence).toHaveLength(2);
 expect(r.counts.repeat).toBe(0);
});
it("ordem original decide mesmo minuto e segunda tentativa não entra na roleta",()=>{
 const r=run([line("19:01","Ana","B"),line("19:01","Ana","A"),line("19:01","Bia","A"),line("19:01","Bia","B"),line("19:02","Caio","B")]);
 expect(transferPlan({names:[]},r).names).toEqual(["Ana","Caio"]);
});
it("edição comprovada é infração mesmo se resposta errada; exclusão sem conteúdo não é prova",()=>{
 const r=run([line("19:01","Ana","A <Mensagem editada>"),line("19:02","Bia","B"),line("19:03","Bia","Mensagem apagada"),line("19:04","Caio","Mensagem apagada")]);
 expect(r.counts).toMatchObject({violation:1,review:1,unverifiable:1,correct:0});
});
it("primeira tentativa antes do horário não conta; atraso inequívoco não pode virar classificado nem após revisão intermediária",()=>{
 const r=run([line("18:59","Ana","A"),line("19:01","Ana","B"),line("19:31","Bia","B")]);
 const late=r.people.find(p=>p.label==="Bia")!;
 expect(r.people.find(p=>p.label==="Ana")?.category).toBe("correct");
 expect(()=>review(r,late.key,"correct","Conferência")).toThrow(/horário/);
 const changed=review(r,late.key,"wrong","Conferência");
 expect(()=>review(changed,late.key,"correct","Conferência")).toThrow(/horário/);
});
it("primeira resposta errada e edição comprovada não podem ser promovidas manualmente",()=>{
 const r=run([line("19:01","Ana","A"),line("19:02","Ana","B"),line("19:03","Bia","B <Mensagem editada>")]);
 for(const p of r.people)expect(()=>review(r,p.key,"correct","Conferência")).toThrow(/Não é possível classificar/);
});
it("limite sem segundos é pendência por padrão e horário exato permanece aceito",()=>{
 const r=run([line("19:30","Ana","B"),line("19:30:00","Bia","B"),line("19:30:01","Caio","B")]);
 expect(r.counts).toMatchObject({correct:1,outside:1,review:1});
 expect(review(r,r.people.find(p=>p.label==="Ana")!.key,"correct","Segundos conferidos no original").counts.correct).toBe(2);
});
it("ambiguidade anterior à resposta é mantida para revisão",()=>{
 const r=run([line("19:01","Ana","B ou C"),line("19:02","Ana","B")]);
 expect(r.counts.review).toBe(1);
});

it.each(["A","B <Mensagem editada>","A <Mensagem editada>","Mensagem apagada"])("minuto final não converte %s em acerto por revisão",text=>{
 const r=run([line("19:30","Pessoa",text)]);
 expect(r.counts.review).toBe(1);
 expect(()=>review(r,r.people[0]!.key,"correct","Conferência")).toThrow();
});
it("edição comprovada no minuto final não pode ser ignorada por revisão",()=>{
 const r=run([line("19:01","Pessoa","B"),line("19:30","Pessoa","B <Mensagem editada>")]);
 expect(r.counts.review).toBe(1);
 expect(()=>review(r,r.people[0]!.key,"correct","Conferência")).toThrow();
});
