# LAB-R09 — regressão integrada parcial do gravador e sincronização

10/12/2026. Candidata 093f83f146df072d2715291497cd461ec81217c7 (inalterada). R-0019. Resultado: 4/4 cenários integrados locais passaram, suíte completa bloqueada. Não é aceite de release nem auditoria independente.

## Identidade e ambiente
Node 22.16.0, TypeScript 5.8.3, Chromium 144.0.7559.96 headless, Playwright. Cópias locais de oito fontes tiveram git hash-object conferido contra árvore GitHub não truncada da candidata:
- src/lib/recorder.ts: d73a1bb651e6cfd40ed2b7f45574f21459b50e94
- src/lib/capture-audio-health.ts: bffbe98da09e5fee125e3a6a9d46201d05ff1691
- src/lib/video-integrity.ts: 39c1b9da1dabbb03fea72306dfb1f6e7aaa72700
- src/lib/mp4-audio-integrity.ts: 5433161e08e72b51f7f1f32c5c27472ab6efb353
- src/lib/webm-audio-integrity.ts: 299d1dc1ebbeb3128b8df01c4b07f230fb83bbdb
- src/lib/video-sync.ts: e762bff15a25146bf17f2b69da831e61468ec350
- src/lib/video-library.ts: 351c4852089bd9f44c5b8cc446f9ee798dbceba6
- src/lib/video.ts: da086189e21eedadefe7904a61f0f1e4ace7741e
Diretório descartável /tmp/coletividade000-r019. O arquivo recorder.ts foi reconstruído do original local, hash coincidiu exatamente com a candidata. Typecheck tsc -p tsconfig.json (target ES2022, module ESNext, moduleResolution Bundler, lib ES2022/DOM, strict, exactOptionalPropertyTypes, noUncheckedIndexedAccess, noImplicitReturns, alias @/* local) passou. Duas dependências foram substituídas por test doubles tipados: sound.ts fornece contexto/ganho sintéticos e stageCompositor produz canvas real 720x1280 com contador. Não substituídos MediaRecorder, Blob, Web Audio, funções de validação ou syncVideo. Permissão de microfone negada simulada; áudio por oscilador 440Hz. Offline=true, rotas abortadas, host resolver bloqueado; imports por Blob URL. Nenhuma conexão real à nuvem.

## Protocolo e resultados
Quatro gravações sequenciais usando startStageRecording da candidata, seleção MIME real por video.ts, 4s de captura normal ou 2s antes de suspensão/cancelamento. Para cada resultado: gerar nome v2, passar Blob por syncVideo com backend em memória; simular leitura inicial ausente, upload, releitura, finish, remover fila simulada; depois abrir cópia como na biblioteca e passar inspectVideo com duração/bytes e marcadores do nome. Testar novamente syncVideo com Blob de mesmo tamanho e bytes divergentes; deve rejeitar sem remover fila. Conferir contagem de callbacks e ausência de canvas após cleanup. Aprovados 4/4 cenários compostos, não multiplicar por asserções internas.
| Caso | Bytes | Duração esperada s | Medida s | Interrompido | Compartilha |
|---|---:|---:|---:|---|---|
| normal | 204495 | 4.0011 | 4.004733 | não | sim |
| suspend | 106784 | 2.0008 | 2.007400 | sim | não |
| no-audio | 151573 | 4.0002 | 4.014200 | não | sim |
| abort | 106027 | 2.0005 | 2.005033 | sim | não |
Todos os quatro seguiram reserve,read,upload,read,finish,remove na simulação; quatro cópias de bytes divergentes rejeitadas, nenhuma remoção indevida na simulação; nenhum canvas remanescente; callback de interrupção uma vez nos dois casos interrompidos, zero nos dois normais. Chromium escolheu MP4 AVC1/Opus com áudio e AVC1 sem áudio, não concluir compatibilidade com WhatsApp. O gate aceitou normal e sem áudio esperado, rejeitou suspensão e abort. Detalhes em LAB-R09-resultados.json (condensado dos resultados locais).

## Limites e decisão
getent hosts github.com e registry.npmjs.org não retornaram endereços; command -v bun não retornou executável. Suíte Vitest, lint e build completos não executados; apenas typecheck isolado. Não foi testada UI React real, compositor original, microfone físico, gravação longa, câmera, roleta de 200 nomes, edição, IndexedDB/TUS/Cloud real, WhatsApp ou backup. Não confundir backend de memória com Cloud; não é aprovação dos critérios. A02/A03/A08/A09/B06 avançam experimentalmente, continuam abertos. F0 4/10, todos os 80 critérios abertos. Próximo: executar suíte integral em ambiente capaz de instalar lockfile com isolamento; não continuar contando pequenas repetições como substituto. Em seguida teste físico, backup, auditoria independente e decisão do proprietário. Nenhuma alteração funcional, gasto, banco, publicação ou outro projeto.
