import { describe,it,expect } from "vitest";
import { parseChat, analyze, identity, review, parseContactVcf, readChatFile, MAX_CHAT_CHARS, type Rules } from "./enigma-conference";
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
    expect(r.counts).toEqual({correct:3,wrong:2,repeat:0,violation:0,unverifiable:0,outside:0,review:0});expect(r.ready).toBe(true);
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
    expect(run([msg("+55 (43) 99999-1234","B"),msg("+55 43 999991234","B")]).counts.correct).toBe(1);
  });
  it("homônimo sinalizado não é acusado; alias confirmado agrega",()=>{
    expect(run([msg("Ana","B"),msg("Ana","B")],{ambiguousAuthors:["Ana"]}).counts.review).toBe(1);
    expect(run([msg("Ana","B"),msg("+55 43 999991234","B")],{confirmedAliases:{"name:Ana":"Ana identificada","phone:5543999991234":"Ana identificada"}}).counts.correct).toBe(1);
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
 expect(r.counts).toMatchObject({correct:2,review:3});expect(r.people).toHaveLength(5);expect(r.people.find(p=>p.label==="Mônica Hazama")?.category).toBe("review");
 expect(r.people.filter(p=>p.label==="Pessoa Á").map(p=>p.key)).toEqual(["phone:5543900000001","phone:5543900000004"]);
 expect(()=>parseContactVcf("BEGIN:VCARD\nFN:Incompleto")).toThrow();
});

it("horários naturais PT-BR, avisos, mensagens vazias e cobertura",()=>{
 const lines=["10/12/2026 12:00 meia-noite - A: Boa noite","10/12/2026 12:00 meio-dia - A: Bom dia","10/12/2026 6:59 da noite - Monica Hazama: Boa noite","10/12/2026 7:03 da noite - Bia: B","10/12/2026 7:01 da noite - Pessoa entrou usando o link do grupo","10/12/2026 7:05 da noite - Caio: ","10/12/2026 7:30 da noite - Monica Hazama: Obrigado"];
 const c=parseChat(lines.join("\n"));expect(c.issues).toEqual([]);expect(c.systemCount).toBe(1);expect(c.messages.map(m=>m.time)).toEqual(["00:00","12:00","18:59","19:03","19:05","19:30"]);expect(analyze(c,rules).counts.correct).toBe(1);expect(analyze(c,rules).counts.review).toBe(1);expect(analyze(c,rules).ready).toBe(false);
});
it("inversão de mensagens em outro dia não impede rodada; inversão na rodada impede",()=>{
 const c=parseChat(["09/12/2026 19:10 - A: B","09/12/2026 19:02 - C: B",msg("Bia","B","19:01"),msg("Organização","Obrigado","19:30")].join("\n"));expect(analyze(c,rules).ready).toBe(true);
 expect(run([msg("A","B","19:11"),msg("B","B","19:10")]).ready).toBe(false);
});
function storedZip(data:Uint8Array,filename="conversa.txt"){
 const name=new TextEncoder().encode(filename);let crc=0xffffffff;
 for(const b of data){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}crc=(crc^0xffffffff)>>>0;
 const start=30+name.length+data.length,end=start+46+name.length;
 const zip=new Uint8Array(end+22),v=new DataView(zip.buffer);
 const w16=(p:number,n:number)=>v.setUint16(p,n,true),w32=(p:number,n:number)=>v.setUint32(p,n,true);
 w32(0,0x04034b50);w16(4,20);w32(14,crc);w32(18,data.length);w32(22,data.length);w16(26,name.length);zip.set(name,30);zip.set(data,30+name.length);
 w32(start,0x02014b50);w16(start+4,20);w16(start+6,20);w32(start+16,crc);w32(start+20,data.length);w32(start+24,data.length);w16(start+28,name.length);zip.set(name,start+46);
 w32(end,0x06054b50);w16(end+8,1);w16(end+10,1);w32(end+12,end-start);w32(end+16,start);return zip;
}
const testFile=(name:string,bytes:Uint8Array)=>Object.assign(new Blob([bytes.slice().buffer]),{name,arrayBuffer:async()=>bytes.slice().buffer});
it("importa TXT e ZIP armazenado, rejeita ZIP corrompido ou sem TXT",async()=>{
 const content=msg("Pessoa Fictícia","B");const data=new TextEncoder().encode(content);
 expect(await readChatFile(testFile("conversa.txt",data))).toBe(content);
 const zip=storedZip(data);expect(await readChatFile(testFile("conversa.zip",zip))).toBe(content);
 zip[42]=zip[42]!^1;await expect(readChatFile(testFile("conversa.zip",zip))).rejects.toThrow();
 await expect(readChatFile(testFile("outro.zip",storedZip(data,"outro.png")))).rejects.toThrow();
 await expect(readChatFile(testFile("invalido.zip",data))).rejects.toThrow();
});

it("descompacta ZIP DEFLATE com nome de arquivo UTF-8",async()=>{
 const zip=new Uint8Array(Buffer.from("UEsDBBQAAAgIABGnil2eSxZUMAAAAC4AAAAWAAAAQ29udmVyc2EgZmljdMOtY2lhLnR4dDM00Dc00jcyMDJTMLcyMFRISVTIy88sSVXQVQhILS7OT1Rwy0wuObw2OTPRSsEJAFBLAQIUAxQAAAgIABGnil2eSxZUMAAAAC4AAAAWAAAAAAAAAAAAAACAAQAAAABDb252ZXJzYSBmaWN0w61jaWEudHh0UEsFBgAAAAABAAEARAAAAGQAAAAAAA==","base64"));
 expect(await readChatFile(testFile("conversa.zip",zip))).toBe("10/12/2026 7:01 da noite - Pessoa Fictícia: B");
});

it("aviso de duração de mensagens temporárias não invalida a exportação",()=>{const c=parseChat(["10/12/2026 6:59 da noite - Monica Hazama atualizou a duração das mensagens temporárias. Todas as novas mensagens desaparecerão desta conversa 24 horas após o envio.","10/12/2026 7:10 da noite - Pessoa Fictícia: B","10/12/2026 7:30 da noite - Monica Hazama: Obrigado"].join("\n"));expect(c.issues).toEqual([]);expect(c.systemCount).toBe(1);expect(analyze(c,rules).ready).toBe(true);});

it("contagem exclusiva: resposta errada editada, atraso, vazio e edição correta",()=>{
 const r=run([msg("Errada editada","61 <Mensagem editada>"),msg("Errada","70"),msg("Correta editada","71 <Mensagem editada>"),msg("Pontual","71","19:30"),msg("Atrasada","71","19:31"),msg("Vazio",""),msg("Vazio com atraso","","19:25"),msg("Vazio com atraso","71","19:34"),msg("Moderado","Mensagem apagada por um admin"),msg("Moderado","71"),msg("Anúncio depois","Venda de bolo","19:33")],{correct:"71",endMinute:"include",contextMinutes:5});
 expect(r.counts).toEqual({correct:2,wrong:1,repeat:0,violation:2,unverifiable:0,outside:1,review:2});
});
it("administradores por nomes ou telefones confirmados não entram em nenhuma categoria",()=>{
 const r=run([msg("Rafael","Mensagem apagada"),msg("Rafael Atencia","B"),msg("Mônica Hazama",""),msg("+55 43 90000-0012","B"),msg("43900000012","A"),msg("Outra Pessoa","B")],{confirmedAliases:{"phone:5543900000012":"Administrador da Coletividade","phone:43900000012":"Administrador da Coletividade"}});
 expect(r.people.map(p=>p.label)).toEqual(["Rafael","Outra Pessoa"]);expect(r.counts.correct).toBe(1);expect(r.counts.review).toBe(1);
});


describe("regressão anonimizada da rodada de 10/12/2026",()=>{
 it("71 acertos seguros, 2 erros, 2 atrasados exclusivos e 3 identificadores com atraso (regra revisada)",()=>{
  // Fixture sintética: apenas contagens e padrões, sem nomes, números ou histórico pessoal.
  const prefix="10/12/2026 ";
  const n=(h:string,a:string,t:string)=>prefix+h+" - "+a+": "+t;
  const lines=[
   n("6:59 da tarde","Organização","Boa noite"),
   n("7:03 da noite","Erro editado","61 <Mensagem editada>"),
   n("7:04 da noite","Erro A","70"),n("7:06 da noite","Erro B","70"),
   ...Array.from({length:70},(_,i)=>n("7:10 da noite","Acerto "+i,"71")),
   ...Array.from({length:4},(_,i)=>n("7:12 da noite","Vazio "+i,"")),
   n("7:12 da noite","Exclusão A","Mensagem apagada"),n("7:15 da noite","Exclusão A","71"),
   n("7:16 da noite","Editado certo","71 <Mensagem editada>"),
   n("7:22 da noite","Repetido A","71"),n("7:22 da noite","Vazio com acerto",""),
   n("7:23 da noite","Repetido B","Mensagem apagada"),
   n("7:25 da noite","Vazio com atraso",""),
   n("7:26 da noite","Repetido A","71"),n("7:26 da noite","Repetido B","71"),n("7:26 da noite","Repetido B","71"),
   n("7:28 da noite","Vazio com acerto","71"),n("7:28 da noite","Só exclusão","Mensagem apagada"),
   n("7:29 da noite","Exclusão B","Mensagem apagada"),n("7:30 da noite","Exclusão B","71"),
   n("7:31 da noite","Atraso A","71"),n("7:31 da noite","Atraso B","71"),n("7:34 da noite","Vazio com atraso","71"),
   n("7:59 da noite","Organização","Obrigado")
  ];
  const c=parseChat(lines.join("\n"));
  const r=analyze(c,{...rules,correct:"71",endMinute:"include"});
  expect(r.issues).toEqual([]);
  expect(r.counts).toEqual({correct:71,wrong:2,repeat:0,violation:2,unverifiable:1,outside:2,review:9});
  expect(r.people).toHaveLength(87);
  expect(r.people.filter(p=>p.evidence.some(e=>e.timing==="outside"&&(e.kind==="correct"||e.kind==="wrong")))).toHaveLength(3);
  expect(r.people.find(p=>p.label==="Vazio com atraso")?.reason).toContain("Palpite fora do horário");
  expect(r.people.find(p=>p.label==="Vazio com acerto")?.category).toBe("review");
 });
 it("distingue início ausente de fim ausente; não inventa falta de cobertura",()=>{
  const c=parseChat([msg("Organização","Boa noite","18:59"),msg("Pessoa","B","19:15"),msg("Organização","Obrigado","19:59")].join("\n"));
  expect(analyze(c,rules).issues).toEqual([]);
  expect(analyze(c,{...rules,start:"18:55"}).issues).toEqual([expect.stringContaining("sem cobertura do início")]);
  expect(analyze(c,{...rules,end:"20:00"}).issues).toEqual([expect.stringContaining("sem cobertura do encerramento")]);
 });
 it("IA não apaga evidência explícita, edição nem vazio",()=>{
  const c=parseChat([msg("Organização","Boa noite","18:59"),msg("Certa","B"),msg("Errada","A"),msg("Editada","B <Mensagem editada>"),msg("Vazia",""),msg("Organização","Obrigado","19:59")].join("\n"));
  const r=analyze(c,{...rules,aiInterpretations:{2:{classification:"not_answer"},3:{classification:"not_answer"},4:{classification:"not_answer"},5:{classification:"not_answer"}}});
  expect(r.counts).toMatchObject({correct:1,wrong:1,violation:1,review:1});
 });
 it("revisão manual não cria dois rótulos iguais na roleta",()=>{
  const r=run([msg("Ana","B"),msg("Âna","B")]);
  const first=review(r,r.people[0]!.key,"correct","Conferido");
  const second=review(first,r.people[1]!.key,"correct","Conferido");
  expect(second.counts).toMatchObject({correct:0,review:2});
 });
});
