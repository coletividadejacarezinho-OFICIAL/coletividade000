# Matriz de regressão e aceite — entrega à Astra

Data 10/12/2026. Candidata de referência ba880ebe4d54a1dbf3d89827561723d3642ff403. Controle documental em main; todos os 80 critérios permanecem oficialmente abertos. Estados nesta matriz são triagem do implementador, não aceite: Parcial = existe código/ensaio/inspeção mas falta prova; Pendente = sem validação suficiente; Bloqueado = falta recurso/gate; Condicional = decisão do proprietário necessária. Não há item aprovado nem adiamento autorizado. O aceite original permanece no plano.

- Parcial: 38
- Pendente: 32
- Bloqueado: 8
- Condicional: 2

| ID | Critério | Triagem | Evidência | Falta |
|---|---|---|---|---|
| A01 | Reproduzir vídeo de 9 s | Parcial | LAB-V02; LAB-R03 | Comparar vídeo original/recebido ou repetir 3–4 min no aparelho; causa histórica não provada. |
| A02 | Corrigir finalização prematura | Parcial | LAB-V03; LAB-R09; recorder.ts | Captura curta real com compositor/grafo simulados passou; testar atrasos, UI e reconciliar regra AGENTS. |
| A03 | Coletar fragmentos completos | Parcial | LAB-V03; LAB-R09 | Testar suíte integral do recorder, atraso de eventos e flush em gravação longa. |
| A04 | Validar duração real | Parcial | LAB-V04; LAB-R02/R03 | Testar layouts alternativos, Android e duração longa. |
| A05 | Comparar com cronômetro | Parcial | LAB-V04; LAB-R03 | Comparar duração efetiva e cronômetro em aparelho; não mudar tolerância para aprovar. |
| A06 | Detectar corrupção/arquivo parcial | Parcial | LAB-V04; LAB-R02/R03 | Verificar recuperação, cortes em fronteira e corrupção interna. |
| A07 | Estado de finalização | Parcial | index.tsx | Testar locks, interrupção, finalização, atualização PWA e persistência. |
| A08 | Bloquear envio normal incompleto | Parcial | VideoReadySheet; VideoLibrary; LAB-R09 | Gate em módulos integrados passou; testar UI, todos caminhos, legados e download. |
| A09 | Áudio e sincronização | Parcial | LAB-R03/R04/R05/R06/R07/R08/R09; relato parcial Astra | Suspensão/abort integrados testados com grafo sintético; testar captura física, fala/jingle/câmera, sincronia, DTS, origem histórica e formatos não suportados. |
| A10 | Testar duração contínua | Parcial | LAB-R03 | 1 min nativo em desktop; faltam 1/3/5/10 min no Android e recebimento. |
| B01 | Enviar vídeo integral | Bloqueado | Sem WhatsApp real | Executar em conversa de teste após ambiente isolado confirmado. |
| B02 | Compatibilidade MP4/WebM | Parcial | LAB-R01/R02/R03 | H.264/AAC e WebM real do aparelho, compatibilidade WhatsApp. |
| B03 | Alternativa documento | Pendente | Alternativa manual proposta | Confirmar envio como documento e comparação do arquivo. |
| B04 | Mostrar duração e tamanho reais | Parcial | VideoReadySheet; VideoLibrary | Testar tempo registrado vs medido, tamanho e estado na biblioteca. |
| B05 | Investigar zero vídeos na nuvem | Parcial | R-0002; LAB-V05 | Zero vídeos não reproduzido; conferir versão, conta e fila real isolada. |
| B06 | Validar integridade após upload | Parcial | LAB-V05; LAB-R09 | Sync com bytes reais e backend simulado passou; confirmar download Cloud real e custo/memória. |
| B07 | Retomar upload interrompido | Parcial | LAB-V05 | TUS real, retomada, perda de resposta e concorrência. |
| B08 | Distinguir estado local/nuvem | Parcial | video-store.tsx | Testar estados, falha IDB, persistência, reload e confirmação. |
| B09 | Nova tentativa manual | Parcial | VideoLibrary; VideoReadySheet | Testar retry real e impedir duplicação por múltiplas abas. |
| B10 | Acesso em outro aparelho | Bloqueado | Sem dois aparelhos isolados | Contas fictícias, mesma conta e outra conta; RLS. |
| C01 | Remover ocultação indiscriminada | Parcial | LAB-N01/N02; Wheel.tsx | Renderizar real; não omitir fatias. |
| C02 | Nitidez | Pendente | Geometria apenas | Testar canvas/DPR, fontes, vídeo 720x1280 e colisão. |
| C03 | Modo lista grande | Parcial | LAB-N01/N02 | Testar 50/100/150/200 em telas reais. |
| C04 | Abreviação visual | Parcial | Wheel.tsx; LAB-N01/N02 | Conferir abreviação visual e nomes completos/homônimos. |
| C05 | Nome sob o ponteiro | Parcial | LAB-N01/N02; index.tsx | Verificar ponteiro real, idle, giro, parada, retirada. |
| C06 | Numeração | Parcial | LAB-N01/N02 | Snapshot do giro, número e histórico após remoção. |
| C07 | Capacidade 250 | Condicional | D-02 pendente | Não elevar limite 200 sem decisão expressa. |
| C08 | Animação fluida | Pendente | Sem FPS/memória física | Medir durante captura. |
| C09 | Contraste das fatias | Pendente | Sem teste canvas físico | Conferir contraste e identidade. |
| C10 | Mesma apresentação no vídeo | Pendente | Sem gravação da UI completa | Comparar tela, ponteiro, ganhador e vídeo. |
| D01 | Botão Editar | Parcial | nomes.tsx | Testar acessibilidade e pesquisa. |
| D02 | Salvar/cancelar | Parcial | nomes.tsx; store.tsx | Testar cancelamento, falha de rede e confirmação CAS. |
| D03 | Preservar posição | Parcial | LAB-N01/N02; R-0007 | Teste integrado preservando ordem/total. |
| D04 | Duplicidade | Parcial | LAB-N01/N02; R-0007 | Testar regra duplicidade em UI e Cloud isolada. |
| D05 | Pesquisa | Parcial | LAB-N01/N02; nomes.tsx | Teste filtro/índice e pesquisa numérica. |
| D06 | Contador | Pendente | Sem regressão UI | Conferir total e capacidade. |
| D07 | Colagem | Pendente | Sem regressão colagem | Testar listas e rejeições. |
| D08 | Desfazer exclusão | Pendente | Não implementado no pacote | Propor adiamento justificado; não presumir aprovação. |
| D09 | Aviso de limite | Pendente | Limite 200 mantido | Conferir UI excedentes/limite. |
| D10 | Bloqueio durante giro | Parcial | store.tsx; nomes.tsx | Locks, CAS e dois aparelhos. |
| E01 | Identificação de entradas | Pendente | Snapshot não equivale a ID estável | Planejar/decidir migração separadamente. |
| E02 | Snapshot por giro | Pendente | Risco lista durante giro | Testar snapshot e proposta de histórico sem PII. |
| E03 | Aleatoriedade | Parcial | Matemática original preservada | Executar regressão crypto/limites; não alegar prova estatística. |
| E04 | Ponteiro/ganhador | Parcial | LAB-N01/N02 | 6.264 comparações matemáticas; conferir resultado visual. |
| E05 | Toque duplo | Pendente | Sem regressão de toque duplo | Testar comandos repetidos/cancelamento. |
| E06 | Concorrência | Parcial | R-0007; store.tsx | Concorrência CAS real isolada. |
| E07 | Preservar resultados | Pendente | Sem regressão de histórico | Reabrir e recarregar após commit/interrupção. |
| E08 | Auditoria de alterações | Pendente | Não implementado | Avaliar trilha sem PII, decisão de escopo. |
| E09 | Homônimos e retirada | Pendente | Sem retirada de homônimo integrada | Testar remoção da entrada vencedora. |
| E10 | Ensaios separados | Parcial | Laboratórios locais fictícios | Comprovar isolamento da suíte integrada e marca de ensaio. |
| F01 | Reduzir polling | Pendente | Polling identificado | Medir antes/depois. |
| F02 | Eventos de sincronização | Pendente | Sem avaliação de eventos | Não mudar sincronização sem avaliação. |
| F03 | Isolamento de contas | Bloqueado | RLS lida; sem contas fictícias isoladas | Testar leitura/escrita cruzada. |
| F04 | Privilégios de funções | Parcial | Auditoria leitura; migrations | Inventário/revisão menor privilégio; não aplicar DDL. |
| F05 | Configuração no GitHub | Pendente | Repo público; .env presente | Revisar natureza das variáveis sem expor valores; privacidade/rotação só com autorização. |
| F06 | Políticas de arquivos | Parcial | R-0002; migrations; LAB-V05 | Teste Storage e expiração/contas fictícias. |
| F07 | Registros legados | Pendente | Legados sem marcador | Inventário e recuperação; não apagar. |
| F08 | Crescimento JSON | Pendente | Sem medição payload | Medir tamanho agregado e desempenho. |
| F09 | Conflitos | Parcial | store.tsx; LAB-V05 | Testar conflito real, mensagem e recuperação. |
| F10 | Consumo | Pendente | Download adicional previsto | Medir custo/tráfego/memória sem contratação. |
| G01 | Backup com mídia | Pendente | Backup JSON não inclui blobs | Propor mídia/manifestações e verificar backup. |
| G02 | Data da última cópia | Bloqueado | Sem backup verificável | Confirmar data, cobertura, cópias privadas. |
| G03 | Recuperação em outro aparelho | Bloqueado | Sem restore fictício isolado | Testar restauração sem tocar produção. |
| G04 | Expiração de vídeo | Pendente | Retenção 7 dias mantida | Testar avisos, download e limpeza. |
| G05 | Avaliar retenção >7 dias | Condicional | D-03 pendente | Não mudar retenção sem aprovação. |
| G06 | Exclusão de sorteio | Pendente | Sem regressão exclusão | Dados fictícios e recuperação. |
| G07 | Restauração de patrocinadores | Pendente | Sem restore de logos | Testar referências e rollback. |
| G08 | Pesquisa histórico | Pendente | Não implementado | Avaliar adiamento e impacto. |
| G09 | Cortesias e entregas | Pendente | Não implementado | Avaliar fluxo, preservar regras. |
| G10 | Listão e artes | Pendente | Sem regressão artes/listão | Testar exportação e identidade. |
| H01 | Android instalado | Bloqueado | Versão Android não conferida | PWA em aparelho físico. |
| H02 | Chrome | Parcial | Chromium offline desktop | Testar navegador Android, permissões/share. |
| H03 | Chamada/notificação | Pendente | Interrupção simulada | Testar chamada/notificação e resultado. |
| H04 | Bloqueio de tela | Pendente | Sem bloqueio físico | Testar lock, wake lock e retomada. |
| H05 | Economia de bateria | Pendente | Sem economia de bateria | Testar restrições e captura longa. |
| H06 | Perda de internet | Parcial | LAB-V05 | Rede real isolada e reconexão, fila/resultados. |
| H07 | Atualização segura | Pendente | R-0026: divergência entre saída do build e precache; experimento CI 48593213766 | Apurar experimento, confirmar cache e atualização segura em aparelho. |
| H08 | Suíte automatizada | Bloqueado | R-0026 CI 48589888152: 166/166, tipos/build 0, lint 294 erros preexistentes | Tratar lint residual e PWA; validar SHA final. Lint global não aprovado. |
| H09 | Atualização sem perda | Bloqueado | Backup/ambiente/versão pendentes | Comparação fictícia antes/depois. |
| H10 | Reversão | Parcial | F0-PREPARACAO; árvore original verificada | Confirmar build publicado e reversão ensaiada sem produção. |

Astra deve reavaliar cada linha pelo critério integral do plano. Não usar triagem como aprovação. Registrar comandos, evidências, SHA, resultado e impacto de cada falha; indicar quais testes exigem o proprietário. Qualquer proposta de adiamento requer autorização específica.

Revisão interna D-11: [parecer preliminar consolidado](PARECER-INTERNO-ENCERRAMENTO.md). Não altera aceite dos 80 itens. Não há nova prova de teste físico, Cloud real, hosting ou backup; preservar todos os estados até evidência ou decisão expressa de adiamento.
