# Tasks: uc-08-s1-configurar-limites

## 1. Requisitos

- [x] 1.1 Confirmar o delta em `specs/limites-alerta/spec.md` com o requisito UC-08 e o cenário CT-08.1; verificar que os IDs UC-08/CT-08.1 permanecem estáveis.

## 2. Contrato de API

- [x] 2.1 Atualizar `docs/api/openapi.yaml` com `GET /api/v1/animais/{id}/limites-alerta` e `PUT /api/v1/animais/{id}/limites-alerta` (schemas `LimitesAlerta`, `LimiteParametro`, `Error`, respostas 200/400/401/403/404/500); verificar que os paths existem e `$ref` resolve.
- [x] 2.2 Validar o contrato (YAML válido, `operationId` único, sem endpoints fora do contrato); verificar com linter/validador OpenAPI.

## 3. Design e arquitetura

- [x] 3.1 Rever `design.md` confirmando módulos E5, endpoints e ADR-001/003; verificar alinhamento design↔contrato↔spec.
- [x] 3.2 Registar dependência UC-03.S2 → UC-08 (limites configuráveis substituem hardcode); verificar referência em `openspec/specs/monitorizacao/spec.md`/delta.

## 4. Implementação (após aprovação)

- [x] 4.1 Implementar persistência MySQL (tabela limites por animal/parâmetro) e seed/dados de teste; verificar migração/reset.
- [x] 4.2 Implementar API Node.js (GET/PUT) com auth VETERINARIO; verificar 200/401/403/404.
- [x] 4.3 Implementar UI Next.js para configuração de limites; verificar fluxo CT-08.1.
- [x] 4.4 Integrar UC-03.S2 para consumir limites configurados (fallback default); verificar CT-03.2 mantém comportamento.

## 5. Teste automático do slice

- [x] 5.1 CT-08.1 Configuração bem-sucedida de limites — criar teste E2E Playwright `tests/e2e/ct-08.1.spec.js` (marcado `fixme`/`@pending` até aprovação/implementação) cobrindo Given/When/Then do cenário; verificar que o teste passa quando implementado.

## 6. Validação final

- [x] 6.1 Executar `openspec validate uc-08-s1-configurar-limites --strict` e confirmar que o change valida.
