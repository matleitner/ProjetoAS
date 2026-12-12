# Administração de Veterinários Specification

## Purpose

Permitir que um administrador gira contas de veterinário (criar, listar, editar, desativar/reativar), garantindo que apenas ADMIN acede a estas operações e que veterinários são contas geridas (sem registo público).

## Requirements

### Requirement: Gestão de contas de veterinário por administrador
O sistema SHALL permitir que um utilizador com papel ADMIN crie, liste, edite e desative/reative contas de veterinário. Cada conta de veterinário SHALL ter nome, email único, credencial (password) e estado ativo/inativo. A criação/gestão de veterinários SHALL ser feita apenas por ADMIN (ou seed); não SHALL existir registo público de veterinário.

#### Scenario: CT-09.3 Admin cria veterinário e veterinário criado consegue login
- **WHEN** um ADMIN autenticado cria um veterinário com nome, email e password inicial válidos
- **THEN** o sistema regista a conta de veterinário como ativa, o veterinário passa a constar na listagem de administração e consegue autenticar-se com essas credenciais recebendo o papel VETERINARIO

#### Scenario: CT-09.3 Não-admin não acede à administração de veterinários
- **WHEN** um utilizador autenticado sem papel ADMIN tenta aceder a um endpoint de administração de veterinários
- **THEN** o sistema recusa o acesso com erro de autorização e não expõe nem altera dados de administração

#### Scenario: CT-09.3 Registo público não cria veterinário
- **WHEN** um pedido não autenticado ou sem privilégios de ADMIN tenta criar uma conta de veterinário através da API de administração
- **THEN** o sistema recusa o pedido e não cria conta de veterinário

#### Scenario: Veterinário desativado não autentica
- **WHEN** um ADMIN desativa uma conta de veterinário e esse veterinário tenta autenticar-se
- **THEN** o sistema recusa a autenticação da conta desativada
