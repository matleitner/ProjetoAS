## Why

O tutor autenticado não consegue gerir o seu próprio perfil nem registar/editar os seus animais sem depender de dados de seed. Isto impede o onboarding real (tutor novo sem animais) e obriga a manutenção manual de dados básicos (nome/contacto/seguro e dados do animal).

## What Changes

- Adicionar gestão do **perfil do tutor autenticado**: obter e atualizar nome, email, contacto e dados de seguro (seguradora parceira ativa + nº apólice), reutilizando o modelo de seguro existente.
- Adicionar **registo de animal** pelo tutor autenticado (`POST /api/v1/animais`) e associação automática ao tutor (`tutor_animals`) na mesma transação.
- Adicionar **edição de animal** (`PUT/PATCH /api/v1/animais/{animalId}`) apenas para o tutor dono do animal (BR-01), validando payload.
- Atualizar a web: área de perfil do tutor, empty state em `/` com CTA "Registar animal" quando não há animais, formulário de criação/edição de animal e seleção/redirecionamento para o animal criado.
- Atualizar contrato OpenAPI e documentação/testes (CTs) para os novos fluxos.

## Capabilities

### New Capabilities
- `tutor-perfil-animais`: gestão de perfil do tutor autenticado e registo/edição dos seus animais.

### Modified Capabilities
- `animais`: passa a suportar criação/edição por tutor dono e empty state para tutor sem animais.

## Impact

- **API/OpenAPI**: novos endpoints `GET/PUT /api/v1/tutores/me`, `POST /api/v1/animais`, `PUT/PATCH /api/v1/animais/{animalId}`; novos schemas de pedido.
- **Persistência**: reutiliza `tutors`, `animals`, `tutor_animals`; novas funções de persistência e transação para criar animal + associação.
- **Web**: nova página `/perfil` e evolução de `/` (empty state + formulário criar/editar + redirect ao animal criado).
- **Segurança**: autenticação JWT obrigatória; autorização por role (TUTOR) e ownership por `tutor_animals` (BR-01).
- **Testes**: novos E2E (Playwright) para registo/edição/empty state/ownership.
