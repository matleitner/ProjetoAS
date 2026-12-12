## 1. Contrato e persistência

- [x] 1.1 Atualizar `docs/api/openapi.yaml` com endpoints de autenticação (`POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`) e schemas de pedido/resposta/erro; verificar que o contrato cobre os cenários UC-09.S1.
- [x] 1.2 Evoluir `apps/api/db/schema.sql` para suportar credenciais de conta (email único normalizado, `password_hash`) no modelo de tutor/conta; verificar migração/schema aplicável em BD limpa.
- [x] 1.3 Atualizar `apps/api/db/seed.sql` para manter contas default determinísticas (tutor, veterinário, seguradora) com credenciais de desenvolvimento conhecidas; verificar `npm run db:reset` aplica sem erro.

## 2. API de autenticação

- [x] 2.1 Implementar registo de tutor no módulo de auth (validação, hash de password, criação de tutor+credenciais, emissão de sessão JWT pelo backend); verificar com pedido de registo válido e inválido.
- [x] 2.2 Implementar login/logout/me no módulo de auth (verificação de credenciais, resposta genérica em falha, emissão/remoção de sessão); verificar com credenciais válidas e inválidas.
- [x] 2.3 Integrar rotas de auth em `apps/api/src/server.js` e manter compatibilidade com JWTs HS256 existentes (fixtures/CTs); verificar que endpoints protegidos existentes continuam a aceitar sessão válida.

## 3. Web (login/registo)

- [x] 3.1 Criar página de registo de tutor (nome, email, password, contacto opcional) com submissão para a API e feedback de erro/sucesso; verificar fluxo manual no browser.
- [x] 3.2 Atualizar `apps/web/pages/login.js` para login real (email/password) + link "Criar conta"; manter login dev por flag de ambiente; verificar que em modo dev a flag mostra opção dev e em modo produção mostra login/criar conta.
- [x] 3.3 Atualizar `apps/web/lib/sessao.js` e `components/Layout.js` para refletir sessão real (identidade/papel) e logout; verificar navegação após login/logout.

## 4. Testes E2E (CT-09.S1)

- [x] 4.1 CT-09.1 Registo de tutor bem-sucedido: criar teste E2E que regista um tutor novo (não existente no seed), confirma sessão autenticada e acesso à área autenticada; verificar que o teste passa.
- [x] 4.2 CT-09.2 Registo recusado por dados inválidos/duplicados: criar teste E2E que valida rejeição de email duplicado e de dados inválidos sem criar conta; verificar que o teste passa.
- [x] 4.3 CT-09.3 Login bem-sucedido: criar teste E2E que autentica tutor existente (seed/default) com email/password e recebe sessão válida; verificar que o teste passa.
- [x] 4.4 CT-09.4 Login recusado por credenciais inválidas: criar teste E2E que confirma rejeição genérica sem emissão de sessão; verificar que o teste passa.
- [x] 4.5 CT-09.5 Sessão autenticada e logout: criar teste E2E que consulta identidade (`/auth/me`) com sessão válida e confirma ausência de acesso após logout; verificar que o teste passa.
- [x] 4.6 CT-09.6 Compatibilidade dev/CI: validar que os CTs E2E existentes continuam a passar com seed/reset e mecanismo dev compatível por flag; verificar execução da suite E2E relevante.

## 5. Verificação e arquivo

- [x] 5.1 Executar suite de testes do slice (CT-09.*) e regressão dos CTs existentes afetados; verificar que passam antes do arquivo.
- [x] 5.2 Sincronizar artefactos OpenSpec (`openspec/specs/contas/spec.md` se aplicável) e arquivar o change quando concluído; verificar `openspec status`/validação do change.
