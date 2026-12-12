## 1. API e contrato

- [x] 1.1 Atualizar `docs/api/openapi.yaml` com `GET/PUT /api/v1/tutores/me`, `POST /api/v1/animais`, `PUT/PATCH /api/v1/animais/{animalId}` e schemas de request.
- [x] 1.2 Adicionar persistência para perfil do tutor e criação/edição de animal (transação na criação com associação `tutor_animals`).
- [x] 1.3 Implementar rotas/serviços para perfil do tutor autenticado (nome, email, contacto, dados seguro) com validação.
- [x] 1.4 Implementar criação/edição de animal com autenticação, validação e ownership (BR-01).

## 2. Web

- [x] 2.1 Criar página `/perfil` para editar dados pessoais e de seguro do tutor.
- [x] 2.2 Atualizar `/` com empty state + CTA "Registar animal" quando não há animais.
- [x] 2.3 Adicionar formulário de criação/edição de animal (nome, espécie, raça, data nascimento, peso, microchip, resumo clínico) e redirecionar/selecionar animal criado.

## 3. Testes e documentação

- [x] 3.1 Adicionar E2E CT-09.1 (registar animal), CT-09.2 (editar animal), CT-09.3 (empty state tutor novo), CT-09.4 (tutor não edita animal de outro).
- [x] 3.2 Atualizar README/UCs/CTs com UC-09.S3 e estado dos CTs.
