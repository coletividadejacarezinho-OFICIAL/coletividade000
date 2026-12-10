# LAB-R01 — Revisão de regressão e gravação nativa

10/12/2026, Coletividade000, base bb26bfeb132a1847224adaca345215245471544b. Comparação com baseline 1726c73c33ace63a593501547c0dec811513e791: 17 arquivos em src modificados/adicionados, nenhuma migração nessa comparação. Inspeção de gravador, integridade, roda, cadastro, store, fila e arquivos de configuração; não é revisão independente Astra nem suíte integral.

## Ambiente e bloqueio

Pasta descartável /tmp/coletividade000-regressao. Node 22.16.0, TypeScript 5.8.3 disponível globalmente, Bun ausente. git ls-remote exclusivamente do repositório correto falhou com Could not resolve host github.com; getent hosts registry.npmjs.org não retornou endereço. Não foi possível instalar dependências, rodar Vitest, lint ou build completo. Nenhuma configuração real ou credencial carregada.

## Tipagem

Cópias verificadas por git hash-object: video-integrity.ts original 81fbdd7d8f8631a7f6c09c50f9685fef34a7bc41, video-sync.ts e762bff15a25146bf17f2b69da831e61468ec350, video-library.ts 351c4852089bd9f44c5b8cc446f9ee798dbceba6. TypeScript estrito reproduziu TS2379 em video-integrity.ts, linha 119, exactOptionalPropertyTypes: expectedBytes explicitamente undefined não cabe em propriedade opcional number. Corrigido para number | undefined, blob corrigido 640edd0a4d3a6f63fa6f6cdc13c005784f496f07. Repetição conjunta em três módulos sem erros:

```sh
tsc --target ES2022 --module ESNext --moduleResolution Bundler --lib ES2022,DOM,DOM.Iterable --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --noImplicitReturns --noEmit video-sync.ts video-library.ts video-integrity.ts
```

Não confundir verificação parcial com tsconfig integral (dependências e React não disponíveis).

## Gravação real curta

Compilado o módulo de integridade corrigido com tsc; Playwright Chromium 144.0.7559.96 em contexto offline, rotas abortadas e resolução de hosts bloqueada. MediaRecorder real em canvas sintético 160x90 a 10fps, 3s, sem áudio/câmera, não usa a UI do app nem backend. Reprodutor LAB-R01-recorder.py.txt. Resultados:

| MIME solicitado | MIME real | Bytes | Tempo de captura | Duração medida | Estrutura | Resultado |
|---|---|---:|---:|---:|---|---|
| video/mp4 | video/mp4;codecs=vp9 | 5815 | 3.0015 | 2.9331 | true | eligible |
| video/webm;codecs=vp8 | video/webm;codecs=vp8 | 3168 | 3.0006 | indisponível | null | unverified |

1/2 formatos aceitos no teste de compatibilidade, **não aprovado**. WebM produzido pelo navegador teve Segment de tamanho indefinido e duração não finita/indisponível para o probe; bloqueio conservador esperado pelo código, porém impede uso normal de formato suportado. Não afrouxar gate sem prova; investigar remux/validação de duração e clusters e opções de fallback. MP4 com VP9 não demonstra compatibilidade WhatsApp/H.264. O teste não reproduz incidente de 9s nem comprova áudio, mídia longa ou Android.

## Pendências da revisão

Riscos ainda abertos: janela assíncrona da finalização e persistência local, corrida na fila entre abas, validade/expiração, custo de download, atualização da lista durante o giro, apresentação do nome completo em telas pequenas, testes de integração e recuperação. Revisar sob suíte integral e teste físico. Não publicar enquanto falha WebM e demais gates não tiverem resolução ou decisão explícita documentada de escopo/alternativa segura. Astra deve receber candidato final e evidências, não este resultado como aprovação.

Estado: TS2379 corrigido, três módulos verificados, compatibilidade nativa 1/2, build/lint/Vitest integral bloqueados, backup/versão/Astra pendentes. Sem banco real, alterações de dados, contratação ou acesso a outros projetos.
