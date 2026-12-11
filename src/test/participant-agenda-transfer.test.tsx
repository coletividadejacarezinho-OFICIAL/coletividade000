import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ParticipantAgenda, loadAgenda } from "@/components/app/ParticipantAgenda";
import { exportAgendaVcf, planAgendaImport, resolveAgendaImport } from "@/lib/participant-agenda-transfer";
import { parseContactVcf } from "@/lib/enigma-conference";
const scope="agenda-transferencia-ficticia", key="roleta-coletividade:ep-c-contacts:"+scope;
const a="phone:5543900000001",b="phone:5543900000002",c="phone:5543900000003";
const base={[a]:"Ana original",[b]:"Bruno original"};
afterEach(()=>{cleanup();localStorage.clear();vi.restoreAllMocks();});
const seed=()=>localStorage.setItem(key,JSON.stringify(base));
const file=(names:Record<string,string>)=>{
 const f=new File([""],"agenda.vcf");
 Object.defineProperty(f,"text",{value:async()=>exportAgendaVcf(names)});
 return f;
};
const importFile=async(names:Record<string,string>)=>act(async()=>{fireEvent.change(screen.getByLabelText("Arquivo VCF de contatos"),{target:{files:[file(names)]}});});
it("mescla sem apagar, só altera conflitos escolhidos e é idempotente",()=>{
 const incoming={[a]:"Ana nova",[b]:"Bruno original",[c]:"Carla"};
 const plan=planAgendaImport(base,incoming);
 expect(plan.added).toBe(1);expect(plan.unchanged).toBe(1);
 expect(plan.conflicts).toEqual([{key:a,current:"Ana original",incoming:"Ana nova"}]);
 expect(resolveAgendaImport(plan,[])).toEqual({...base,[c]:"Carla"});
 expect(resolveAgendaImport(plan,[a])).toEqual(incoming);
 expect(planAgendaImport(incoming,incoming)).toMatchObject({added:0,unchanged:3,conflicts:[]});
 expect(base[a]).toBe("Ana original");
});
it("não excede o limite nem grava resultado parcial",()=>{
 const full=Object.fromEntries(Array.from({length:5000},(_,i)=>["phone:5543900"+String(i).padStart(6,"0"),"Pessoa "+i]));
 expect(()=>planAgendaImport(full,{"phone:5511900000001":"Ana"})).toThrow(/5.000/);
 expect(Object.keys(full)).toHaveLength(5000);
});
it("exporta VCF 3.0 reimportável sem perda, com acentos, vírgulas, ponto e vírgula e linhas UTF-8 longas",()=>{
 const names={[a]:"João, José; da Silva",[b]:"Á".repeat(95),[c]:"João, José; da Silva"};
 const text=exportAgendaVcf(names);
 expect(text.match(/BEGIN:VCARD/g)).toHaveLength(3);
 expect(text).toContain("TEL;TYPE=CELL:+5543900000001");
 expect(parseContactVcf(text)).toEqual({names,conflicts:0,skipped:0});
 expect(()=>exportAgendaVcf({})).toThrow(/vazia/);
 expect(()=>exportAgendaVcf({"phone:12":"Inválido"})).toThrow(/inválido/);
});
it("revisão de conflitos mantém todos os anteriores por padrão e permite escolha individual",async()=>{
 seed();render(<ParticipantAgenda scope={scope} manualManagement/>);
 await importFile({[a]:"Ana nova",[b]:"Bruno novo",[c]:"Carla"});
 expect(loadAgenda(scope).names).toEqual(base);
 const panel=screen.getByLabelText("Conflitos da importação");
 const boxes=within(panel).getAllByRole("checkbox");
 expect(boxes).toHaveLength(2);expect(boxes[0]).not.toBeChecked();expect(boxes[1]).not.toBeChecked();
 fireEvent.click(boxes[0]!);
 fireEvent.click(within(panel).getByRole("button",{name:"Confirmar importação (1 nomes alterados)"}));
 expect(loadAgenda(scope).names).toEqual({...base,[a]:"Ana nova",[c]:"Carla"});
 expect(screen.getByText("Agenda de participantes (3 números)")).toBeInTheDocument();
});
it("cancelar importação não grava e nova importação mantém conflito desmarcado",async()=>{
 seed();render(<ParticipantAgenda scope={scope} manualManagement/>);
 await importFile({[a]:"Ana nova",[c]:"Carla"});
 fireEvent.click(screen.getByRole("button",{name:"Cancelar importação"}));
 expect(loadAgenda(scope).names).toEqual(base);
 await importFile({[a]:"Ana nova",[c]:"Carla"});
 fireEvent.click(screen.getByRole("button",{name:"Confirmar importação (0 nomes alterados)"}));
 expect(loadAgenda(scope).names).toEqual({...base,[c]:"Carla"});
});
it("importação preparada não sobrescreve alteração posterior de outra tela",async()=>{
 seed();render(<ParticipantAgenda scope={scope} manualManagement/>);
 await importFile({[a]:"Ana nova",[c]:"Carla"});
 localStorage.setItem(key,JSON.stringify({...base,[b]:"Bruno corrigido"}));
 fireEvent.click(screen.getByRole("button",{name:"Confirmar importação (0 nomes alterados)"}));
 expect(loadAgenda(scope).names).toEqual({...base,[b]:"Bruno corrigido"});
 expect(screen.getByText(/A agenda mudou em outra tela/)).toBeInTheDocument();
});
it("botão de exportação gera VCF direto da agenda atual, sem alterar armazenamento",()=>{
 seed();render(<ParticipantAgenda scope={scope} manualManagement/>);
 const create=vi.fn(()=> "blob:agenda-test");
 const revoke=vi.fn();
 vi.stubGlobal("URL",Object.assign(class extends URL {},{createObjectURL:create,revokeObjectURL:revoke}));
 const click=vi.spyOn(HTMLAnchorElement.prototype,"click").mockImplementation(function(this:HTMLAnchorElement){expect(this.download).toBe("Agenda_Roleta_Coletividade.vcf");});
 vi.useFakeTimers();
 try{
  fireEvent.click(screen.getByRole("button",{name:"Exportar agenda atualizada (.vcf)"}));
  expect(create).toHaveBeenCalledTimes(1);expect(click).toHaveBeenCalledTimes(1);
  expect(loadAgenda(scope).names).toEqual(base);
  vi.runAllTimers();expect(revoke).toHaveBeenCalledWith("blob:agenda-test");
 }finally{vi.useRealTimers();vi.unstubAllGlobals();}
});

it("exporta e restaura 103 contatos fictícios sem perdas, inclui cadastro novo e mantém os anteriores",()=>{
 const original=Object.fromEntries(Array.from({length:103},(_,i)=>["phone:554390000"+String(i+1).padStart(4,"0"),"Participante "+(i+1)]));
 const next={...original,"phone:5511900000001":"Novo participante"};
 const result=parseContactVcf(exportAgendaVcf(next));
 expect(result.names).toEqual(next);
 expect(Object.keys(result.names)).toHaveLength(104);
 expect(planAgendaImport(original,result.names)).toMatchObject({added:1,unchanged:103,conflicts:[]});
});
it("agenda ilegível não pode ser sobrescrita por importação ou cadastro manual",async()=>{
 localStorage.setItem(key,"{corrompido");
 const confirm=vi.spyOn(window,"confirm").mockReturnValue(true);
 render(<ParticipantAgenda scope={scope} manualManagement/>);
 await importFile({[a]:"Ana"});
 expect(localStorage.getItem(key)).toBe("{corrompido");
 expect(confirm).not.toHaveBeenCalled();
 fireEvent.click(screen.getByRole("button",{name:"Gerenciar contatos"}));
 fireEvent.click(screen.getByRole("button",{name:"Adicionar contato manualmente"}));
 fireEvent.change(screen.getByLabelText("Nome do contato"),{target:{value:"Pessoa fictícia"}});
 fireEvent.change(screen.getByLabelText("Telefone do contato"),{target:{value:"43 90000-0003"}});
 fireEvent.click(screen.getByRole("button",{name:"Salvar contato"}));
 expect(localStorage.getItem(key)).toBe("{corrompido");
});
it("duas instâncias da mesma agenda recebem edição e remoção na mesma tela",()=>{
 seed();
 const notify=vi.fn();
 render(<><div data-testid="settings"><ParticipantAgenda scope={scope} manualManagement/></div><div data-testid="conference"><ParticipantAgenda scope={scope} onChange={notify}/></div></>);
 const settings=within(screen.getByTestId("settings"));
 const conference=within(screen.getByTestId("conference"));
 fireEvent.click(settings.getByRole("button",{name:"Gerenciar contatos"}));
 fireEvent.click(settings.getByRole("button",{name:"Editar Ana original"}));
 fireEvent.change(settings.getByLabelText("Nome do contato"),{target:{value:"Ana corrigida"}});
 fireEvent.click(settings.getByRole("button",{name:"Salvar contato"}));
 expect(notify).toHaveBeenLastCalledWith({...base,[a]:"Ana corrigida"});
 vi.spyOn(window,"confirm").mockReturnValue(true);
 fireEvent.click(settings.getByRole("button",{name:"Remover agenda"}));
 expect(notify).toHaveBeenLastCalledWith({});
 expect(conference.getByText("Agenda de participantes (0 números)")).toBeInTheDocument();
});
