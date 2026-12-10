# R-0022 — resultados da primeira regressão integral

R-0022: run CI 48584106264 concluída com failure em ambos os jobs. Logs: original Vitest 141/141 (24 arquivos), TypeScript 0, ESLint 312 erros/18 avisos, build 0. Candidata Vitest 164/165 (24 arquivos aprovados, 1 reprovado), TypeScript 0, ESLint 651 erros/18 avisos (649 erros Prettier e 2 no-useless-escape), build 0. Regressão de teste a investigar: src/test/video-store.test.tsx:77, keeps the offline blob and uploads automatically when internet returns; esperava saved, recebeu failed. Não concluir ainda se defeito de implementação ou mock. Ambos builds apresentam glob Workbox sem correspondência e precache 1 entrada (0.00 KiB); investigar impacto PWA separadamente. Candidata inalterada. 223 verificações experimentais históricas mantidas separadas da suíte real. Nenhum critério encerrado; auditoria independente, backup e teste físico pendentes.

| Comando | Original | Candidata |
|---|---|---|
| Vitest | 141/141, exit 0 | 164/165, exit 1 |
| TypeScript | exit 0 | exit 0 |
| ESLint | 312 erros, 18 avisos, exit 1 | 651 erros, 18 avisos, exit 1 |
| Build | exit 0 | exit 0 |

Teste falho: TestingLibraryElementError: Unable to find an element with the text: saved. DOM mostra failed. Arquivo src/test/video-store.test.tsx:77. Não alterar teste para passar sem diagnóstico. Diferença de 339 erros lint; 649 na candidata são prettier/prettier, 2 no-useless-escape. Logs indicam 649 erros potencialmente corrigíveis automaticamente; revisar diff, não reformatar indiscriminadamente a original. Aviso Workbox de glob sem arquivos e precache 1 entrada em ambas, investigar build local vs hospedagem Lovable; não afirmar PWA reprovada em aparelho. Sem aprovação de release.

[Run](https://github.com/coletividadejacarezinho-OFICIAL/coletividade000/actions/runs/48584106264)
