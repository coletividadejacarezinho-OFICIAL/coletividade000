import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { EnigmaConferencePanel } from "@/components/app/EnigmaConferencePanel";
import { loadAgenda } from "@/components/app/ParticipantAgenda";
import { contactLabelsForAuthors } from "@/lib/participant-agenda-manual";
const scope="agenda-conferencia-ficticia";
const storage="roleta-coletividade:ep-c-contacts:"+scope;
const alias="roleta-coletividade:ep-c-alias:"+scope;
afterEach(()=>{cleanup();localStorage.clear();vi.restoreAllMocks();});
function setup(real=true,local=false){
 const view=render(<EnigmaConferencePanel scope={scope} onClose={()=>{}}/>);
 fireEvent.click(screen.getByRole("button",{name:"Experimentar com exemplo fictício"}));
 const raw=screen.getByLabelText("Texto da conversa") as HTMLTextAreaElement;
 const fixture=local?raw.value.replace("+55 43 90000-0001","43 90000-0001"):raw.value;
 if(real){fireEvent.click(screen.getByRole("button",{name:"Limpar exemplo e usar conversa real"}));fireEvent.change(raw,{target:{value:fixture}});fireEvent.change(screen.getByLabelText("Resposta correta"),{target:{value:"B"}});}
 analyze();
 return view;
}
function analyze(){
 fireEvent.click(screen.getByRole("button",{name:"Analisar automaticamente"}));
 fireEvent.click(screen.getByRole("button",{name:"3 Classificados"}));
}
function save(label:string,name:string){
 const row=screen.getByText(label+" — Classificados").closest("details")!;
 fireEvent.change(within(row).getByLabelText("Nome confirmado de "+label),{target:{value:name}});
 fireEvent.click(within(row).getByRole("button",{name:"Salvar contato na agenda"}));
}
it("salva telefone confirmado, preserva agenda e reconhece em nova conferência sem mesclar pessoas",()=>{
 localStorage.setItem(storage,JSON.stringify({"phone:5543900000009":"Contato anterior"}));
 const view=setup();
 save("Número final 0001","Pessoa Fictícia");
 expect(loadAgenda(scope).names).toEqual({"phone:5543900000009":"Contato anterior","phone:5543900000001":"Pessoa Fictícia"});
 expect(localStorage.getItem(alias)).toBeNull();
 expect(screen.getByText("Agenda de participantes (2 números)")).toBeInTheDocument();
 expect(screen.queryByText("3. Conferir resultado")).not.toBeInTheDocument();
 analyze();expect(screen.getByText("Pessoa Fictícia — Classificados")).toBeInTheDocument();
 view.unmount();setup();expect(screen.getByText("Pessoa Fictícia — Classificados")).toBeInTheDocument();
});
it("corrige nome somente com confirmação e preserva outras identificações",()=>{
 localStorage.setItem(storage,JSON.stringify({"phone:5543900000001":"Nome anterior","phone:5543900000009":"Outra pessoa"}));
 const confirm=vi.spyOn(window,"confirm").mockReturnValue(false);
 setup();save("Nome anterior","Nome corrigido");
 expect(loadAgenda(scope).names["phone:5543900000001"]).toBe("Nome anterior");
 confirm.mockReturnValue(true);
 save("Nome anterior","Nome corrigido");
 expect(loadAgenda(scope).names).toEqual({"phone:5543900000001":"Nome corrigido","phone:5543900000009":"Outra pessoa"});
 analyze();expect(screen.getByText("Nome corrigido — Classificados")).toBeInTheDocument();
});
it("não cadastra nome duplicado, organizador ou exemplo de demonstração",()=>{
 localStorage.setItem(storage,JSON.stringify({"phone:5543900000009":"Pessoa existente"}));
 const view=setup();save("Número final 0001","Pessoa existente");
 expect(screen.getByText(/Já existe um nome igual/)).toBeInTheDocument();
 save("Número final 0001","Monica Hazama");
 expect(screen.getByText(/cadastro de administradores/)).toBeInTheDocument();
 expect(Object.keys(loadAgenda(scope).names)).toHaveLength(1);
 view.unmount();setup(false);save("Número final 0001","Pessoa nova");
 expect(Object.keys(loadAgenda(scope).names)).toHaveLength(1);
});
it("aceita DDD sem +55 e só acrescenta rótulo, não altera identidade nem cria outro registro",()=>{
 setup(true,true);save("Número final 0001","Pessoa local");
 expect(loadAgenda(scope).names).toEqual({"phone:5543900000001":"Pessoa local"});
 analyze();expect(screen.getByText("Pessoa local — Classificados")).toBeInTheDocument();
 const names=loadAgenda(scope).names;
 expect(contactLabelsForAuthors(names,["43 90000-0001","+43 90000-0001","90000-0001"])).toEqual({...names,"phone:43900000001":"Pessoa local"});
 expect(loadAgenda(scope).names).toEqual(names);
});
