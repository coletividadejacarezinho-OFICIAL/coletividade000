# R-0026 — regressão pós-formatação

R-0026: regressão 48589888152 concluída. Candidata ba880ebe4d54a1dbf3d89827561723d3642ff403: Vitest 166/166 em 25 arquivos; TypeScript, build e diagnóstico Blob exit 0. Original 141/141 em 24 arquivos, tipos/build/diagnóstico exit 0. Lint candidata 294 erros e 18 avisos; original 312 erros e 18 avisos. Redução de 355 erros desde a candidata pré-formatação. Todos os erros residuais têm correspondência em arquivo/regra/contagem no baseline: 277 Prettier em 7 arquivos de integração gerada, 15 Prettier em 4 arquivos de teste, 2 no-useless-escape em backup.ts. Avisos em mesmas categorias/arquivos/contagens. Não aprovar lint global: ambos exit 1. Não editar gerados diretamente nem suprimir regras. PWA ainda com dist/client 2 arquivos JS, .output/public candidata 38 arquivos/28 JS-CSS, original 37/27, precache 1 entrada. Experimento de saída alternativa em cópia descartável iniciado no CI 48593213766, workflow 705be2bac259a614eda999785af720b05e82db24; troca apenas outDir no checkout descartável, compara inventário e referências do worker em ambas as pastas, rede desabilitada para build, sem alteração da candidata. Resultado ainda não apurado. 223 verificações experimentais históricas separadas da suíte; 80 critérios oficialmente abertos, F0 4/10.

| Verificação | Original | Candidata |
|---|---|---|
| Vitest | 141/141 | 166/166 |
| TypeScript | 0 | 0 |
| Build | 0 | 0 |
| Diagnóstico Blob | 0 | 0 |
| Lint | 312 erros / 18 avisos | 294 erros / 18 avisos |

Erros residuais por arquivo: auth-attacher 7, auth-middleware 41, client.server 13, client 21, cron-auth 14, previewAuthStorage 31, types 150 (277 total); account-resilience.test 2, cloud-permissions.test 4, cloud-store.test 2, spin-interruption.test 7 (15 total); backup.ts 2 escapes. Não são novos erros da candidata por comparação de categorias/contagens. A suíte automatizada não valida o funcionamento físico nem o Cloud real. Sem aprovação final.
