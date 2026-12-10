# Parecer técnico interno consolidado — etapas 1/4 e 2/4

Data: 10/12/2026. Candidata congelada ba880ebe4d54a1dbf3d89827561723d3642ff403. Original 1726c73c33ace63a593501547c0dec811513e791. Controle em main 6df4312068a6d780dab4ffeddfeb89dc364e0eab. Decisões D-10 (quatro marcos) e D-11 (revisão interna por indisponibilidade Astra). Parecer do implementador, não auditoria independente. **BLOQUEADO PARA PUBLICAÇÃO.** Não é aprovação de todos os critérios e não altera código.

## Evidência de regressão já executada
- Run 48589888152: candidata 166/166, 25 arquivos; original 141/141, 24 arquivos; tipos/build/diagnóstico Blob exit 0 em ambos; lint exit 1 em ambos (294 vs 312 erros, 18 avisos em ambos). Não executar novamente o mesmo SHA sem necessidade.
- Experimento 48593213766: 36/36 recursos referenciados na saída alternativa .output/public em cópia descartável; não incorporado. Probe 48595795404: HTTP 403, compatibilidade real ainda inconclusiva.
- 223 verificações experimentais históricas, não equivalentes a suíte física.

## Revisão documental e inspeção de fontes
| Área | Resultado por inspeção do SHA | Limitação |
|---|---|---|
| Gravação | recorder.ts aguarda onstop/dataavailable; timeout de 10s é recuperação interrompida, monitor de áudio detecta estado/ended; captura recursos liberados na finalização | Teste físico longo, câmera, som e interrupções não executados nesta revisão. Fechamento da câmera antes de onstop e fluxo de desmontagem exigem prova prática. |
| Compartilhamento | VideoReadySheet exige allowShare e ausência de interrupção; VideoLibrary encaminha ao mesmo gate; arquivo não validado permite download para recuperação. inspectVideo falha fechado para formato/expectativa desconhecidos | Não demonstra reprodução/compatibilidade WhatsApp; formatos legítimos não reconhecidos podem ser bloqueados; legados recuperáveis manualmente. |
| Fila e Cloud | video-sync.ts compara bytes em blocos antes de finish/removeLocal; video-queue.ts preserva tombstone concorrente; uploadVideo sem upsert e confere sessão; confirmação de metadata filtrada por conta; duração double precision na migração 0004, sem incompatibilidade fracionária identificada | Não houve Cloud real, TUS real, confirmação entre contas ou teste de corrida entre abas. Inspeção não garante RLS efetiva. |
| Acesso e dados | AccountGate usa Context.Provider key=account.userId, RootComponent aninha providers; migrations 0004/0005/0007 possuem RLS por user_id e bucket privado por caminho/conta, grants restritos, metadata imutável e proteção de status. Não houve escrita nem migração | As políticas versionadas não comprovam configuração real ou ausência de falhas; restauração/contas fictícias ainda exigidas. |
| Nomes | planParticipantEdit compara snapshot, posição, ganhadores e duplicidade; store usa guards de gravação/giro e revision; MAX_NAMES=200 mantido | Teste prático integrado, concorrência e renderização densa pendentes. |
| Backup | ajustes.tsx exporta JSON de data + backupCreatedAt; nome roleta-coletividade-AAAA-MM-DD-HHmm.json; parseBackup/RestoreBackupSheet existem | JSON não inclui blobs de vídeo e não é backup completo do banco. Não restaurar produção. |
| Configuração | .env: somente nomes de 6 variáveis SUPABASE/VITE_SUPABASE com PROJECT_ID, PUBLISHABLE_KEY, URL na classificação superficial; nenhuma variável nomeada secret/service_role/password ou valor prefixado sb_secret_ identificado nessa inspeção | Não é varredura de histórico, nem prova de ausência de segredo. Nenhum valor registrado. |
| PWA | Vite config usa dist/client; evidência CI diverge da saída Nitro .output/public. Registro prompt preservado, skipWaiting false; não modificar produção para testar | Verificação do worker servido/Android pendente. |
| Lint | 277 Prettier integrações geradas, 15 Prettier testes, 2 escapes redundantes backup; 18 avisos baseline | Propor adiar apenas formatação/escapes preexistentes, sem desativar regras; avaliar avisos de hooks no teste prático, sem declarar lint aprovado. |

Revisão dirigida de trechos e módulos, não auditoria integral do diff e não reexecução dos 166 testes. Nenhum novo teste contabilizado. O código e o SHA permanecem intactos. Não há evidência suficiente para declarar os 80 critérios encerrados.

## Ação prática única para o proprietário (preparação segura da etapa 3/4)
1. No aplicativo original instalado, fora de sorteio/gravação: Ajustes > Cópia de segurança > Salvar cópia. Confirmar arquivo JSON na pasta Downloads, guardar privadamente; não colar conteúdo/dados pessoais em GitHub/chat.
2. Na biblioteca Meus vídeos, salvar no celular os vídeos que precisa preservar, separadamente do JSON; não excluir nada. Não afirmar que essa operação copia o banco inteiro.
3. No Lovable, verificar disponibilidade de backup do banco/Storage e data/cobertura antes de qualquer release. Se não existir exportação/backup verificável, manter bloqueio. Não restaurar, não criar dados de teste em produção. Em ambiente comprovadamente isolado, executar restore fictício e testes práticos previstos na etapa 3/4.
4. Registrar confirmação privada de versão do app, nome/data/tamanho da cópia e existência de vídeos separados; evitar screenshots com dados pessoais. Versão mostrada é timestamp, não prova de SHA.

A preparação de backup é segura e pode começar antes de encerrar etapas 1/4 e 2/4; não é aprovação nem início de teste com escrita. Não prometer que a candidata estará disponível no sorteio. Se precisar usar a original antes de release, gravação nativa de tela como redundância, verificar arquivo e enviar manualmente; não repetir o sorteio por erro de gravação.

## Decisões necessárias
- Etapa 1/4: cache/hosting continua bloqueado; obter evidência no aparelho ou relatório de build/hosting autorizado; sem repetir probes iguais. Avaliar adiamento não crítico do lint conforme decisão expressa, não suprimir regras.
- Etapa 2/4: revisão interna preliminar consolidada, sem independência; D-09 exige aceite expresso de eventual substituição; nenhum parecer independente recebido. Não exigir Astra agora.
- Etapa 3/4: preparação de backup autorizada pelo plano, mas nenhum backup real criado por este agente; não há ambiente físico/WhatsApp de teste confirmado. Validação real exige ambiente fictício/isolado, backup verificável e participação do proprietário.
- Etapa 4/4: bloqueada; sem merge, publicação, escrita no banco, contratação ou acesso a Vanzeiro/roleta antiga.

## Consolidação atualizada do parecer (após laboratório e captura Android)

10/12/2026 — consolidação do parecer interno após evidências novas. Comparação GitHub do original 1726c73c33ace63a593501547c0dec811513e791 com main: 42 commits à frente e somente arquivos documentais (AGENTS.md, roadmap.md e docs/controle); nenhuma mudança funcional listada. Comparação original com candidata ba880ebe4d54a1dbf3d89827561723d3642ff403: 22 arquivos src, nenhuma alteração listada de migração, lockfile, vite.config.ts ou configuração de banco. Isso reduz o risco de mudança de esquema no pacote mas não substitui backup/reversão ou prova de compatibilidade. Banco Lovable confirmado habilitado (stack supabase), sem evidência de backup/restore integral ou ambiente separado. Ensaio integrado 48602837034 aprovado no SHA candidato; worker anterior comprovado por captura do proprietário; ver classificação dos 18 avisos no Registro de Execução 7894ca4. Parecer interno atualizado: apto ao teste prático isolado quando disponível, NÃO apto à publicação. Proposta de decisão expressa: aceitar revisão interna em vez da independente indisponível (menor independência, sem dispensar segurança/testes) e adiar somente 277+15 erros de formatação, 2 escapes redundantes, 12 avisos HMR e 2 diretivas não usadas; manter avaliação comportamental dos 4 avisos de hooks. Não presumir aprovação. Ações com escrita na produção, deploy e merge proibidas até gates e autorização. Próxima ação objetiva: decisão expressa do dono sobre substituição da auditoria e adiamento cosmético, e obtenção de ambiente comprovadamente isolado sem custos; não repetir cache, CI ou backup JSON.
