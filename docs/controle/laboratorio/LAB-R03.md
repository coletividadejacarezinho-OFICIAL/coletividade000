# LAB-R03 — Gravação contínua nativa com áudio sintético

10/12/2026. Coletividade000, candidata e0c90caafd8c40e93a6c77fdb67ec4388bc61024, blob src/lib/video-integrity.ts f9e3a8fe1bf21b80154d82b742001c2a481fda94 confirmado por git hash-object. Sem alteração funcional. Pasta local /tmp/coletividade000-audio-r03; TypeScript 5.8.3, Node 22.16.0, Chromium 144.0.7559.96, FFmpeg 7.1.5. Módulo compilado com strict, exactOptionalPropertyTypes, noUncheckedIndexedAccess e noImplicitReturns. Contexto offline, resolução de hosts bloqueada, rotas abortadas; nenhum login, Cloud ou credencial.

## Protocolo executado
MediaRecorder real em paralelo sobre canvas sintético 320x180, 15fps, áudio Web Audio oscillator via MediaStreamDestination, 2,5 Mbps vídeo/96 kbps áudio solicitados, start(1000), requestData/stop/onstop. Cronômetro monotônico: 60,001 s de captura real, não simulado. Marcadores: vermelho/440Hz até 20s, verde/660Hz até 40s, azul/880Hz até 60s. VP8/Opus, VP9/Opus, MP4/VP9/Opus (H.264/AAC não disponível na seleção testada). 60 fragmentos por WebM, 9 no MP4. Para cada arquivo, cinco variantes: íntegro, últimos 13 bytes removidos, metade dos bytes, fragmentos emitidos até 10s, flag de interrupção com bytes completos. O teste de flag não é interrupção física. Módulo checkContainer e inspectVideo compilado; tempo ms inclui duas verificações de estrutura. 15/15 decisões esperadas, três positivos e doze negativos.
 
| Arquivo | Caso | Bytes | Duração medida s | Estrutura | Resultado |
|---|---|---:|---:|---|---|
| native-0.webm | complete | 1334527 | 59.993 | true | eligible |
| native-0.webm | cut_tail | 1334514 | 59.978 | false | invalid |
| native-0.webm | cut_half | 667263 | 29.963 | false | invalid |
| native-0.webm | first_chunks | 203598 | 9.108 | false | invalid |
| native-0.webm | interrupted | 1334527 | 59.993 | true | partial |
| native-1.webm | complete | 1372211 | 59.993 | true | eligible |
| native-1.webm | cut_tail | 1372198 | 59.978 | false | invalid |
| native-1.webm | cut_half | 686105 | 30.166 | false | invalid |
| native-1.webm | first_chunks | 206912 | 9.227 | false | invalid |
| native-1.webm | interrupted | 1372211 | 59.993 | true | partial |
| native-2.mp4 | complete | 1344514 | 60.0261 | true | eligible |
| native-2.mp4 | cut_tail | 1344501 | 60.0261 | false | invalid |
| native-2.mp4 | cut_half | 672257 | 34.090646 | false | invalid |
| native-2.mp4 | first_chunks | 1200 | 0.227708 | null | unverified |
| native-2.mp4 | interrupted | 1344514 | 60.0261 | true | partial |

## Decodificação independente
FFprobe identificou trilhas, FFmpeg -v error -xerror -i arquivo -map 0:v:0 -map 0:a:0 -f null - retornou 0 nos três arquivos. Houve avisos de DTS não estritamente crescente no muxer null (16, 16, 15); não ignorar na auditoria, verificar origem e sincronização em dispositivo. A análise independente extraiu frames RGB (crop 16:16:280:140) e áudio mono PCM 8kHz de 1s em 5/30/55s. FFT com janela Hann, pico dentro de 5Hz do alvo, canal de cor dominante correto: 9/9 pares de marcadores passaram; não é prova de sincronização fina ou fala inteligível. Os WebM apresentaram 67 ocorrências da assinatura Cluster cada, não contagem de clusters parseados. Resultados condensados e hashes dos três arquivos em LAB-R03-resultados.json, derivados de verified.json local SHA256 509607b9028650a2433be50741e064c06b8afedfed24a8652ebb55529e4ebfc1. Scripts locais run.py SHA256 a2acd38e168ece71bb3d20bd6a788c24cb05fc6ccd2edd8b8b93d75c8c8d6d3b; verify.py SHA256 058576c28fd264ac6b95f9111d44cdfcb592255a3c817d321a8a0d590cc4b5a3. Arquivos binários não versionados, somente medidas. Relatório guarda protocolo suficiente para repetir o ensaio, sem afirmar reprodução bit a bit.

## Limites e próximos gates
Não executado recorder.ts da UI inteira: captura nativa do navegador com o módulo de validação real. Não testados câmera/microfone reais, jingle, resolução 720x1280, gravações 3/4/5/10 minutos, WhatsApp, H.264/AAC, integração/Cloud/TUS, build/lint/Vitest integral ou aparelho. MP4 container não garante codec compatível. A retenção e o backup continuam intocados; F0 4/10, 80 itens abertos. Risco de avisos DTS, validação conservadora de layouts alternativos e custo da leitura com mídia longa. Próxima prioridade: pacote de testes integrais e handoff Astra, com reprodução longa real/WhatsApp e backup/versão como bloqueios de publicação. Não publicar, não tocar produção, Vanzeiro ou outra roleta.
