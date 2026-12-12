# Proposal: uc-09-s2-admin-gestao-veterinarios

## Why

O SRS define que contas de veterinário são geridas pelo administrador (não existe auto-registo de veterinário). Sem um mecanismo de administração, não é possível criar/gerir credenciais de veterinários de forma controlada. Este slice (UC-09.S2) introduz o papel ADMIN e o backoffice mínimo para gerir contas de veterinário, sobre a base de autenticação de UC-09.S1.

## What Changes

- **Papel ADMIN**: novo papel de utilizador com acesso reservado a endpoints/página de administração.
- **Conta ADMIN default (seed)**: conta de administrador determinística no seed (desenvolvimento/testes), para permitir bootstrap.
- **Veterinários como contas geridas**: veterinários têm credenciais (email, password hash) e estado `ativo`; são criados/editados/desativados apenas por ADMIN (ou seed). Não existe registo público de veterinário.
- **Auth/RBAC**: login por credenciais (`POST /api/v1/auth/login`) para ADMIN e VETERINARIO; endpoints `/api/v1/admin/*` protegidos (apenas ADMIN).
- **API admin**: `POST/GET/PATCH /api/v1/admin/veterinarios` para criar, listar, editar e desativar/reativar veterinários.
- **Web**: página `/admin/veterinarios` acessível só a ADMIN para criar e listar veterinários (e desativar/reativar). Sem opção pública de registo de veterinário.
- **Testes E2E**: CT-09.2 cobre criação por admin, login do veterinário criado, recusa de acesso a não-admin e ausência de registo público de veterinário.

## Capabilities

### New Capabilities

- `administracao-veterinarios`: gestão de contas de veterinário por ADMIN (criar/listar/editar/desativar) e controlo de acesso.

### Modified Capabilities

- Nenhuma (UC-09.S1 trata o registo de tutor; este slice não altera esse fluxo).

## Impact

- BD (MySQL, UE): tabela `admins`; colunas `email`, `password_hash`, `ativo` em `veterinarios`; seed com admin default e credenciais dos veterinários seed.
- API (Node.js): `modules/auth` (login) e `modules/admin-veterinarios` (CRUD admin); CORS inclui PATCH; `server.js` regista rotas.
- Contrato: `docs/api/openapi.yaml` (endpoints auth/admin, schemas).
- Web (Next.js): `pages/login.js` (login por credenciais + perfil ADMIN), `pages/admin/veterinarios.js`, `components/Layout.js`, `lib/sessao.js`.
- Testes: `tests/e2e/ct-09.2.spec.js`.
- Segurança: passwords guardadas como hash (`scrypt`); endpoints admin exigem JWT com role ADMIN.
