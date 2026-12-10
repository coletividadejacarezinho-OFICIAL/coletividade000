# LAB-N01/N02 — nomes e roleta densa (experimento)
 
Data 10/12/2026. Base 4156e504f77d079ab03d035dc1bd8306fe14966f. Exclusivamente Coletividade000. Fontes: roleta.ts blob 841b1bf005acf2a565576e587aec02550a17276d; nomes.tsx c0cf35b25aab521d6d32cf8ddf93eb20f32f52ca; Wheel.tsx 5ce8ef2b74a6ffdb6809cdd36b9d208af7dcd74f; store.tsx e index.tsx inspecionados. Código original cleanName/nameKey/indexAtPointer/targetRotation reaproveitado, com remoção das anotações TS para laboratório. Sem conexão Cloud, sem chamadas externas no código ensaiado. Execução efetiva em isolado JavaScript usando dados fictícios e funções puras. 

## Resultado
72/72 verificações satisfeitas. 6264 comparações de posicionamento do ponteiro (não são sorteios reais nem prova estatística). Geometria calculada em 24 combinações de largura e quantidade. 
| Largura CSS | Participantes | Fonte atual (px) | Texto atual | Modo proposto | Marcadores numéricos / rótulos |
|---:|---:|---:|---|---|---:|
| 240 | 2 | 9.82 | visível | names | 2 |
| 240 | 20 | 9.82 | visível | names | 20 |
| 240 | 50 | 8.06 | visível | dense | 16 |
| 240 | 100 | 4.03 | oculto | dense | 20 |
| 240 | 150 | 2.69 | oculto | dense | 21 |
| 240 | 200 | 2.01 | oculto | dense | 22 |
| 320 | 2 | 13.13 | visível | names | 2 |
| 320 | 20 | 13.13 | visível | names | 20 |
| 320 | 50 | 10.77 | visível | names | 50 |
| 320 | 100 | 5.38 | oculto | dense | 25 |
| 320 | 150 | 3.59 | oculto | dense | 30 |
| 320 | 200 | 2.69 | oculto | dense | 28 |
| 400 | 2 | 16.43 | visível | names | 2 |
| 400 | 20 | 16.43 | visível | names | 20 |
| 400 | 50 | 13.48 | visível | names | 50 |
| 400 | 100 | 6.74 | visível | dense | 33 |
| 400 | 150 | 4.49 | oculto | dense | 37 |
| 400 | 200 | 3.37 | oculto | dense | 40 |
| 720 | 2 | 29.66 | visível | names | 2 |
| 720 | 20 | 29.66 | visível | names | 20 |
| 720 | 50 | 24.32 | visível | names | 50 |
| 720 | 100 | 12.16 | visível | names | 100 |
| 720 | 150 | 8.11 | visível | dense | 50 |
| 720 | 200 | 6.08 | oculto | dense | 66 |

O limite atual de 200 é preservado. Para listas densas, não prometer 200 nomes legíveis simultaneamente: conservar todas as fatias, usar marcadores numerados espaçados com separação inclusive na junção circular, apresentar número e nome completo do ponteiro no painel externo e manter lista pesquisável. Para listas menores, rótulos de nomes conforme espaço, abreviação exclusivamente visual. O indexAtPointer e targetRotation não foram alterados. A proposta calcula geometria, não renderiza canvas; medir dimensões reais de texto, colisões, DPR, FPS, contraste e composição 720x1280 em teste futuro. O painel existente liveNameRef precisa atualizar durante idle, giro e parada, sem mostrar nome diferente do ganhador após retirada; congelar snapshot do giro até encerrar apresentação. Não introduzir custo de render por frame desnecessário.

Edição: botão Editar ao lado de cada item; drawer com nome atual e posição; Salvar/Cancelar; manter texto em falha; nome completo sem truncamento no cadastro. Usar cleanName/nameKey, rejeitar vazios e duplicatas quando proibidas, preservar índice, quantidade, ordem e histórico. No momento da gravação verificar drawId, snapshot completo de nomes/IDs de ganhadores, regra de duplicidade, ausência de pendência e locks de giro/gravação/finalização. A revisão CAS do Cloud deve ser aplicada à mesma leitura validada; não usar apenas índice filtrado ou nome. O mutate atual calcula fn antes de try/finally: **não lançar exceção dentro do patch** sem corrigir esse contrato. Propor operação específica no store que valida latest.current/revisão antes da escrita, devolve conflito sem gravar, usa finally e revalida após atualização. Snapshot não resolve identidade permanente nem alterações ABA idênticas; E01/E02 seguem abertas. Cancelamento e falha de rede no componente, atomicidade, dois aparelhos e testes de integração ainda não executados.

## Reproduzir
Copiar [nomes-experimental.mjs.txt](nomes-experimental.mjs.txt) como .mjs e executar node nomes-experimental.mjs. Contém as mesmas funções e verificações usadas nesta sessão; resultados em [LAB-N01-N02-resultados.json](LAB-N01-N02-resultados.json). Não contém chamadas ao banco. Não é implementação de produção.

## Estado
C01/C03/C04/C05/C06, D01–D05/D10 e E04 avançados experimentalmente; nenhum encerrado. F0.7/F0.9 pendentes de laboratório integral e teste real; backup, versão e suíte integral pendentes. F0 permanece aberta. Sem alterar src, banco, publicação ou outros projetos.
