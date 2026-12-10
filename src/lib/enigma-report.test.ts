import { expect,it } from "vitest";
import { analyze,parseChat } from "./enigma-conference";
import { reportText,transferPlan } from "./enigma-report";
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
