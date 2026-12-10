# Prompt autorizado para parecer preliminar independente Astra — etapa 2/4

Você é a auditora independente, não a implementadora. Faça uma auditoria técnica adversarial e reproduzível da candidata Coletividade000. Não confie nos resultados anteriores sem verificação própria.

ALVO ÚNICO: GitHub coletividadejacarezinho-OFICIAL/coletividade000, ID 1491315674; branch correcao-urgente-20261210; SHA candidato ba880ebe4d54a1dbf3d89827561723d3642ff403; SHA original 1726c73c33ace63a593501547c0dec811513e791; projeto Lovable 01ff49d9-d33e-4009-a170-828bf0f0394b. Proibido acessar Vanzeiro ou Roletaenigma, seus laboratórios, contas, bancos, segredos ou publicações. Se houver divergência de identidade, pare. Main é controle documental, não alvo de alterações funcionais.

Leia na main atual AGENTS.md e docs/controle/FONTE-DA-VERDADE.md, PLANO-DE-CORRECAO.md, REGISTRO-DE-EXECUCAO.md, AUDITORIA-ASTRA.md, PACOTE-REGRESSAO.md, MATRIZ-REGRESSAO.md e MANIFESTO-REGRESSAO.json. Leia também os relatórios de laboratório nas refs indicadas. Confirme hashes e diff integral original x candidata, inventário de testes e lockfile. Não confunda 223 verificações experimentais anteriores com suíte aprovada. LAB-R09 executou quatro cenários parciais com compositor e grafo de áudio simulados e backend em memória; não equivale ao app completo. Todos os 80 itens ainda estão abertos.

Audite e execute o roteiro do pacote em ambiente descartável exclusivamente deste projeto, com dados fictícios, sem .env real, bloqueio de tráfego ao app/banco real e sem deploy. Compare baseline e candidata: dependências travadas, Vitest, TypeScript, ESLint, build, integração de gravação (1/3/4/5/10 min, áudio/câmera, interrupções, MP4/H.264/AAC e WebM, duração e truncamento), WhatsApp em conversa de teste, fila/Storage/TUS, perda de rede e retomada, RLS, concorrência, edição de nomes, roleta com 200 nomes, ponteiro, histórico, PWA e restauração fictícia. Investigue LAB-R04/R05/R06/R07/R08/R09: lacunas, timestamps repetidos, origem da falha, expectativa de áudio persistente e gate conjunto WebM/Opus e MP4 fragmentado/Opus/AAC-LC; MP4 não fragmentado não verificado. Revise suspensão/ended e timeout inicial do áudio, falsos positivos e recuperação sem perda silenciosa. Investigue avisos DTS e falsos positivos/negativos da validação, custo de download, locks e corrida entre abas. Não reduza critérios para aprovar. Não elevar limite ou retenção, não contratar nada. Não alterar código nem banco durante esta auditoria sem nova autorização do proprietário. Se não puder executar teste físico, acesso, backup ou suíte, indique BLOQUEADO e instruções específicas; jamais invente execução. Não copie dados pessoais ou segredos para GitHub.

Entregue relatório com: identidade e SHAs verificados; ambiente e isolamento; comandos reais e resultados baseline/candidata (códigos de saída, totais, falhas); tabela dos 80 critérios com APROVADO/REPROVADO/BLOQUEADO/PENDENTE/PROPOSTA DE ADIAMENTO, evidência e lacuna; achados P0/P1/P2 com arquivo/linha, reprodução, impacto e correção proposta; análise de risco, backup, versão servida e rollback; decisão final APROVADO, REPROVADO ou BLOQUEADO para o SHA exato. Liste o que depende do proprietário. Não execute merge, publicação, alteração de dados ou schema. Pare ao concluir o relatório. O proprietário decidirá os próximos passos em outra autorização.

R-0023: verificar hipótese JSDOM/Blob, teste real de bytes e logs CI 48585719947; não aprovar até lint, PWA e todos os gates aplicáveis resolvidos.

R-0024: Vitest 166/166, tipos/build aprovados, lint reprovado. Revisar divergência PWA e hipótese Blob; prévia de formatação ainda não aplicada. Não confundir CI com auditoria independente.

R-0025: confirmação da limitação Blob do JSDOM, formatação verificada por hashes de 21 arquivos; CI 48589888152 pendente. Revisar equivalência e todos os gates.

R-0026: SHA atual 166/166 testes, tipos/build aprovados; lint global reprovado com 294 erros preexistentes, sem regressão por arquivo/regra/contagem. Investigar experimento PWA e não aceitar dispensa implícita.

D-10: auditar conforme [plano de encerramento de quatro etapas](PLANO-ENCERRAMENTO-4-ETAPAS.md), etapa 2/4; consolidar achados impeditivos e condições da etapa 3/4. Não ampliar escopo nem dispensar gates. Experimento PWA CI 48593213766 passou em cópia descartável, 36/36 recursos referenciados; compatibilidade hosting pendente. Exigir SHA final.

Fechamento 1/4: consulta pública CI 48595795404 retornou HTTP 403 em /sw.js. Compatibilidade Lovable não confirmada. Avaliar evidência de hosting e riscos residuais, inclusive hooks; proposta de adiamento de lint não aprovada. Não considerar CI success como validação PWA.

## Encaminhamento autorizado pelo proprietário

Este é um parecer preliminar com a etapa 1/4 bloqueada, não uma autorização de release. Priorize fechar a lacuna PWA/hosting e classificar os riscos críticos e as pendências de lint preexistentes; consolide todos os achados em um único relatório. Mantenha a candidata congelada; se faltar acesso à hospedagem, ambiente físico ou backup, declare exatamente o que o proprietário precisa fornecer. Não iniciar melhorias opcionais. Preserve os quatro marcos fixos e as condições de aceite do protocolo. Se sua execução não for possível, declare BLOQUEADO. Nenhum acesso a outros projetos, gasto, merge, deploy ou escrita em dados reais.

D-11: Astra indisponível por falta de tokens. Usar este roteiro como checklist para revisão interna nesta conversa; não confundir com auditoria independente e não exigir reenvio pelo proprietário enquanto indisponível.
