# F0 — Preparação, baseline e isolamento

Data: 10/12/2026. Autoridade: [Fonte da Verdade](FONTE-DA-VERDADE.md). Registro R-0002. Não aprova publicação nem altera dados.

## Checklist de preparação

- [x] F0.1 — Identificar repositório, conta, branch, permissão e projeto Lovable corretos.
- [x] F0.2 — Confirmar SHA do editor e GitHub coincidentes no início da fase.
- [x] F0.3 — Confirmar banco ativo e baseline por SELECT agregado; registrar contagens.
- [x] F0.4 — Ler regras, registrar autorização do proprietário e ponto de retorno do código.
- [ ] F0.5 — Identificar build servido em produção e build instalado. Abrir Ajustes > Versão do app no aparelho usado; registrar data exibida e confrontar com build/publicação. Timestamp não é prova de SHA. Não atualizar durante gravação.
- [ ] F0.6 — Confirmar backup recente do banco no painel Database > Manage > Backups; registrar data, hora e cobertura. Não clicar Restore. Obter cópia JSON em Ajustes > Salvar cópia de cada conta relevante; conferir arquivo não vazio e, em laboratório, validação de formato; guardar privadamente. Copiar mídias/arquivos separadamente quando disponíveis. Não anexar dados reais ao repo. Antes de alterar persistência, verificar recuperação em ambiente isolado ou manter bloqueado.
- [ ] F0.7 — Laboratório reproduzível: clone do SHA auditado, dependências de lockfile, sem .env real no ambiente de teste; mocks de autenticação/Cloud/storage; bloquear tráfego para produção e qualquer conta fora do escopo. Sem provisionamento de novo serviço sem autorização. Verificar se GitHub CI isolado é viável quando clone local indisponível.
- [ ] F0.8 — Executar baseline: testes existentes (`npm run test` ou gerenciador compatível com bun.lock), tipos (`tsc --noEmit`), lint, build; registrar comandos/saídas, falhas e limitações. Não atribuir aprovação a testes históricos.
- [ ] F0.9 — Capturar evidência do incidente em mídia fictícia: 3–4 min, salvar local, prévia, tamanho, duração e arquivo recebido em conversa WhatsApp de teste; preservar original de ontem se ainda disponível, sem enviar publicamente. Ausência do original não impede reprodução controlada.
- [ ] F0.10 — Revisar gate F0 e decidir avanço, sem alteração do limite 200 ou da retenção 7 dias por padrão.

## Matriz de ensaios prioritários (planejada)

| Caso | Evidência esperada |
|---|---|
| V01 normal 1/3/5/10 min | Cronômetro, duração real, bytes, reprodução início/meio/fim, áudio |
| V02 evento final atrasado >2 s | Nenhum falso sucesso; último fragmento preservado |
| V03 tela bloqueada, app oculto, chamada, bateria | Interrupção sinalizada, mídia parcial preservada, recursos liberados |
| V04 rede perdida/retomada | Fila preservada, progresso, sem duplicação; comparação download/original |
| V05 WhatsApp teste | Comparar local e recebido; documento como alternativa manual |
| N01 2/50/100/150/200 nomes | Contagem, legibilidade adaptativa, ponteiro e ganhador correspondentes |
| N02 edição com filtro/duplicata | Mesmo índice e total; cancelar sem gravação; erro de rede mantém edição |
| N03 duas sessões | Conflitos tratados; nenhum resultado/participante trocado |
| R01 restauração fictícia | Dados, referências de logos e históricos preservados; sem restauração em produção |

## Reversão

Ponto de retorno funcional: 1726c73c33ace63a593501547c0dec811513e791. Não usar reset/force push. Se houver alteração futura, criar revert revisado, comparar diff e validar antes de publicar novamente com autorização. Reversão de código não reverte banco; alterações de dados/schema exigem backup e estratégia própria no fluxo Lovable. Nesta fase não existe mudança funcional para reverter.

## Resultado desta sessão

F0.1–F0.4 confirmados; F0.5–F0.10 pendentes. A versão instalada, backup, laboratório e testes não foram verificados. Não iniciar escrita no banco nem publicação. Não alterar nem consultar Vanzeiro ou Roletaenigma.

## Avanço R-0003

- F0.7 parcial: laboratório Node sem rede para rotina de gravação, arquivo-fonte conferido pelo SHA de blob; download integral segue bloqueado por DNS. F0.7 não concluída: faltam clone/dependências e ambiente de integração.
- F0.9 parcial: [LAB-V02](laboratorio/LAB-V02.md) reproduziu falha de finalização usando eventos e fragmentos fictícios; não é teste de vídeo real ou WhatsApp.
- F0.5/F0.6: pendentes de versão instalada e backup verificável. F0.8/F0.10 continuam abertas. Gate permanece fechado; sem mudança funcional.

## Avanço R-0004

- Laboratório parcial: experimento de finalização comparado com fonte original; 9 cenários, 10/10 asserções simuladas. [LAB-V03](laboratorio/LAB-V03.md). Não encerra F0.7/F0.9, nem itens A/B. F0.5/F0.6/F0.8/F0.10 ainda pendentes; nenhuma alteração funcional.

## Avanço R-0005

- LAB-V04: 12/12 casos de mídia sintética em Chromium offline após corrigir falso positivo na primeira rodada. F0.7/F0.9 avançadas, mas abertas: faltam integração, reprodução no aparelho e WhatsApp. Backup/versão e suíte integral pendentes. Nenhum gate funcional liberado.

## Avanço R-0006

- LAB-N01/N02: 72/72 verificações puras satisfeitas, 6264 comparações de ponteiro, 24 combinações de geometria. Não substitui UI/Canvas/Cloud/teste físico; F0 4/10, 80 itens abertos. Sem mudança funcional.

## Avanço R-0007

- Candidato funcional isolado: correcao-urgente-20261210, 29279fd7a7816f6e3c772c00466be7685002d68d. 9/9 asserções puras da edição; não representa aprovação do build nem do app. F0 permanece 4/10; sem backup, versão instalada, laboratório integral, teste físico ou autorização de publicação. Todos os 80 itens seguem abertos. Não mesclar candidato antes dos gates.

## Avanço R-0008

- Candidato 7a069bdfe6fc05ff68e4be6a8c1ab897f3bdd25e: conferência de mídia integrada, 17/17 asserções puras; F0 continua 4/10, backup e suíte integral pendentes. Gate independente Astra obrigatório antes de integração/publicação, conforme AUDITORIA-ASTRA.md. Nenhum item oficialmente encerrado.

## Avanço R-0009

- Candidato bb26bfeb132a1847224adaca345215245471544b incorpora confirmação de armazenamento e retry. 14/14 mocks de orquestração/bytes; sem backend ou IndexedDB real. F0 permanece 4/10; backup, versão instalada, suíte integral, aparelho e auditoria Astra pendentes. Nenhum item fechado.

## Avanço R-0010

- Candidata f99b24e05a070f0f9e293330fe23a3b88b661523: typecheck parcial de 3 módulos aprovado após correção TS2379; gravação nativa curta Chromium 1/2 formatos, WebM bloqueado. DNS/dependências impedem suíte integral. F0 permanece 4/10; backup, versão, compatibilidade, integração e auditoria Astra pendentes.

## Avanço R-0011

- Candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024: WebM streaming reconhecido em ensaio Chromium offline, 16/16 decisões esperadas; tipagem parcial passou. F0 4/10, pendências de laboratório integral, backup, versão, mídia nativa longa/áudio e testes físicos permanecem. Auditoria Astra obrigatória.

## Avanço R-0012

- LAB-R03: candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024 inalterada, gravação nativa 60s com áudio sintético, 15/15 decisões; 3 arquivos decodificados com avisos DTS e 9/9 marcadores. F0 4/10; backup, versão, suite integral e teste físico/Astra pendentes. Nenhum item oficialmente encerrado.

## Avanço R-0013

- Pacote de regressão e minuta Astra preparados, identidade de blobs verificada. Candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024 inalterada. F0 4/10; sem backup verificável, versão instalada, suíte integral ou ensaio físico. Astra não acionada; proprietário deve ser avisado antes de encaminhar. Nenhum item fechado.

## Avanço R-0015

- LAB-R05: módulo Opus experimental em b1fa1f602b1e1a7b9bb48ad7dd0ceb489fe2531b, 11/11 decisões esperadas e tipagem estrita parcial. Sem integração ao compartilhamento, MP4 pendente. F0 4/10; backup, versão, suíte integral, dispositivo e Astra pendentes. Nenhum item oficialmente encerrado.

## Avanço R-0016

- LAB-R06: candidata fcf8d61632adef71ab4e9753ae73802d468e0a78, 12/12 decisões MP4 fragmentado/Opus/AAC-LC e typecheck parcial; módulo não integrado. F0 4/10, backup/versão/suíte/aparelho/Astra pendentes. Nenhum item fechado.

## Avanço R-0017

- R-0017: candidata 7a9728c7aa2b2a24da73f5de83242ff5c58f7f56, integração do gate de áudio e vídeo. LAB-R07: 14/14 decisões de mídia em Chromium isolado e 6/6 marcadores de expectativa/finalização; 20/20 verificações, TypeScript estrito parcial de 3 módulos aprovado. Blob testado 39c1b9da1dabbb03fea72306dfb1f6e7aaa72700. Expectativa registrada da stream selecionada, persistida no nome v2, prévia/biblioteca passam pelo mesmo gate. Legados desconhecidos e MP4 não fragmentado não verificados, recuperação manual preservada. Sem prova de origem da falha, UI integrada, suíte, Android ou WhatsApp. Total histórico 208 verificações experimentais, não suíte. F0 4/10, backup/versão e suíte integral pendentes. Nenhum item encerrado.

## Avanço R-0018

- R-0018: candidata 093f83f146df072d2715291497cd461ec81217c7. LAB-R08: suspensão induzida do AudioContext causou lacuna máxima de 1986ms (controle 126ms); observador do módulo testado sinalizou interrupção e preservou trecho até 2,017s, lacuna máxima 2ms. Três cenários reais de 6s programados, não gravações completas no caso protegido. 11/11 testes simulados do módulo, typecheck estrito; blob bffbe98da09e5fee125e3a6a9d46201d05ff1691 confirmado. Integração no recorder: aguarda estado running por até 1,5s, verifica fontes e monitora suspensão/ended, libera listeners antes do cleanup. Não trata mute temporário como perda; risco de interrupções breves e congelamento de aba. Causa histórica e da Astra não demonstrada. Testes do recorder/Vitest não executados. 219 verificações experimentais históricas bem-sucedidas, mais 3 cenários reais observados nesta rodada (não suíte integral). F0 4/10; nenhum critério encerrado.

## Avanço R-0019

- R-0019: [LAB-R09](laboratorio/LAB-R09.md), candidata 093f83f146df072d2715291497cd461ec81217c7 inalterada. 4/4 cenários integrados locais (recorder real + Web Audio/MediaRecorder + syncVideo com backend em memória + inspeção após recarga); normal e ausência intencional aceitos, suspensão/abort bloqueados, 4/4 comparações negativas preservaram fila simulada. Oito fontes hash-verificadas e typecheck estrito parcial; compositor e grafo de som substituídos por test doubles. Suíte integral ainda bloqueada por DNS/Bun; sem UI/Android/WhatsApp/Cloud real ou backup. Histórico de 219 verificações experimentais mais 4 novos cenários compostos (223; não suíte integral). F0 4/10, nenhum item encerrado.

## Avanço R-0020

- R-0020: laboratório atual reconferido: Bun e resolução DNS de github.com/registry.npmjs.org indisponíveis; cache npm vazio, Docker indisponível. Repositório público ID 1491315674, sem workflows na candidata; GitHub Actions em runner padrão é gratuito para repo público (documentação oficial). Preparada minuta inerte R020-WORKFLOW-MINUTA.yml.txt, YAML lido, bash -n aprovado e 5 verificações estruturais locais. Compara SHAs fixos original/candidata, usa runner ubuntu-24.04 e contêiner sem rede durante testes/build, .env excluído, credenciais fictícias, dependências travadas sem scripts de instalação. Não executada nem ativada; permissões Actions não confirmadas (endpoint de consulta não disponível). Exige autorização específica para ativar workflow remoto, conforme PACOTE-REGRESSAO; avaliar scripts de instalação necessários, imagens e configuração real do runner, não relaxar isolamento. Nenhuma nova verificação funcional; 223 históricas mantidas; 80 critérios abertos, F0 4/10.

## Avanço R-0021

- R-0021: proprietário autorizou explicitamente ativação do CI gratuito. Branch exclusiva laboratorio-regressao-20261210, commit 76f2b1d2a8e32673f8843ac784bde7bc8155fce6, único arquivo novo .github/workflows/regressao-isolada.yml (minuta R020, apenas cabeçalho de autorização alterado). GitHub confirmou run 48584106264 com dois jobs para original e candidata 093f83f146df072d2715291497cd461ec81217c7; última consulta: regressao (candidata, 093f83f146df072d2715291497cd461ec81217c7): in_progress/sem conclusão; regressao (original, 1726c73c33ace63a593501547c0dec811513e791): in_progress/sem conclusão. Nenhum resultado de suíte contabilizado até leitura dos logs e códigos de saída. Runner padrão ubuntu-24.04 no repositório público, sem serviços pagos, sem deploy. Workflow exclui .env, instala lockfile sem scripts e prevê testes/build em Docker sem rede; execução efetiva desses controles ainda deve ser verificada nos logs. Main funcional e candidata preservadas. F0 4/10, 80 itens abertos, 223 verificações experimentais históricas mantidas.

## Preparação segura de backup (etapa fixa 3/4)

Roteiro em [PARECER-INTERNO-ENCERRAMENTO.md](PARECER-INTERNO-ENCERRAMENTO.md). Confirmado código do exportador JSON na rota ajustes; não foi executado backup real nem restauração. F0 permanece 4/10. Não publicar ou testar com escrita antes de isolamento e backup verificáveis.

## Confirmação do backup local (10/12/2026)

10/12/2026 — proprietário informou «Backup salvo» e esclareceu uso particular pela esposa, considerando desnecessárias cópias adicionais. Registrar backup JSON local como confirmado por declaração do proprietário, sem verificação independente do arquivo, sem afirmar inclusão de vídeos ou banco/Storage. Consulta anterior confirmou Lovable Cloud habilitado, mas ferramenta não oferece verificação/criação de backup integral. Não repetir solicitação de backup JSON nem exigir envio de dados privados. Uso particular não prova isolamento nem substitui testes. Eventual dispensa de cópia adicional é proposta do proprietário, não prova de backup completo, nem autorização de publicação ou dispensa geral de gates. Preservar dados existentes e versão original. Ação seguinte dentro do plano: concluir verificação técnica e preparar teste prático em ambiente comprovadamente isolado, com foco em gravação íntegra, WhatsApp e edição de nomes; sem criar sorteios fictícios em produção. Candidata inalterada; 166/166 testes prévios, hosting ainda inconclusivo, revisão interna preliminar consolidada; independência, prova física e release pendentes. Sem nova etapa, custo ou publicação.
