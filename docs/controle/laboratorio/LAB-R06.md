# LAB-R06 — Integridade experimental de áudio MP4 fragmentado

10/12/2026. Exclusivamente Coletividade000. Base b1fa1f602b1e1a7b9bb48ad7dd0ceb489fe2531b. Módulo src/lib/mp4-audio-integrity.ts, blob 5433161e08e72b51f7f1f32c5c27472ab6efb353; módulo WebM anterior conferido 299d1dc1ebbeb3128b8df01c4b07f230fb83bbdb. Node 22.16.0, TypeScript estrito (após corrigir estreitamento de tipo de variável em callback), Blob real. Somente arquivos fictícios de LAB-R03 transformados com FFmpeg, sem rede ou credenciais. Não integrado à UI nem corrige origem da captura.

## Método
Preservados limites experimentais LAB-R05: lacuna >250 ms, bordas >500 ms, timestamp repetido/regressivo. Leitura limitada de caixas ISO BMFF e fragmentos moof/traf/tfhd/tfdt/trun; localização das amostras em mdat, tempo de decodificação, duração derivada de TOC Opus ou AAC-LC de 1024 amostras com configuração reconhecida. Detecta lacunas mesmo quando duração declarada de uma amostra foi estendida. Não mede amplitude nem confunde silêncio codificado com perda.

12/12 decisões esperadas no runner local. Resultados condensados:
| Caso | Estado | Pacotes | Lacuna máxima ms |
|---|---|---:|---:|
| native | verified | 991 | 84.15 |
| remux | verified | 991 | 84.15 |
| gap | discontinuous | 2475 | 9952.58 |
| missing | missing | 0 | 0.00 |
| noaudio intentional | not-required | 0 | 0.00 |
| silence | verified | 3001 | 0.00 |
| unknown | unverified | 0 | 0.00 |
| truncated | unverified | 0 | 0.00 |
| wrong duration | discontinuous | 991 | 84.15 |
| AAC | verified | 2785 | 84.15 |
| AAC gap | discontinuous | 2320 | 9990.60 |
| flat AAC | unverified | 0 | 0.00 |

## Reproduzir
Compilar os dois módulos com tsc --target ES2022 --module ESNext --moduleResolution Bundler --lib ES2022,DOM --strict --exactOptionalPropertyTypes --noUncheckedIndexedAccess --noImplicitReturns. Usar native-2.mp4 do LAB-R03 e FFmpeg, no diretório descartável:
- frag-control.mp4: ffmpeg -i native-2.mp4 -map 0:v:0 -map 0:a:0 -c copy -movflags +frag_keyframe+empty_moov+default_base_moof frag-control.mp4
- frag-gap.mp4: mesmos mapas/flags, -c:v copy -af "aselect='not(between(t,20,30))'" -c:a libopus.
- frag-noaudio.mp4: apenas -map 0:v:0 -c:v copy e mesmos flags.
- frag-silence.mp4: segunda entrada -f lavfi -i anullsrc=r=48000:cl=stereo, map 0:v:0 e 1:a:0, -c:v copy -c:a libopus -t 60 e mesmos flags.
- frag-aac.mp4: mapas originais, -c:v libx264 -preset ultrafast -c:a aac e mesmos flags.
- frag-aac-gap.mp4: entrada frag-aac.mp4, mapas originais, -c:v copy -af "aselect='not(between(t,20,30))'" -c:a aac e mesmos flags.
- flat-aac.mp4: entrada frag-aac.mp4, mapas originais, -c copy, sem flags de fragmentação.
Runner LAB-R06-run.mjs.txt (ajustar caminho absoluto fictício de native-2.mp4). SHA256 do JSON local completo 4c9e9e4b02876aa3d44787177ae94bb706231881a2cfd345ff0921aa3c6a9418; JSON versionado é condensado, não o bruto.

## Limites
Somente MP4 fragmentado com uma trilha de áudio reconhecida, configurações Opus/AAC-LC e offsets suportados. Não valida edit lists, payload inteiro, sobreposição de amostras, áudio audível, todas as extensões AAC, MP4 não fragmentado, sincronia fina ou captura longa real. Não confundir AAC gerado por FFmpeg com MediaRecorder Android. Testar tfdt repetido e regressivo, outras estruturas, falsos positivos, desempenho e dispositivos. Cópia sem áudio é aceitável somente se ausência for esperada; expectativa precisa vir da captura real e persistir. Ainda não chamado pela aplicação; próximo passo integração do gate comum, sem alteração de schema, depois regressão e auditoria independente. F0 4/10, 80 critérios abertos. Nenhuma aprovação de release, merge, publicação, banco real ou acesso a outros projetos.
