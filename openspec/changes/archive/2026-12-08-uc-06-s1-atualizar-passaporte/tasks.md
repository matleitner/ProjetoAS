# Tasks: uc-06-s1-atualizar-passaporte

## 1. Requisitos

- [x] 1.1 Confirmar delta em `specs/passaporte-clinico/spec.md` com requisito UC-06 e cenário CT-06.1; verificar IDs estáveis.

## 2. Contrato de API

- [x] 2.1 Atualizar `docs/api/openapi.yaml` com `POST /api/v1/animais/{id}/passaporte-clinico` (request/response schemas, 201/400/401/403/404/500); verificar `$ref`/YAML e ligação ao `ClinicalRecord`.
- [x] 2.2 Validar contrato (operationId único, sem endpoints fora do contrato).

## 3. Design e arquitetura

- [x] 3.1 Rever `design.md` confirmando módulos E5, endpoints e ADR-001/003; verificar relação com `GET /api/v1/animais/{id}/historico-clinico` (UC-01).

## 4. Implementação (após aprovação)

- [x] 4.1 Implementar persistência MySQL para entrada de passaporte clínico; verificar registo criado.
- [x] 4.2 Implementar API Node.js POST com auth VETERINARIO; verificar 201 e presença no histórico.
- [x] 4.3 Implementar UI Next.js para registo de entrada; verificar fluxo CT-06.1.

## 5. Teste automático do slice

- [x] 5.1 CT-06.1 Registo bem-sucedido de entrada no passaporte clínico — criar teste E2E Playwright `tests/e2e/ct-06.1.spec.js` (marcado `fixme`/`@pending` até aprovação/implementação) cobrindo Given/When/Then; verificar que o teste passa quando implementado.

## 6. Validação final

- [x] 6.1 Executar `openspec validate uc-06-s1-atualizar-passaporte --strict` e confirmar que o change valida.
