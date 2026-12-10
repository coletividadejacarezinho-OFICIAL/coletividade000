# LAB-R02 — Compatibilidade WebM nativo

10/12/2026. Coletividade000, base f99b24e05a070f0f9e293330fe23a3b88b661523. Cópia local do módulo confirmada por git hash-object (640edd0a4d3a6f63fa6f6cdc13c005784f496f07); versão corrigida f9e3a8fe1bf21b80154d82b742001c2a481fda94. Pasta /tmp/coletividade000-webm, Chromium offline com rotas bloqueadas e sem credenciais. TypeScript estrito do módulo passou. 

## Diagnóstico
MediaRecorder Chromium gera WebM com Segment e Cluster de tamanho indefinido. Em VP8 e VP9, busca do final (currentTime=1e10) fez duração inicialmente infinita tornar-se 2,9 s, com seeked e readyState 4. Não usar cronômetro como substituto da duração observada. Nova rotina aceita layout streaming reconhecido após conferir limites de elementos, presença Info/Tracks e blocos; layouts desconhecidos continuam não verificados. Não reescreve nem converte vídeo, não altera tolerância max(2s,2%).

## Teste
Gravações de canvas sintético 160x90, 10 fps, aproximadamente 3s, MediaRecorder real (VP8, VP9, MP4/VP9), sem áudio/câmera. Reaproveitados 4 arquivos FFmpeg de 240 s completos/truncados do LAB-V04. Foram cortados 13 bytes dos arquivos nativos para casos truncados. Teste no módulo compilado, sem UI do app. Resultados:
| Caso | Duração observada (s) | Estrutura | Decisão |
|---|---:|---|---|
| vp8 inteiro | 2.9 | true | eligible |
| vp8 truncado | 2.801 | false | invalid |
| vp8 duração 240s | 2.9 | true | partial |
| vp8 interrompido | 2.9 | true | partial |
| vp9 inteiro | 2.9 | true | eligible |
| vp9 truncado | 2.8 | false | invalid |
| vp9 duração 240s | 2.9 | true | partial |
| vp9 interrompido | 2.9 | true | partial |
| mp4 inteiro | 2.9333 | true | eligible |
| mp4 truncado | 2.9333 | false | invalid |
| mp4 duração 240s | 2.9333 | true | partial |
| mp4 interrompido | 2.9333 | true | partial |
| full.webm | 240 | true | eligible |
| truncated.webm | 240 | false | invalid |
| full.mp4 | 240 | true | eligible |
| truncated.mp4 | 240 | false | invalid |
16/16 decisões esperadas; 3/3 formatos nativos curtos aceitos. Não somar como suíte integral: 5 casos completos aceitos, 11 casos bloqueados. Resultado bruto em LAB-R02-resultados.json.

## Limites
Não é parser EBML completo: não valida todo conteúdo de BlockGroup/codec, amostras ou áudio; segmento desconhecido cortado exatamente na fronteira de um elemento pode ser estruturalmente aceito, e duração dentro da tolerância não prova completude. Cluster finito dentro de Segment indefinido e elementos não reconhecidos continuam não verificados. Busca de fim depende do navegador; medir em Android/iOS. Limite de 100000 elementos e custo da leitura de cabeçalhos; testar vídeo longo nativo com som e vários clusters, formato real H.264/WhatsApp e comportamento do timeout. Não há teste de 4 min nativos: os casos de 240s são sintéticos FFmpeg anteriores. Não afirmar correção definitiva, aprovação da Astra ou build integral. Nenhuma alteração no banco, produção ou outros projetos. 
