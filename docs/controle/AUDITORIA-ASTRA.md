# Gate independente Astra — Coletividade000

Determinação do proprietário, 10/12/2026: "ao final de tudo a ia astra vai fazer os testes de tudo tá bom antes de implementar na versão original".

Status: **PENDENTE — BLOQUEIA MERGE FUNCIONAL E PUBLICAÇÃO**. Este documento não executa nem representa a aprovação da Astra. A revisão é independente do agente que escreveu o candidato. Escopo exclusivo do repositório coletividadejacarezinho-OFICIAL/coletividade000 (1491315674), projeto Lovable 01ff49d9-d33e-4009-a170-828bf0f0394b. Proibido acessar Vanzeiro e outra roleta, usar credenciais reais em testes ou restaurar produção.

Candidato de referência atual: e0c90caafd8c40e93a6c77fdb67ec4388bc61024 (branch correcao-urgente-20261210); substituir pelo SHA final somente após revisão, registrar diff. Base funcional original: 1726c73c33ace63a593501547c0dec811513e791. O estado oficial em main é documental.

## Protocolo de entrega à Astra

1. Ler Fonte da Verdade, plano, registro, AGENTS e histórico de laboratório. Verificar identidade e SHA; revisar todo diff funcional e testes. Não confiar apenas nos totais informados pelo implementador.
2. Confirmar ambiente isolado, dependências travadas, sem segredos nem tráfego à produção; backup verificável e plano de rollback. Não escrever em banco real.
3. Rodar suíte original e nova, TypeScript, lint e build. Registrar comandos, versões, resultados reais e falhas; repetir regressões após ajustes.
4. Gravação: testar 1/3/4/5/10 min com e sem câmera e áudio, stop tardio, abort, ausência de último fragmento, falhas, interrupção, modo economia de bateria; comparar duração esperada, observada, bytes, começo/meio/fim e som. Exercitar contêiner MP4 fragmentado e WebM real do MediaRecorder, duração infinita/Segment desconhecido, arquivos legados e parcial recuperável. Não aceitar falso positivo nem bloqueio indevido de formato suportado sem alternativa explícita.
5. Compartilhamento: testar prévia e biblioteca (inclusive reabertura), ausência de bypass, upload/download de teste, WhatsApp em conversa de teste com recebimento e comparação; validar fila, retomada, estado de salvamento, retenção e isolamento de contas. Verificar que prefixo de nome não é garantia de integridade e que arquivos antigos continuam recuperáveis.
6. Nomes: 2/20/50/100/150/200, nomes longos e homônimos, editar/Cancelar/Salvar, filtro, duplicidade, perda de rede, conflito de revisão e alteração concorrente; conferir ordem, histórico, número e nome sob ponteiro, ganhador e vídeo; testar UI real e atualização/locks. Não alterar limite 200.
7. Revisar os 80 itens e gates aplicáveis: registrar aprovados, reprovados, bloqueados e adiados com justificativa. Urgência não equivale a aprovação de itens não executados. Para entrega reduzida, registrar quais melhorias ficam para depois e risco aceito pelo proprietário.
8. Emitir relatório independente com SHA exato auditado, comandos, evidências, cobertura, problemas, critérios de aceite, decisão APROVADO/REPROVADO/BLOQUEADO. Se houver novo commit funcional após auditoria, revalidar diff e testes aplicáveis e obter aprovação do SHA final. Teste físico e backup não podem ser substituídos por alegações.
9. Só depois de aprovação independente e demais gates, autorização expressa do proprietário para integrar na versão original e publicar. Registrar SHA integrado, publicado e verificação posterior. Nenhuma aprovação automática por este arquivo.

## Evidências atuais (não são aceite)
- 10/10 gravador simulado; 12/12 mídia sintética anterior; 72/72 nomes/geometria; 9/9 edição candidata; 17/17 classificação/marcadores nesta revisão. 14/14 orquestração da fila e bytes em mocks (R-0009). Total acumulado 134 verificações heterogêneas, não uma suíte de integração.
- R-0010: TS2379 reproduzido e corrigido; typecheck parcial de 3 módulos passou. MediaRecorder real Chromium offline curto: MP4 passou, WebM válido bloqueado (1/2); compatibilidade reprovada, não somar como suíte aprovada. Causa de 9s não demonstrada. LAB-R01 na candidata.
- R-0011: LAB-R02, 16/16 decisões esperadas em Chromium offline, 3/3 gravações nativas curtas aceitas, 2 arquivos longos FFmpeg aceitos e 11 negativos bloqueados. Typecheck do módulo passou. Não substitui testes de áudio, longos nativos, celular ou WhatsApp; layouts WebM não reconhecidos continuam bloqueados.
- R-0012: LAB-R03 em main, candidata funcional inalterada. 15/15 decisões em captura real 60s com áudio sintético; 3/3 decodificações retornaram zero com avisos DTS; 9/9 marcadores áudio/imagem. Prefixos WebM ~9s rejeitados. Total histórico de decisões experimentais 165 (não suíte integral), marcadores e decodificações separados.
- R-0013: [pacote de regressão](PACOTE-REGRESSAO.md), [matriz](MATRIZ-REGRESSAO.md) e [minuta de prompt](PROMPT-ASTRA.md) preparados; proprietário pediu aviso prévio antes de encaminhar. Candidata preservada. Nenhuma execução independente ou nova suíte nesta etapa.
- Pendências: gravações nativas 3–5/10 min, áudio/mic/câmera reais, H.264/AAC/compatibilidade física, investigação de avisos DTS, versão/backup, laboratório integral, build/typecheck/lint/Vitest, dispositivo/WhatsApp, fila Cloud real/TUS, concorrência e custo de download de conferência, revisão Astra, autorização de merge/publicação. 
