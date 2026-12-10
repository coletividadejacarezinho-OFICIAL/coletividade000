# Plano de correção — Coletividade000

**Data:** 10/12/2026. **Escopo e autoridade:** [FONTE-DA-VERDADE.md](FONTE-DA-VERDADE.md). **Evidências:** [REGISTRO-DE-EXECUCAO.md](REGISTRO-DE-EXECUCAO.md). Todos os itens abaixo estão ABERTOS; são critérios de trabalho propostos, não declaração de correção nem autorização de publicação.

## Sequência vigente de encerramento

D-10: [quatro etapas fixas](PLANO-ENCERRAMENTO-4-ETAPAS.md) governam a ordem e a comunicação da entrega. Os gates e critérios abaixo permanecem aplicáveis e rastreáveis dentro delas, não constituem novas etapas. Nenhum adiamento automático.

## Fases e gates obrigatórios

| Gate | Condição para avançar |
|---|---|
| F0 — Preparação | Verificar identidade dos três alvos (GitHub/Lovable/banco), SHA e versão publicada; baseline de leitura; backup verificável sem PII no Git; definir ambiente fictício comprovadamente isolado, ou limitar a testes locais. Registrar rollback e autorização da implementação. |
| F1 — Vídeos | A01–A10 e B01–B10 aplicáveis aprovados; gravação de 3–4 min e de 5 min recebida integralmente em WhatsApp de teste; ausência de falha silenciosa; diagnóstico da fila e confirmação em outro aparelho. |
| F2 — Nomes | C01–C10 e D01–D10 aplicáveis aprovados; 50/100/150/200 nomes e 250 apenas se D-02 aprovada; edição preserva posição; vídeo acompanha visual; resultados anteriores intactos. |
| F3 — Integridade | E e F aplicáveis, testes de concorrência, RLS e regressão; mudanças estruturais exclusivamente gerenciadas pelo Lovable e aprovadas. |
| F4 — Administração | G aplicáveis; propostas de custo/retenção separadas; nenhuma destruição de dados. |
| Gate Astra — Auditoria independente | Obrigatória antes de merge funcional na main ou publicação; relatório do SHA final conforme [AUDITORIA-ASTRA.md](AUDITORIA-ASTRA.md), todos os gates aplicáveis e autorização expressa do proprietário. |
| F5 — Release | H aplicáveis; comparar diff, tipos, lint, testes, build e teste físico; validar versão e reversão; aprovação expressa do proprietário antes de publicar; registrar SHA publicado e checagem pós-publicação. |

P0 = bloqueador crítico; P1 = segurança/estabilidade antes da entrega relacionada; P2 = evolução após aprovação. Não bloquear correção urgente por recurso opcional: qualquer item adiado requer justificativa, impacto e decisão documentada. Não contar item condicional como aprovado sem decisão e teste. Critérios de tolerância são propostas técnicas e podem ser ajustados antes do teste, com justificativa registrada, nunca após uma falha para fazê-la passar.

## Checklist — 80 itens rastreáveis

### A — P0 — Gravação íntegra

- [ ] **A01 — Reproduzir vídeo de 9 s.** Aceite: Comparar cronômetro, original salvo, prévia, arquivo compartilhado e recebido; documentar aparelho, versão, formato, tamanho e duração; se original não disponível, registrar limitação e usar gravação fictícia de 3–4 min.
- [ ] **A02 — Corrigir finalização prematura.** Aceite: Liberar captura após flush/finalização normal; interrupção libera recursos sem declarar sucesso falso; testar onstop tardio, erro e cancelamento.
- [ ] **A03 — Coletar fragmentos completos.** Aceite: Aguardar último dataavailable e onstop; simular atraso superior a 2 s, eventos duplicados e exceções; sem truncar silenciosamente.
- [ ] **A04 — Validar duração real.** Aceite: Ler metadados ou análise de contêiner compatível; tratar duração infinita/indisponível como não validada, nunca inventar.
- [ ] **A05 — Comparar com cronômetro.** Aceite: Definir tolerância inicial proposta max(2 s, 2%); divergências sinalizadas e não aprovadas como completas; medir tempo efetivo.
- [ ] **A06 — Detectar corrupção/arquivo parcial.** Aceite: Reproduzir falhas, arquivo vazio, parcial e inválido; preservar cópia recuperável com aviso explícito.
- [ ] **A07 — Estado de finalização.** Aceite: UI mostra Finalizando vídeo, impede novo giro/gravação/compartilhamento incompatível enquanto pendente, com recuperação de falha.
- [ ] **A08 — Bloquear envio normal incompleto.** Aceite: Sem botão de compartilhamento normal antes de validação; exportação parcial separada e explicitamente sinalizada.
- [ ] **A09 — Áudio e sincronização.** Aceite: Verificar fala, jingle, áudio ausente por permissão, início/meio/fim e sincronização perceptível.
- [ ] **A10 — Testar duração contínua.** Aceite: Gravações 1, 3, 5 e 10 min com/sem câmera em aparelho real; comparar arquivo local e recebido; sem perda silenciosa.

### B — P0 — WhatsApp e nuvem

- [ ] **B01 — Enviar vídeo integral.** Aceite: Recebido no WhatsApp contém começo/meio/fim e duração dentro da tolerância A05; não testar em grupo real.
- [ ] **B02 — Compatibilidade MP4/WebM.** Aceite: Testar contêiner/codec real, extensão e MIME; MP4 preferido quando disponível, fallback explícito; não apenas renomear WebM.
- [ ] **B03 — Alternativa documento.** Aceite: Documentar envio manual como documento se integração nativa não permitir escolher modo; confirmar sem truncamento.
- [ ] **B04 — Mostrar duração e tamanho reais.** Aceite: Prévia e biblioteca usam metadados medidos, tamanho do blob; avisar quando duração não verificável.
- [ ] **B05 — Investigar zero vídeos na nuvem.** Aceite: Comparar versão instalada, fila local, rede e resposta de reserva/upload/finalização em teste isolado; não apagar registros.
- [ ] **B06 — Validar integridade após upload.** Aceite: Comparar bytes e duração, e hash quando viável, do original e download; não marcar pronto apenas por existência.
- [ ] **B07 — Retomar upload interrompido.** Aceite: Testar perda de conexão, retomada TUS, resposta perdida e ausência de duplicatas; preservar fila local.
- [ ] **B08 — Distinguir estado local/nuvem.** Aceite: Estados claros: finalizando, local, aguardando, enviando, salvo, falha; salvo só após confirmação real.
- [ ] **B09 — Nova tentativa manual.** Aceite: Botão tentar novamente com erro compreensível, progresso e proteção contra envios duplicados.
- [ ] **B10 — Acesso em outro aparelho.** Aceite: Mesma conta Google autorizada abre e compartilha vídeo completo; conta diferente não acessa; validação física.

### C — P0/P1 — Roleta legível

- [ ] **C01 — Remover ocultação indiscriminada.** Aceite: Substituir corte fontSize >= 6.5 por estratégia adaptativa sem excluir participantes.
- [ ] **C02 — Nitidez.** Aceite: Testar canvas/DPR, contraste e fontes em telas estreitas e vídeo 720x1280; sem texto sobreposto.
- [ ] **C03 — Modo lista grande.** Aceite: Definir comportamento para 50,100,150,200 e, condicionalmente,250; explicitar limites físicos de legibilidade.
- [ ] **C04 — Abreviação visual.** Aceite: Abreviar apenas rótulo visual; nome completo e identificação inalterados; testar homônimos.
- [ ] **C05 — Nome sob o ponteiro.** Aceite: Destaque externo legível sincronizado ao índice; resultado final corresponde à fatia real.
- [ ] **C06 — Numeração.** Aceite: Número rastreável à lista usada no giro, inclusive após remoções; preservar histórico.
- [ ] **C07 — Capacidade 250.** Aceite: Condicionado a D-02; revisar MAX_NAMES, reviveData, backup, UI e validações; nunca truncar dados existentes; testar limite e excesso.
- [ ] **C08 — Animação fluida.** Aceite: Medir quadros/tempo e uso de memória em celular real durante captura, sem comprometer resultado.
- [ ] **C09 — Contraste das fatias.** Aceite: Preservar identidade visual e distinguir fatias em modo denso; validar em aparelhos.
- [ ] **C10 — Mesma apresentação no vídeo.** Aceite: Compositor data-rec captura nome indicado, numeração e ganhador; comparar tela e vídeo real.

### D — P0/P1 — Cadastro de nomes

- [ ] **D01 — Botão Editar.** Aceite: Botão com texto e acessibilidade ao lado de cada nome antes do giro, inclusive em pesquisa.
- [ ] **D02 — Salvar/cancelar.** Aceite: Campo preenchido com nome atual; cancelar sem escrita; erro mantém texto, confirmação só após Cloud save.
- [ ] **D03 — Preservar posição.** Aceite: Editar exatamente a entrada escolhida sem excluir/reinserir ou mudar quantidade/ordem.
- [ ] **D04 — Duplicidade.** Aceite: Reusar normalização e regra allowDuplicates; excluir a própria entrada da comparação; tratar homônimos.
- [ ] **D05 — Pesquisa.** Aceite: Nome sem acentos/caixa e número correspondente; não confundir índice filtrado com original.
- [ ] **D06 — Contador.** Aceite: Mostrar total e capacidade vigente, não confundir total com resultados filtrados.
- [ ] **D07 — Colagem.** Aceite: Testar listas 1/50/200, espaços, numeração, duplicatas e excesso; reportar rejeições sem silêncio.
- [ ] **D08 — Desfazer exclusão.** Aceite: Undo seguro antes do giro; se revisão mudar, solicitar reconferência, sem restaurar indevidamente.
- [ ] **D09 — Aviso de limite.** Aceite: Capacidade atual 200; nova capacidade só após C07; exibir faltantes/excedentes.
- [ ] **D10 — Bloqueio durante giro.** Aceite: Impedir mutações conflitantes durante giro/registro; editar com checagem da revisão e identidade, inclusive em dois aparelhos.

### E — P1 — Integridade do sorteio

- [ ] **E01 — Identificação de entradas.** Aceite: Planejar IDs estáveis e migração retrocompatível; preservar homônimos e posição.
- [ ] **E02 — Snapshot por giro.** Aceite: Registrar lista exata, regra de retirada e índice vencedor sem expor dados a terceiros.
- [ ] **E03 — Aleatoriedade.** Aceite: Preservar crypto com rejection sampling; testar limites e distribuição sem alegar prova por amostra.
- [ ] **E04 — Ponteiro/ganhador.** Aceite: Teste determinístico de todos os índices e tamanhos; confirmação visual real em modo denso.
- [ ] **E05 — Toque duplo.** Aceite: Testar giro/cancelamento/retry repetido; nenhuma gravação duplicada do mesmo comando.
- [ ] **E06 — Concorrência.** Aceite: Duas sessões da mesma conta disputando revisão: só operação confirmada vence; tratar conflitos sem retry cego.
- [ ] **E07 — Preservar resultados.** Aceite: Reabrir/recarregar após commit e interrupção; resultado e ordem intactos.
- [ ] **E08 — Auditoria de alterações.** Aceite: Registrar operações relevantes de edição/remoção com revisão e data, minimizar dados pessoais.
- [ ] **E09 — Homônimos e retirada.** Aceite: Testar dois iguais permitidos, remover somente entrada vencedora e retomar pendência.
- [ ] **E10 — Ensaios separados.** Aceite: Dados fictícios e marca de ensaio; nenhum ensaio entra em histórico/listão oficial.

### F — P1/P2 — Banco e desempenho

- [ ] **F01 — Reduzir polling.** Aceite: Medir baseline por sessão e depois; não aumentar atraso de sincronização de forma indevida.
- [ ] **F02 — Eventos de sincronização.** Aceite: Avaliar realtime/eventos e fallback; decisão fundamentada em custo e confiabilidade.
- [ ] **F03 — Isolamento de contas.** Aceite: Testes de leitura/escrita cruzada usando contas de teste, jamais bypass de RLS.
- [ ] **F04 — Privilégios de funções.** Aceite: Inventariar grants, RLS e SECURITY DEFINER; revisar menor privilégio via Lovable; sem DDL direta.
- [ ] **F05 — Configuração no GitHub.** Aceite: Revisar .env sem revelar valores; registrar exposição real, propor privacidade/rotação se necessário.
- [ ] **F06 — Políticas de arquivos.** Aceite: Verificar buckets privados e regras de propriedade, expiração e upload com contas fictícias.
- [ ] **F07 — Registros legados.** Aceite: Mapear referências e necessidade de retenção; nenhuma limpeza automática sem autorização.
- [ ] **F08 — Crescimento JSON.** Aceite: Medir tamanhos agregados e desempenho de payload/revisão; propor normalização somente se necessária.
- [ ] **F09 — Conflitos.** Aceite: Mensagens acionáveis e telemetria sem PII; checar alterações simultâneas e recuperações.
- [ ] **F10 — Consumo.** Aceite: Comparar requisições, storage e tempo de banco em cenários equivalentes; não contratar sem autorização.

### G — P2 — Backup e administração

- [ ] **G01 — Backup com mídia.** Aceite: Propor exportação íntegra com manifesto, hashes, logos e gravações; avaliar tamanho e privacidade.
- [ ] **G02 — Data da última cópia.** Aceite: Registrar cópia concluída por conta; não confundir tentativa com sucesso.
- [ ] **G03 — Recuperação em outro aparelho.** Aceite: Restaurar backup fictício em ambiente isolado, comparar contagens e hashes.
- [ ] **G04 — Expiração de vídeo.** Aceite: Aviso claro antes do prazo; permitir baixar, validar limpeza sem apagar sorteios.
- [ ] **G05 — Avaliar retenção >7 dias.** Aceite: Custo, política, privacidade, aprovação D03; não alterar prazo por padrão.
- [ ] **G06 — Exclusão de sorteio.** Aceite: Confirmação clara, escopo e recuperação possível; não remover dados reais em teste.
- [ ] **G07 — Restauração de patrocinadores.** Aceite: Verificar logos/referências e histórico, falha sem perda do estado anterior.
- [ ] **G08 — Pesquisa histórico.** Aceite: Filtrar por data, patrocinador, título; preservar dados e paginação.
- [ ] **G09 — Cortesias e entregas.** Aceite: Avaliar fluxo, situação e histórico; regras existentes preservadas até decisão.
- [ ] **G10 — Listão e artes.** Aceite: Verificar atualização, exportação e legibilidade; preservar identidade e parceiros.

### H — P1/P2 — Testes e release

- [ ] **H01 — Android instalado.** Aceite: Teste físico com PWA e versão identificada, incluindo gravação e giro.
- [ ] **H02 — Chrome.** Aceite: Teste navegador Android e desktop, permissões/compartilhamento/fallback.
- [ ] **H03 — Chamada/notificação.** Aceite: Testar interrupção consentida; clip parcial sinalizado, resultado preservado.
- [ ] **H04 — Bloqueio de tela.** Aceite: Testar lock/wake lock/reabertura e retomada; nenhuma duração inventada.
- [ ] **H05 — Economia de bateria.** Aceite: Testar modo restritivo com gravação longa; documentar limitações do sistema.
- [ ] **H06 — Perda de internet.** Aceite: Teste desconexão/reconexão durante gravação e upload; preservação da fila e resultados.
- [ ] **H07 — Atualização segura.** Aceite: Worker não ativa durante giro, gravação ou salvamento; nenhuma limpeza de sessão/dados.
- [ ] **H08 — Suíte automatizada.** Aceite: Executar scripts reais de testes, lint, tipos e build quando disponíveis; registrar comandos, totais e falhas.
- [ ] **H09 — Atualização sem perda.** Aceite: Comparar backup e dados fictícios pré/pós release; validar PWA em celular, sem escrita de ensaio em produção.
- [ ] **H10 — Reversão.** Aceite: Plano de rollback de código e dados/migrações, sem force-push; versão anterior conhecida e autorização de publicação.

## Evidências mínimas por etapa

- Identidade e versão (commit, URL e ambiente), diff de arquivos, resultado de cada teste, erros e limitações.
- Gravação: duração cronômetro, duração contêiner/reprodução, bytes, formato, interrupções, resultado do upload/download e do arquivo recebido; usar conteúdo fictício.
- Nomes: quantidade, tamanho de tela, comparação entre lista/ponteiro/resultado, edição, duplicidade e persistência.
- Banco: leitura agregada, políticas e revisão; sem credenciais, linhas pessoais ou exportação de produção no repositório.
- Encerrar só com evidência e validação do gate. Se não for reproduzível, manter status aberto ou bloqueado.

## Sequência prática inicial (não executada)

1. F0 e A01/B05: conferir versão instalada, preservar original do vídeo se existir, reproduzir falha em teste isolado, medir antes de corrigir.
2. A/B: corrigir o pipeline de captura, validação, upload e compartilhamento, sem alterar sorteios reais.
3. C/D: legibilidade e edição; não alterar chances ou resultados; extensão a 250 somente após decisão.
4. E/F/G/H: validar integridade, desempenho e evolução, com prioridades e releases pequenos.
5. Antes de qualquer publicação: aprovação explícita, rollback pronto e verificação da versão servida.
