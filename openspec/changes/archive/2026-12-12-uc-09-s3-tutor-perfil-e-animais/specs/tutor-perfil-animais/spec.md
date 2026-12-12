## ADDED Requirements

### Requirement: Tutor gere o seu perfil
O sistema SHALL permitir ao tutor autenticado consultar e atualizar o seu perfil (nome, email, contacto, seguradora parceira ativa e nº de apólice).

#### Scenario: Tutor atualiza perfil com dados válidos
- **WHEN** o tutor autenticado submete `PUT /api/v1/tutores/me` com nome, email, contacto, seguradora parceira ativa e nº de apólice válidos
- **THEN** o sistema persiste os dados e devolve o perfil atualizado

#### Scenario: Perfil rejeita seguradora não parceira
- **WHEN** o tutor autenticado submete `PUT /api/v1/tutores/me` com uma seguradora inexistente/inativa
- **THEN** o sistema rejeita o pedido com erro de negócio (422)

### Requirement: Tutor regista animal
O sistema SHALL permitir ao tutor autenticado registar um animal e associá-lo à sua conta.

#### Scenario: Registo cria animal associado ao tutor
- **WHEN** o tutor autenticado submete `POST /api/v1/animais` com dados válidos do animal
- **THEN** o sistema cria o animal, associa-o ao tutor em `tutor_animals` e devolve 201 com o animal criado

### Requirement: Tutor edita apenas os seus animais
O sistema SHALL permitir ao tutor editar apenas animais associados à sua conta (BR-01).

#### Scenario: Tutor edita o seu animal
- **WHEN** o tutor autenticado submete `PUT /api/v1/animais/{animalId}` para um animal seu com dados válidos
- **THEN** o sistema atualiza o animal e devolve os dados atualizados

#### Scenario: Tutor não edita animal de outro tutor
- **WHEN** o tutor autenticado submete `PUT /api/v1/animais/{animalId}` para um animal não associado à sua conta
- **THEN** o sistema rejeita com 403 e não altera o animal

### Requirement: Empty state para tutor sem animais
A UI SHALL mostrar um empty state com CTA "Registar animal" quando o tutor autenticado não tem animais.

#### Scenario: Tutor novo vê empty state
- **WHEN** um tutor autenticado sem animais abre `/`
- **THEN** a página mostra mensagem de sem animais e um CTA "Registar animal"
