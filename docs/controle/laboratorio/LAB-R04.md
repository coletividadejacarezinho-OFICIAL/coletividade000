# LAB-R04 — Lacuna de áudio e auditoria externa interrompida

Data 10/12/2026. Coletividade000. Candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024 inalterada. 

## Informação externa parcial (não verificada independentemente)
Captura de tela fornecida pelo proprietário: sessão Astra informou capturas de 1, 3, 4, 5 e 10 minutos liberadas pelo validador; em arquivo de 4 min encontrou lacunas na trilha de áudio e timestamp de áudio repetido; maioria dos avisos DTS desapareceu preservando base de tempo. A sessão atingiu limite de uso antes de apresentar relatório final (mensagem indica nova tentativa às 19:23). Não há relatório final ou binários Astra nas árvores verificadas de main/candidata; não temos acesso ao workspace da sessão externa. Não considerar achados ou testes externos como verificados, não concluir aprovação. Proprietário informou não poder esperar.

## Reprodução local adicional
Blob video-integrity.ts f9e3a8fe1bf21b80154d82b742001c2a481fda94 (git hash-object da cópia LAB-R03). Reutilizado arquivo fictício VP8/Opus de 60s. FFmpeg gerou cópia com áudio removido de 20–30s preservando timestamps, e cópia sem trilha de áudio. Não são arquivos da Astra nem reprodução da causa do defeito de captura original. FFprobe confirmou lacuna de 10,011s entre fim do pacote de 20,031s e início do próximo em 30,062s. Chromium offline, rotas abortadas, módulo compilado real; expected=60,001, expectedBytes=bytes do arquivo respectivo, finalization=normal em todos, simulando mídia que já chega com falha na origem.

| Caso | Bytes | Duração medida | Estrutura | Decisão atual |
|---|---:|---:|---|---|
| Controle VP8/Opus íntegro LAB-R03 | 1334527 | 59,993s | true | eligible |
| Lacuna de áudio de 10,011s | 1345964 | 60,058s | true | eligible (falso positivo) |
| Sem trilha de áudio, quando áudio é esperado | 613761 | 60,058s | true | eligible (falso positivo) |

2 falhas em 3 cenários sob expectativa de áudio contínuo. Sem áudio pode ser válido quando modo/permissão assim determina; validador atual não recebe expectativa de áudio e não distingue essas situações. A validação de bytes do upload não detectaria defeito já existente no original. Não alterar tolerância ou classificar ausência de áudio como universalmente inválida. Necessário distinguir modo de captura, trilhas esperadas, continuidade temporal, perda real vs silêncio intencional; medir áudio e vídeo, não somente duração de contêiner. Avaliar compatibilidade de codecs e fallback, validar casos sem microfone, com jingle, com fala e interrupção. Prioridade proposta P0 para gravações com áudio esperado; A09 permanece aberto, A08 revisão necessária. 

Reprodução local: ffmpeg -i native-0.webm -map 0:v:0 -map 0:a:0 -c:v copy -af "aselect='not(between(t,20,30))'" -c:a libopus gap.webm; ffmpeg -i native-0.webm -map 0:v:0 -c:v copy noaudio.webm. FFprobe -select_streams a:0 -show_entries packet=pts_time,duration_time -of json gap.webm. Executar inspectVideo no Chromium offline. 

Sem alteração funcional, sem testes no banco real, sem publicação. Gate Astra permanece pendente: só proprietário pode decidir substituição por outra revisão independente; autoavaliação não substitui. Para uso imediato da original, orientar gravação de tela nativa com áudio selecionado, teste breve antes do sorteio, conferência do arquivo local, envio manual (documento quando necessário), sem repetir sorteio por falha da gravação.
