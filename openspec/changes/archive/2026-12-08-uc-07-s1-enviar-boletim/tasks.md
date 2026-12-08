# Tasks: uc-07-s1-enviar-boletim

## 1. Requisitos
- [x] 1.1 Confirmar delta em `specs/boletim-internamento/spec.md` com requisito UC-07 e cenário CT-07.1; verificar IDs estáveis.

## 2. Contrato de API
- [x] 2.1 Atualizar `docs/api/openapi.yaml` com `POST /api/v1/animais/{id}/internamento/boletins` (schemas BoletimRequest/BoletimResponse, 201/400/401/403/404/409/500); verificar `$ref`/YAML.
- [x] 2.2 Validar contrato (operationId único, sem endpoints fora do contrato).

## 3. Design e arquitetura
- [x] 3.1 Rever `design.md` confirmando módulos E5, endpoints e ADR-001/003; verificar relações com UC-03/UC-04.

## 4. Implementação (após aprovação)
- [x] 4.1 Implementar composição do boletim (estado/evolução UC-04 + parâmetros UC-03) e persistência MySQL.
- [x] 4.2 Implementar API Node.js POST com auth VETERINARIO e adaptador de notificação.
- [x] 4.3 Implementar UI Next.js para envio; verificar fluxo CT-07.1.

## 5. Teste automático do slice
- [x] 5.1 CT-07.1 Envio bem-sucedido de boletim diário — criar teste E2E Playwright `tests/e2e/ct-07.1.spec.js` (marcado `fixme`/`@pending` até aprovação/implementação) cobrindo Given/When/Then; verificar que o teste passa quando implementado.

## 6. Validação final
- [x] 6.1 Executar `openspec validate uc-07-s1-enviar-boletim --strict` e confirmar que o change valida.
