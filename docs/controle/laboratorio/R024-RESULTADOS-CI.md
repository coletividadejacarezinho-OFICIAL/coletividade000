# R-0024 — segunda regressão e formatação

R-0024: run 48585719947 concluída. Candidata 4f9277a6128461dbdf4cb95588f06c261ce13dcd: 166/166 testes (25 arquivos), TypeScript e build exit 0; original 141/141 (24 arquivos), tipos/build exit 0. Lint candidata 649 erros/18 avisos (647 Prettier e 2 no-useless-escape em backup.ts); original 312 erros/18 avisos. Diagnóstico auxiliar Blob exit 1 por ReferenceError em ws (nome lexical Blob); ajuste de fixture passou, hipótese da API ainda requer diagnóstico corrigido. PWA ambos builds: dist/client 2 arquivos JS, .output/public original 37 arquivos/27 JS-CSS, candidata 38/28; Workbox glob sem correspondência e precache 1 entrada. Evidência de divergência de saída no runner, não prova comportamento Lovable/Android. Prévia Prettier somente 22 arquivos já alterados da candidata, sem arquivos gerados Supabase, em workflow exclusivo 85240ba652d2b00e65138fd44d37c47d8471c66f, run 48588890050 confirmado em execução. Inclui diagnóstico Blob corrigido; gera conteúdo formatado com hashes para revisão e eventual commit, sem alteração da candidata nesta etapa. Nenhum critério encerrado.

| Comando | Original | Candidata |
|---|---|---|
| Vitest | 141/141 | 166/166 |
| Types | 0 | 0 |
| Lint | 312 erros / 18 avisos | 649 erros / 18 avisos |
| Build | 0 | 0 |
| Diagnóstico Blob | 1 | 1 |

Os dois erros no-useless-escape em backup.ts são preexistentes. A maior parte do lint preexistente está em arquivos gerados de integração, não editar diretamente. Não desativar regras ou ignorar falhas para obter status verde. Prévia em CI, ainda não aplicada.
