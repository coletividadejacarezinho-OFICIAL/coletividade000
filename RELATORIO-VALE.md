# Vale-cortesia • Coletividade Jacarezinho PR

Implementação local sobre coletividadejacarezinho-OFICIAL/coletividade000, base 7c6178f49a33feeb741d0ea94170eb5442733903. Sem publicação ou alteração de dados reais.

## Uso

1. Na tela da roleta, abra **Vales e prazos**. Escolha 1, 3, 7, 15, 30, 60 ou 90 dias para as próximas emissões. O padrão é 7 dias após o sorteio, até o fim do último dia em Brasília. Exemplo de sorteio em 10/12 com retirada até 17/12 inclusive.
2. Preencha a cortesia e selecione o parceiro. O giro sem cortesia continua disponível e não emite vale. Sem parceiro, a imagem identifica a Coletividade como oferente. O endereço aparece quando cadastrado. Cada novo ganhador recebe um código próprio. Sorteios anteriores à instalação não geram vales retroativos.
3. O resultado e os dados da emissão são gravados juntos antes da animação. Ao terminar, o aplicativo prepara localmente um PNG de 1080 × 1350 com a marca oficial. Durante gravação, pare a gravação para acessar o botão. O arquivo pode ser recriado pelo histórico sem armazenar imagens na nuvem.
4. Toque em **Ver vale**, depois em **Compartilhar • escolha WhatsApp**. Selecione a conversa privada do ganhador. O aplicativo entrega ao compartilhador do celular somente o arquivo. Em aparelhos sem suporte, use **Salvar imagem PNG** e anexe a foto manualmente. Evite postar códigos no grupo.
5. O ganhador mostra a foto, inclusive sem internet. O comércio confere o nome do ganhador e informa o código ao administrador da conta emissora. É possível ler o QR com um leitor de texto e colar o resultado no painel. Não há link, leitor embutido ou necessidade de conceder acesso à conta ao comércio.
6. O administrador abre o painel, digita ou cola o código, confere nome, prêmio, comércio e situação. Seleciona **Confirmar retirada** e confirma a operação. O comércio só entrega após o administrador receber a mensagem de sucesso para aquele código. Em caso de falha, perda de conexão ou conflito, suspenda a entrega e confira o histórico atualizado. Cancelamentos também exigem confirmação.

## Controles e limites

- Código aleatório de 80 bits gerado com Web Crypto. A emissão verifica colisões na conta. O QR local contém apenas o código. Uma imagem pode ser copiada ou adulterada. Confira os dados do painel e a identidade do ganhador antes da entrega.
- Válido, utilizado, vencido e cancelado são os quatro estados. Apenas um registro válido pode ser baixado ou cancelado. O PostgreSQL define emissão, prazo e baixa. O painel consulta o horário do servidor e suspende a confirmação sem conexão. A imagem é um retrato do momento da geração. Abra o histórico para gerar outra com a situação atual.
- A conta guarda dados da emissão, data limite e ação final com horário. A baixa utiliza a função candidata roleta_save_v2 com revisão esperada e conta autenticada. Duas gravações sobre a mesma revisão não podem vencer juntas. A interface só indica sucesso após confirmação. Uma cópia anterior restaurada pela nova interface não substitui os vales atuais. O histórico retém os nomes mesmo após apagar sorteios.
- O servidor reserva os campos vouchers e voucherDays. A função compatível com clientes antigos preserva os valores mesmo se um aparelho enviar um documento sem esses campos. A nova função valida conta, revisão, código, prazo e estado após bloquear a linha da conta. Uma ação final não pode ser desfeita pelo fluxo de salvamento. O relógio local usado na prévia interna do giro não determina as datas do vale confirmado. A data geral do histórico do giro continua sendo a do dispositivo.
- O histórico continua dentro do documento por conta. Usuários com acesso administrativo direto ao banco não estão sujeitos às mesmas restrições do aplicativo. Uma versão antiga pode realizar sorteios sem emitir novos vales. Atualizar todos os aparelhos antes do uso.

## Verificação das correções da etapa 2

- 598 testes em 38 arquivos passaram. TypeScript, build de produção e git diff --check passaram. A suíte cobre os fluxos anteriores e rejeita uma resposta de baixa sem estado final confirmado.
- PostgreSQL 17.5 isolado, com duas conexões reais e identidade de teste simulada. Uma só confirmação para duas retiradas simultâneas e para a disputa entre retirada e cancelamento. Conferidos também prazo de 15 dias com datas falsas enviadas pelo cliente, código repetido, dados inválidos, vencimento, isolamento entre contas, bloqueio de escrita direta e preservação do histórico em gravações antigas. O servidor temporário foi encerrado.
- Para reproduzir em Linux, use PostgreSQL 17 local, Node e pg 8.16.3. Com PG_BIN apontando para a pasta dos binários e pg disponível ao Node, execute bash scripts/vale-lab/lab.sh como usuário comum. O teste cria um novo cluster temporário, sem TCP. Não usa credenciais reais.
- O teste anterior de geração em Chromium confirmou a leitura do QR de demonstração. Não foi feito envio físico pelo WhatsApp, nem teste da instalação oficial.

## Condição para integração

O contrato scripts/vale-lab/contrato.sql é um artefato de laboratório. Não foi aplicado à base oficial. O Lovable deve gerar e revisar a migração correspondente antes de disponibilizar o cliente. Conferir permissões, funções existentes, RLS e regenerar tipos. Testar primeiro em banco isolado com a autenticação real e conta de teste. Sem a nova função, uma operação de vale, inclusive um giro com cortesia, falhará. Não publicar o cliente sozinho. A reversão do cliente deve manter a proteção do banco para não perder histórico. A publicação não faz parte desta entrega.

## Arquivos

- src/routes/index.tsx integra giro, emissão e acesso ao painel.
- src/routes/ajustes.tsx esclarece retenção dos vales.
- scripts/vale-lab contém o contrato de laboratório e os testes de concorrência.
- src/lib/cloud-data.ts e src/lib/cloud-data.test.ts tratam as operações do servidor e conferem a resposta.
- src/lib/roleta.ts e src/lib/store.tsx preservam dados, prazo e histórico e controlam alterações.
- src/lib/voucher.ts e src/lib/voucherTime.functions.ts calculam códigos, estados e horário.
- src/components/VoucherPanel.tsx e src/components/voucherImage.ts implementam painel, PNG, QR e compartilhamento.
- src/lib/voucher.test.ts, src/test/cloud-store.test.tsx e src/test/voucher-panel.test.tsx verificam regras, persistência e interface.
- package.json e bun.lock incluem uqr 0.1.2.
- RELATORIO-VALE.md documenta a entrega.

O ZIP traz os arquivos alterados e o patch equivalente. Aplique apenas uma dessas opções sobre a base indicada. Para o patch, confira com `git apply --check vale-corrigido.patch` antes de `git apply vale-corrigido.patch`. Instale com `bun install --frozen-lockfile`. O pacote não instala a migração gerenciada pelo Lovable.
