# LAB-V02 — Reprodução de finalização incompleta

Data: 10/12/2026. Escopo exclusivo: Coletividade000. Commit de referência: 7d3b7adb434c452fa6b9f487d33979a1c2d490c6. Arquivo: src/lib/recorder.ts, Git blob SHA 5711c5089f8a5b36d8cfce9489dc36349adde288.

## Método

O download integral do GitHub no contêiner local falhou novamente por DNS. O arquivo recorder.ts foi obtido pelo conector GitHub, copiado integralmente para o laboratório local e conferido com git hash-object: SHA idêntico. Node v22.16.0, sem dependências externas. O harness remove apenas imports e adapta exports para injetar mocks de compositor, áudio, formato, MediaRecorder, MediaStream, DOM, requestAnimationFrame e relógio. Nenhuma conexão com Cloud, dados reais, WhatsApp, câmera ou microfone. Os fragmentos têm 9 e 231 bytes sintéticos; não representam duração de mídia.

## Resultado observado

| Cenário | Bytes retornados | interrupted | Recursos liberados antes da finalização |
|---|---:|---|---|
| Normal: evento final após 10 ms | 240/240 | false | sim |
| Evento final após 3000 ms | 9/240 | false | sim |
| Exceção em stop() | 9 disponíveis | false | sim |
| Parada solicitada como interrupção | 240/240 | true | sim |

As asserções do ensaio diagnóstico passaram (confirmam a presença do defeito, não a qualidade do gravador). O fallback de 2000 ms fecha o Blob antes do último dataavailable; chegada posterior não modifica o Blob resolvido. Exceção em stop() também resolve sem flag de interrupção. Nenhum caso de vídeo físico, duração real ou WhatsApp foi executado.

## Consequência e próximo teste

INC-01: falha de finalização silenciosa reproduzida em simulação da rotina original. Causa do caso relatado continua não comprovada. A02/A03/A06/A08 seguem abertas. Critério do candidato: preservar último fragmento quando houver conclusão válida; se o timeout ou exceção ocorrer, classificar recuperação como parcial/não validada; jamais sucesso normal. Preservar liberação de recursos em interrupções, conforme AGENTS.md, e adaptar testes existentes apenas após revisão técnica. Validar mídia em Android/WhatsApp depois de F0.

## Reprodução

Copiar o arquivo adjacente reproduzir-gravador.mjs.txt para um diretório de laboratório com extensão .mjs. Executar com Node 22.16.0: node reproduzir-gravador.mjs /caminho/recorder.ts. O script exige o hash original e não é teste de aprovação de correção. Não executa rede nem banco.
