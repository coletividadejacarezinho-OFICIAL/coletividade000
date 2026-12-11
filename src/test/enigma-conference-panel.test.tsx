import { act, cleanup, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ParticipantAgenda, loadAgenda } from "@/components/app/ParticipantAgenda";
import { forgetDeviceAccount } from "@/lib/device-cache";
import { EnigmaConferencePanel } from "@/components/app/EnigmaConferencePanel";
import * as directImport from "@/lib/direct-import";
import { StrictMode } from "react";
afterEach(()=>{cleanup();localStorage.clear();window.history.replaceState(null,"",window.location.pathname);vi.restoreAllMocks();});
const open=()=>render(<EnigmaConferencePanel scope="teste-ficticio" onClose={()=>{}}/>);
const analyze=()=>fireEvent.click(screen.getByRole("button",{name:"Analisar automaticamente"}));
it("tutorial e exemplo funcionam sem rede ou IA",()=>{
  open();
  expect(screen.getByText("Como usar — passo a passo")).toBeInTheDocument();
  expect(screen.getByText(/IA externa ainda não ativada/)).toBeInTheDocument();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(screen.getByRole("button",{name:"Analisar automaticamente"})).toBeDisabled();
  fireEvent.click(screen.getByRole("button",{name:"Experimentar com exemplo fictício"}));
  analyze();
  expect(screen.getByText(/Davi Exemplo — Para conferir/)).toBeInTheDocument();
  expect(screen.getByRole("button",{name:"1 Sem resposta verificável"})).toBeInTheDocument();
  expect(screen.getByText(/Resultado preliminar — revise as pendências/)).toBeInTheDocument();
  const card=screen.getByRole("button",{name:"3 Classificados"});
  expect(card).toBeInTheDocument();
});
it("alterar resposta invalida resultado anterior",()=>{
  open();fireEvent.click(screen.getByRole("button",{name:"Experimentar com exemplo fictício"}));analyze();
  fireEvent.change(screen.getByLabelText("Resposta correta"),{target:{value:"A"}});
  expect(screen.queryByText("3. Conferir resultado")).not.toBeInTheDocument();
});
it("nome de telefone só fica armazenado após confirmação e sem histórico",()=>{
  open();fireEvent.click(screen.getByRole("button",{name:"Experimentar com exemplo fictício"}));
  const raw=screen.getByLabelText("Texto da conversa") as HTMLTextAreaElement; const fixture=raw.value;
  fireEvent.click(screen.getByRole("button",{name:"Limpar exemplo e usar conversa real"}));
  fireEvent.change(raw,{target:{value:fixture}});fireEvent.change(screen.getByLabelText("Resposta correta"),{target:{value:"B"}});analyze();
  fireEvent.click(screen.getByRole("button",{name:"3 Classificados"}));
  const row=screen.getByText("Número final 0001 — Classificados").closest("details")!;
  fireEvent.change(within(row).getByLabelText("Nome confirmado de Número final 0001"),{target:{value:"Pessoa Fictícia"}});
  fireEvent.click(within(row).getByRole("button",{name:"Salvar identificação neste aparelho"}));
  const saved=localStorage.getItem("roleta-coletividade:ep-c-alias:teste-ficticio");
  expect(saved).toContain("Pessoa Fictícia");expect(saved).not.toContain("Carla Exemplo");
  expect(screen.queryByText("3. Conferir resultado")).not.toBeInTheDocument();
});

it("fluxo mostra arquivo carregado e dispensa caixas de confirmação",()=>{open();fireEvent.click(screen.getByRole("button",{name:"Experimentar com exemplo fictício"}));expect(screen.getByText("Arquivo carregado: Exemplo fictício")).toBeInTheDocument();expect(screen.getByText("Opções avançadas (se necessário)")).toBeInTheDocument();expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();analyze();expect(screen.getByText("3. Conferir resultado")).toBeInTheDocument();});

it("consulta antiga não sobrescreve a nova análise nem libera seu bloqueio",async()=>{
 const pending:Array<(v:{status:"unavailable"})=>void>=[];
 const consult=vi.fn(()=>new Promise<{status:"unavailable"}>(resolve=>pending.push(resolve)));
 render(<EnigmaConferencePanel scope="teste-ficticio" onClose={()=>{}} consultAi={consult}/>);
 fireEvent.click(screen.getByRole("button",{name:"Experimentar com exemplo fictício"}));
 const raw=screen.getByLabelText("Texto da conversa") as HTMLTextAreaElement;
 const fixture=raw.value;
 fireEvent.click(screen.getByRole("button",{name:"Limpar exemplo e usar conversa real"}));
 fireEvent.change(raw,{target:{value:fixture}});fireEvent.change(screen.getByLabelText("Resposta correta"),{target:{value:"B"}});
 fireEvent.click(screen.getByRole("checkbox"));
 analyze();
 expect(consult).toHaveBeenCalledTimes(1);
 fireEvent.change(screen.getByLabelText("Resposta correta"),{target:{value:"A"}});
 analyze();
 expect(consult).toHaveBeenCalledTimes(2);
 await act(async()=>{pending[0]!({status:"unavailable"});});
 expect(screen.getByRole("button",{name:"Analisando…"})).toBeDisabled();
 await act(async()=>{pending[1]!({status:"unavailable"});});
 expect(screen.getByRole("button",{name:"Analisar automaticamente"})).toBeEnabled();
 expect(screen.getByRole("button",{name:"1 Classificados"})).toBeInTheDocument();
});

it("autorização da IA fica por conta e é revogável",()=>{
 const consult=vi.fn(async()=>({status:"disabled" as const}));
 const first=render(<EnigmaConferencePanel scope="conta-a" onClose={()=>{}} consultAi={consult}/>);
 expect(screen.getByRole("checkbox")).not.toBeChecked();fireEvent.click(screen.getByRole("checkbox"));first.unmount();
 const other=render(<EnigmaConferencePanel scope="conta-b" onClose={()=>{}} consultAi={consult}/>);expect(screen.getByRole("checkbox")).not.toBeChecked();other.unmount();
 const same=render(<EnigmaConferencePanel scope="conta-a" onClose={()=>{}} consultAi={consult}/>);expect(screen.getByRole("checkbox")).toBeChecked();fireEvent.click(screen.getByRole("checkbox"));same.unmount();
 render(<EnigmaConferencePanel scope="conta-a" onClose={()=>{}} consultAi={consult}/>);expect(screen.getByRole("checkbox")).not.toBeChecked();expect(consult).not.toHaveBeenCalled();
});

it("importa agenda VCF local por conta, usa nome na análise real sem IA e não publica telefone",async()=>{
 const confirm=vi.spyOn(window,"confirm").mockReturnValue(true);
 try{
  const view=open();
  const file=new File([""],"contatos.vcf",{type:"text/vcard"});
  Object.defineProperty(file,"text",{value:async()=>["BEGIN:VCARD","VERSION:3.0","FN:Pessoa da Agenda","TEL;TYPE=CELL:(43) 90000-0001","END:VCARD"].join("\n")});
  await act(async()=>{fireEvent.change(screen.getByLabelText("Arquivo VCF de contatos"),{target:{files:[file]}});});
  expect(screen.getByText("Agenda de participantes (1 números)")).toBeInTheDocument();
  expect(localStorage.getItem("roleta-coletividade:ep-c-contacts:teste-ficticio")).toContain("Pessoa da Agenda");
  view.unmount();open();
  fireEvent.click(screen.getByRole("button",{name:"Experimentar com exemplo fictício"}));
  const raw=screen.getByLabelText("Texto da conversa") as HTMLTextAreaElement;const fixture=raw.value;
  fireEvent.click(screen.getByRole("button",{name:"Limpar exemplo e usar conversa real"}));fireEvent.change(raw,{target:{value:fixture}});fireEvent.change(screen.getByLabelText("Resposta correta"),{target:{value:"B"}});
  analyze();fireEvent.click(screen.getByRole("button",{name:"3 Classificados"}));
  expect(screen.getByText("Pessoa da Agenda — Classificados")).toBeInTheDocument();
  expect(screen.queryByText("Número final 0001 — Classificados")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button",{name:"Remover agenda"}));
  expect(localStorage.getItem("roleta-coletividade:ep-c-contacts:teste-ficticio")).toBeNull();
 }finally{confirm.mockRestore();}
});

it("agenda de Ajustes acrescenta contatos sem duplicar, registra data e fica disponível na conferência",async()=>{
 const key="roleta-coletividade:ep-c-contacts:teste-ficticio";
 localStorage.setItem(key,JSON.stringify({"phone:5543900000001":"Nome anterior"}));
 const confirm=vi.spyOn(window,"confirm").mockReturnValue(true);
 const file=(name:string,tel:string)=>{const f=new File([""],"contatos.vcf");Object.defineProperty(f,"text",{value:async()=>["BEGIN:VCARD","VERSION:3.0","FN:"+name,"TEL:"+tel,"END:VCARD"].join("\n")});return f;};
 try{
  const settings=render(<ParticipantAgenda scope="teste-ficticio"/>);
  expect(screen.getByText(/Data não registrada/)).toBeInTheDocument();
  expect(screen.getByRole("button",{name:"Atualizar agenda de participantes"})).toBeEnabled();
  await act(async()=>{fireEvent.change(screen.getByLabelText("Arquivo VCF de contatos"),{target:{files:[file("Nome atualizado","+5543900000002")]}});});
  expect(loadAgenda("teste-ficticio").names).toEqual({"phone:5543900000001":"Nome anterior","phone:5543900000002":"Nome atualizado"});
  expect(loadAgenda("teste-ficticio").updatedAt).not.toBeNull();
  expect(loadAgenda("outra-conta").names).toEqual({});
  expect(screen.queryByText(/Data não registrada/)).not.toBeInTheDocument();
  confirm.mockReturnValue(false);
  await act(async()=>{fireEvent.change(screen.getByLabelText("Arquivo VCF de contatos"),{target:{files:[file("Não salvar","+5543900000003")]}});});
  expect(loadAgenda("teste-ficticio").names).toEqual({"phone:5543900000001":"Nome anterior","phone:5543900000002":"Nome atualizado"});
  settings.unmount();open();expect(screen.getByText("Agenda de participantes (2 números)")).toBeInTheDocument();
  forgetDeviceAccount("teste-ficticio");expect(localStorage.getItem(key)).toBeNull();
 }finally{confirm.mockRestore();}
});
it("arquivo lido após desmontar não grava agenda",async()=>{
 const confirm=vi.spyOn(window,"confirm").mockReturnValue(true);
 let finish!:(s:string)=>void;
 try{
  const view=render(<ParticipantAgenda scope="teste-ficticio"/>);
  const f=new File([""],"contatos.vcf");Object.defineProperty(f,"text",{value:()=>new Promise<string>(resolve=>{finish=resolve;})});
  fireEvent.change(screen.getByLabelText("Arquivo VCF de contatos"),{target:{files:[f]}});view.unmount();
  await act(async()=>{finish("BEGIN:VCARD\nFN:Pessoa Fictícia\nTEL:+5543900000002\nEND:VCARD");});
  expect(loadAgenda("teste-ficticio").names).toEqual({});expect(confirm).not.toHaveBeenCalled();
 }finally{confirm.mockRestore();}
});

it("cadastro de administradores persiste por conta e não inclui números no relatório",()=>{
 const view=open();
 fireEvent.change(screen.getByLabelText("Telefones dos administradores, um por linha"),{target:{value:"(43) 90000-0012\n+55 43 90000-0013"}});
 fireEvent.click(screen.getByRole("button",{name:"Salvar administradores neste aparelho"}));
 expect(localStorage.getItem("roleta-coletividade:ep-c-alias:teste-ficticio")).toContain("phone:5543900000012");
 view.unmount();open();
 expect((screen.getByLabelText("Telefones dos administradores, um por linha") as HTMLTextAreaElement).value).toBe("43900000012\n43900000013");
});

const shareHash="#wa-share=12345678-1234-1234-1234-123456789abc";
function sharedFixture(name="conversa.txt",value="10/12/2026 19:01 - Pessoa Fictícia: B"){
  const f=new File([value],name);
  Object.defineProperty(f,"arrayBuffer",{value:async()=>new TextEncoder().encode(value).buffer});
  return f;
}
it("recebe automaticamente a conversa compartilhada, sem análise ou gravação automática",async()=>{
  window.history.replaceState(null,"",window.location.pathname+shareHash);
  const receive=vi.spyOn(directImport,"receiveSharedChat").mockResolvedValue(sharedFixture());
  const transfer=vi.fn(),consult=vi.fn(async()=>({status:"disabled" as const}));
  render(<StrictMode><EnigmaConferencePanel scope="teste-ficticio" onClose={()=>{}} onTransfer={transfer} consultAi={consult}/></StrictMode>);
  expect(await screen.findByText("Arquivo carregado: conversa.txt")).toBeInTheDocument();
  expect(receive).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("button",{name:"Receber conversa compartilhada"})).not.toBeInTheDocument();
  expect(screen.getByLabelText("Texto da conversa")).toHaveValue("10/12/2026 19:01 - Pessoa Fictícia: B");
  expect(screen.getByLabelText("Resposta correta")).toHaveValue("");
  expect(screen.getByRole("button",{name:"Analisar automaticamente"})).toBeDisabled();
  expect(window.location.hash).toBe("");
  expect(transfer).not.toHaveBeenCalled();expect(consult).not.toHaveBeenCalled();
  expect(localStorage.length).toBe(0);
});
it("erro de compartilhamento mantém importação manual utilizável",async()=>{
  window.history.replaceState(null,"",window.location.pathname+shareHash);
  vi.spyOn(directImport,"receiveSharedChat").mockRejectedValue(Error("Conversa expirada. Exporte novamente."));
  open();
  expect(await screen.findByText("Conversa expirada. Exporte novamente.")).toBeInTheDocument();
  expect(screen.getByRole("button",{name:"Escolher arquivo do WhatsApp"})).toBeEnabled();
  expect(screen.getByRole("button",{name:"Analisar automaticamente"})).toBeDisabled();
});
it("novo compartilhamento na tela aberta invalida a resposta e o arquivo anteriores",async()=>{
  const receive=vi.spyOn(directImport,"receiveSharedChat").mockResolvedValue(sharedFixture("novo.txt"));
  open();
  fireEvent.click(screen.getByRole("button",{name:"Experimentar com exemplo fictício"}));
  analyze();
  await act(async()=>{window.history.replaceState(null,"",window.location.pathname+shareHash);window.dispatchEvent(new Event("hashchange"));});
  expect(await screen.findByText("Arquivo carregado: novo.txt")).toBeInTheDocument();
  expect(screen.getByLabelText("Resposta correta")).toHaveValue("");
  expect(screen.queryByText("3. Conferir resultado")).not.toBeInTheDocument();
  expect(receive).toHaveBeenCalledTimes(1);
});
it("resultado tardio de compartilhamento não aparece após fechar a conferência",async()=>{
  let resolve!:(file:File)=>void;
  const receive=vi.spyOn(directImport,"receiveSharedChat").mockImplementation(()=>new Promise<File>(r=>{resolve=r;}));
  window.history.replaceState(null,"",window.location.pathname+shareHash);
  const view=open();
  await waitFor(()=>expect(receive).toHaveBeenCalledTimes(1));
  view.unmount();
  await act(async()=>resolve(sharedFixture()));
  expect(screen.queryByText("Arquivo carregado: conversa.txt")).not.toBeInTheDocument();
  expect(localStorage.length).toBe(0);
});

it("trocar arquivo limpa gabarito e opções da rodada anterior, preserva administradores e agenda",async()=>{
 const scope="teste-ficticio";
 localStorage.setItem("roleta-coletividade:ep-c-contacts:"+scope,JSON.stringify({"phone:5543900000001":"Pessoa"}));
 localStorage.setItem("roleta-coletividade:ep-c-alias:"+scope,JSON.stringify({"phone:5543900000012":"Administrador da Coletividade"}));
 open();fireEvent.click(screen.getByRole("button",{name:"Experimentar com exemplo fictício"}));
 fireEvent.change(screen.getByLabelText("Variações aceitas da resposta correta"),{target:{value:"C"}});
 fireEvent.change(screen.getByLabelText("Outras alternativas válidas, uma por linha"),{target:{value:"D"}});
 fireEvent.change(screen.getByLabelText("Autores com identidade ambígua, um por linha"),{target:{value:"Ana"}});
 fireEvent.change(screen.getByLabelText("Minuto de encerramento sem segundos"),{target:{value:"include"}});
 const f=new File([""],"nova-conversa.txt");
 Object.defineProperty(f,"arrayBuffer",{value:async()=>new TextEncoder().encode("11/12/2026 19:00 - Pessoa: B").buffer});
 await act(async()=>{fireEvent.change(screen.getByLabelText("Arquivo TXT ou ZIP do WhatsApp"),{target:{files:[f]}});});
 expect(screen.getByLabelText("Resposta correta")).toHaveValue("");
 expect(screen.getByLabelText("Variações aceitas da resposta correta")).toHaveValue("");
 expect(screen.getByLabelText("Outras alternativas válidas, uma por linha")).toHaveValue("");
 expect(screen.getByLabelText("Autores com identidade ambígua, um por linha")).toHaveValue("");
 expect(screen.getByLabelText("Minuto de encerramento sem segundos")).toHaveValue("review");
 expect(screen.getByRole("button",{name:"Analisar automaticamente"})).toBeDisabled();
 expect(loadAgenda(scope).names).toEqual({"phone:5543900000001":"Pessoa"});
 expect(screen.getByLabelText("Telefones dos administradores, um por linha")).toHaveValue("43900000012");
});

it("revisão exige seleção explícita do limite e atualiza filtro, resumo e transferência",()=>{
 const transfer=vi.fn();
 render(<EnigmaConferencePanel scope="teste-ficticio" onClose={()=>{}} onTransfer={transfer}/>);
 fireEvent.change(screen.getByLabelText("Texto da conversa"),{target:{value:"10/12/2026 18:59 - Organização: Boa noite\n10/12/2026 19:29 - Lua: B\n10/12/2026 19:30 - Lua: B\n10/12/2026 19:40 - Organização: Obrigado"}});
 fireEvent.change(screen.getByLabelText("Data",{exact:true}),{target:{value:"2026-12-10"}});
 fireEvent.change(screen.getByLabelText("Resposta correta"),{target:{value:"B"}});
 analyze();
 const row=screen.getByText("Lua — Para conferir").closest("details")!;
 fireEvent.change(within(row).getByLabelText("Decisão manual"),{target:{value:"correct"}});
 fireEvent.change(within(row).getByLabelText("Motivo de Lua"),{target:{value:"Conferido no WhatsApp"}});
 expect(within(row).getByRole("button",{name:"Registrar decisão"})).toBeDisabled();
 fireEvent.change(within(row).getByLabelText(/Mensagens confirmadas no minuto final/),{target:{value:"1"}});
 fireEvent.click(within(row).getByRole("button",{name:"Registrar decisão"}));
 fireEvent.click(screen.getByRole("button",{name:"1 Repetiram (informativo)"}));
 expect(screen.getByText("Lua — Classificados")).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Importar classificados e abrir resumo"}));
 expect(transfer).toHaveBeenCalledTimes(1);
 expect(transfer.mock.calls[0]?.[0].result.people[0].boundaryAdmission).toHaveLength(1);
});
