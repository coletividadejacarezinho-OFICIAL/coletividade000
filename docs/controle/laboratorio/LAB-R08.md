# LAB-R08 — suspensão do grafo de áudio durante captura

10/12/2026. Coletividade000. Base 7a9728c7aa2b2a24da73f5de83242ff5c58f7f56. Investigação de origem: sound.ts retorna grafo após solicitar resume de forma assíncrona; recorder.ts não aguardava confirmação nem observava statechange/ended. Falha de detecção confirmada por inspeção, não causa demonstrada do caso real.

## Experimento real
Chromium headless, contexto offline, todas rotas abortadas, canvas sintético 160x90 a 15fps, oscillator 440Hz, MediaRecorder VP8/Opus. Três capturas paralelas, 6s programados. Controle sem suspensão; suspensão explícita do AudioContext por 2s após 2s de captura; terceiro caso igual, com observação de falha e stop. Primeira rodada sem módulo: lacunas máximas FFprobe 51/1984/57ms respectivamente, terceiro marcado interrompido. Segunda rodada com módulo compilado real capture-audio-health.ts (blob bffbe98da09e5fee125e3a6a9d46201d05ff1691, tsc estrito):

| Caso | Pacotes áudio | Maior lacuna ms | Fim áudio s | Interrompido |
|---|---:|---:|---:|---|
| Controle | 96 | 126 | 5,998 | não |
| Suspensão sem proteção | 63 | 1986 | 6,020 | não |
| Suspensão com proteção | 33 | 2 | 2,017 | sim |

FFprobe: packet pts_time + duration_time, diferença para próximo pts. Suspensão no caso protegido 2003ms; trecho curto recuperável, não gravação completa. Não afirmar que lacuna foi reparada ou áudio voltou: parar sinalizando evita clip longo silenciosamente falho. Não comprova fala ou comportamento Android.

## Testes do módulo
Node 22.16, EventTarget simulado, 11/11: contexto já ativo, resume bem-sucedido, rejeição, timeout, resume sem estado running, fonte encerrada antes de iniciar, ausência de fonte permitida, falha única por suspensão, falha única por ended, release idempotente e evento mute/running não tratado como perda automática. Typecheck estrito do módulo passou. 3/3 cenários reais coerentes com protocolo, separados dos 11 mocks.

## Integração candidata e limites
Antes de gravar, aguarda contexto running com limite 1,5s (limiar inicial técnico, validar no aparelho), reconfere cancelamento e fontes. Monitora contexto e trilhas de áudio de entrada/saída; estado não running ou ended aciona stop(true), fluxo de recuperação existente. Remove listeners antes de cleanup. Resume de som tem catch para rejeição. Testes Vitest ajustados, não executados; módulo real testado, não integração React/recorder completa. Não trata mute transitório como perda, não identifica áudio mudo dentro de trilha válida nem garante que evento seja entregue em aba congelada. Suspensão pode ocorrer no dispositivo por sistema, permissão, economia de energia ou outra causa; nenhuma causa do incidente histórico/Astra demonstrada. Pode interromper em suspensão breve; avaliar false positives em teste físico. A09/A08 abertos, sem publicação, produção, schema ou Vanzeiro. Próxima prioridade: teste integrado da captura e regressões, não ampliar funcionalidades.
