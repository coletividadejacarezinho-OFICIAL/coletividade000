# Fonte da Verdade — Agenda Inteligente (11/12/2026)

Base protegida: main em 55d8721eb4fea927c343775567cd87b2c496590e.
Branch de trabalho: agenda-inteligente-etapa-1. Não publicar, não mesclar e não alterar a versão em uso antes do sorteio de hoje e da autorização final.

## Escopo fechado
1. Gerenciamento manual em Ajustes: adicionar, pesquisar, editar nome/telefone, excluir com confirmação. Manter a chave e o formato local existentes, sem migração destrutiva. Não inserir contatos reais no Git. Estado: implementado e validado em 11/12 (574 testes, 34 arquivos, tipos, build e 3 testes do compartilhamento aprovados; execução 48867164775).
2. Incorporar identificações confirmadas na conferência à agenda sem alterar a lógica de classificação. Implementado na branch, validação em andamento.
3. Importação cumulativa com conflitos explícitos, exportação VCF e proteção de persistência. Pendente.
4. Testes completos e autorização de publicação. Pendente.

## Limites da etapa 1
Reutilizar a normalização VCF existente. Não juntar pessoas por nome, impedir colisões de telefone, preservar contatos não editados. Nome repetido deve ser explicitamente confirmado e diferenciado para a roleta, sem alterar a regra atual de conferência. Manter armazenamento local por conta e comportamento de saída de conta; exportação e persistência adicional são da etapa 3.
Não alterar importação TXT/ZIP, parser, fiscal IA, critérios, transferência, roleta, vídeos, histórico, dados de produção ou dependências. A tela compartilhada de agenda só oferece gestão manual quando habilitada em Ajustes. O fluxo de conferência permanece sem essa opção nesta etapa.
Testes unitários com dados fictícios, teste de integração da interface, regressão, verificação de tipos e build antes de aprovar. Nenhum teste pendente deve ser declarado aprovado.

## Etapa 2 — integração restrita
A ação explícita “Salvar contato na agenda” usa o telefone do remetente verificado na evidência, sem extrair telefones do texto. A associação não muda a identidade usada pelo classificador e não cria alias que junte pessoas. DDD sem código do país recebe rótulo da entrada brasileira correspondente, sem acrescentar segunda entrada à agenda. Nome em conflito exige diferenciação; mudança de nome no mesmo telefone exige confirmação. Demonstração não grava contatos. Preservadas as identificações antigas e a configuração de administradores; aliases antigos não são migrados automaticamente, pois podem representar vínculos confirmados entre origens distintas. A ação nova fica disponível para identificadores de telefone não agrupados por esses vínculos. Armazenamento local por conta e aparelho; exportação, importação cumulativa e persistência adicional continuam na etapa 3. Importador TXT/ZIP, classificador, transferência, fiscal IA e lógica da roleta permanecem intactos. Alteração limitada à interface de identificação e mapa de rótulos. Sem publicação.
