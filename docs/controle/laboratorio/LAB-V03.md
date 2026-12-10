# LAB-V03 — Experimento de finalização (não aplicado)

10/12/2026. Coletividade000 exclusivamente. Base 749759661daa39247f33dbc9ad41334b2d48bc33, blob recorder.ts 5711c5089f8a5b36d8cfce9489dc36349adde288. A cópia proposta está em [gravador-experimental.ts.txt](gravador-experimental.ts.txt); não é código executado pelo aplicativo.

## Método e resultado

Teste executado em isolado JavaScript sem DOM real, sem rede no código em teste e sem Cloud. Fonte original obtida via conector; tipos TS removidos por substituições explícitas apenas para execução do harness. Mock de MediaRecorder/MediaStream/Blob, relógio determinístico e compositor. Primeira tentativa falhou na remoção de uma anotação de tipo; corrigido o instrumento antes do ensaio válido. Comparação antes/depois em nove cenários, com dez asserções agregadas. Fragmentos de 9 e 231 bytes fictícios, não segundos de vídeo.

| Cenário | Antes (bytes/flag) | Experimento (bytes/flag) | Recursos liberados antes do evento final (experimento) |
|---|---|---|---|
| normal | 240/false | 240/false | não |
| late-final | 9/false | 240/false | não |
| missing-stop | 9/false | 9/true | não |
| stop-throws | 9/false | 9/true | sim |
| abort | 240/true | 240/true | sim |
| abort-after-stop | 9/true | 240/true | sim |
| native-stop | 9/true | 9/true | sim |
| duplicate-stop | 240/false | 240/false | não |
| empty | empty | empty | não |

Resultado: 10/10 asserções de laboratório satisfeitas. O evento final atrasado 3s foi preservado; ausência do evento/erro de stop sinaliza interrupção, sem falso sucesso normal; recursos liberados no encerramento; duplicidade não resolve duas vezes. Watchdog experimental de 10s é proposta, não requisito definitivo.

## Limites

Não é teste de Android, contêiner de vídeo real, WhatsApp, build, TypeScript ou integração. Não prova a causa específica do relato de nove segundos. Ainda há riscos de classificação de mídia truncada com onstop válido, corrida da UI e perda da flag após salvar na biblioteca: A04–A08 e B01–B10 precisam de validação/duração e persistência da classificação. O código da UI precisa manter estado finalizando e evitar outro giro/atualização durante finalização; regras de AGENTS.md e testes de liberação de recursos precisam ser reconciliados para parada normal versus interrupção. Nenhuma alteração em src, banco ou publicação. F0 continua fechada para integração/release. Não copiar este experimento para produção sem gates.

## Instrumento

O harness avalia as rotinas original e experimental com relógio controlado. Cenários e resultados brutos: [LAB-V03-resultados.json](LAB-V03-resultados.json). O ensaio foi executado na sessão, não pelo GitHub Actions. Não afirmar suíte integral aprovada.
