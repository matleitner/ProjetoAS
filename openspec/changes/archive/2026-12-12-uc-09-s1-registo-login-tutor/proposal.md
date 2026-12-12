## Why

O MIAU não tem autenticação real: o login atual é uma página de desenvolvimento que gera JWTs no browser para perfis seed hardcoded, sem registo, sem credenciais e sem emissão de sessão pelo backend. Em modo de produção, um tutor deve poder criar a sua conta e iniciar sessão de forma autónoma, mantendo compatibilidade com os fluxos de teste/CI existentes.

## What Changes

- Introduzir registo de conta para o papel `TUTOR` (nome, email, password, contacto opcional), criando credenciais persistidas de forma segura (hash de password; nunca texto simples).
- Introduzir login real por email/password, com emissão de sessão/JWT pelo backend (a UI deixa de fabricar tokens).
- Introduzir endpoint de identidade de sessão (`/auth/me`) e logout (remoção de cookie de sessão).
- Manter utilizadores default no seed para desenvolvimento/CI (pelo menos 1 tutor, 1 veterinário, 1 seguradora), preservando determinismo dos testes.
- Manter o login dev por flag de ambiente (ex.: `ENABLE_DEV_LOGIN=true`/não-produção) para compatibilidade com os CTs atuais; em produção a UI expõe Login + "Criar conta".
- Atualizar o contrato OpenAPI e a persistência para suportar contas/credenciais e os novos endpoints de autenticação.

## Capabilities

### New Capabilities
- `contas`: registo de conta de tutor, autenticação (login/logout/sessão), emissão/validação de credenciais e compatibilidade de acesso por papel.

### Modified Capabilities
- (nenhuma — sem alteração de requisitos de specs existentes neste slice; a integração com fluxos existentes mantém comportamento externo)

## Impact

- **Apresentação (Next.js)**: `pages/login.js` (login real + ligação a criar conta), nova página de registo de tutor, `lib/sessao.js`/`components/Layout.js` (sessão real), ocultação do login dev por flag.
- **API (Node.js)**: novo módulo `modules/auth` (register/login/me/logout), `auth/jwt.js`/middleware de autorização, ligação em `server.js`.
- **Persistência (MySQL)**: evolução de `tutors` (ou modelo de conta) para incluir `email` único e `password_hash`; seed com credenciais default; funções de criação/lookup por email.
- **Contrato**: `docs/api/openapi.yaml` (novos endpoints/schemas de autenticação).
- **Testes**: novos CTs E2E para registo/login do tutor; manter CTs existentes verdes (seed/fixtures/dev-login compatíveis).
- **Segurança/RNF**: hashing de password, mensagens de erro sem revelar existência de conta indevidamente, JWT emitido pelo backend (RNF-03/RNF-04).
