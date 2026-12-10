# Registro de execução — Coletividade000

Autoridade: [Fonte da Verdade](FONTE-DA-VERDADE.md). Checklist: [Plano](PLANO-DE-CORRECAO.md). Registro cronológico append-only; corrigir equívocos com nova entrada, não apagar histórico.

## R-0001 — 10/12/2026 — auditoria e planejamento

- Escopo: somente Coletividade000. Baseline GitHub/Lovable `1726c73c33ace63a593501547c0dec811513e791`.
- Solicitações: vídeo estimado 3–4 min compartilhado como 9 s; nomes desaparecem em roletas grandes; edição de nome sem apagar/reinserir; plano e Fonte da Verdade no GitHub.
- Evidência de leitura: `src/lib/recorder.ts` (finalização, chunks, cleanup), `src/routes/index.tsx` (tempo e resultado), `src/components/roleta/VideoReadySheet.tsx` (share), `src/components/roleta/Wheel.tsx` (limiar showText), `src/routes/nomes.tsx` (sem edição), `src/lib/roleta.ts` (MAX_NAMES 200, crypto), `src/lib/video-store.tsx`, `src/lib/cloud-videos.ts`, `src/lib/video-upload.ts`, `src/lib/video-library.ts`, `src/lib/store.tsx`, `src/lib/backup.ts`, `drizzle/migrations/0004_private_draw_videos.sql`, `0007_restrict_video_operations.sql`, `AGENTS.md`, `roadmap.md`.
- Banco: contagens e configuração de buckets/RLS conforme Fonte da Verdade. Consultas SELECT agregadas, sem dados pessoais.
- Resultado: INC-02 e INC-03 confirmados por inspeção; riscos de INC-01 confirmados, causa exata não reproduzida; INC-04 sem objetos/linhas de vídeo na consulta, origem pendente; INC-05 hipótese de otimização.
- Plano: 80 itens abertos. Nenhum teste novo de build, mídia, WhatsApp ou aparelho real executado; nenhum item aprovado.
- Operação autorizada neste turno: somente documentação versionada. Sem alteração funcional, escrita no banco, publicação, alteração de visibilidade ou acesso ao Vanzeiro/roleta antiga.
- Próximo passo: F0; solicitar autorização de implementação e decidir capacidade/retenção conforme Fonte da Verdade.

## Modelo de entrada futura

- Registro ID/data/hora:
- Item/gate e incidente:
- Escopo conferido (repositório/projeto/ambiente):
- Autorização/decisão do proprietário:
- SHA base/candidato/publicado (quando aplicável):
- Operação e arquivos alterados:
- Evidência reproduzível (comando, resultado, artefato sanitizado):
- Estado: ABERTO | EM EXECUÇÃO | BLOQUEADO | VALIDADO EM TESTE | APROVADO | ADIADO
- Falhas/limitações e dependências:
- Reversão e próximos passos:
