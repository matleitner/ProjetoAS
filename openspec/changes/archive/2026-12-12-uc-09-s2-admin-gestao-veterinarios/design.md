# Design: uc-09-s2-admin-gestao-veterinarios

## Context

Ver proposal.md (Why). O sistema já usa JWT (HS256) com `sub` e `role` e validação no servidor (ADR-003). O login na UI era um utilitário de desenvolvimento (JWT mintado no browser) para perfis seed; não existia endpoint de autenticação real nem papel ADMIN. A tabela `veterinarios` continha apenas `id` e `name`.

## Goals / Non-Goals

**Goals:**
- Permitir que um ADMIN autentique e gira contas de veterinário (criar/listar/editar/desativar).
- Garantir que apenas ADMIN acede aos endpoints de administração.
- Garantir que veterinários são contas geridas (sem registo público); veterinário criado consegue autenticar-se.
- Manter compatibilidade com o modelo de JWT existente (`sub`, `role`) e com os fluxos TUTOR/VETERINARIO existentes.

**Non-Goals:**
- Registo público de tutor (UC-09.S1, assumido na base).
- Gestão de tutores, inbox seguradora, associação vet-animal, CRUD animal do tutor.
- Recuperação de password por email / SSO (fora do âmbito académico).

## Decisions

### D1: Modelo de contas
- Nova tabela `admins` (`id,name,email,password_hash`) para conta ADMIN default (seed). Mantém separação simples face a `tutors`/`veterinarios` existentes.
- `veterinarios` passa a ter `email` (único), `password_hash`, `ativo` (default 1). IDs existentes preservados (compatibilidade com FK/seed).
- Passwords com hash `scrypt` (Node crypto, sem dependência nova) no formato `scrypt$<salt>$<hash>`.

### D2: Autenticação
- `POST /api/v1/auth/login` valida credenciais contra `admins` e `veterinarios` e devolve JWT assinado pelo servidor (`signUserToken`) + dados do utilizador. Veterinário inativo recebe 403.
- `verifyBearerToken` mantém o contrato (`sub`/`role`); mensagem de erro generalizada para "utilizador".
- A página de login passa a suportar login por credenciais (API) e mantém atalhos dev para perfis seed; adiciona perfil ADMIN.

### D3: RBAC admin
- Rotas `/api/v1/admin/veterinarios` verificam Bearer JWT e exigem `role === 'ADMIN'`; caso contrário 401/403.
- Sem endpoint público de criação/registo de veterinário; criação apenas por POST admin (ou seed).

### D4: Gestão de veterinários
- `POST /api/v1/admin/veterinarios` cria conta (name,email,password inicial) com `ativo=true`.
- `GET /api/v1/admin/veterinarios` lista veterinários.
- `PATCH /api/v1/admin/veterinarios/{id}` edita nome/email/password (reset) e `ativo` (desativar/reativar). Email duplicado -> 409.

### Módulos E5 e endpoints

| Slice | Endpoint(s) | Módulo(s) |
| --- | --- | --- |
| UC-09.S2 | `POST /api/v1/auth/login` · `GET/POST /api/v1/admin/veterinarios` · `PATCH /api/v1/admin/veterinarios/{veterinarioId}` | Apresentação (Next.js) · API REST (Node.js) · Domínio/Serviços · Persistência (MySQL na UE) |

- [ADR-001](../../../docs/adr/ADR-001-stack.md): Next.js, Node.js, MySQL na UE, E2E Playwright.
- [ADR-003](../../../docs/adr/ADR-003-api-restful.md): interação por `/api/v1`, contrato em `docs/api/openapi.yaml`, JWT, validação no servidor.
- Sem desvio arquitetural.

## Risks / Trade-offs

- [Login por credenciais coexistir com perfis dev] → perfis dev mantidos para não quebrar fluxos locais existentes; autenticação real disponível por API/form.
- [Veterinário desativado com JWT ainda válido até expirar] → mitigação aceitável para âmbito académico (expiração 1h); endpoints admin e login já bloqueiam desativados.
- [Sem rate limiting no login] → fora do âmbito; documentado como limitação.

## Migration Plan

- Atualizar `schema.sql`/`seed.sql` e aplicar `npm run db:reset` (recria BD). Sem migração incremental (ambiente dev/teste).
- Rollback: reverter commit; `db:reset` repõe schema anterior.
