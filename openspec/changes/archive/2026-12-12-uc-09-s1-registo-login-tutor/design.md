## Context

Estado atual (ver `proposal.md`): o login é dev-only (JWT gerado no browser com perfis seed hardcoded); a API apenas verifica JWT (`sub`, `role`) e não existe registo, credenciais, nem emissão de sessão pelo backend. O seed (`apps/api/db/seed.sql`) cria tutores/veterinários/animais fixos usados pelos CTs E2E.

Restrições relevantes:
- Arquitetura E5: Apresentação (Next.js) → API REST (Node.js) → Persistência (MySQL) (`docs/design/E5-Desenho.md`).
- ADR-001 (stack), ADR-002 (testes), ADR-003 (fronteira única por API REST; contrato em `docs/api/openapi.yaml`).
- RNF-03/RNF-04 (segurança/controlo de acesso). Sem exposição de segredos no cliente.

## Goals / Non-Goals

**Goals:**
- Permitir registo self-service de `TUTOR` e login real com sessão emitida pelo backend.
- Garantir armazenamento seguro de credenciais (hash) e validação server-side.
- Preservar determinismo de dev/CI (seed + login dev por flag) para não quebrar CTs existentes.
- Definir contrato OpenAPI para os endpoints de autenticação.

**Non-Goals:**
- Self-registo de `VETERINARIO` ou `ADMIN` (veterinários/admin são provisionados; slice futuro).
- Backoffice/admin, gestão de veterinários, perfil completo do tutor e CRUD de animais (slices seguintes).
- Conta/login real da SEGURADORA na UI (slice `seguradora-inbox-validacao`), embora o seed possa já incluir a entidade default.
- OAuth/SSO, MFA, recuperação de password por email (pode ser futuro).

## Decisions

1. **Modelo de credenciais**
   - Decisão: estender `tutors` com `email` (único, normalizado) e `password_hash` (bcrypt/argon2 via dependência adequada), mantendo `id` como `sub` do JWT.
   - Alternativa: tabela genérica `accounts`. Rejeitada no slice 1 por simplicidade; pode evoluir quando ADMIN/VETERINARIO/SEGURADORA tiverem login real (a API de auth deve encapsular lookup para facilitar migração).
   - Nota: veterinário/seguradora default permanecem no seed; as suas credenciais serão tratadas nos slices que os tornarem utilizadores autenticáveis.

2. **Emissão de sessão pelo backend**
   - Decisão: `POST /api/v1/auth/login` e `POST /api/v1/auth/register` devolvem token JWT assinado no servidor (`JWT_SECRET` só no backend) + dados mínimos do utilizador; a UI guarda em cookie `miau_token` (mesmo nome, compatível).
   - Alternativa: manter assinatura no browser. Rejeitada (expõe segredo e não permite validação real de credenciais).

3. **Compatibilidade com CTs**
   - Decisão: manter verificação HS256 de `sub`+`role` no backend; login dev fica disponível apenas quando flag de ambiente ativa (ex.: `ENABLE_DEV_LOGIN=true`) e/ou `NODE_ENV!=production`. O seed e os IDs fixos mantêm-se. Os CTs existentes podem continuar a injetar JWTs de fixture.
   - Risco controlado: não remover endpoints/comportamentos usados pelos CTs.

4. **Superfície de contrato (OpenAPI)**
   - Decisão: adicionar endpoints sob `/api/v1/auth/*` (ou `/api/v1/contas/*`, a confirmar no desenho final) no `docs/api/openapi.yaml`. Proposta inicial:
     - `POST /api/v1/auth/register` — registo tutor (body: nome, email, password, contacto?).
     - `POST /api/v1/auth/login` — login (body: email, password).
     - `GET /api/v1/auth/me` — identidade da sessão (Bearer).
     - `POST /api/v1/auth/logout` — terminar sessão (stateless: cliente remove cookie; endpoint para consistência de API).
   - Erros: 400 validação, 401 credenciais inválidas/não autenticado, 409 email duplicado (ou 400, a fixar no contrato).

5. **UI**
   - Decisão: `/login` passa a formulário email/password + link "Criar conta"; nova página `/registo` (ou equivalente) para criação de conta. Login dev (lista de perfis) só renderiza quando flag ativa.
   - `/` (animais) mantém comportamento atual para utilizadores já com animais; empty state é tratado no slice de perfil/animais (mas o fluxo pós-registo deve encaminhar de forma clara).

## Risks / Trade-offs

- [Mudança de modelo de auth quebra CTs] → Mitigação: manter formato de JWT/cookie compatível, seed fixo, dev login por flag, correr E2E existentes.
- [Exposição de enumeração de emails no registo] → Mitigação: mensagem de conflito clara no registo (necessária para UX) mas login mantém resposta genérica; avaliar rate limiting (futuro/RNF).
- [Evolução para múltiplos papéis com login] → Mitigação: encapsular autenticação em módulo `auth` e evitar acoplar lógica ao tutor fora do necessário.
- [Hashing em Node sem dependência nativa problemática] → Mitigação: escolher implementação compatível com CI Linux/Node 20 (bcryptjs ou argon2 conforme viabilidade).

## Migration Plan

1. Adicionar colunas/estrutura de credenciais + migração compatível (valores default/hash para seed).
2. Implementar endpoints auth e atualizar OpenAPI.
3. Atualizar UI login/registo com feature flag de dev login.
4. Atualizar fixtures/CTs novos; confirmar CTs existentes verdes.
5. Rollback: reverter para login dev-only e manter schema compatível (colunas adicionais não quebram leituras existentes).

## Open Questions

- Política mínima de password (comprimento/complexidade) — definir no contrato/validação sem alterar o âmbito do slice.
- Nome final dos endpoints (`/auth/*` vs `/contas/*`) — fechar no OpenAPI do slice.
