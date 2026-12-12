## Context

O sistema já suporta autenticação JWT (role TUTOR/VETERINARIO), consulta de animais (`GET /api/v1/animais`, detalhe/histórico) e perfil de seguro do tutor (`/api/v1/tutores/me/seguro`). A associação tutor-animal existe na tabela `tutor_animals` e a regra BR-01 é aplicada nas leituras. Não existem endpoints para criar/editar animais nem para editar o perfil completo do tutor.

## Goals / Non-Goals

**Goals:**
- Tutor autenticado obtém/atualiza o seu perfil (nome, email, contacto, seguradora parceira, nº apólice).
- Tutor autenticado regista um animal e fica automaticamente associado a ele.
- Tutor autenticado edita apenas os seus animais.
- UI em `/` mostra empty state com CTA "Registar animal" e permite criar/editar; após criar seleciona o animal.

**Non-Goals:**
- Gestão de veterinários por admin.
- Inbox/fluxos de seguradora.
- Associação veterinário-animal.
- Eliminação de animais.

## Decisions

- **Perfil em `/api/v1/tutores/me` (GET/PUT)**, mantendo `/api/v1/tutores/me/seguro` por compatibilidade. O payload de atualização inclui nome + campos de seguro e valida seguradora parceira ativa (reutiliza validação existente).
- **Criação de animal em `POST /api/v1/animais`** (TUTOR apenas). Persiste `animals` + `tutor_animals` na mesma transação para garantir associação atómica.
- **Edição em `PUT/PATCH /api/v1/animais/{animalId}`** (TUTOR dono apenas). Payload validado; 403 quando não há associação; 404 quando animal não existe.
- **Validação**: nome obrigatório; data ISO `AAAA-MM-DD` opcional; peso numérico >= 0 opcional; strings com limites; JSON inválido => 400.
- **Web**: página `/perfil` para dados pessoais/seguro; `/` recebe empty state + CTA "Registar animal" + formulário de criação/edição e redirect para `/?animalId=<id>` após criação.

## Risks / Trade-offs

- [Perfil exige dados de seguro completos] → consistente com endpoint de seguro existente; UI apresenta todos os campos.
- [PUT/PATCH recebem payload completo] → simplifica validação/UX; campos opcionais podem ser nulos/strings vazias.
- [Sem migração de schema] → reutiliza tabelas existentes; risco baixo.

## Migration Plan

- Sem migração de BD (schema já suporta campos).
- Atualizar OpenAPI, implementar API/persistência/web, adicionar E2E CT-09.*.
- Rollback: reverter endpoints/UI; dados criados permanecem válidos no schema existente.
