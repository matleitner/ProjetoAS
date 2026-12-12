# Tasks: uc-09-s2-admin-gestao-veterinarios

## 1. Contrato da API

- [x] 1.1 Atualizar `docs/api/openapi.yaml` com `POST /api/v1/auth/login` e endpoints `GET/POST/PATCH /api/v1/admin/veterinarios` (schemas, security, erros). Confirmar alinhamento com ADR-003.

## 2. Persistência / BD

- [x] 2.1 Atualizar `apps/api/db/schema.sql` com tabela `admins` e colunas `email`, `password_hash`, `ativo` em `veterinarios`.
- [x] 2.2 Atualizar `apps/api/db/seed.sql` com conta ADMIN default e credenciais dos veterinários seed (password hash).
- [x] 2.3 Adicionar funções de persistência para auth/admin (lookup por email, listar/criar/atualizar veterinário).

## 3. Domínio e API REST

- [x] 3.1 Implementar módulo `auth` (`POST /api/v1/auth/login`) com verificação de credenciais (scrypt) e emissão de JWT com role.
- [x] 3.2 Implementar módulo `admin-veterinarios` (listar/criar/editar/desativar) protegido por RBAC ADMIN.
- [x] 3.3 Registar rotas no `server.js` e permitir `PATCH` em CORS.

## 4. Apresentação Web

- [x] 4.1 Atualizar login para suportar ADMIN e login por credenciais (API).
- [x] 4.2 Criar página `/admin/veterinarios` (listar/criar/desativar) acessível apenas a ADMIN.
- [x] 4.3 Atualizar navegação/sessão para reconhecer papel ADMIN.

## 5. Testes E2E

- [x] 5.1 Criar `tests/e2e/ct-09.2.spec.js` cobrindo: admin cria veterinário; veterinário criado consegue login; não-admin não acede; pedido sem privilégios/admin não cria veterinário (sem registo público).

## 6. Documentação / Validação

- [x] 6.1 Atualizar `README.md` (UC-09.S2/CT-09.2) e referência no OpenAPI.
- [x] 6.2 Correr `openspec validate uc-09-s2-admin-gestao-veterinarios --strict` e confirmar que o change valida.
