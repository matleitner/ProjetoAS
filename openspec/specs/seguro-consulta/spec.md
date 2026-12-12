# Seguro Consulta Specification

## Purpose

Permitir a comunicação do dossiê de uma consulta de um tutor à sua seguradora parceira e registar a decisão de validação (aceitação ou recusa) devolvida pela seguradora.

## Requirements

### Requirement: UC-05 Perfil de seguro do tutor
O sistema SHALL manter no perfil do tutor os dados necessários à comunicação com a seguradora: email, número de contacto, seguradora parceira e nº de apólice. O sistema SHALL permitir associar ao tutor apenas uma seguradora que conste como parceira ativa do MIAU.

#### Scenario: CT-05.1 Perfil do tutor com seguradora parceira válida
- **WHEN** é consultado o perfil de um tutor autenticado que tem seguradora parceira ativa e nº de apólice registados
- **THEN** o sistema disponibiliza os dados de seguro do tutor (email, número de contacto, seguradora parceira, nº de apólice) para efeitos de submissão à seguradora

#### Scenario: CT-05.2 Associação recusada a seguradora não parceira
- **WHEN** se tenta associar ao perfil do tutor uma seguradora que não é parceira ativa do MIAU
- **THEN** o sistema recusa a associação e informa que apenas seguradoras parceiras ativas podem ser selecionadas

### Requirement: UC-05 Submeter consulta à seguradora parceira
O sistema SHALL permitir que um tutor autenticado submeta um pedido de validação de uma consulta sua à seguradora parceira associada ao seu perfil, construindo um dossiê com os dados do titular/apólice (nome, email, número de contacto, nº de apólice), do animal (nome, espécie, raça, microchip, data de nascimento), da consulta (identificador, data/hora, veterinário, motivo) e metadados de auditoria (submetedor, data/hora de submissão). O sistema SHALL enviar o dossiê à seguradora através da integração externa configurada e SHALL registar o pedido com estado `PENDENTE` até existir decisão.

#### Scenario: CT-05.3 Submissão bem-sucedida de consulta para validação
- **WHEN** um tutor autenticado submete o pedido de validação de uma consulta sua e o seu perfil tem seguradora parceira ativa e nº de apólice
- **THEN** o sistema cria o pedido de validação com estado `PENDENTE`, envia o dossiê à seguradora parceira através do adaptador de integração e regista a auditoria da submissão

### Requirement: UC-05 Registar decisão de validação da seguradora
O sistema SHALL registar a decisão devolvida pela integração da seguradora para um pedido de validação, atualizando o estado para `ACEITE` ou `RECUSADA` e guardando o motivo/data da decisão, sem alterar os dados da consulta original.

#### Scenario: CT-05.4 Seguradora aceita o pedido de validação
- **WHEN** a integração da seguradora devolve decisão de aceitação para um pedido de validação submetido
- **THEN** o sistema regista o pedido como `ACEITE` com a data/motivo da decisão e mantém a consulta original inalterada

#### Scenario: CT-05.5 Seguradora recusa o pedido de validação
- **WHEN** a integração da seguradora devolve decisão de recusa para um pedido de validação submetido
- **THEN** o sistema regista o pedido como `RECUSADA` com a data/motivo da decisão e mantém a consulta original inalterada

### Requirement: UC-05 Elegibilidade da submissão à seguradora
O sistema SHALL impedir a submissão de um pedido de validação quando o tutor não tem seguradora parceira ativa ou nº de apólice registados no perfil, ou quando a consulta não pertence ao tutor autenticado, devolvendo uma mensagem de erro de negócio clara e sem criar pedido.

#### Scenario: CT-05.6 Submissão bloqueada por falta de dados de seguro do tutor
- **WHEN** um tutor autenticado tenta submeter uma consulta para validação sem ter seguradora parceira ativa e nº de apólice no perfil
- **THEN** o sistema recusa a submissão com mensagem clara indicando que é necessária uma seguradora parceira ativa e nº de apólice no perfil e não cria pedido de validação

#### Scenario: CT-05.7 Submissão bloqueada para consulta de outro tutor
- **WHEN** um tutor autenticado tenta submeter um pedido de validação para uma consulta que não lhe pertence
- **THEN** o sistema recusa a submissão por falta de permissão e não cria pedido de validação

### Requirement: UC-05 Consultar estado da validação da consulta
O sistema SHALL permitir que o tutor autenticado consulte o estado e o histórico de decisões dos pedidos de validação das suas consultas.

#### Scenario: CT-05.8 Consulta do estado de validação pelo tutor
- **WHEN** um tutor autenticado consulta os pedidos de validação das suas consultas
- **THEN** o sistema apresenta cada pedido com a consulta associada, a seguradora destino, o estado (`PENDENTE`, `ACEITE` ou `RECUSADA`) e o motivo/data da decisão quando existir

### Requirement: UC-09.S4 Papel SEGURADORA com login
O sistema SHALL suportar autenticação de seguradora parceira com papel `SEGURADORA` no JWT, usando o `id` da `seguradora_parceira` como identificador (`sub`). Não existe registo público de seguradora; as contas são criadas via seed (1 conta por seguradora parceira ativa).

#### Scenario: CT-09.1 Login seguradora com papel SEGURADORA
- **WHEN** um utilizador se autentica com token JWT de papel `SEGURADORA` e `sub` igual ao `id` de uma seguradora parceira ativa
- **THEN** o sistema permite aceder aos endpoints de inbox da seguradora (`/api/v1/seguradoras/me/pedidos-validacao` e sub-recursos)
- **WHEN** um utilizador com papel `TUTOR` tenta aceder aos endpoints de inbox da seguradora
- **THEN** o sistema devolve `403 Forbidden`

### Requirement: UC-09.S4 Pedido automático na conclusão da consulta
O sistema SHALL gerar automaticamente um pedido de validação com estado `PENDENTE` para a inbox da seguradora parceira associada ao tutor quando a consulta é concluída (ponto em que o documento PDF já existe). O pedido não deve falhar a conclusão da consulta quando o tutor não tem perfil de seguro.

#### Scenario: CT-09.2 Pedido gerado após consulta concluída
- **WHEN** uma consulta do tutor com seguradora parceira ativa e nº de apólice é concluída pelo veterinário
- **THEN** o sistema cria um pedido de validação `PENDENTE` associado à seguradora parceira do tutor, visível na inbox dessa seguradora

### Requirement: UC-09.S4 Inbox da seguradora — listagem, dossiê, PDF e decisão
O sistema SHALL permitir que a seguradora autenticada liste os pedidos de validação da sua seguradora, veja o dossiê completo (consulta, animal, tutor, veterinário, documento), descarregue/veja o PDF da consulta e registe a sua decisão (`ACEITE` ou `RECUSADA` com motivo). A seguradora só vê pedidos da sua própria seguradora parceira.

#### Scenario: CT-09.3 Listar pedidos da inbox
- **WHEN** a seguradora autenticada consulta a sua inbox
- **THEN** o sistema devolve apenas os pedidos onde `seguradora_parceira_id` coincide com a seguradora do token

#### Scenario: CT-09.4 Ver dossiê e PDF da consulta
- **WHEN** a seguradora autenticada consulta o detalhe de um pedido seu e pede o PDF da consulta
- **THEN** o sistema devolve o dossiê completo e o PDF do documento da consulta (reutilizando o documento de consulta com autorização para SEGURADORA dona do pedido)

#### Scenario: CT-09.5 Registar decisão ACEITE/RECUSADA com motivo
- **WHEN** a seguradora autenticada regista uma decisão (`ACEITE` ou `RECUSADA`) com motivo para um pedido `PENDENTE` seu
- **THEN** o sistema atualiza o estado do pedido, guarda o motivo e a data/hora da decisão, e não permite nova decisão para o mesmo pedido

#### Scenario: CT-09.6 Isolamento entre seguradoras
- **WHEN** uma seguradora tenta aceder a pedidos de outra seguradora parceira
- **THEN** o sistema devolve `403 Forbidden` ou `404 Not Found`, sem expor dados de outras seguradoras

