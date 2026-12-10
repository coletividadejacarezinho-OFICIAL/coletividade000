# Fonte da Verdade — Coletividade000

**Registro inicial:** 10/12/2026 (America/Sao_Paulo). **Estado:** F0 em execução, autorizado pelo proprietário em 10/12/2026; correções funcionais condicionadas aos gates. **Responsável pela aprovação:** proprietário do projeto.

## 1. Identidade e limite absoluto de escopo

- Conta GitHub: coletividadejacarezinho-OFICIAL.
- Repositório único autorizado: `coletividadejacarezinho-OFICIAL/coletividade000` (ID 1491315674), branch conectada `main`.
- Lovable: Coletividade000, ID `01ff49d9-d33e-4009-a170-828bf0f0394b`.
- Editor: https://lovable.dev/projects/01ff49d9-d33e-4009-a170-828bf0f0394b
- Produção: https://coletividade000.lovable.app
- Banco: Lovable Cloud (PostgreSQL, infraestrutura Supabase), pertencente exclusivamente ao ID Lovable acima.
- **Fora do escopo:** Vanzeiro, suas contas, projetos, repositórios, bancos, segredos, automações e publicações; também a outra roleta `enigma-prize-spinner` (Roletaenigma). Não consultar, testar, alterar, sincronizar ou reutilizar credenciais desses projetos. Se a identidade divergir, PARAR sem escrita.
- Antes de toda operação, conferir conta selecionada, ID, repositório, branch e alvo. Rascunho Lovable ou branch Git não garante banco isolado: conferir backend antes de qualquer teste.

## 2. Hierarquia documental

Este arquivo é o ponto de entrada obrigatório para o trabalho atual. [Plano de correção](PLANO-DE-CORRECAO.md) contém os 80 itens e seus critérios; [Registro de execução](REGISTRO-DE-EXECUCAO.md) contém evidências e decisões. `AGENTS.md` mantém as regras técnicas já existentes (inclusive o bloco gerenciado pelo Lovable); `roadmap.md` é histórico de entregas anteriores. Não confundir caixas antigas marcadas com novas validações. Em conflito entre documentos ou autorizações, parar e registrar a divergência; nunca presumir autorização. A realidade do código, banco e publicação prevalece sobre alegações não verificadas. Corrigir documentos juntos, sem apagar histórico.

## 3. Baseline de auditoria

- GitHub e Lovable editor verificados no commit `1726c73c33ace63a593501547c0dec811513e791`. A versão efetiva servida ao celular e a publicação ainda não foram comparadas com esse commit.
- GitHub: leitura e escrita autorizadas. Lovable: projeto e SQL de leitura verificados. Não houve escrita no banco, execução de migração, teste de escrita ou publicação durante a auditoria.
- Banco: cinco tabelas public com RLS ativo. Contagens verificadas: roleta_access 0; roleta_account_state 4; roleta_state 1; roleta_videos 0; user_roles 1. Contagem é fotografia, não meta nem garantia de integridade.
- Storage: buckets privados merchant-logos (43 objetos, 698384 bytes no momento da leitura) e draw-videos (nenhum objeto retornado na consulta agregada); limite do bucket de vídeos 524288000 bytes (500 MiB). Retenção configurada no código/migração: sete dias. Não concluir que os vídeos de todos os dispositivos inexistem; a fila local, versão instalada, conta e upload precisam ser verificados.
- Requisições: painel apresentado pelo proprietário indicava 12,1 mil em sete dias; polling de estado a cada 5 s e de vídeo a cada 30 s quando aplicável. Causalidade/custo ainda não medidos.
- GitHub estava público na última consulta; existe .env versionado. Não copiar valores, tokens ou dados pessoais para documentação; revisar natureza das variáveis e recomendar privacidade; não alterar visibilidade ou segredos sem autorização específica.

## 4. Incidentes prioritários

| ID | Situação | Evidência | Estado |
|---|---|---|---|
| INC-01 | Gravação estimada em 3–4 min enviada com 9 s pelo WhatsApp (relato do proprietário em 10/12) | recorder.ts:145–196; index.tsx:342–390; VideoReadySheet.tsx:46–69. Arquivo não vazio aceito, fallback 2 s, cleanup antes de confirmação final, duração de relógio, sem checagem de mídia antes de compartilhar | Falha de finalização silenciosa reproduzida em laboratório (R-0003/LAB-V02); causa do caso real não comprovada |
| INC-02 | Nomes desaparecem em roletas densas | Wheel.tsx:88–115: showText = fontSize >= 6.5, dependente do raio e quantidade | Defeito confirmado por inspeção; limiar em aparelho real pendente |
| INC-03 | Correção de nome exige excluir e adicionar | nomes.tsx:46–117, 202–218: adicionar, pesquisar, remover; sem edição | Defeito funcional confirmado por inspeção |
| INC-04 | Sem vídeos registrados na nuvem durante auditoria | consulta agregada roleta_videos e storage.objects; fila local e upload previstos em código | Investigação aberta, não prova de perda |
| INC-05 | Consumo de requisições | polling em store.tsx:183–190 e video-store.tsx:138–159 | Oportunidade de otimização; medir antes/depois |

## 5. Regras de execução

1. Planejamento, implementação, validação, merge e publicação são fases distintas. Este commit documental não aprova a execução integral do plano nem publicação.
2. Não tocar em dados reais durante ensaios. Usar dados fictícios e ambiente comprovadamente isolado, ou testes locais com mocks; se não for possível isolar banco/conta, bloquear teste que grava. Um draft que compartilha o banco real não é isolamento.
3. Fazer backup verificável e definir reversão antes de correções que alterem persistência. Não apagar dados, vídeos, contas ou logos para corrigir falhas. Não reescrever histórico git; nunca force-push.
4. Alterações de schema/migração exclusivamente pelo fluxo Lovable gerenciado, conforme AGENTS.md; não editar migrations diretamente nem fazer DDL ad hoc no banco. SQL de escrita ou limpeza só com escopo, backup, revisão e autorização específica.
5. Preservar autenticação Google, separação de contas, identidade dos participantes, regras de duplicidade e retirada, aleatoriedade, resultados anteriores, layout e patrocinadores. Alterações de regra comercial/funcional exigem decisão registrada.
6. Não publicar por merge implícito. Verificar sincronização editor/GitHub, build, testes, versão servida e aprovação expressa de publicação; registrar SHA e rollback. Não interromper sorteios/gravações em curso.
7. Antes de marcar item como aprovado, registrar evidência reproduzível, versão, ambiente, resultado e limitações. Teste simulado não substitui celular real ou WhatsApp recebido.
8. Nunca registrar nomes reais de participantes, conteúdo de gravações, credenciais, IDs pessoais ou dados brutos em repo público. Usar contagens e amostras fictícias.

## 6. Decisões e bloqueios

| ID | Decisão | Estado |
|---|---|---|
| D-01 | Priorizar vídeo/WhatsApp, nomes invisíveis e edição de nomes | Solicitação expressa do proprietário |
| D-02 | Limite vigente 200; proposta elevar a 250 somente após validação de capacidade e autorização | Pendente |
| D-03 | Retenção vigente 7 dias; eventual aumento e backup com mídia dependem de avaliação de custo e aprovação | Pendente |
| D-04 | Nenhuma contratação, migração externa ou mudança de autenticação presumida | Sem autorização |
| D-05 | Preservar dados reais e excluir absolutamente Vanzeiro e Roletaenigma do escopo | Obrigatório |
| D-06 | Confirmar versão publicada, reproduzir caso de vídeo e disponibilizar teste isolado | Bloqueia release funcional |
| D-07 | Publicação funcional e eventual alteração de schema/dados reais | Aprovação explícita pendente |
| D-08 | Iniciar F0 e prosseguir conforme plano, preservando gates (resposta do proprietário: “Sim pode iniciar”) | Autorizado em 10/12/2026; não equivale a autorização de publicação ou D-02/D-03 |
| D-09 | Auditoria independente Astra de todo o pacote candidato e respectivos testes antes de integrar na versão original | Obrigatória por determinação do proprietário em 10/12/2026; pendente; não substituir por autoavaliação |

## 7. Estado atual

- Baseline e auditoria de leitura: registrada.
- F0 iniciada; identidade, acesso, sincronização editor/GitHub e baseline agregado confirmados em R-0002. Conferência do build publicado e backup verificável pendentes. Nenhum ensaio com escrita autorizado em produção.
- 80 itens abertos, nenhum encerrado. A implementação funcional começou em branch candidata separada; a main não recebeu alterações funcionais. R-0003: laboratório parcial sem rede reproduziu a perda silenciosa de fragmento final e a exceção em stop(); ver [LAB-V02](laboratorio/LAB-V02.md). F0.7 e F0.9 parcialmente avançadas, ainda abertas.
- R-0004: experimento de correção da finalização, separado em docs/controle/laboratorio, aprovado em 10/10 asserções simuladas (9 cenários). Não integrado, não publicado. Ver [LAB-V03](laboratorio/LAB-V03.md). A02/A03/A06/A08 continuam abertos.
- R-0005: [LAB-V04](laboratorio/LAB-V04.md) testou vídeos sintéticos reais em Chromium offline: primeira rodada 10/11, validação estrutural adicionada, segunda 12/12. A04/A05/A06/A08/B04/B06 avançadas experimentalmente, não concluídas. Nenhuma integração de UI ou WhatsApp real.
- R-0006: [LAB-N01/N02](laboratorio/LAB-N01-N02.md), edição e visual adaptativo propostos; 72/72 verificações de funções puras, 6264 comparações de ponteiro. Não integrados, não publicados. C/D e E04 permanecem abertos; limite 200 preservado.
- R-0007: urgência de uso em 10/12; candidato `29279fd7a7816f6e3c772c00466be7685002d68d` na branch `correcao-urgente-20261210`, não integrado à main nem publicado. Inclui edição de nomes, marcadores densos e finalização experimental; validação completa de mídia e biblioteca ainda pendentes. 9/9 asserções puras da nova função de edição; suíte/build/typecheck e testes reais não executados.
- R-0008: candidato atualizado para `7a069bdfe6fc05ff68e4be6a8c1ab897f3bdd25e` na branch `correcao-urgente-20261210`. Integração conservadora da conferência de vídeo e remoção do caminho direto de share na biblioteca; 17/17 asserções puras executadas. Vitest, build, typecheck e dispositivos ainda não validados; risco de bloquear mídia válida com contêiner indefinido/legado. Nenhuma migração.
- R-0009: candidato `bb26bfeb132a1847224adaca345215245471544b`, revisão da fila/nuvem com verificação de bytes e confirmação explícita do registro antes de remover a fila, retry manual e estados distintos. 14/14 verificações em mocks de orquestração/bytes; histórico de zero vídeos não reproduzido. Sem teste Cloud/TUS real, build ou aparelho. Avaliar tráfego adicional e concorrência.
- R-0010: candidata `f99b24e05a070f0f9e293330fe23a3b88b661523`; erro TS2379 corrigido e typecheck estrito parcial de três módulos sem erros. MediaRecorder real em Chromium offline: MP4 aceito, WebM válido não validado (1/2 formatos); bloqueio de compatibilidade em aberto. Sem suíte integral por DNS/dependências; ver LAB-R01 na candidata.
- R-0011: candidata `e0c90caafd8c40e93a6c77fdb67ec4388bc61024`, revisão WebM streaming com busca de fim e conferência de limites de elementos. LAB-R02: 16/16 decisões esperadas em Chromium offline (3 gravações nativas curtas completas aceitas, 2 arquivos FFmpeg longos completos aceitos, 11 casos bloqueados). Typecheck do módulo passou; compatibilidade física/áudio/longa nativa ainda pendente.
- R-0012: [LAB-R03](laboratorio/LAB-R03.md), candidata funcional inalterada `e0c90caafd8c40e93a6c77fdb67ec4388bc61024`. Captura nativa contínua 60,001s, áudio sintético VP8/VP9/MP4; 15/15 decisões esperadas, 3/3 decodificações com retorno zero (avisos DTS registrados), 9/9 pares de marcadores áudio/imagem. Dois prefixos WebM de ~9s bloqueados. Sem teste físico/WhatsApp ou suíte integral.
- R-0013: [pacote de regressão](PACOTE-REGRESSAO.md), [matriz dos 80 critérios](MATRIZ-REGRESSAO.md), manifesto e [minuta de prompt](PROMPT-ASTRA.md) preparados para encaminhamento pelo proprietário. Comparação integral de árvores Git confirma 0 alterações não documentais em main vs original, 17 arquivos src na candidata, 25 arquivos de teste inventariados, migrações/dependências intactas. Candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024 inalterada; 0 critérios aprovados; Astra não acionada.
- R-0014: proprietário apresentou captura da Astra com limite de uso atingido e resultado parcial de gravações longas; lacunas de áudio e timestamp repetido relatados em mídia de 4 min, sem relatório final disponível. LAB-R04 reproduziu separadamente falso positivo do validador em arquivo com lacuna de áudio artificial de 10,011s e arquivo sem áudio quando esperado: 2 falhas em 3 casos. Candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024 inalterada. A09/A08 abertos, bloqueio de release mantido.
- R-0015: candidata b1fa1f602b1e1a7b9bb48ad7dd0ceb489fe2531b, módulo experimental WebM/Opus (blob 299d1dc1ebbeb3128b8df01c4b07f230fb83bbdb), tipagem estrita e 11/11 decisões esperadas em arquivos fictícios reais. Detectou lacuna de 10011ms, timestamp repetido e ausência de áudio requerido; silêncio codificado aceito. LAB-R05 na candidata. Ainda não integrado ao compartilhamento; MP4 e expectativa de áudio pendentes. Não resolve a origem da falha de captura.
- R-0016: candidata fcf8d61632adef71ab4e9753ae73802d468e0a78; módulo experimental MP4 fragmentado (blob 5433161e08e72b51f7f1f32c5c27472ab6efb353), 12/12 decisões em arquivos fictícios reais, tipagem estrita aprovada. Detectou lacunas Opus 9952,58ms e AAC-LC 9990,60ms, distinguiu silêncio e ausência intencional; MP4 não fragmentado continua não verificado. LAB-R06 na candidata. Módulos WebM e MP4 ainda não integrados; origem das falhas não corrigida. 188 verificações experimentais históricas, não suíte integral.
- R-0017: candidata 7a9728c7aa2b2a24da73f5de83242ff5c58f7f56, integração do gate de áudio e vídeo. LAB-R07: 14/14 decisões de mídia em Chromium isolado e 6/6 marcadores de expectativa/finalização; 20/20 verificações, TypeScript estrito parcial de 3 módulos aprovado. Blob testado 39c1b9da1dabbb03fea72306dfb1f6e7aaa72700. Expectativa registrada da stream selecionada, persistida no nome v2, prévia/biblioteca passam pelo mesmo gate. Legados desconhecidos e MP4 não fragmentado não verificados, recuperação manual preservada. Sem prova de origem da falha, UI integrada, suíte, Android ou WhatsApp. Total histórico 208 verificações experimentais, não suíte.
- R-0018: candidata 093f83f146df072d2715291497cd461ec81217c7. LAB-R08: suspensão induzida do AudioContext causou lacuna máxima de 1986ms (controle 126ms); observador do módulo testado sinalizou interrupção e preservou trecho até 2,017s, lacuna máxima 2ms. Três cenários reais de 6s programados, não gravações completas no caso protegido. 11/11 testes simulados do módulo, typecheck estrito; blob bffbe98da09e5fee125e3a6a9d46201d05ff1691 confirmado. Integração no recorder: aguarda estado running por até 1,5s, verifica fontes e monitora suspensão/ended, libera listeners antes do cleanup. Não trata mute temporário como perda; risco de interrupções breves e congelamento de aba. Causa histórica e da Astra não demonstrada. Testes do recorder/Vitest não executados. 219 verificações experimentais históricas bem-sucedidas, mais 3 cenários reais observados nesta rodada (não suíte integral).
- R-0019: [LAB-R09](laboratorio/LAB-R09.md), candidata 093f83f146df072d2715291497cd461ec81217c7 inalterada. 4/4 cenários integrados locais (recorder real + Web Audio/MediaRecorder + syncVideo com backend em memória + inspeção após recarga); normal e ausência intencional aceitos, suspensão/abort bloqueados, 4/4 comparações negativas preservaram fila simulada. Oito fontes hash-verificadas e typecheck estrito parcial; compositor e grafo de som substituídos por test doubles. Suíte integral ainda bloqueada por DNS/Bun; sem UI/Android/WhatsApp/Cloud real ou backup. Histórico de 219 verificações experimentais mais 4 novos cenários compostos (223; não suíte integral).
- R-0020: laboratório atual reconferido: Bun e resolução DNS de github.com/registry.npmjs.org indisponíveis; cache npm vazio, Docker indisponível. Repositório público ID 1491315674, sem workflows na candidata; GitHub Actions em runner padrão é gratuito para repo público (documentação oficial). Preparada minuta inerte R020-WORKFLOW-MINUTA.yml.txt, YAML lido, bash -n aprovado e 5 verificações estruturais locais. Compara SHAs fixos original/candidata, usa runner ubuntu-24.04 e contêiner sem rede durante testes/build, .env excluído, credenciais fictícias, dependências travadas sem scripts de instalação. Não executada nem ativada; permissões Actions não confirmadas (endpoint de consulta não disponível). Exige autorização específica para ativar workflow remoto, conforme PACOTE-REGRESSAO; avaliar scripts de instalação necessários, imagens e configuração real do runner, não relaxar isolamento. Nenhuma nova verificação funcional; 223 históricas mantidas; 80 critérios abertos, F0 4/10.
- Próxima etapa: obter autorização específica para ativar e executar a minuta CI exclusivamente em branch separada; confirmar backup/versão, testes físicos e auditoria independente. Não adicionar funcionalidades. Não publicar com achado de áudio aberto. Submeter SHA final à Astra conforme [protocolo de auditoria](AUDITORIA-ASTRA.md); sem aprovação independente documentada, backup verificável, gates e autorização do proprietário, proibido integrar na main original ou publicar.
- Nenhuma falha pode ser declarada resolvida até evidências registradas e gates cumpridos.
