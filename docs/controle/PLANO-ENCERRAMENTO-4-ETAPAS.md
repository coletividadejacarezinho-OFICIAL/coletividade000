# Plano oficial de encerramento — QUATRO ETAPAS FIXAS

Decisão D-10, 10/12/2026, por solicitação expressa do proprietário: limitar a entrega a quatro etapas, impedir expansão sucessiva do escopo e priorizar uso da roleta. Este plano controla a sequência e comunicação; não revoga critérios de segurança, não aprova adiamentos automaticamente e não autoriza publicação. Único projeto Coletividade000, GitHub ID 1491315674. Candidata de partida ba880ebe4d54a1dbf3d89827561723d3642ff403. Original funcional 1726c73c33ace63a593501547c0dec811513e791.

## Quadro de controle (fonte única do progresso de encerramento)

| Etapa fixa | Entrega | Estado inicial |
|---|---|---|
| 1/4 | Fechamento técnico | EM ANDAMENTO |
| 2/4 | Auditoria independente Astra | PENDENTE |
| 3/4 | Backup e teste prático | PENDENTE |
| 4/4 | Integração, publicação e conferência | PENDENTE |

Progresso inicial 0/4 concluídas, etapa 1/4 em andamento. Os 80 critérios históricos são critérios de aceite, não 80 etapas adicionais. Nenhum está oficialmente encerrado na partida (38 parciais, 32 pendentes, 8 bloqueados, 2 condicionais). F0 4/10. Os 166/166 testes no SHA de partida e 223 verificações experimentais anteriores não são aceite integral.

## 1/4 — Fechamento técnico
- Escopo congelado: gravação completa, áudio, compartilhamento WhatsApp, preservação e retomada dos vídeos, visibilidade/edição dos nomes, roleta até 200 e integridade dos resultados. Sem novas funcionalidades, aumento de limite/retenção, mudanças cosméticas, otimização especulativa ou contratação.
- Concluir exclusivamente diagnóstico PWA já iniciado, validar solução compatível com publicação Lovable (sem mudar configuração à cegas), e conferir lint residual. Resultado já observado em CI 48593213766: configuração anterior gerou worker em dist/client, zero recursos em cache e nenhum worker em .output/public; alternativa local outDir .output/public gerou build exit 0, 36/36 recursos referenciados, 37 entradas incluindo /, worker e dependência presentes. Não é prova de compatibilidade com hosting Lovable/Android; ainda não incorporado.
- Lint: candidata 294 erros/18 avisos, todos preexistentes por arquivo/regra/contagem, original 312/18. Não transformar limpeza cosmética em projeto novo; documentar risco e pedir decisão expressa sobre adiamento dos itens não críticos, inclusive formatação gerada, após classificação técnica. Não desligar regras nem declarar lint global aprovado. Não editar arquivos gerados diretamente.
- Corrigir apenas bloqueador real comprovado do escopo urgente ou risco crítico de segurança/integridade. Executar suíte no SHA final e registrar comparativo baseline, lint, tipos, build, PWA e lacunas. Consolidar todos os achados em uma entrega, sem desdobrar em novos marcos. Se não for seguro fechar, marcar BLOQUEADA nesta mesma etapa com motivo e ação objetiva.
- Saída: candidata congelada com SHA e evidências, lista de pendências críticas zerada na avaliação técnica do implementador para encaminhamento, riscos/adiamentos propostos claramente listados (ainda sujeitos à auditoria e decisão do dono). Não confundir encaminhamento com autorização de publicação.

## 2/4 — Auditoria independente Astra
- Entregar de uma vez o SHA congelado, diff, matriz dos 80 critérios, evidências CI/laboratório, riscos, proposta de adiamento e prompt atualizado. Astra revisa o conjunto e executa os testes independentes disponíveis; sua aprovação final é obrigatória. Se depender das provas físicas/backup da etapa 3, registrar parecer preliminar e condições específicas; não marcar auditoria final aprovada enquanto faltarem evidências.
- A indisponibilidade da Astra é bloqueio real. Substituição somente se proprietário autorizar expressamente auditor independente equivalente. Autoavaliação do implementador não substitui.
- Achado impeditivo volta à mesma etapa 1/4 e requer revalidação do SHA final pela etapa 2/4; não inventar etapa 5. Não multiplicar rodadas por ajustes cosméticos. Nenhum risco crítico pode ser dispensado por urgência.
- Saída: relatório independente com conclusão, condições físicas/backup eventualmente restantes e lista explícita de adiamentos para o proprietário. A etapa permanece aberta se parecer final depender de 3/4.

## 3/4 — Backup e teste prático
- Antes de qualquer ação com risco a dados, confirmar versão instalada/servida, backup verificável dos dados e vídeos e plano de reversão, com restore ensaiado em ambiente isolado. Não alterar dados reais para testar; não copiar dados pessoais/segredos para GitHub. Se não houver ambiente separado, bloquear teste de escrita.
- Executar pacote prático integrado: Android, gravações 1/3/4/5/10 min conforme protocolo Astra, áudio/câmera e interrupções, envio/recebimento WhatsApp em conversa de teste com comparação de duração e conteúdo, fila/retomada e isolamento de contas, edição/roleta com até 200 e histórico intacto, cache/atualização segura. Usar dados fictícios; sem publicação de produção.
- Registrar os critérios aplicáveis, provas faltantes e quaisquer adiamentos não críticos propostos. Completar aprovação independente do SHA exato com evidências da etapa 3; proprietário deve aprovar expressamente cada adiamento necessário. Não contar critérios sem prova como aprovados. Exigências anteriores de backup, auditoria e gates mantidas, inclusive backup/isolamento antes de ensaio que o exigir.
- Saída: backup/reversão verificáveis, provas práticas aceitas e auditoria independente final aprovada. Se faltar prova, BLOQUEADA; não criar novas etapas.

## 4/4 — Integração, publicação e conferência
- Somente após gates aplicáveis satisfeitos, SHA final aprovado independentemente, backup e autorização expressa específica de integração/publicação pelo proprietário. Verificar que não há sorteio/gravação em andamento.
- Integrar somente SHA aprovado na original, publicar pelo fluxo autorizado, comparar versão servida/instalada, executar conferência pós-publicação e verificar preservação dos dados. Se falhar, acionar plano de reversão autorizado, registrar o bloqueio e não declarar entrega concluída.
- Saída: versão efetivamente publicada e conferida, evidência e SHA, decisão final e pendências não críticas expressamente aceitas. Encerrar entrega.

## Regra de não expansão
Quatro etapas, sem quinta etapa e sem renumerar. R-xxxx é apenas identificador de registro histórico, nunca novo marco ou nova promessa. Não criar listas paralelas de “próximas etapas”. Cada resposta sobre andamento deve declarar etapa X/4, o que foi comprovado, o que falta nela, dependência real e situação das quatro etapas; avançar somente por evidência. Trabalhos técnicos internos devem ser agrupados na etapa fixa; sem buscar novas melhorias fora do escopo. Se surgir defeito crítico, registrar e tratar dentro da etapa correspondente, indicando impacto e dependência, não aumentar a quantidade de etapas. Se surgir melhoria opcional, registrar como proposta pós-entrega, sem executar nem bloquear a entrega por ela salvo exigência de segurança. Adiamento só com decisão explícita e auditoria; não há autorização geral para dispensar critérios. Mudança deste plano exige pedido expresso do proprietário e alteração versionada da Fonte da Verdade. Se bloqueado, dizer exatamente o que impede avançar, em vez de gerar rodadas indefinidas. Não prometer prazo ou publicar por urgência. Exclusão absoluta do Vanzeiro e da outra roleta; nenhum gasto adicional.

## Estado de partida e próxima ação única
Etapa 1/4: consolidar resultado PWA, confirmar compatibilidade de build/hosting, aplicar apenas correção necessária, validar candidata final e apresentar lista de riscos/adiamentos. Não iniciar outra investigação não relacionada. O proprietário pediu o plano, não autorizou publicação ou dispensa de auditoria nesta decisão. Nenhuma intervenção funcional executada neste registro.
