# ADR-002: Estratégia de teste

## Estado

Aceite (v1.1).

## Data

2026-12-09

## Contexto

O MIAU é entregue em slices verticais (UC-XX.Sn), cada um com um cenário WHEN/THEN na spec OpenSpec e um caso de teste (CT-XX.n). A stack (ADR-001) inclui Playwright, e a fronteira é a API REST (ADR-003). O CR-01 exige uma estratégia de teste formal e um pipeline que a execute.

## Decisão

- **Um teste E2E por cenário de spec**: `tests/e2e/ct-XX.Y.spec.js`, com o ID do cenário (ex.: CT-03.2) mantido estável entre spec, ficheiro e título do teste.
- **Playwright** exercita web e API reais (Next.js + Node.js + MySQL). O `globalSetup` faz `db:reset` (seed determinístico) e arranca API e web; o `globalTeardown` pára-os.
- **Isolamento de integrações**: dispositivos IoT são substituídos pelo simulador (`apps/api/src/integrations/iot-simulator.js`); os testes não dependem de serviços externos.
- **Contrato**: pedidos e respostas de erro (400/401/403/404) seguem `docs/api/openapi.yaml`.
- **CI** (`.github/workflows/tests.yml`): jobs `lint-build` e `e2e` em cada pull request e push para `main`; o relatório Playwright é guardado como artefacto. Estes são os checks obrigatórios da proteção do ramo principal (change `cr01-protecao-ramo-principal`).

## Alternativas consideradas

- **Testes unitários/de contrato isolados por módulo**: não adotados nesta fase; a lógica é pequena e os cenários de negócio são validados de ponta a ponta. Podem ser adicionados sem novo ADR se um módulo ganhar lógica complexa.

## Consequências

- Cada novo slice SHALL trazer o seu `ct-XX.Y.spec.js` e passar no job `e2e` antes de merge.
- Os testes são mais lentos e dependem de MySQL e Chromium (`CHROMIUM_PATH` em CI).
- Dívida conhecida: não existe script `lint` em `package.json`, pelo que o passo `lint` do job `lint-build` não executa nada (`--if-present`) até ser adotado um linter.
