# Revisão técnica interna — evidência inicial

D-11 — proprietário informou novamente que Astra está sem tokens/créditos e determinou prosseguir por aqui. A solicitação autoriza revisão técnica interna pelo agente implementador e continuidade das verificações possíveis no mesmo ambiente, sem esperar a Astra ou exigir que o proprietário copie prompt. Não é execução independente e não representa aprovação Astra. Não se presume revogação de D-09 para publicação: se revisão interna for a única disponível, eventual substituição definitiva da exigência de independência deve ser aceita expressamente pelo proprietário, com risco registrado, antes da etapa 4/4; não dispensar testes práticos, backup, segurança e autorização de release. Sem contratação, sem novas etapas. Verificação inicial desta revisão: três árvores Git completas comparadas, main sem alterações funcionais frente ao original, candidata ba880ebe4d54a1dbf3d89827561723d3642ff403 com 22 arquivos src alterados e 25 arquivos de teste. Inspeção dirigida de oito fontes mostrou guardas de compartilhamento, finalização/recuperação, comparação de bytes antes de finish/removeLocal, limite 200, marcadores densos e bloqueios de edição. É inspeção parcial, não reexecução nem parecer completo. Evidência CI do SHA: 166/166, TypeScript/build exit 0, lint exit 1 com 294 erros preexistentes/18 avisos. PWA/hosting ainda inconclusivo, teste físico e backup pendentes. Candidata congelada, nenhuma alteração funcional.

| Arquivo | Inspeção dirigida |
|---|---|
| video-sync.ts | Reserva, leitura, upload sem sobrescrita, bytes iguais antes de confirmação/remoção local |
| VideoReadySheet.tsx | allowShare exigido; recuperação separada |
| recorder.ts | Finalização onstop, timeout de recuperação, interrupção e vigilância de áudio |
| video-integrity.ts | Duração, tamanho, finalização e áudio na elegibilidade |
| index.tsx | Marcador de áudio/finalização e enfileiramento |
| Wheel.tsx | Marcadores numéricos em densidade alta |
| roleta.ts | MAX_NAMES=200; edição preserva snapshot e ganhadores |
| nomes.tsx | Bloqueio de edição durante gravação/giro/remoção e salvamento concorrente |

Inspeção de trechos específicos, não revisão integral do diff. Não contabilizar como novos testes aprovados. CI e evidência física têm escopos diferentes.
