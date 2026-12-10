# LAB-V04 — Validação experimental de integridade de mídia

10/12/2026. Exclusivamente Coletividade000. Base documental 4a3ce4e427a8356b0ed85d2d2107d716c03ee3f3. A04/A05/A06/A08/B04/B06 — avanço parcial; itens não encerrados.

## Método e resultados

Laboratório local exclusivo /tmp/coletividade000-lab-v04-20261210. FFmpeg gerou vídeos sintéticos 64x64, 2 fps, sem áudio, de 240 e 9 s em MP4/H.264 e WebM/VP8. FFprobe confirmou as quatro durações. Playwright/Chromium 144.0.7559.96 headless, contexto offline, bloqueio de rotas e resolução de hosts desabilitada; sem Cloud, contas, WhatsApp ou dados reais. A decisão experimental allowShare é apenas um booleano; não há chamada real de compartilhamento.

Primeira rodada: 10/11; falha crítica: MP4 com metade dos bytes ainda indicou 240s e seeked/readyState satisfatórios, sendo erroneamente elegível. Acrescentado teste estrutural de limites de caixas MP4 e tamanho declarado de Segment WebM. A primeira execução revisada falhou no instrumento (export async não removido); corrigido antes da rodada válida. Resultado final: 12/12 casos. Tolerância do plano: max(2s, 2% da duração esperada).

| Caso | Duração medida (s) | Bytes | Estrutura | Decisão |
|---|---:|---:|---|---|
| mp4 completo | 240 | 425351 | true | eligible |
| mp4 9s | 9 | 18338 | true | partial |
| webm completo | 240 | 581994 | true | eligible |
| webm 9s | 9 | 23719 | true | partial |
| interrompido | 240 | 425351 | true | partial |
| legado sem flag | 240 | 425351 | true | unverified |
| truncado | 240 | 212675 | false | invalid |
| corrompido | indisponível | 11 | false | invalid |
| webm truncado | 240 | 290997 | false | invalid |
| vazio | indisponível | 0 | null | invalid |
| bytes divergentes | 9 | 18338 | true | partial |
| cronometro ausente | 240 | 425351 | true | unverified |

Código testado: [video-integrity.mjs.txt](video-integrity.mjs.txt), blob local e2331fe97382be1b04ec2770fcaf5aeacda5494c, SHA-256 60b2a6ece26727da1e350950ea6a7c1f04d7cbe27b1138b4e9ac60053d210e7b. Resultados: [LAB-V04-resultados.json](LAB-V04-resultados.json). Reprodutor: [LAB-V04-run.py.txt](LAB-V04-run.py.txt).

## Reprodução

Em pasta descartável e isolada, copiar .mjs.txt para video-integrity.mjs e .py.txt para run.py. Pré-requisitos já disponíveis no laboratório: FFmpeg, FFprobe, Python/Playwright, Chromium em /usr/bin/chromium. Comandos:

```sh
ffmpeg -v error -y -f lavfi -i 'testsrc2=size=64x64:rate=2' -t 240 -c:v libx264 -pix_fmt yuv420p -movflags +faststart full.mp4
ffmpeg -v error -y -f lavfi -i 'testsrc2=size=64x64:rate=2' -t 9 -c:v libx264 -pix_fmt yuv420p -movflags +faststart short.mp4
ffmpeg -v error -y -f lavfi -i 'testsrc2=size=64x64:rate=2' -t 240 -c:v libvpx -b:v 40k full.webm
ffmpeg -v error -y -f lavfi -i 'testsrc2=size=64x64:rate=2' -t 9 -c:v libvpx -b:v 40k short.webm
python - <<'PY'
from pathlib import Path
for ext in ['mp4','webm']:
    b=Path('full.'+ext).read_bytes()
    Path('truncated.'+ext).write_bytes(b[:len(b)//2])
Path('corrupt.mp4').write_bytes(b'not a video')
Path('empty.mp4').write_bytes(b'')
PY
python run.py
```

## Limites e integração ainda pendente

- Não comprova decodificação integral, áudio, integridade de samples, compatibilidade com gravação real, nem entrega via WhatsApp. MediaRecorder pode gerar WebM de duração infinita ou Segment de comprimento desconhecido, e MP4 fragmentado/caixa size=0. Nestes casos a estratégia conservadora pode bloquear mídia válida; testar, remuxar/validar quando viável antes de lançar, jamais apenas renomear. O teste estrutural superior detecta os cortes ensaiados, mas não todas as corrupções.
- Preservar arquivo parcial ou não verificável para recuperação explícita; não apagar nem classificar como vídeo normal. Não impor bloqueio definitivo a vídeos legados sem estratégia de revalidação e recuperação; decisão a aprovar antes da publicação.
- Na integração futura, capturar duração monotônica quando usuário solicita parar, não incluir tempo de finalização. Manter estado finalizando até conclusão/validação, com lock contra giro/atualização. Liberar compartilhamento só por botão após validação; encaminhar tanto VideoReadySheet como VideoLibrary ao mesmo gate, pois hoje a biblioteca tem caminho de share direto. Conferir bytes/hash após download; persistir flag de interrupção de maneira compatível, sem perder fila local; schema somente pelo Lovable e com autorização. Guardar arquivo de recuperação sem sincronizá-lo como válido. A07, A08 e B permanecem abertos. Nenhum teste real no Android, WhatsApp, build ou integração executado. F0 ainda aberta. Nenhum código funcional/DDL/publicação alterados.
