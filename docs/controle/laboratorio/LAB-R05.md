# LAB-R05 — Inspeção experimental da trilha Opus

10/12/2026. Coletividade000. Base e0c90caafd8c40e93a6c77fdb67ec4388bc61024; módulo experimental src/lib/webm-audio-integrity.ts blob esperado 299d1dc1ebbeb3128b8df01c4b07f230fb83bbdb. Código compilado com TypeScript estrito e executado com Node 22.16.0, Blob real e arquivos fictícios locais do LAB-R03/R04. Sem rede, dependências adicionais ou banco. Módulo ainda não chamado pela aplicação: falta MP4 e persistir expectativa de áudio. Não corrige o gate atual nem a causa de captura da Astra. 

## Critérios experimentais definidos antes do teste
Ler trilha identificada, timestamps de cluster/bloco e duração de pacotes pelo TOC Opus; comparar começo/fim com duração medida do vídeo. Lacuna maior que 250ms, início/fim discrepante acima de 500ms, timestamp repetido/regressivo => descontínuo. Esses limiares são propostas para validação física, não aprovação definitiva nem alteração da tolerância de duração do vídeo. Silêncio codificado não é falha de captura. Ausência de trilha quando requerida => missing; ausência intencional => not-required; expectativa desconhecida ou layout não suportado => unverified. Leitura em janelas de 64KiB, limite 250000 elementos. Não usar análise de amplitude para presumir perda de áudio. 

## Resultados da execução
11/11 decisões esperadas. 2 arquivos nativos completos VP8/VP9 aceitos no ensaio de trilha; maior lacuna 84ms em ambos. Lacuna artificial LAB-R04 detectada: 10011ms. Sem áudio requerido rejeitado; sem áudio intencional distinguido. Silêncio codificado em trilha Opus contínua passou (3001 pacotes, lacuna máx 1ms). Repetição artificial de timestamp (offset 2979 no arquivo nativo VP8 LAB-R03) detectada (1 repetição). Truncamento, duração discrepante, MP4 e expectativa desconhecida não validados. Resultados em LAB-R05-resultados.json (campos resumidos da execução local; tempos de execução dos primeiros nove casos são da primeira rodada, antes dos ajustes de classificação de ausência; tempos dos últimos dois da rodada final, não benchmark). 

| Caso | Esperado | Resultado | Maior lacuna ms |
|---|---|---|---:|
| native VP8 | verified | verified | 84 |
| native VP9 | verified | verified | 84 |
| gap | discontinuous | discontinuous | 10011 |
| no audio required | missing | missing | 0 |
| no audio intentional | not-required | not-required | 0 |
| legacy unknown | unverified | unverified | 0 |
| MP4 unsupported | unverified | unverified | 0 |
| wrong expected duration | discontinuous | discontinuous | 84 |
| truncated | unverified | unverified | 84 |
| encoded intentional silence | verified | verified | 1 |
| repeated timestamp | discontinuous | discontinuous | 84 |

## Reprodução
Compilar com tsc --target ES2022 --module ESNext --moduleResolution Bundler --lib ES2022,DOM --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --noImplicitReturns webm-audio-integrity.ts. Usar os arquivos fictícios gerados conforme LAB-R03/R04. Silêncio: ffmpeg -i native-0.webm -f lavfi -i anullsrc=r=48000:cl=mono -map 0:v:0 -map 1:a:0 -c:v copy -c:a libopus -t 60 silence.webm. Para a amostra nativa específica, duplicar timestamp relativo do primeiro SimpleBlock de áudio no segundo SimpleBlock da mesma trilha/cluster (offset 2979), sem tocar arquivos reais. Runner LAB-R05-run.mjs.txt (requer arquivos nomeados no diretório escolhido, incluindo repeated.webm e silence.webm).

## Limites e próximos passos
Não demux/decodificação completa: suporta WebM/Opus sem lacing, layout reconhecido; não comprova áudio audível, fala, payload íntegro, sincronia fina, ou continuidade sub-limiar. Lacing, layouts alternativos, MP4/AAC/Opus, trilhas múltiplas permanecem não verificados. Falta testar gravações longas, dispositivo, limites de jitter e perfis de codecs. Corrigir origem de lacunas separadamente após evidência Astra; evitar somente bloquear mídia. Próxima etapa: implementar e testar MP4 por trilha, definir persistência de expectativa a partir da stream realmente selecionada (sem exigir áudio se legitimamente ausente, legados desconhecidos), integrar gate único da prévia e biblioteca, testar regressões. Não habilitar o módulo isolado como solução definitiva. F0 4/10, 80 itens abertos, gate Astra pendente; sem alteração na main funcional, publicação, banco, Vanzeiro ou contratação.
