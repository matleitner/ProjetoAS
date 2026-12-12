# ProjetoAS
Projeto Grupo 22 de AS, MIAU

# Monitorize Internal Animals Unit


Martim Leitner 125122

Joana Gião 126489

João Sinaré 125549

António Lima 124788

link para o Jira: https://grupo22miau.atlassian.net/jira/software/projects/MIAU/boards/1?filter=&groupBy=none&atlOrigin=eyJpIjoiOWEwZjY4OWM5N2UzNDFiNTliYmNhYjY5NmUyMDk3OTAiLCJwIjoiaiJ9

## Desenvolvimento

Stack (ADR-001): API REST Node.js, Next.js (pages), MySQL e Playwright.

### Pré-requisitos
- Node.js >= 20
- npm (há `package-lock.json` / workspaces)
- MySQL local (ou `mysqld` disponível para `npm run db:local`)

### Arranque local
```bash
npm install
cp .env.example .env          # opcional (existem defaults no código)

# Base de dados (MySQL local + schema + seed determinístico)
npm run db:local
# alternativa com MySQL já a correr em 127.0.0.1:3306:
# npm run db:setup && npm run db:reset

# Aplicação (2 terminais)
npm run dev:api               # http://127.0.0.1:4000 (API /api/v1)
npm run dev:web               # http://127.0.0.1:3000 (Web)
```

## Login / cookie `miau_token` (desenvolvimento)

A web lê o JWT do cookie `miau_token` (definido para `http://127.0.0.1:3000`).
O segredo por omissão é `miau-local-dev-secret` (`JWT_SECRET` no `.env`).

### Opção A — página de login
Com a web a correr, abre `http://127.0.0.1:3000/login`.
- **Credenciais (API)**: `admin@miau.pt` / `Admin123!` (ADMIN), `marta.vet@miau.pt` / `Vet123!` (VETERINARIO), `pedro.vet@miau.pt` / `Vet123!` (VETERINARIO).
- **Perfis dev**: a página também permite gerar JWT local para perfis seed (útil para tutores).

### Opção B — gerar token com `node -e` e colocar no cookie

Executar na raiz do repo (após `npm install`):

```bash
# Tutor Ana (TUTOR) — dona da Luna (área de animais / consultas / internamento)
node -e "import('jsonwebtoken').then(j=>console.log(j.default.sign({sub:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',role:'TUTOR'}, process.env.JWT_SECRET||'miau-local-dev-secret',{algorithm:'HS256',expiresIn:'1h'})))"

# Tutor Bruno (TUTOR) — dono do Milo
node -e "import('jsonwebtoken').then(j=>console.log(j.default.sign({sub:'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',role:'TUTOR'}, process.env.JWT_SECRET||'miau-local-dev-secret',{algorithm:'HS256',expiresIn:'1h'})))"

# Veterinário Dra. Marta (VETERINARIO) — associada à Luna (monitorização/passaporte/boletim/limites)
node -e "import('jsonwebtoken').then(j=>console.log(j.default.sign({sub:'cccccccc-cccc-4ccc-8ccc-cccccccccccc',role:'VETERINARIO'}, process.env.JWT_SECRET||'miau-local-dev-secret',{algorithm:'HS256',expiresIn:'1h'})))"

# Veterinário Dr. Pedro (VETERINARIO)
node -e "import('jsonwebtoken').then(j=>console.log(j.default.sign({sub:'dddddddd-dddd-4ddd-8ddd-dddddddddddd',role:'VETERINARIO'}, process.env.JWT_SECRET||'miau-local-dev-secret',{algorithm:'HS256',expiresIn:'1h'})))"

# Seguradora PetSeguro (SEGURADORA) — inbox de validação de consultas
node -e "import('jsonwebtoken').then(j=>console.log(j.default.sign({sub:'11111111-aaaa-4bbb-8ccc-111111111111',role:'SEGURADORA'}, process.env.JWT_SECRET||'miau-local-dev-secret',{algorithm:'HS256',expiresIn:'1h'})))"

# Seguradora AnimalCare (SEGURADORA) — isolamento de pedidos por seguradora
node -e "import('jsonwebtoken').then(j=>console.log(j.default.sign({sub:'22222222-aaaa-4bbb-8ccc-222222222222',role:'SEGURADORA'}, process.env.JWT_SECRET||'miau-local-dev-secret',{algorithm:'HS256',expiresIn:'1h'})))"

# Administrador (ADMIN) — gestão de veterinários
node -e "import('jsonwebtoken').then(j=>console.log(j.default.sign({sub:'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',role:'ADMIN'}, process.env.JWT_SECRET||'miau-local-dev-secret',{algorithm:'HS256',expiresIn:'1h'})))"
```

Depois de gerar, copia o token (linha `eyJ...`) e define o cookie:
- Console do browser em `http://127.0.0.1:3000`:
  ```js
  document.cookie = "miau_token=<TOKEN>; path=/";
  ```
- ou DevTools → Application/Storage → Cookies → `http://127.0.0.1:3000` → `miau_token` = `<TOKEN>`.

> Nota: o papel SEGURADORA está modelado no backend (JWT com `role: 'SEGURADORA'`). A página `/login` inclui perfis de seguradora (PetSeguro, AnimalCare) que podem aceder à área `/seguradora` (Inbox Seguradora) para listar pedidos de validação, ver dossiês, descarregar PDFs e registar decisões (ACEITE/RECUSADA).

## Estado dos épicos

| UC | Slice | CT | Teste E2E |
|----|-------|----|-----------|
| UC-01 Histórico clínico / restrição de acesso | S1, S2 | CT-01.1, CT-01.2 | `ct-01.*.spec.js` |
| UC-02 Marcar consulta / conflito de horário | S1, S2 | CT-02.1, CT-02.2 | `ct-02.*.spec.js` |
| UC-03 Monitorizar parâmetros vitais (2.º épico) | S1, S2 | CT-03.1, CT-03.2 | `ct-03.*.spec.js` |
| UC-04 Estado de internamento | S1 | CT-04.1 | `ct-04.1.spec.js` |
| UC-06 Atualizar passaporte clínico | S1, S2 | CT-06.1, CT-06.2 | `ct-06.*.spec.js` |
| UC-07 Enviar boletim de internamento | S1, S2 | CT-07.1, CT-07.2 | `ct-07.*.spec.js` |
| UC-08 Configurar limites de alerta | S1, S2 | CT-08.1, CT-08.2 | `ct-08.*.spec.js` |
| UC-09 Gestão de contas e acesso / administração de veterinários | S1, S2 | CT-09.1, CT-09.2, CT-09.3 | `ct-09.*.spec.js` |
| UC-09 Inbox da seguradora (validação de consultas) | S4 | CT-09.1 a CT-09.6 | `ct-09.seguradora.spec.js` |
| UC-09 Clínica associada / disponibilidades | S5 | CT-09.S5.1-4 | `ct-09.s5.spec.js` |

O UC-03.S2 usa os limites configurados no UC-08 (por defeito, temperatura máx. 39.0 °C).
UC-09.S2 (CT-09.3): conta ADMIN default no seed; veterinários criados/geridos por ADMIN (sem registo público de veterinário); login por credenciais via API.
UC-09.S5: o tutor associa uma clínica/estabelecimento ao animal (`/`); cada clínica tem médicos com horários. O médico gere disponibilidades (`/disponibilidades`) e a marcação (`/consultas`) mostra apenas médicos/horários da clínica associada (BR-02 preservado).
Estratégia de teste: `docs/adr/ADR-002-estrategia-teste.md`. CI: `.github/workflows/tests.yml`.

## Testes E2E (Playwright)

O `globalSetup` do Playwright faz `db:reset` e arranca API+web automaticamente (MySQL tem de estar acessível).

```bash
npm run test:e2e                              # todos
npx playwright test tests/e2e/ct-01.1.spec.js # um ficheiro
npx playwright test --headed                  # ver browser
npx playwright test --ui                      # UI mode
npx playwright show-report                    # relatório
```

Se o Chromium não estiver em `/snap/bin/chromium`, definir `CHROMIUM_PATH`.

## Notas
- O contrato em `docs/api/openapi.yaml` é a única fronteira HTTP. Os clientes não acedem diretamente à base de dados (ADR-003).
- Em produção, configurar `MYSQL_HOST` para uma instância na UE (ADR-001).
