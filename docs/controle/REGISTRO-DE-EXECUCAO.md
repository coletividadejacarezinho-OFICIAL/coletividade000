# Registro de execução — Coletividade000

Autoridade: [Fonte da Verdade](FONTE-DA-VERDADE.md). Checklist: [Plano](PLANO-DE-CORRECAO.md). Registro cronológico append-only; corrigir equívocos com nova entrada, não apagar histórico.

## R-0001 — 10/12/2026 — auditoria e planejamento

- Escopo: somente Coletividade000. Baseline GitHub/Lovable `1726c73c33ace63a593501547c0dec811513e791`.
- Solicitações: vídeo estimado 3–4 min compartilhado como 9 s; nomes desaparecem em roletas grandes; edição de nome sem apagar/reinserir; plano e Fonte da Verdade no GitHub.
- Evidência de leitura: `src/lib/recorder.ts` (finalização, chunks, cleanup), `src/routes/index.tsx` (tempo e resultado), `src/components/roleta/VideoReadySheet.tsx` (share), `src/components/roleta/Wheel.tsx` (limiar showText), `src/routes/nomes.tsx` (sem edição), `src/lib/roleta.ts` (MAX_NAMES 200, crypto), `src/lib/video-store.tsx`, `src/lib/cloud-videos.ts`, `src/lib/video-upload.ts`, `src/lib/video-library.ts`, `src/lib/store.tsx`, `src/lib/backup.ts`, `drizzle/migrations/0004_private_draw_videos.sql`, `0007_restrict_video_operations.sql`, `AGENTS.md`, `roadmap.md`.
- Banco: contagens e configuração de buckets/RLS conforme Fonte da Verdade. Consultas SELECT agregadas, sem dados pessoais.
- Resultado: INC-02 e INC-03 confirmados por inspeção; riscos de INC-01 confirmados, causa exata não reproduzida; INC-04 sem objetos/linhas de vídeo na consulta, origem pendente; INC-05 hipótese de otimização.
- Plano: 80 itens abertos. Nenhum teste novo de build, mídia, WhatsApp ou aparelho real executado; nenhum item aprovado.
- Operação autorizada neste turno: somente documentação versionada. Sem alteração funcional, escrita no banco, publicação, alteração de visibilidade ou acesso ao Vanzeiro/roleta antiga.
- Próximo passo: F0; solicitar autorização de implementação e decidir capacidade/retenção conforme Fonte da Verdade.

## Modelo de entrada futura

- Registro ID/data/hora:
- Item/gate e incidente:
- Escopo conferido (repositório/projeto/ambiente):
- Autorização/decisão do proprietário:
- SHA base/candidato/publicado (quando aplicável):
- Operação e arquivos alterados:
- Evidência reproduzível (comando, resultado, artefato sanitizado):
- Estado: ABERTO | EM EXECUÇÃO | BLOQUEADO | VALIDADO EM TESTE | APROVADO | ADIADO
- Falhas/limitações e dependências:
- Reversão e próximos passos:

## R-0002 — 10/12/2026 — início autorizado de F0

- Autorização: proprietário respondeu “Sim pode iniciar” após apresentação do plano e da Fonte da Verdade. Mantidas restrições de publicação, capacidade e retenção.
- Identidade: GitHub ID 1491315674, conta coletividadejacarezinho-OFICIAL, push=true, main=33eb0a05a4ebae53f518621ec02cff613c7e5c43; Lovable ID 01ff49d9-d33e-4009-a170-828bf0f0394b, nome Coletividade000, latest_commit_sha idêntico, is_published=true, agentFinished=true; Cloud habilitado, stack supabase (gerenciado pelo Lovable).
- SELECT agregado no banco correto: roleta_access=0, roleta_account_state=4, roleta_state=1, roleta_videos=0, user_roles=1; draw-videos=0 objetos, merchant-logos=43 objetos. Nenhuma linha pessoal lida; contagens iguais às da auditoria. Isso não comprova identidade de conteúdo nem ausência de vídeo local.
- Código de reversão funcional preservado em 1726c73c33ace63a593501547c0dec811513e791; documentação em 33eb0a05a4ebae53f518621ec02cff613c7e5c43. Versão efetiva publicada ainda não vinculada ao SHA: consulta pública ao endereço falhou; editor confirma existência de publicação, não build servido. Tela Ajustes mostra timestamp de build, não SHA (AppVersionSettings.tsx, vite.config.ts).
- Laboratório: Node 22.16.0/npm 10.9.2 disponíveis, mas git ls-remote ao repositório correto falhou por DNS no ambiente local; nenhum build/teste executado. Estratégia selecionada: testes locais com mocks e rede bloqueada, sem credenciais reais; não criar draft/remix ou banco adicional automaticamente. Avaliar execução em branch de teste e CI isolada, sem segredos, sem deploy e sem conexão Cloud; confirmar viabilidade antes de executar.
- Backup: API conectada não oferece operação de backup/restore verificado. Solicitar conferência de Backups no painel e cópia local dos dados da roleta; backup do banco não substitui cópia de arquivos. Não restaurar produção para testar. Nenhuma exportação pessoal feita.
- Estado F0: EM EXECUÇÃO / BLOQUEADA nas verificações restantes. A01–H10 permanecem ABERTOS. Sem alteração funcional, escrita SQL, publicação, contratação ou acesso ao Vanzeiro/roleta antiga.
- Próximos passos: protocolo F0; confirmar backup e versão do celular, estabelecer laboratório isolado; preservar vídeo original de 9 s se disponível para diagnóstico sem publicar mídia no Git.

## R-0003 — 10/12/2026 — avanço de laboratório da F0

- Autorização: proprietário pediu realizar a próxima etapa conforme julgamento técnico. Identidade do repositório e main conferidas; lidas Fonte da Verdade, F0, Registro e AGENTS.
- Tentativa git ls-remote exclusivamente na Coletividade000: falhou por DNS. Node v22.16.0 disponível. Arquivo recorder.ts copiado do conector, hash-object 5711c5089f8a5b36d8cfce9489dc36349adde288 igual ao blob remoto.
- Executado ensaio isolado [LAB-V02](laboratorio/LAB-V02.md), quatro cenários: normal, evento final atrasado, stop lança erro, interrupção. Asserções diagnósticas confirmaram dois casos de falso sucesso: 9/240 bytes sintéticos sem flag de interrupção após timeout e 9 bytes recuperados sem flag após exceção. Não confundir bytes com segundos nem atribuir a causa do vídeo real.
- F0.7 e F0.9 parcialmente avançadas, não encerradas. F0.5/F0.6/F0.8/F0.10 pendentes; 4/10 verificações F0 completas, 80 itens de correção abertos. Próximo passo: confirmar backup e versão instalada, preparar suíte integral e validar caso real em ambiente isolado.
- Apenas documentação e artefato textual do harness em docs/controle; nenhum código funcional modificado, nenhuma escrita no banco, nenhum serviço contratado, nenhuma publicação. Nenhum acesso ao Vanzeiro ou à outra roleta.

## R-0004 — 10/12/2026 — experimento isolado de correção

- Proprietário autorizou avanço técnico; identidade e documentos conferidos, base 749759661daa39247f33dbc9ad41334b2d48bc33. Sem acesso ao Vanzeiro/roleta antiga.
- Preparada cópia experimental do gravador sem alterar src. Primeira tentativa de harness falhou na transformação TS; instrumento corrigido. Comparação original/experimento em nove cenários; 10/10 asserções simuladas satisfeitas. Evidências [LAB-V03](laboratorio/LAB-V03.md) e JSON adjacente.
- Correção proposta: aguardar evento final, distinguir recuperação parcial de finalização normal, manter liberação imediata em interrupções. Watchdog 10s escolhido para experimento; reavaliar com aparelhos reais.
- F0 continua aberta (4/10 completos); versão instalada e backup não confirmados, suíte integral não executada. 80 itens abertos. Próximos: obter backup/versão, validar duração de mídia e integração UI/compartilhamento antes de merge funcional. Sem escrita no banco, publicação ou contratação.

## R-0005 — 10/12/2026 — verificação experimental de duração e estrutura

- Autorização: proprietário respondeu “Pode fazer” ao plano de verificação de duração e bloqueio experimental. Coletividade000 exclusivamente; identidade e main 4a3ce4e427a8356b0ed85d2d2107d716c03ee3f3 conferidas.
- [LAB-V04](laboratorio/LAB-V04.md): vídeos sintéticos MP4/WebM de 240 e 9s em Chromium 144.0.7559.96 offline; primeira rodada 10/11, corte MP4 com metadata intacta passou indevidamente. Adicionado teste de limites estruturais; corrigido erro intermediário do harness; rodada válida 12/12. Resultados e código experimental versionados. Não houve chamada de share real, teste de áudio, Android, Cloud ou WhatsApp. Limites e possíveis falsos bloqueios explicitados.
- A04/A05/A06/A08/B04/B06 experimentais; todos os 80 itens seguem abertos; F0 4/10 completa. Não alterado src, banco, retenção, limite ou publicação. Sem novo serviço e sem acesso ao Vanzeiro/roleta antiga. Pendem backup, versão instalada, laboratório de integração, teste real e gates.

## R-0006 — 10/12/2026 — experimentos de nomes

- Autorização: proprietário pediu próxima etapa (correções de nomes). Identidade, main 4156e504f77d079ab03d035dc1bd8306fe14966f, Fonte da Verdade, plano, registro e AGENTS conferidos. Escopo exclusivamente Coletividade000.
- [LAB-N01/N02](laboratorio/LAB-N01-N02.md): 72/72 verificações em isolado JS, 6264 comparações da matemática original do ponteiro, 24 combinações de geometria. Proposta para edição com snapshot, validação e locks; modo denso numerado e nome completo externo. Limite 200 mantido. Não renderizado UI/canvas nem feita escrita/integração Cloud. Risco de lançar no mutate antes de finally documentado. Evidência JSON e reprodutor anexos.
- Todos 80 itens abertos, F0 4/10. Backup, versão, integração e teste físico pendentes; nenhum merge funcional, publicação, alteração de dados ou acesso ao Vanzeiro/roleta antiga.

## R-0007 — 10/12/2026 — candidato funcional urgente separado

- Proprietário informou que precisa usar o app hoje, deseja versão corrigida e pediu status contínuo de etapas feitas e faltantes. Escopo e identidade confirmados: Coletividade000 somente.
- Branch `correcao-urgente-20261210`, candidato `29279fd7a7816f6e3c772c00466be7685002d68d`, base `31056ffb56e4514cdeddd40d2557ff502c87ccad`; diff verificado com 9 arquivos (8 fontes/testes, 1 documento). Candidato implementa edição por posição/snapshot e CAS, formulário, pesquisa numérica, marcadores densos e número/nome durante giro; integra gravador experimental e trava de finalização, bloqueando share imediato de vídeo explicitamente interrompido. Não inclui validação real de duração/estrutura nem persistência de flag ou bloqueio da biblioteca; essas pendências impedem considerar vídeo corrigido integralmente.
- 9/9 asserções puras executadas sobre nova função planParticipantEdit, com helpers originais, sem rede e dados fictícios. Testes do recorder adaptados, não executados. Clone integral segue indisponível por DNS no contêiner; nenhum workflow GitHub encontrado na árvore base. Sem build/typecheck/Vitest/React/Cloud/Android/WhatsApp. Revisão e validação obrigatórias. Limite 200, retenção 7 dias preservados.
- Decisão: antecipar candidato de código em branch isolada, sem aplicar à produção, não fechar F0 nem itens de aceitação. Backup e versão instalada continuam pendentes; nenhuma alteração de schema, dados, serviços ou publicação. Vanzeiro e outra roleta não acessados. Para uso atual, recomendar gravação de tela nativa e conferir arquivo local antes de enviar; nunca repetir sorteio oficial por falha de gravação.
- Próximo: validar backup, ambiente integral e integração, priorizar pacote urgente. Nenhuma promessa de disponibilidade no mesmo dia sem evidências e aprovação de publicação.

## R-0008 — 10/12/2026 — validação integrada na candidata e gate Astra

- Proprietário autorizou próxima etapa e determinou que Astra execute testes independentes antes de implementar na versão original. Identidade e refs confirmadas; apenas Coletividade000.
- Candidato 7a069bdfe6fc05ff68e4be6a8c1ab897f3bdd25e, anterior 29279fd7a7816f6e3c772c00466be7685002d68d, branch correcao-urgente-20261210; diff incremental de oito arquivos, seis fontes/testes e dois documentos/evidências. Adicionado módulo de integridade, duração monotônica do gravador, estado de conferência, bloqueio conservador de share e caminho único de prévia na biblioteca. Prefixo versionado no campo file_name existente distingue encerramento normal de interrupção; não prova mídia íntegra. Duração gravada é esperada, duração medida na prévia. Recuperação por download preservada. Não muda schema, limite, retenção ou dados reais.
- 17/17 asserções puras da função candidata executadas, não Vitest/build/typecheck/DOM real. Testes de mídia antigos não substituem integração. Pode haver bloqueio conservador de WebM/MP4 de estrutura indefinida ou legados; confirmar comportamento em Android antes de release. Fila Cloud ainda não investigada integralmente.
- D-09 e [AUDITORIA-ASTRA.md](AUDITORIA-ASTRA.md) obrigatórios: relatório independente do SHA final antes de qualquer merge funcional ou publicação, mais gates anteriores e autorização expressa. Astra não foi acionada nem aprovou nada nesta sessão. F0 4/10; 80 itens abertos; main somente documentos. Nenhuma escrita em banco, publicação, contratação, acesso a Vanzeiro ou roleta antiga.

## R-0009 — 10/12/2026 — armazenamento e confirmação de vídeos na candidata

- Proprietário pediu próxima etapa. Identidade e refs conferidas; escopo exclusivo Coletividade000; candidato anterior 7a069bdfe6fc05ff68e4be6a8c1ab897f3bdd25e, novo `bb26bfeb132a1847224adaca345215245471544b` em `correcao-urgente-20261210` (11 arquivos, 8 fontes/testes, 3 documentos/evidências). Relatório LAB-V05 na branch candidata.
- Identificado risco de update sem select confirmar zero linhas sem erro e remover fila sem verificar conteúdo; também falha local em memória podia sumir da lista após refresh. Não provada causa do zero vídeos observado na auditoria. Candidata reserva/valida metadados, tenta recuperar objeto já enviado, envia sem sobrescrever quando leitura falha, compara bytes em blocos de 1 MiB, exige retorno de registro ready na conta correta e só então remove fila em transação que preserva tombstone. Estados de espera/falha/registro/confirmado e retry manual. Nenhuma mudança de schema, retenção ou limite.
- 14/14 verificações de syncVideo/sameVideoBytes em isolado JS com dados fictícios e mocks; teste de integração ajustado, não executado. Sem Cloud, TUS real, IndexedDB real, build, typecheck, Vitest ou Android. Download integral de conferência aumenta tráfego e uso de memória; medir. Verificar corrida entre abas, expiração, falso bloqueio de mídia, conta, fila e recuperação. A confirmação de bytes não certifica a gravação completa.
- Total histórico: 134 verificações heterogêneas, não uma suíte integral. F0 4/10; 80 itens oficialmente abertos; B05–B10 parcialmente avançados, não aprovados. Próxima etapa: revisão e suíte integral, preparar entrega Astra. Backup e versão instalada continuam bloqueios; D-09 exige aprovação independente do SHA final e autorização antes de merge/publicação. Main só documentação. Nenhum acesso Vanzeiro/roleta antiga, escrita no banco, publicação ou contratação.

## R-0010 — 10/12/2026 — revisão de regressão e bloqueio de compatibilidade

- Proprietário pediu próxima etapa. Coletividade000 exclusivamente, refs conferidas; anterior bb26bfeb132a1847224adaca345215245471544b, candidato `f99b24e05a070f0f9e293330fe23a3b88b661523` em `correcao-urgente-20261210`. Diff funcional acumulado 17 arquivos src vs baseline original; revisão incremental de 3 arquivos (1 fonte, 2 evidências). LAB-R01 na candidata.
- DNS GitHub e registry indisponível no contêiner, Bun ausente. TypeScript 5.8.3 disponível; blobs de 3 módulos verificados. Erro TS2379 confirmado com exactOptionalPropertyTypes em video-integrity.ts, corrigido, blob 640edd0a4d3a6f63fa6f6cdc13c005784f496f07 verificado no GitHub. Typecheck parcial conjunto sem erros; sem Vitest/lint/build integral.
- MediaRecorder real em Chromium 144.0.7559.96 offline, canvas sintético, 3s por formato sem som/câmera; MP4/VP9 5815 bytes, esperado 3.0015s, observado 2.9331s, eligible; WebM/VP8 3168 bytes, esperado 3.0006s, observado indisponível, estrutura null, unverified. 1/2 formatos aceitos; compatibilidade NÃO aprovada. Não remover proteção de arquivos incompletos; resolver via abordagem testada. Não comprova WhatsApp/Android, vídeo longo ou incidente de 9s.
- Histórico de 134 verificações experimentais anteriores preservado; não misturar com 3 módulos compilados e resultado 1/2. F0 4/10, 80 itens abertos. Astra ainda pendente, sem backup/versão e suíte completa. Sem alteração funcional na main, escrita no banco, publicação, contratação ou acesso ao Vanzeiro/roleta antiga.

## R-0011 — 10/12/2026 — compatibilidade WebM streaming

- Proprietário pediu próxima etapa. Identidade e refs conferidas. Candidata anterior f99b24e05a070f0f9e293330fe23a3b88b661523, nova `e0c90caafd8c40e93a6c77fdb67ec4388bc61024` em `correcao-urgente-20261210`; 3 arquivos (1 fonte, 2 evidências). Hash do módulo local testado e remoto confirmado f9e3a8fe1bf21b80154d82b742001c2a481fda94.
- Diagnóstico real Chromium: seek ao fim resolveu Infinity para duração medida de 2,9s em VP8/VP9. Validação estrutural streaming reconhece Segment/Cluster indefinido, verifica limites de elementos e presença de Info/Tracks/blocos. Layouts não reconhecidos não validados. Não inventa duração, não modifica arquivos, não altera tolerância.
- Typecheck estrito do módulo sem erros; 16/16 decisões esperadas em Chromium offline: três gravações nativas curtas de ~3s (VP8/VP9/MP4 VP9), dois arquivos FFmpeg de 240s aceitos, onze casos truncados/divergentes/interrompidos bloqueados. LAB-R02 na candidata. Não é suíte integral; sem gravação longa nativa, áudio, múltiplos clusters, Android/iOS ou WhatsApp. Parser não verifica todos samples, corte em fronteira dentro da tolerância pode escapar. Layouts alternativos permanecem não verificados. 
- Próxima prioridade: gravação longa nativa com áudio, regressões restantes, ambiente integral e preparação Astra. F0 4/10, 80 itens abertos. Sem aprovação independente, backup/versão, merge funcional ou publicação. Sem acesso ao Vanzeiro/roleta antiga, banco real ou contratação.

## R-0012 — 10/12/2026 — gravação contínua com áudio sintético

- Proprietário pediu próxima etapa. Identidade e refs conferidas, candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024 preservada (sem mudança funcional). Blob validado f9e3a8fe1bf21b80154d82b742001c2a481fda94. Typecheck estrito do módulo passou.
- LAB-R03: Chromium real offline, 60,001s simultâneos de VP8/Opus, VP9/Opus, MP4 VP9/Opus; 15/15 decisões esperadas (3 íntegros aceitos, 12 negativos bloqueados, inclusive prefixos WebM 9,108s e 9,227s). FFmpeg decodificação integral retornou zero em 3 arquivos, com avisos DTS (16/16/15); 9/9 pares áudio/imagem em 5/30/55s confirmados. Não confundir com teste de áudio real, sincronia fina, câmera ou WhatsApp. Relatório e medidas condensadas versionados em main.
- Histórico de 165 verificações experimentais de decisão, separadas de decodificação/marcadores; suíte integral não executada. F0 4/10, 80 itens oficialmente abertos. Backup/versão, gravações 3/4/5/10min, teste Android, H.264/AAC, Cloud, revisão independente Astra e autorização ainda bloqueiam publicação. Próxima: preparar pacote integral de regressão e entrega à Astra, sem ampliar funcionalidades. Sem código funcional na main, banco real, publicação, contratação ou acesso ao Vanzeiro/roleta antiga.

## R-0013 — 10/12/2026 — preparação de handoff independente

- Proprietário autorizou preparar pacote e solicitou aviso antes de enviar à Astra, com prompt para encaminhamento. Astra não acionada. Identidade/ref confirmadas; candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024 preservada. Comparadas árvores completas não truncadas original/main/candidata: 0 diferenças não documentais em main vs original, 17 arquivos src alterados/adicionados na candidata, nenhum lock/migração/config alterado; 25 arquivos de teste inventariados. Não comprova versão servida. 
- Criados PACOTE-REGRESSAO.md, MATRIZ-REGRESSAO.md, MANIFESTO-REGRESSAO.json, PROMPT-ASTRA.md. Matriz: {"Parcial":38,"Pendente":32,"Bloqueado":8,"Condicional":2}, 0 aprovados, todos 80 abertos. Comandos e gates definidos para auditoria real; nenhum novo teste funcional/suíte/build executado nesta etapa. F0 4/10, 165 verificações históricas mantidas. Avisar proprietário antes de encaminhar. Sem escrita banco, alteração funcional, publicação, contratação ou acesso a Vanzeiro/roleta antiga.

## R-0014 — 10/12/2026 — limite Astra e falha de integridade de áudio

- Proprietário mostrou captura parcial da sessão Astra e informou não poder aguardar renovação de limite. Relato de gravações 1/3/4/5/10 min aceitas pelo validador, lacunas e timestamp repetido no áudio de 4 min; relatório final não disponível. Árvores main/candidata verificadas, sem relatório novo encontrado nelas; não acessado workspace Astra. Gate D-09 pendente.
- [LAB-R04](laboratorio/LAB-R04.md): reprodução local real Chromium offline com módulo da candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024 e dados fictícios LAB-R03; FFmpeg gerou lacuna de áudio confirmada por FFprobe 10,011s, e versão sem áudio. Controle e ambos defeitos aceitos; 2 falhas em 3 casos com áudio esperado. Não demonstra causa original. Não somar como testes aprovados. Necessário distinguir áudio esperado, silêncio/sem mic válido, e continuidade. F0 4/10, 80 itens abertos, 165 verificações históricas mantidas. Sem alteração da candidata, main somente documentação, sem banco/produção/Vanzeiro/roleta antiga/contratação. Para uso imediato, orientar gravação de tela e envio manual conferido. Nenhuma autorização para substituir auditoria independente ou publicar presumida.

## R-0015 — 10/12/2026 — inspeção experimental da continuidade Opus

- Proprietário autorizou continuar sem esperar Astra. Escopo e refs verificados, candidata anterior e0c90caafd8c40e93a6c77fdb67ec4388bc61024, nova `b1fa1f602b1e1a7b9bb48ad7dd0ceb489fe2531b` na branch `correcao-urgente-20261210` (1 módulo experimental e 3 documentos/evidências). Blob 299d1dc1ebbeb3128b8df01c4b07f230fb83bbdb conferido após upload. LAB-R05 na candidata. TypeScript estrito do módulo passou, 11/11 decisões esperadas no Node com Blob real e mídias fictícias locais LAB-R03/R04. Lacuna 10011ms detectada; ausência requerida, ausência intencional, silêncio codificado e timestamp duplicado distinguidos; MP4, desconhecido e truncado não verificados. Limiares experimentais 250ms entre pacotes, 500ms bordas. Não é decodificação completa nem validação física. O módulo ainda não é chamado pelo app; não declarar compartilhamento corrigido. Próximo: MP4, metadado de expectativa, integração e origem das lacunas.
- Histórico 176 verificações experimentais bem-sucedidas, sem somar como suíte integral; F0 4/10, 80 itens abertos. Manifesto e prompt atualizados para novo SHA, que exige auditoria independente. Astra não acionada, relatório interrompido indisponível; sem autorização de substituição ou publicação. Main somente documentação, sem dados reais, migração, gasto ou intervenção Vanzeiro/roleta antiga.

## R-0016 — 10/12/2026 — análise MP4 fragmentado

- Proprietário pediu retomada após mensagem removida. Conferência confirmou que R-0015 e seu código estavam salvos. Escopo/refs conferidos. Novo SHA candidato fcf8d61632adef71ab4e9753ae73802d468e0a78, anterior b1fa1f602b1e1a7b9bb48ad7dd0ceb489fe2531b, branch correcao-urgente-20261210. Módulo experimental MP4 fragmentado blob 5433161e08e72b51f7f1f32c5c27472ab6efb353 confirmado no GitHub. LAB-R06 contém protocolo, runner e medidas condensadas.
- TypeScript estrito aprovado após ajuste de tipagem. Node/Blob real, mídia fictícia FFmpeg e nativa LAB-R03: 12/12 decisões esperadas. Opus com lacuna 9952,58ms e AAC-LC com lacuna 9990,60ms detectados; áudio contínuo e silêncio codificado aceitos; sem áudio distingue expectativa; MP4 não fragmentado/desconhecido/truncado não verificados. Não é teste de áudio real Android, WhatsApp, decodificação completa ou solução da origem. Não integrado à prévia/biblioteca. Limites experimentais mantidos. Próxima: integração, expectativa persistente, regressão e auditoria do novo SHA.
- 188 verificações históricas bem-sucedidas (não suíte), 19 arquivos src alterados frente ao original; main funcional preservada, nenhum item aprovado, F0 4/10, 80 abertos. Manifesto e prompt atualizados. Astra não acionada; relatório independente, backup, suíte e aparelho pendentes. Sem banco, publicação, gasto ou Vanzeiro/roleta antiga.

## R-0017 — 10/12/2026 — integração da conferência de áudio

- Proprietário autorizou próxima etapa; identidade e refs confirmadas. R-0017: candidata 7a9728c7aa2b2a24da73f5de83242ff5c58f7f56, integração do gate de áudio e vídeo. LAB-R07: 14/14 decisões de mídia em Chromium isolado e 6/6 marcadores de expectativa/finalização; 20/20 verificações, TypeScript estrito parcial de 3 módulos aprovado. Blob testado 39c1b9da1dabbb03fea72306dfb1f6e7aaa72700. Expectativa registrada da stream selecionada, persistida no nome v2, prévia/biblioteca passam pelo mesmo gate. Legados desconhecidos e MP4 não fragmentado não verificados, recuperação manual preservada. Sem prova de origem da falha, UI integrada, suíte, Android ou WhatsApp. Total histórico 208 verificações experimentais, não suíte.
- Diff incremental 9 arquivos, 7 código/testes e 2 evidências; 20 arquivos src diferentes do baseline original, zero alteração não documental na main. Testes Vitest ajustados mas não executados. A08/A09 continuam abertos; F0 4/10 e 80 critérios abertos. Gate Astra obrigatório, relatório anterior interrompido e novo SHA precisa auditoria. Sem banco real, migrações, publicação, contratação ou acesso ao Vanzeiro/roleta antiga.

## R-0018 — 10/12/2026 — monitoramento da continuidade da captura

- Proprietário pediu próxima etapa. R-0018: candidata 093f83f146df072d2715291497cd461ec81217c7. LAB-R08: suspensão induzida do AudioContext causou lacuna máxima de 1986ms (controle 126ms); observador do módulo testado sinalizou interrupção e preservou trecho até 2,017s, lacuna máxima 2ms. Três cenários reais de 6s programados, não gravações completas no caso protegido. 11/11 testes simulados do módulo, typecheck estrito; blob bffbe98da09e5fee125e3a6a9d46201d05ff1691 confirmado. Integração no recorder: aguarda estado running por até 1,5s, verifica fontes e monitora suspensão/ended, libera listeners antes do cleanup. Não trata mute temporário como perda; risco de interrupções breves e congelamento de aba. Causa histórica e da Astra não demonstrada. Testes do recorder/Vitest não executados. 219 verificações experimentais históricas bem-sucedidas, mais 3 cenários reais observados nesta rodada (não suíte integral).
- Diff incremental: quatro arquivos src e dois documentos de evidência. 22 arquivos src distintos do baseline; main sem alterações não documentais. F0 4/10, 80 critérios abertos. Sem autorização de integração à main ou publicação; sem banco, gastos ou acesso a Vanzeiro/roleta antiga.

## R-0019 — 10/12/2026 — regressão integrada parcial

- Proprietário pediu próxima etapa. R-0019: [LAB-R09](laboratorio/LAB-R09.md), candidata 093f83f146df072d2715291497cd461ec81217c7 inalterada. 4/4 cenários integrados locais (recorder real + Web Audio/MediaRecorder + syncVideo com backend em memória + inspeção após recarga); normal e ausência intencional aceitos, suspensão/abort bloqueados, 4/4 comparações negativas preservaram fila simulada. Oito fontes hash-verificadas e typecheck estrito parcial; compositor e grafo de som substituídos por test doubles. Suíte integral ainda bloqueada por DNS/Bun; sem UI/Android/WhatsApp/Cloud real ou backup. Histórico de 219 verificações experimentais mais 4 novos cenários compostos (223; não suíte integral).
- Sem alteração funcional: candidata preservada. F0 4/10, 80 critérios oficialmente abertos. Sem alteração no banco, produção, gastos ou acesso ao Vanzeiro/roleta antiga. H08 e gate Astra continuam bloqueados. Não substituir auditoria independente nem repetir ensaios isolados como se fossem suíte.

## R-0020 — 10/12/2026 — preparação de alternativa gratuita para regressão integral

- R-0020: laboratório atual reconferido: Bun e resolução DNS de github.com/registry.npmjs.org indisponíveis; cache npm vazio, Docker indisponível. Repositório público ID 1491315674, sem workflows na candidata; GitHub Actions em runner padrão é gratuito para repo público (documentação oficial). Preparada minuta inerte R020-WORKFLOW-MINUTA.yml.txt, YAML lido, bash -n aprovado e 5 verificações estruturais locais. Compara SHAs fixos original/candidata, usa runner ubuntu-24.04 e contêiner sem rede durante testes/build, .env excluído, credenciais fictícias, dependências travadas sem scripts de instalação. Não executada nem ativada; permissões Actions não confirmadas (endpoint de consulta não disponível). Exige autorização específica para ativar workflow remoto, conforme PACOTE-REGRESSAO; avaliar scripts de instalação necessários, imagens e configuração real do runner, não relaxar isolamento. Nenhuma nova verificação funcional; 223 históricas mantidas; 80 critérios abertos, F0 4/10.
- Candidata 093f83f146df072d2715291497cd461ec81217c7 inalterada. Main somente documentação. Nenhum workflow ativo, execução remota, gasto, banco, publicação ou acesso a outro projeto.

## R-0021 — 10/12/2026 — ativação autorizada da regressão em CI

- R-0021: proprietário autorizou explicitamente ativação do CI gratuito. Branch exclusiva laboratorio-regressao-20261210, commit 76f2b1d2a8e32673f8843ac784bde7bc8155fce6, único arquivo novo .github/workflows/regressao-isolada.yml (minuta R020, apenas cabeçalho de autorização alterado). GitHub confirmou run 48584106264 com dois jobs para original e candidata 093f83f146df072d2715291497cd461ec81217c7; última consulta: regressao (candidata, 093f83f146df072d2715291497cd461ec81217c7): in_progress/sem conclusão; regressao (original, 1726c73c33ace63a593501547c0dec811513e791): in_progress/sem conclusão. Nenhum resultado de suíte contabilizado até leitura dos logs e códigos de saída. Runner padrão ubuntu-24.04 no repositório público, sem serviços pagos, sem deploy. Workflow exclui .env, instala lockfile sem scripts e prevê testes/build em Docker sem rede; execução efetiva desses controles ainda deve ser verificada nos logs. Main funcional e candidata preservadas. F0 4/10, 80 itens abertos, 223 verificações experimentais históricas mantidas.
- Execução: https://github.com/coletividadejacarezinho-OFICIAL/coletividade000/actions/runs/48584106264. Nenhuma autorização de merge funcional ou publicação. Nenhum acesso a Vanzeiro/roleta antiga. Resultados ainda não apurados.

## R-0022 — 10/12/2026 — resultados CI

- R-0022: run CI 48584106264 concluída com failure em ambos os jobs. Logs: original Vitest 141/141 (24 arquivos), TypeScript 0, ESLint 312 erros/18 avisos, build 0. Candidata Vitest 164/165 (24 arquivos aprovados, 1 reprovado), TypeScript 0, ESLint 651 erros/18 avisos (649 erros Prettier e 2 no-useless-escape), build 0. Regressão de teste a investigar: src/test/video-store.test.tsx:77, keeps the offline blob and uploads automatically when internet returns; esperava saved, recebeu failed. Não concluir ainda se defeito de implementação ou mock. Ambos builds apresentam glob Workbox sem correspondência e precache 1 entrada (0.00 KiB); investigar impacto PWA separadamente. Candidata inalterada. 223 verificações experimentais históricas mantidas separadas da suíte real. Nenhum critério encerrado; auditoria independente, backup e teste físico pendentes.
- Logs de referência: https://github.com/coletividadejacarezinho-OFICIAL/coletividade000/actions/runs/48584106264. Sem nova execução, sem código funcional, banco, gastos ou outros projetos.

## R-0023 — 10/12/2026 — diagnóstico e ajuste de teste offline

- R-0023: investigada falha de retomada offline. Hipótese a confirmar: Blob do JSDOM 20 não possui arrayBuffer(), utilizado pela comparação real de bytes. Alterado exclusivamente src/test/video-store.test.tsx para usar Blob real de node:buffer no teste (sem mock da comparação), manter teste de retomada e divergência de mesmo tamanho, reforçar chamadas/ordem da confirmação e incluir teste direto de bytes. Candidata 4f9277a6128461dbdf4cb95588f06c261ce13dcd; código funcional inalterado em relação a 093f83f146df072d2715291497cd461ec81217c7. Run CI 48585719947, workflow b0e2c5dc5de456e5a0e9f7ac5ec4ed5b7a65d5c0, última consulta: in_progress/sem conclusão. Incluídos diagnóstico BLOB_API e contagem de arquivos JS/CSS em dist/client e .output/public; isolamento e SHAs fixos preservados. Hipótese e correção de teste ainda não validadas pelos logs. Formatação geral e aviso PWA permanecem pendentes, sem alterar critérios. Nenhum item aprovado ou publicação.
- Execução: https://github.com/coletividadejacarezinho-OFICIAL/coletividade000/actions/runs/48585719947. Nenhum acesso a outro projeto, banco, deploy ou contratação.
