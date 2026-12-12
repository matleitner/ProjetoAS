# Contas Specification

## Purpose

Definir o registo e a autenticação de contas do MIAU para que tutores possam criar conta e iniciar sessão de forma autónoma, com credenciais seguras e sessão emitida pelo backend.

### Requirement: UC-09.S1 Registo de conta de tutor
O sistema SHALL permitir que um utilizador não autenticado crie uma conta com o papel `TUTOR`, fornecendo pelo menos nome, email e password. O sistema SHALL persistir a password apenas como hash seguro (nunca em texto simples) e SHALL associar a conta ao perfil de tutor.

#### Scenario: Registo de tutor bem-sucedido
- **WHEN** um utilizador não autenticado submete um pedido de registo com nome, email e password válidos
- **THEN** o sistema cria a conta de tutor, persiste a credencial de forma segura e devolve uma sessão autenticada para esse tutor

#### Scenario: Registo recusado por email já registado
- **WHEN** um utilizador tenta registar uma conta com um email já associado a outra conta
- **THEN** o sistema recusa o registo com erro de validação/conflito claro e não cria uma nova conta

#### Scenario: Registo recusado por dados inválidos
- **WHEN** um utilizador tenta registar uma conta sem nome, sem email válido ou sem password que cumpra a política mínima definida
- **THEN** o sistema recusa o registo com mensagem de validação clara e não cria a conta

### Requirement: UC-09.S1 Login com credenciais
O sistema SHALL permitir que um utilizador com conta registada inicie sessão com email e password, emitindo uma sessão/JWT assinada pelo backend quando as credenciais são válidas. O sistema SHALL rejeitar credenciais inválidas sem revelar se o email existe.

#### Scenario: Login bem-sucedido
- **WHEN** um utilizador submete email e password corretos de uma conta existente
- **THEN** o sistema emite uma sessão autenticada (JWT emitido pelo backend) com a identidade e o papel da conta

#### Scenario: Login recusado por credenciais inválidas
- **WHEN** um utilizador submete email inexistente ou password incorreta
- **THEN** o sistema recusa a autenticação com mensagem genérica de credenciais inválidas e não emite sessão

### Requirement: UC-09.S1 Sessão autenticada e logout
O sistema SHALL permitir consultar a identidade da sessão autenticada e terminar a sessão.

#### Scenario: Consulta da sessão autenticada
- **WHEN** um utilizador autenticado solicita a sua identidade de sessão
- **THEN** o sistema devolve os dados mínimos da conta autenticada (identificador, nome, email e papel)

#### Scenario: Logout
- **WHEN** um utilizador autenticado termina a sessão
- **THEN** o sistema invalida/remove a sessão no cliente e pedidos subsequentes sem sessão válida são tratados como não autenticados

### Requirement: UC-09.S1 Compatibilidade de ambientes e contas default
O sistema SHALL manter contas default determinísticas no seed para desenvolvimento/CI (incluindo pelo menos um tutor, um veterinário e uma seguradora) e SHALL permitir ativar o login dev por flag de ambiente. Em modo de produção, a interface SHALL expor login real e opção de criação de conta de tutor, sem expor seleção de perfis seed.

#### Scenario: Contas default disponíveis no ambiente de desenvolvimento/teste
- **WHEN** o ambiente é inicializado com o seed determinístico
- **THEN** existem contas default utilizáveis para os fluxos de desenvolvimento/CI, incluindo tutor, veterinário e seguradora

#### Scenario: Login dev controlado por flag
- **WHEN** a flag de login dev está ativa num ambiente de desenvolvimento/CI
- **THEN** o mecanismo de login dev fica disponível para suporte a testes e demonstração

#### Scenario: Produção expõe login e criação de conta
- **WHEN** a aplicação é apresentada em modo de produção (login dev desativado)
- **THEN** a interface apresenta opção de iniciar sessão e opção de criar conta de tutor, sem lista de perfis seed
